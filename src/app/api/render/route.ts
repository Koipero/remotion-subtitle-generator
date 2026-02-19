
import { NextRequest, NextResponse } from "next/server";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";

export const maxDuration = 300; // 5 minutes timeout

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { videoUrl, subtitles, sfx, durationInFrames, width, height } = body;

        if (!videoUrl || !subtitles || !sfx) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        const compositionId = "MainVideo";
        const entryPoint = path.join(process.cwd(), "src/remotion/index.ts");

        console.log("Bundling...");
        const bundleLocation = await bundle({
            entryPoint,
            webpackOverride: (config) => config,
        });

        console.log("Selecting composition...");
        const composition = await selectComposition({
            serveUrl: bundleLocation,
            id: compositionId,
            inputProps: {
                videoUrl,
                subtitles,
                sfx,
            },
        });

        if (durationInFrames) {
            composition.durationInFrames = durationInFrames;
        }
        if (width) {
            composition.width = width;
        }
        if (height) {
            composition.height = height;
        }

        const outputFileName = `render-${uuidv4()}.mp4`;
        const publicOutputDir = path.join(process.cwd(), "public/outputs");
        if (!fs.existsSync(publicOutputDir)) {
            fs.mkdirSync(publicOutputDir, { recursive: true });
        }
        const outputLocation = path.join(publicOutputDir, outputFileName);

        console.log("Rendering...");
        await renderMedia({
            composition,
            serveUrl: bundleLocation,
            codec: "h264",
            outputLocation,
            inputProps: {
                videoUrl,
                subtitles,
                sfx,
            },
        });

        console.log("Render done!", outputLocation);

        return NextResponse.json({
            url: `/outputs/${outputFileName}`,
        });
    } catch (error) {
        console.error("Error rendering video:", error);
        return NextResponse.json(
            { error: "Failed to render video" },
            { status: 500 }
        );
    }
}
