import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MousePointerClick, ArrowDown } from "lucide-react";
import { useVideoFrames } from "@/hooks/useVideoFrames";

gsap.registerPlugin(ScrollTrigger);

// Split point where click-auto-play hands off to scroll scrubbing (~55% where cloth pulls back)
const REVEAL_HANDOFF = 0.54;

export function RevealSection() {
  const {
    framesRef,
    totalFramesRef,
    dimensionsRef,
    totalFrames,
    loadedCount,
    isReady,
  } = useVideoFrames("/reveal-car.mp4", 24, 120);

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // "idle" = covered car waiting for click
  // "playing" = auto-playing 0 -> REVEAL_HANDOFF after click
  // "scroll" = user controls REVEAL_HANDOFF -> 1.0 by scrolling
  const [phase, setPhase] = useState<"idle" | "playing" | "scroll">("idle");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const currentProgressRef = useRef(0);
  const scrollProgressRef = useRef(0);
  const [hudProgress, setHudProgress] = useState(0);

  const drawProgress = useCallback(
    (progress: number) => {
      const canvas = canvasRef.current;
      const frames = framesRef.current;
      if (!canvas || !frames.length) return;

      const clamped = Math.max(0, Math.min(1, progress));
      const idx = Math.round(clamped * (frames.length - 1));
      let source = frames[idx];
      if (!source) {
        for (let offset = 1; offset < frames.length; offset++) {
          if (frames[idx - offset]) {
            source = frames[idx - offset];
            break;
          }
          if (frames[idx + offset]) {
            source = frames[idx + offset];
            break;
          }
        }
      }
      if (!source) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const { width: srcW, height: srcH } = dimensionsRef.current;
      const scale = Math.max(targetW / srcW, targetH / srcH);
      const drawW = srcW * scale;
      const drawH = srcH * scale;
      const dx = (targetW - drawW) / 2;
      const dy = (targetH - drawH) / 2;

      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(source, dx, dy, drawW, drawH);
    },
    [dimensionsRef, framesRef]
  );

  // Draw initial frame once decoded
  useEffect(() => {
    if (isReady) {
      drawProgress(currentProgressRef.current);
    }
  }, [isReady, loadedCount, drawProgress]);

  useEffect(() => {
    const onResize = () => drawProgress(currentProgressRef.current);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [drawProgress]);

  // Click on the car: smoothly auto-play 0 -> REVEAL_HANDOFF, then hand off to scroll
  const handleRevealClick = () => {
    if (phaseRef.current !== "idle") return;
    setPhase("playing");

    const proxy = { p: 0 };
    gsap.to(proxy, {
      p: REVEAL_HANDOFF,
      duration: 2.4,
      ease: "power2.inOut",
      onUpdate: () => {
        currentProgressRef.current = proxy.p;
        drawProgress(proxy.p);
        setHudProgress(proxy.p);
      },
      onComplete: () => {
        setPhase("scroll");
        // Sync immediately with any scroll progress already accumulated
        const target =
          REVEAL_HANDOFF + scrollProgressRef.current * (1 - REVEAL_HANDOFF);
        currentProgressRef.current = target;
        drawProgress(target);
        setHudProgress(target);
      },
    });
  };

  // Pin section and scrub second half (REVEAL_HANDOFF -> 1.0) on scroll
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "+=2600",
        pin: true,
        scrub: 0.65,
        anticipatePin: 1,
        refreshPriority: 1,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
          if (phaseRef.current === "scroll") {
            const p = REVEAL_HANDOFF + self.progress * (1 - REVEAL_HANDOFF);
            currentProgressRef.current = p;
            drawProgress(p);
            setHudProgress(p);
          }
        },
      });
    }, el);

    return () => ctx.revert();
  }, [drawProgress, totalFramesRef]);

  return (
    <section
      className={`reveal-section ${phase === "idle" ? "reveal-clickable" : ""}`}
      id="unveil"
      ref={sectionRef}
      onClick={handleRevealClick}
    >
      <canvas ref={canvasRef} className="reveal-canvas" />
      <div className="reveal-vignette" aria-hidden="true" />

      {/* Bold headings placed cleanly at top-left so center view of the car is never blocked */}
      <div className="reveal-overlay">
        <div className="reveal-header">
          <p className="eyebrow eyebrow-light">
            <span className="eyebrow-line" /> 02 / THE UNVEIL
          </p>
          <h2>
            UNMASKED.
            <br />
            <em>PURE PRESENCE.</em>
          </h2>
        </div>

        {phase === "idle" && (
          <button
            type="button"
            className="reveal-trigger-pill"
            onClick={(e) => {
              e.stopPropagation();
              handleRevealClick();
            }}
          >
            <MousePointerClick size={16} />
            <span>Click the car to unveil</span>
          </button>
        )}

        <div className="reveal-footer">
          <div className="reveal-status">
            {phase === "idle" && (
              <span>WAITING FOR INPUT · CLICK CAR TO PULL BACK THE SILK</span>
            )}
            {phase === "playing" && (
              <span>UNVEILING CHASSIS · PREPARING SCROLL CONTROL…</span>
            )}
            {phase === "scroll" && (
              <span className="reveal-scroll-cue">
                <ArrowDown size={13} /> SCROLL TO COMPLETE THE REVEAL ·{" "}
                {Math.round(hudProgress * 100)}%
              </span>
            )}
          </div>

          {totalFrames > 0 && loadedCount < totalFrames && (
            <span className="hud-buffer">
              BUFFERING {Math.round((loadedCount / totalFrames) * 100)}%
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
