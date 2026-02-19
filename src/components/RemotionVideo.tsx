
import React from 'react';
import { AbsoluteFill, Video, Audio, Sequence, useVideoConfig } from 'remotion';

export interface Subtitle {
    start: number;
    end: number;
    text: string;
    speaker?: "papa" | "mama" | "suzu" | "other";
}

export interface SFX {
    start: number;
    prompt: string;
    description: string;
    src: string;
}

export interface RemotionVideoProps {
    videoUrl: string;
    subtitles: Subtitle[];
    sfx: SFX[];
}

import { loadFont } from "@remotion/google-fonts/MochiyPopPOne";

const { fontFamily } = loadFont();

const SubtitleText: React.FC<{ text: string, speaker?: string }> = ({ text, speaker }) => {
    let color = 'white';
    if (speaker === 'papa') color = '#00BFFF'; // Light Blue/Deep Sky Blue
    else if (speaker === 'mama') color = '#FF69B4'; // Hot Pink
    else if (speaker === 'suzu') color = '#FFA500'; // Orange

    return (
        <div style={{
            position: 'absolute',
            bottom: 50,
            width: '100%',
            textAlign: 'center',
            fontSize: 50, // Reduced font size
            color: color,
            textShadow: '4px 4px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000',
            fontFamily,
            fontWeight: 'bold',
            padding: '0 40px',
            lineHeight: 1.2,
        }}>
            {text}
        </div>
    );
};

export const RemotionVideo: React.FC<RemotionVideoProps> = ({ videoUrl, subtitles, sfx }) => {
    const { fps } = useVideoConfig();

    return (
        <AbsoluteFill style={{ backgroundColor: 'black' }}>
            {/* Base Video */}
            <Video src={videoUrl} />

            {/* Subtitles */}
            {subtitles.map((sub, index) => {
                const offset = 0.5; // Seconds to shift subtitles forward
                const fromFrame = Math.round((sub.start + offset) * fps);
                const endFrame = Math.round((sub.end + offset) * fps);
                const durationInFrames = endFrame - fromFrame;

                if (durationInFrames <= 0) return null;

                return (
                    <Sequence key={`sub-${index}`} from={fromFrame} durationInFrames={durationInFrames}>
                        <SubtitleText text={sub.text} speaker={sub.speaker} />
                    </Sequence>
                );
            })}

            {/* Sound Effects */}
            {sfx.map((effect, index) => {
                const fromFrame = Math.round(effect.start * fps);

                return (
                    <Sequence key={`sfx-${index}`} from={fromFrame} durationInFrames={150}> {/* Arbitrary duration for audio to start, component handles length */}
                        <Audio src={effect.src} />
                    </Sequence>
                );
            })}
        </AbsoluteFill>
    );
};
