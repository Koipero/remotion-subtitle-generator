
import { NextRequest, NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import ffmpeg from "fluent-ffmpeg";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";
import { GeminiProvider } from "@/lib/llm/gemini";
import { LocalLLMProvider } from "@/lib/llm/local";
import { LLMProvider } from "@/lib/llm/types";

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

// Ensure upload directories exist
const UPLOAD_DIR = path.join(process.cwd(), "public/uploads");

async function convertVideoToMp4(inputPath: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
        ffmpeg(inputPath)
            .output(outputPath)
            .outputOptions([
                "-map 0:v:0",     // Map strictly the first video stream
                "-map 0:a:0?",    // Map strictly the first audio stream (optional)
                "-c:v libx264",   // Video codec
                "-c:a aac",       // Audio codec
                "-pix_fmt yuv420p", // Ensure compatibility
                "-sn",            // Disable subtitle recording
                "-dn"             // Disable data recording
            ])
            .on("end", () => resolve())
            .on("error", (err) => reject(err))
            .run();
    });
}

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get("video") as File;
        const providerType = formData.get("provider") as string || "gemini"; // "gemini" | "local"

        // Local LLM Config
        const llmBaseUrl = formData.get("llmBaseUrl") as string || "http://localhost:11434/v1";
        const llmModel = formData.get("llmModel") as string || "gemma-2-9b-it";
        const sttBaseUrl = formData.get("sttBaseUrl") as string || llmBaseUrl;

        if (!file) {
            return NextResponse.json({ error: "No video file provided" }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const originalFileName = `${uuidv4()}-${file.name}`;
        const originalFilePath = path.join(UPLOAD_DIR, originalFileName);

        // 1. Save video locally
        await writeFile(originalFilePath, buffer);
        console.log(`Video saved to ${originalFilePath}`);

        // 2. Convert to MP4
        const mp4FileName = `${uuidv4()}.mp4`;
        const mp4FilePath = path.join(UPLOAD_DIR, mp4FileName);

        console.log("Converting video to MP4...");
        await convertVideoToMp4(originalFilePath, mp4FilePath);
        console.log(`Video converted to ${mp4FilePath}`);

        const videoUrl = `/uploads/${mp4FileName}`;

        // 3. Initialize Provider
        let provider: LLMProvider;
        if (providerType === "local") {
            console.log("Using Local LLM Provider");
            provider = new LocalLLMProvider(llmBaseUrl, llmModel, sttBaseUrl);
        } else {
            console.log("Using Gemini Provider");
            if (!process.env.GEMINI_API_KEY) {
                return NextResponse.json({ error: "GEMINI_API_KEY is not set" }, { status: 500 });
            }
            provider = new GeminiProvider(process.env.GEMINI_API_KEY);
        }

        // 4. Analyze Video
        console.log("Analyzing video...");
        const analysis = await provider.analyzeVideo(mp4FilePath, "video/mp4");
        console.log("Analysis result:", JSON.stringify(analysis, null, 2));

        return NextResponse.json({
            videoUrl,
            subtitles: analysis.subtitles,
            sfx: [], // Return empty array
        });

    } catch (error) {
        console.error("Error processing video:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error instanceof Error ? error.message : String(error) },
            { status: 500 }
        );
    }
}
