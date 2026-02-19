import { LLMProvider, AnalysisResult, Subtitle } from "./types";
import OpenAI from "openai";
import fs from "fs";

export class LocalLLMProvider implements LLMProvider {
    private openai: OpenAI;
    private sttOpenai: OpenAI;
    private model: string;

    constructor(baseUrl: string, model: string, sttBaseUrl?: string) {
        this.openai = new OpenAI({
            baseURL: baseUrl,
            apiKey: "not-needed", // Usually not needed for local LLMs
        });

        // If sttBaseUrl is provided, use it. Otherwise, assume STT is on the same server or not available?
        // Actually, for a robust implementation, we should separate them.
        this.sttOpenai = new OpenAI({
            baseURL: sttBaseUrl || baseUrl,
            apiKey: "not-needed",
        });

        this.model = model;
    }

    async analyzeVideo(inputPath: string, mimeType: string): Promise<AnalysisResult> {
        console.log(`LocalLLM: Analyzing ${inputPath} with model ${this.model}`);

        // 1. Transcribe Audio
        console.log("LocalLLM: Transcribing audio...");
        let transcription: string;
        try {
            const transcriptionResponse = await this.sttOpenai.audio.transcriptions.create({
                file: fs.createReadStream(inputPath),
                model: "whisper-1", // Standard model name, might vary for local servers but usually ignored or mapped
                response_format: "vtt", // Use VTT to get timestamps!
            });
            transcription = transcriptionResponse as unknown as string; // OpenAI SDK types return string for vtt/srt
            console.log("LocalLLM: Transcription complete (length: " + transcription.length + ")");
        } catch (error) {
            console.error("LocalLLM: Transcription failed", error);
            throw new Error("Local STT failed. Ensure your local server supports /v1/audio/transcriptions");
        }

        // 2. Process with LLM to format and analyze
        console.log("LocalLLM: Processing with LLM...");
        const prompt = `
            You are a professional subtitle editor.
            Refine the following VTT transcription into a JSON format suitable for a video player.
            
            ## Rules
            1. **Fix Grammar & Fillers**: Remove fillers (ah, um, ma'am, etc.) and fix stuttering.
            2. **Identify Speaker**: Guess the speaker based on context if possible, or use "other".
               - Known speakers: "papa" (male), "mama" (female), "suzu" (child).
            3. **Formatting**: Ensure text is readable (max 20 chars per line roughly).
            
            ## Input (VTT)
            ${transcription}
            
            ## Output Format (JSON Only)
            \`\`\`json
            {
              "subtitles": [
                { "start": 0.52, "end": 2.10, "text": "Formatted text", "speaker": "papa" }
              ]
            }
            \`\`\`
        `;

        const completion = await this.openai.chat.completions.create({
            model: this.model,
            messages: [{ role: "user", content: prompt }],
            temperature: 0.1,
        });

        const text = completion.choices[0].message.content || "";

        // JSON Extraction (Same logic as Gemini)
        const jsonMatch = text.match(/```json\n([\s\S]*)\n```/) || text.match(/\{[\s\S]*\}/);
        const jsonString = jsonMatch ? (jsonMatch[1] ? jsonMatch[1] : jsonMatch[0]) : text;

        try {
            return JSON.parse(jsonString) as AnalysisResult;
        } catch (e) {
            console.error("LocalLLM: Failed to parse JSON response:", text);
            throw new Error("Invalid response format from Local LLM");
        }
    }
}
