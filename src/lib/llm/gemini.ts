import { GoogleGenerativeAI } from "@google/generative-ai";
import { GoogleAIFileManager, FileState } from "@google/generative-ai/server";
import { LLMProvider, AnalysisResult } from "./types";

export class GeminiProvider implements LLMProvider {
    private genAI: GoogleGenerativeAI;
    private fileManager: GoogleAIFileManager;

    constructor(apiKey: string) {
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.fileManager = new GoogleAIFileManager(apiKey);
    }

    async uploadToGemini(path: string, mimeType: string) {
        const uploadResult = await this.fileManager.uploadFile(path, {
            mimeType,
            displayName: path,
        });

        const file = uploadResult.file;
        console.log(`Uploaded file ${file.displayName} as: ${file.name}`);
        return file;
    }

    async waitForFilesActive(files: any[]) {
        console.log("Waiting for file processing...");
        for (const name of files.map((file) => file.name)) {
            let file = await this.fileManager.getFile(name);
            while (file.state === FileState.PROCESSING) {
                process.stdout.write(".");
                await new Promise((resolve) => setTimeout(resolve, 10_000));
                file = await this.fileManager.getFile(name);
            }
            if (file.state !== FileState.ACTIVE) {
                console.error(`File processing failed. State: ${file.state}, Error: ${JSON.stringify(file.error)}`);
                throw new Error(`File ${file.name} failed to process. State: ${file.state}`);
            }
        }
        console.log("...all files ready\n");
    }

    async analyzeVideo(fileUri: string, mimeType: string): Promise<AnalysisResult> {
        // Since Gemini needs upload first, this method assumes fileUri is the LOCAL path
        // converting logic slightly to match interface, but for efficiency in existing code
        // we might want the interface to handle the full flow.

        // Actually, let's keep the existing logic flow but encapsulated.
        // However, analyzing a local file means uploading it first.

        console.log(`Uploading to Gemini...`);
        const geminiFile = await this.uploadToGemini(fileUri, mimeType);
        await this.waitForFilesActive([geminiFile]);

        const model = this.genAI.getGenerativeModel({
            model: "gemini-2.0-flash",
            generationConfig: {
                temperature: 0.1,
                topP: 0.95,
                topK: 40,
            }
        });

        const prompt = `
    この動画の音声を分析し、字幕(subtitles)情報をJSON形式で出力してください。
    
    ## 🎯 目標
    視聴者が快適に動画を楽しめるよう、**正確で読みやすい字幕**を作成すること。
    
    ## 📝 字幕生成ルール (厳守)
    
    1. **完全な書き起こし**:
       - 動画の開始から終了まで、**一言一句漏らさず**聞き取ってください。
       - 特に**短い発話**や**相槌**、**動画の最後の言葉**が抜けやすいため、注意深く分析してください。
       
    2. **整形と要約**:
       - 音声をそのまま文字にするのではなく、**「読むための字幕」**として整形してください。
       - **フィラーの削除**: 「えー」「あの」「その」「まあ」などは削除してください。
       - **言い淀みの修正**: 「あ、あの、えっと」→「あの」のようにスムーズにしてください。
       - **文の結合・分割**: 読みやすい長さ（1行20文字以内推奨）に調整してください。
    
    3. **話者 (speaker) の特定**:
       - **papa**: 男性の声 (パパ)
       - **mama**: 女性の声 (ママ)
       - **suzu**: 子供/赤ちゃんの声 (すずちゃん)
       - **other**: その他、ナレーション、不明な声
    
    4. **タイムスタンプ**:
       - start: 発話の開始時間 (秒) - 小数点以下2桁まで正確に
       - end: 発話の終了時間 (秒) - 小数点以下2桁まで正確に
       
    ## 📤 出力フォーマット (JSONのみ)
    \`\`\`json
    {
      "subtitles": [
        { "start": 0.52, "end": 2.10, "text": "こんにちは！今日はいい天気ですね。", "speaker": "papa" },
        { "start": 2.50, "end": 4.00, "text": "そうですね、お散歩に行きましょうか。", "speaker": "mama" }
      ]
    }
    \`\`\`
  `;

        const result = await model.generateContent([
            {
                fileData: {
                    mimeType: mimeType,
                    fileUri: geminiFile.uri,
                },
            },
            { text: prompt },
        ]);

        const response = await result.response;
        const text = response.text();

        // JSON部分のみ抽出
        const jsonMatch = text.match(/```json\n([\s\S]*)\n```/) || text.match(/\{[\s\S]*\}/);
        const jsonString = jsonMatch ? (jsonMatch[1] ? jsonMatch[1] : jsonMatch[0]) : text;

        try {
            return JSON.parse(jsonString) as AnalysisResult;
        } catch (e) {
            console.error("Failed to parse JSON response:", text);
            throw new Error("Invalid response format from Gemini");
        }
    }
}
