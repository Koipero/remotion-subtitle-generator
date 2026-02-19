# AI Automated Video Editor (Remotion + Gemini/Local LLM)

自動で動画に字幕と効果音を付与するWebアプリケーションです。
Gemini 1.5/2.0 FlashなどのクラウドLLM、またはOllamaなどを利用したローカルLLMを選択して字幕生成が可能です。

## 特徴
- **自動字幕生成**: 動画の音声を分析し、読みやすい字幕を自動生成します。
- **ハイブリッドAI**: Google Gemini API または ローカルLLM (Gemma 3.0等) を選択可能。
- **Remotion**: Reactベースの動画編集フレームワークを使用し、ブラウザ上でプレビュー・レンダリング。

## セットアップ

### 1. 依存関係のインストール
```bash
npm install
```

### 2. 環境変数の設定
`.env.local` ファイルをプロジェクトルートに作成し、以下の内容を設定してください。

```bash
# Google Gemini API Key (Geminiを使用する場合)
GEMINI_API_KEY=your_gemini_api_key_here

# ElevenLabs API Key (SFX生成を使用する場合)
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
```

### 3. ローカルLLMのセットアップ (オプション)
ローカルLLMを使用する場合、以下の2つが必要です。
1.  **OpenAI互換のChat Completion API** (例: Ollama, LM Studio)
2.  **OpenAI互換のAudio Transcription API** (例: LocalAI, またはWhisper互換サーバー)

#### 推奨構成 (Ollama + Whisper)
- **LLM**: Ollamaなどを起動し、`http://localhost:11434/v1` でアクセス可能にする。
- **STT**: ローカルでWhisperサーバーを起動し、`/v1/audio/transcriptions` エンドポイントを提供する。

アプリ画面の「AI Provider」設定から、各URLを指定してください。

### 4. 実行
```bash
npm run dev
```
ブラウザで `http://localhost:3000` にアクセスします。

## 使い方
1.  動画ファイル(MP4/MOV)をアップロードします。
2.  AIプロバイダーを選択します (Gemini Cloud または Local LLM)。
3.  解析が完了するとプレビューが表示されます。
4.  "Download" ボタンで字幕付き動画をレンダリング・ダウンロードできます。

## ライセンス
MIT
