
import { ElevenLabsClient } from "elevenlabs";

if (!process.env.ELEVENLABS_API_KEY) {
    throw new Error("ELEVENLABS_API_KEY is not set");
}

let apiKey = process.env.ELEVENLABS_API_KEY || "";
apiKey = apiKey.trim();

if (apiKey.length !== 32) {
    console.warn(`[WARNING] ElevenLabs API Key length is ${apiKey.length}. Expected 32 characters. Please check .env.local.`);
}

const client = new ElevenLabsClient({
    apiKey: apiKey,
});

export async function generateSoundEffect(text: string): Promise<Buffer> {
    try {
        const audioStream = await client.textToSoundEffects.convert({
            text: text,
            duration_seconds: undefined, // Optional: let AI decide or set if needed
            prompt_influence: 0.3, // value between 0 and 1
        });

        // stream to buffer
        const chunks: Buffer[] = [];
        for await (const chunk of audioStream) {
            chunks.push(Buffer.from(chunk));
        }
        return Buffer.concat(chunks);

    } catch (error) {
        console.error("Error generating sound effect:", error);
        throw error;
    }
}
