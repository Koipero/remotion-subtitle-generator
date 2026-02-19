export interface Subtitle {
    start: number;
    end: number;
    text: string;
    speaker: "papa" | "mama" | "suzu" | "other";
}

export interface AnalysisResult {
    subtitles: Subtitle[];
    sfx?: any[];
}

export interface LLMProvider {
    analyzeVideo(inputPath: string, mimeType: string): Promise<AnalysisResult>;
}

export interface LocalLLMConfig {
    llmBaseUrl: string;
    llmModel: string;
    sttBaseUrl?: string; // Optional, defaults to llmBaseUrl or specific logic
}
