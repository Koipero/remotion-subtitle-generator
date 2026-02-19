import React from 'react';
import { Composition } from 'remotion';
import { RemotionVideo, RemotionVideoProps } from '../components/RemotionVideo';

export const RemotionRoot: React.FC = () => {
    return (
        <>
            <Composition
                id="MainVideo"
                component={RemotionVideo as any}
                durationInFrames={300} // This will be dynamic
                fps={30}
                width={1920}
                height={1080}
                defaultProps={{
                    videoUrl: "",
                    subtitles: [],
                    sfx: [],
                }}
            />
        </>
    );
};
