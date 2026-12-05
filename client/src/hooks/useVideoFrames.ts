import { useEffect, useRef, useState } from "react";

export type FrameSource = ImageBitmap | HTMLCanvasElement;

interface UseVideoFramesResult {
  framesRef: React.MutableRefObject<FrameSource[]>;
  totalFramesRef: React.MutableRefObject<number>;
  dimensionsRef: React.MutableRefObject<{ width: number; height: number }>;
  totalFrames: number;
  loadedCount: number;
  isReady: boolean;
}

/**
 * Extracts individual frames from an MP4 video into GPU-backed ImageBitmaps
 * (or offscreen canvases) for instant, 60fps bidirectional scroll scrubbing.
 */
export function useVideoFrames(
  videoSrc: string,
  targetFps = 24,
  maxFrames = 120
): UseVideoFramesResult {
  const framesRef = useRef<FrameSource[]>([]);
  const totalFramesRef = useRef<number>(0);
  const dimensionsRef = useRef<{ width: number; height: number }>({
    width: 1920,
    height: 1080,
  });

  const [totalFrames, setTotalFrames] = useState(0);
  const [loadedCount, setLoadedCount] = useState(0);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.crossOrigin = "anonymous";

    async function extractFrames() {
      try {
        const response = await fetch(videoSrc);
        if (!response.ok || cancelled) return;
        const blob = await response.blob();
        if (cancelled) return;

        objectUrl = URL.createObjectURL(blob);
        video.src = objectUrl;

        await new Promise<void>((resolve, reject) => {
          const onMeta = () => resolve();
          const onErr = () => reject(new Error("Failed to load video metadata"));
          video.addEventListener("loadedmetadata", onMeta, { once: true });
          video.addEventListener("error", onErr, { once: true });
        });

        if (cancelled) return;

        const duration = video.duration || 4;
        const width = video.videoWidth || 1920;
        const height = video.videoHeight || 1080;
        dimensionsRef.current = { width, height };

        const count = Math.min(
          maxFrames,
          Math.max(48, Math.round(duration * targetFps))
        );
        totalFramesRef.current = count;
        setTotalFrames(count);
        framesRef.current = new Array(count);

        const seekTo = (time: number) =>
          new Promise<void>((resolve) => {
            let done = false;
            const finish = () => {
              if (done) return;
              done = true;
              resolve();
            };
            video.addEventListener("seeked", finish, { once: true });
            // Safety timeout so a single slow seek never stalls extraction
            setTimeout(finish, 400);
            video.currentTime = Math.min(duration - 0.001, Math.max(0, time));
          });

        const captureFrame = async (): Promise<FrameSource> => {
          if (typeof createImageBitmap === "function") {
            return await createImageBitmap(video);
          }
          const offscreen = document.createElement("canvas");
          offscreen.width = width;
          offscreen.height = height;
          const ctx = offscreen.getContext("2d");
          ctx?.drawImage(video, 0, 0, width, height);
          return offscreen;
        };

        for (let i = 0; i < count; i++) {
          if (cancelled) break;
          const time = (i / Math.max(1, count - 1)) * duration;
          await seekTo(time);
          if (cancelled) break;
          const bitmap = await captureFrame();
          framesRef.current[i] = bitmap;
          setLoadedCount(i + 1);
          if (i === 0) {
            setIsReady(true);
          }
        }
      } catch (err) {
        console.error("Frame extraction error:", err);
      } finally {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
      }
    }

    extractFrames();

    return () => {
      cancelled = true;
      framesRef.current.forEach((frame) => {
        if (frame && "close" in frame && typeof frame.close === "function") {
          frame.close();
        }
      });
      framesRef.current = [];
    };
  }, [videoSrc, targetFps, maxFrames]);

  return {
    framesRef,
    totalFramesRef,
    dimensionsRef,
    totalFrames,
    loadedCount,
    isReady,
  };
}
