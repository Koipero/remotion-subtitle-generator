
"use client";

import React, { useState, useRef } from 'react';
import { Player } from '@remotion/player';
import { RemotionVideo, Subtitle, SFX } from '@/components/RemotionVideo';
import { Upload, FileVideo, Sparkles, Loader2, Download, Settings } from 'lucide-react';

export default function Home() {
  const [provider, setProvider] = useState<"gemini" | "local">("gemini");
  const [localConfig, setLocalConfig] = useState({
    llmBaseUrl: "http://localhost:11434/v1",
    llmModel: "gemma-2-9b-it",
    sttBaseUrl: "http://localhost:11434/v1",
  });
  const [showSettings, setShowSettings] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStep, setProgressStep] = useState<string>("");
  const [result, setResult] = useState<{
    videoUrl: string;
    subtitles: Subtitle[];
    sfx: SFX[];
    durationInFrames: number;
    width: number;
    height: number;
  } | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setProgressStep("Uploading video...");

    try {
      const formData = new FormData();
      formData.append("video", file);
      formData.append("provider", provider);
      if (provider === "local") {
        formData.append("llmBaseUrl", localConfig.llmBaseUrl);
        formData.append("llmModel", localConfig.llmModel);
        formData.append("sttBaseUrl", localConfig.sttBaseUrl);
      }

      // 1. Process Video API
      setProgressStep(provider === "local" ? "Transcribing & Analyzing with Local LLM..." : "Analyzing video with Gemini...");
      const response = await fetch("/api/process-video", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Processing failed");
      }

      const data = await response.json();

      // 2. Get Video Metadata
      setProgressStep("Loading preview...");
      const video = document.createElement("video");
      video.src = data.videoUrl;
      await new Promise((resolve) => {
        video.onloadedmetadata = () => resolve(true);
      });

      const fps = 30; // Assuming 30fps for calculation
      const durationInFrames = Math.ceil(video.duration * fps);

      setResult({
        videoUrl: data.videoUrl,
        subtitles: data.subtitles,
        sfx: data.sfx,
        durationInFrames,
        width: video.videoWidth,
        height: video.videoHeight,
      });

    } catch (error) {
      console.error(error);
      alert("Error processing video. Please try again.");
    } finally {
      setIsProcessing(false);
      setProgressStep("");
    }
  };

  const handleDownload = async () => {
    if (!result) return;
    setIsRendering(true);
    try {
      const response = await fetch("/api/render", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(result),
      });

      if (!response.ok) {
        throw new Error("Rendering failed");
      }

      const data = await response.json();
      const link = document.createElement("a");
      link.href = data.url;
      link.download = "video.mp4";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error(error);
      alert("Error rendering video. Please try again.");
    } finally {
      setIsRendering(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="text-center space-y-4">
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
            AI Automated Video Editor
          </h1>
          <p className="text-gray-400">Gemini or Local LLM analyzes your video, and Remotion renders it.</p>
        </header>

        {/* Provider Settings */}
        {!result && !isProcessing && (
          <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Settings className="w-5 h-5 text-gray-400" />
                AI Provider
              </h2>
              <div className="flex bg-gray-900 rounded-lg p-1">
                <button
                  onClick={() => setProvider("gemini")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${provider === "gemini"
                    ? "bg-blue-600 text-white shadow-lg"
                    : "text-gray-400 hover:text-white"
                    }`}
                >
                  Gemini Cloud
                </button>
                <button
                  onClick={() => setProvider("local")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${provider === "local"
                    ? "bg-green-600 text-white shadow-lg"
                    : "text-gray-400 hover:text-white"
                    }`}
                >
                  Local LLM
                </button>
              </div>
            </div>

            {provider === "local" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">LLM Base URL</label>
                  <input
                    type="text"
                    value={localConfig.llmBaseUrl}
                    onChange={(e) => setLocalConfig({ ...localConfig, llmBaseUrl: e.target.value })}
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                    placeholder="http://localhost:11434/v1"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Model Name</label>
                  <input
                    type="text"
                    value={localConfig.llmModel}
                    onChange={(e) => setLocalConfig({ ...localConfig, llmModel: e.target.value })}
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                    placeholder="gemma-2-9b-it"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-400 mb-1">STT Base URL (OpenAI Compatible)</label>
                  <input
                    type="text"
                    value={localConfig.sttBaseUrl}
                    onChange={(e) => setLocalConfig({ ...localConfig, sttBaseUrl: e.target.value })}
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                    placeholder="http://localhost:11434/v1"
                  />
                  <p className="text-xs text-gray-500 mt-1">Must support <code>/v1/audio/transcriptions</code></p>
                </div>
              </div>
            )}
          </div>
        )}

        {!result && !isProcessing && (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-700 rounded-2xl p-12 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-gray-800 transition-all group"
          >
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="video/*"
              onChange={handleFileChange}
            />
            <div className="bg-gray-800 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform">
              <Upload className="w-8 h-8 text-blue-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Upload a Video</h3>
            <p className="text-gray-500 text-sm">MP4, MOV supported</p>
          </div>
        )}

        {isProcessing && (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
            <p className="text-lg font-medium text-blue-300 animate-pulse">{progressStep}</p>
          </div>
        )}

        {result && (
          <div className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700 shadow-2xl">
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <FileVideo className="w-5 h-5 text-purple-400" />
                <span className="font-medium">Preview</span>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={handleDownload}
                  disabled={isRendering}
                  className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRendering ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Rendering...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => setResult(null)}
                  className="text-sm text-gray-400 hover:text-white"
                >
                  Upload New
                </button>
              </div>
            </div>

            <div className="aspect-video bg-black flex items-center justify-center">
              <Player
                component={RemotionVideo}
                inputProps={{
                  videoUrl: result.videoUrl,
                  subtitles: result.subtitles,
                  sfx: result.sfx,
                }}
                durationInFrames={result.durationInFrames}
                compositionWidth={result.width || 1920}
                compositionHeight={result.height || 1080}
                fps={30}
                style={{
                  width: '100%',
                  height: '100%',
                }}
                controls
              />
            </div>

            <div className="p-6 grid grid-cols-2 gap-6 bg-gray-800/50">
              <div>
                <h4 className="flex items-center space-x-2 font-semibold mb-3 text-purple-300">
                  <Sparkles className="w-4 h-4" />
                  <span>Subtitles ({result.subtitles.length})</span>
                </h4>
                <div className="max-h-40 overflow-y-auto space-y-2 text-sm text-gray-400 pr-2">
                  {result.subtitles.map((sub, i) => (
                    <div key={i} className="flex space-x-2">
                      <span className="font-mono text-gray-600">[{sub.start}s]</span>
                      <span>{sub.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="flex items-center space-x-2 font-semibold mb-3 text-blue-300">
                  <Sparkles className="w-4 h-4" />
                  <span>SFX ({result.sfx.length})</span>
                </h4>
                <div className="max-h-40 overflow-y-auto space-y-2 text-sm text-gray-400 pr-2">
                  {result.sfx.map((fx, i) => (
                    <div key={i} className="flex space-x-2">
                      <span className="font-mono text-gray-600">[{fx.start}s]</span>
                      <span>{fx.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
