import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, ArrowUp, Menu, Play, X } from "lucide-react";
import { useVideoFrames } from "@/hooks/useVideoFrames";
import { RevealSection } from "@/components/RevealSection";
import { FaqSection } from "@/components/FaqSection";

gsap.registerPlugin(ScrollTrigger);

interface KeyframePoint {
  t: number;
  x: number;
  y: number;
}

function interpolatePath(keyframes: readonly KeyframePoint[], t: number) {
  if (t <= keyframes[0].t) return keyframes[0];
  const last = keyframes[keyframes.length - 1];
  if (t >= last.t) return last;

  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = b.t - a.t || 1;
      const local = (t - a.t) / span;
      return {
        x: a.x + (b.x - a.x) * local,
        y: a.y + (b.y - a.y) * local,
      };
    }
  }
  return last;
}

const HOTSPOTS = [
  {
    id: "engine",
    index: "01",
    part: "POWERTRAIN",
    title: "S58 3.0L Twin-Turbo Inline-6",
    spec: "503 HP · 479 LB-FT · 7,200 RPM",
    desc: "Closed-deck forged inline-six with twin mono-scroll turbochargers and track-baffled oil sump.",
    appearAt: 0.25,
    fadeOutAt: 0.85,
    path: [
      { t: 0.0, x: 38, y: 52 },
      { t: 0.26, x: 37, y: 63 },
      { t: 0.54, x: 36, y: 67 },
      { t: 0.78, x: 37, y: 60 },
      { t: 1.0, x: 38, y: 52 },
    ],
  },
  {
    id: "headlight",
    index: "02",
    part: "OPTICS",
    title: "M Shadowline Adaptive LED",
    spec: "ICONIC YELLOW DRL · LASER HIGH BEAM",
    desc: "Motorsport-inspired yellow daytime running icons housed in darkened Shadowline projectors.",
    appearAt: 0.3,
    fadeOutAt: 0.87,
    path: [
      { t: 0.0, x: 28, y: 56 },
      { t: 0.26, x: 22, y: 53 },
      { t: 0.54, x: 18, y: 52 },
      { t: 0.78, x: 23, y: 54 },
      { t: 1.0, x: 28, y: 56 },
    ],
  },
  {
    id: "tyre",
    index: "03",
    part: "WHEEL & BRAKE",
    title: "826M Forged Wheel & Ceramic Disc",
    spec: '19"/20" STAGGERED · 400MM CARBON-CERAMIC',
    desc: "Lightweight bronze-gold forged alloy wrapped in Michelin Pilot Sport 4S with 6-piston M calipers.",
    appearAt: 0.35,
    fadeOutAt: 0.89,
    path: [
      { t: 0.0, x: 49, y: 65 },
      { t: 0.26, x: 56, y: 72 },
      { t: 0.54, x: 60, y: 76 },
      { t: 0.78, x: 55, y: 71 },
      { t: 1.0, x: 49, y: 65 },
    ],
  },
  {
    id: "seat",
    index: "04",
    part: "COCKPIT",
    title: "M Carbon Bucket Seat",
    spec: "-21 LBS WEIGHT SAVING · CFRP SHELL",
    desc: "Exposed carbon-fiber shell with Merino leather bolsters, illuminated M badge, and harness pass-throughs.",
    appearAt: 0.4,
    fadeOutAt: 0.91,
    path: [
      { t: 0.0, x: 52, y: 49 },
      { t: 0.26, x: 53, y: 47 },
      { t: 0.54, x: 53, y: 48 },
      { t: 0.78, x: 52, y: 48 },
      { t: 1.0, x: 52, y: 49 },
    ],
  },
  {
    id: "door",
    index: "05",
    part: "BODYWORK",
    title: "Isle of Man Green Aero Door",
    spec: "ALUMINUM SKIN · FLUSH AERO SILL",
    desc: "Sculpted metallic-green aluminum door panel channeling high-velocity airflow along the M side gills.",
    appearAt: 0.45,
    fadeOutAt: 0.93,
    path: [
      { t: 0.0, x: 58, y: 58 },
      { t: 0.26, x: 69, y: 56 },
      { t: 0.54, x: 76, y: 55 },
      { t: 0.78, x: 67, y: 56 },
      { t: 1.0, x: 58, y: 58 },
    ],
  },
] as const;

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showMotion, setShowMotion] = useState(false);
  const [driveSubmitted, setDriveSubmitted] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);

  // Frame extraction from /exploded-view.mp4 (120 frames for fast load + smooth slow-motion scrub)
  const {
    framesRef,
    totalFramesRef,
    dimensionsRef,
    totalFrames,
    loadedCount,
    isReady,
  } = useVideoFrames("/exploded-view.mp4", 24, 120);

  // Pinning & Canvas refs
  const heroPinRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastDrawnFrameRef = useRef<number>(0);

  // HUD reactive state
  const [scrollState, setScrollState] = useState({
    frameIndex: 0,
    explosionProgress: 0,
    inExplosion: false,
  });

  // Draw a specific frame index onto the HiDPI canvas using refs (never stale)
  const drawFrame = useCallback((index: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const frames = framesRef.current;
    if (!frames.length) return;

    const clamped = Math.max(0, Math.min(frames.length - 1, index));
    let source = frames[clamped];
    if (!source) {
      for (let offset = 1; offset < frames.length; offset++) {
        if (frames[clamped - offset]) {
          source = frames[clamped - offset];
          break;
        }
        if (frames[clamped + offset]) {
          source = frames[clamped + offset];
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
  }, [dimensionsRef, framesRef]);

  // Redraw current frame as frames stream in
  useEffect(() => {
    if (isReady) {
      drawFrame(lastDrawnFrameRef.current);
    }
  }, [isReady, loadedCount, drawFrame]);

  // Handle window resize redraw
  useEffect(() => {
    const onResize = () => drawFrame(lastDrawnFrameRef.current);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [drawFrame]);

  // GSAP ScrollTrigger Pin + Scrubbed Choreography (created once on mount)
  useEffect(() => {
    const stage = heroPinRef.current;
    if (!stage) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: "top top",
          end: "+=7200",
          pin: true,
          scrub: 0.75,
          anticipatePin: 1,
          refreshPriority: 10,
          onUpdate: (self) => {
            const p = self.progress;
            const expStart = 0.24;
            const expEnd = 0.87;
            const rawExp = (p - expStart) / (expEnd - expStart);
            const expProgress = Math.max(0, Math.min(1, rawExp));
            const count = Math.max(1, totalFramesRef.current || 120);
            // At the very end (>= 0.98), snap to frame 0 (fully closed car) so it never gets stuck half-open
            const frameIdx =
              expProgress >= 0.98 ? 0 : Math.round(expProgress * (count - 1));

            lastDrawnFrameRef.current = frameIdx;
            drawFrame(frameIdx);

            setScrollState({
              frameIndex: frameIdx,
              explosionProgress: expProgress,
              inExplosion: p >= 0.2,
            });
          },
        },
      });

      // Anchor total timeline duration to 1.0 so timeline positions match ScrollTrigger progress 1:1
      tl.to({}, { duration: 1 }, 0);

      // Phase 1 (0.00 -> 0.16): Hero copy, topbar, stamps, frames fade up & away
      tl.to(
        ".hero-fade-up",
        {
          y: -64,
          opacity: 0,
          stagger: 0.015,
          duration: 0.15,
          ease: "power2.inOut",
        },
        0
      )
        .to(
          ".topbar",
          {
            y: -32,
            opacity: 0,
            duration: 0.13,
            ease: "power2.inOut",
          },
          0
        )
        .to(
          ".car-frame, .car-frame-back",
          {
            opacity: 0,
            scale: 0.94,
            duration: 0.14,
            ease: "power2.inOut",
          },
          0.01
        );

      // Phase 1b (0.00 -> 0.18): BMW glides smoothly to dead-center stage
      tl.to(
        ".car-stage",
        {
          right: "50%",
          xPercent: 50,
          bottom: "50%",
          yPercent: 50,
          scale: 1.06,
          duration: 0.18,
          ease: "sine.inOut",
        },
        0
      );

      // Phase 2 & 3 (0.17 -> 0.29): Slow, silky cross-dissolve from #F2F1E9 paper to dark video backdrop
      tl.to(
        stage,
        {
          backgroundColor: "#10110F",
          duration: 0.12,
          ease: "sine.inOut",
        },
        0.17
      )
        .to(
          ".exploded-canvas-wrap",
          {
            opacity: 1,
            scale: 1,
            duration: 0.11,
            ease: "sine.inOut",
          },
          0.18
        )
        .to(
          ".car-stage",
          {
            opacity: 0,
            duration: 0.1,
            ease: "sine.inOut",
          },
          0.19
        );

      // Phase 4 (0.25 -> 0.94): Technical HUD fades in gently during slow-motion explosion
      tl.fromTo(
        ".explosion-hud",
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.06, ease: "power2.out" },
        0.25
      );
    }, stage);

    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, [drawFrame, totalFramesRef]);

  const globalProgress = 0.24 + scrollState.explosionProgress * (0.87 - 0.24);

  // Scroll-driven active part index (0..4) across the explosion timeline
  const scrollActiveIndex = Math.min(
    HOTSPOTS.length - 1,
    Math.max(0, Math.floor((scrollState.explosionProgress / 0.92) * HOTSPOTS.length))
  );
  const sliderSpot =
    HOTSPOTS.find((s) => s.id === activeHotspot) ?? HOTSPOTS[scrollActiveIndex];
  const showSideSlider =
    scrollState.inExplosion &&
    scrollState.explosionProgress >= 0.04 &&
    scrollState.explosionProgress <= 0.95;

  const scrollToExplosion = (e: React.MouseEvent) => {
    e.preventDefault();
    setMenuOpen(false);
    window.scrollTo({ top: 1650, behavior: "smooth" });
  };

  const scrollToTop = (e: React.MouseEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main className="site-shell">
      {/* Pinned Stage: Hero -> Fade Away -> Centered BMW -> Frame-Scrubbed Explosion */}
      <section className="hero scroll-stage-viewport" id="top" ref={heroPinRef}>
        <div className="hero-grid" aria-hidden="true" />

        <header className="topbar">
          <a className="wordmark" href="#top" onClick={scrollToTop} aria-label="Kinetic M3 home">
            <span className="wordmark-dot" /> KINETIC
            <span className="wordmark-suffix">/M3</span>
          </a>
          <nav
            className={menuOpen ? "nav-links nav-links-open" : "nav-links"}
            aria-label="Primary navigation"
          >
            <a href="#explosion" onClick={scrollToExplosion}>
              The machine
            </a>
            <a href="#details" onClick={() => setMenuOpen(false)}>
              Details
            </a>
            <a href="#drive" onClick={() => setMenuOpen(false)}>
              Book a drive <ArrowUpRight size={14} />
            </a>
          </nav>
          <button
            className="menu-button"
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </header>

        <div className="hero-copy hero-fade-up" id="machine">
          <p className="eyebrow">
            <span className="eyebrow-line" /> Performance, pulled apart
          </p>
          <h1>
            Built to
            <br />
            <em>move</em> you.
          </h1>
          <p className="lede">
            A driver-first coupe engineered around the moment the road stops
            being a line and starts becoming a feeling.
          </p>
          <button
            className="motion-trigger"
            type="button"
            onClick={() => setShowMotion(true)}
          >
            <span className="play-circle">
              <Play size={13} fill="currentColor" />
            </span>
            See the machine in motion
          </button>
        </div>

        <div className="hero-stamp hero-fade-up" aria-hidden="true">
          <span>EST. 2026</span>
          <span>PRECISION / EMOTION</span>
        </div>

        {/* Static Hero BMW (clean cutout only — no track background) */}
        <div className="car-stage" aria-label="Green sports coupe hero image">
          <div className="stage-glow" />
          <div className="car-frame car-frame-back" />
          <div className="car-frame" />
          <img
            className="car-image car-image-cutout"
            src="/car-cutout.png"
            alt="Green sports coupe cutout"
          />
          <div className="car-shadow" />
        </div>

        {/* Frame-Extracted Exploded View Canvas */}
        <div
          className="exploded-canvas-wrap"
          aria-hidden={!scrollState.inExplosion}
        >
          <img
            className="exploded-poster"
            src="/car-video-ref.png"
            alt="BMW M4 Coupe ready for exploded view"
            style={{ opacity: isReady ? 0 : 1 }}
          />
          <canvas ref={canvasRef} className="exploded-canvas" />
          <div className="exploded-vignette" />
        </div>

        {/* Editorial Telemetry & Component Callouts during Explosion */}
        <div className="explosion-hud" aria-hidden={!scrollState.inExplosion}>
          <div className="hud-top">
            <div className="hud-badge">
              <span className="wordmark-dot" />
              <span>EXPLODED ARCHITECTURE / G82 M4</span>
            </div>
            <div className="hud-telemetry">
              <span className="hud-frames">
                FRM {String(scrollState.frameIndex + 1).padStart(3, "0")} /{" "}
                {String(totalFrames || 120).padStart(3, "0")}
              </span>
              <div className="hud-bar-track">
                <div
                  className="hud-bar-fill"
                  style={{
                    width: `${Math.round(scrollState.explosionProgress * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Interactive Part Hotspots: track moving parts, appear one by one, all visible 0.45–0.85, fade out 0.85–0.93 */}
          <div className="hotspot-layer">
            {HOTSPOTS.map((spot) => {
              const visible =
                scrollState.inExplosion &&
                globalProgress >= spot.appearAt &&
                globalProgress <= spot.fadeOutAt;
              const isOpen = visible && activeHotspot === spot.id;
              const isScrollActive = visible && sliderSpot.id === spot.id;
              const pos = interpolatePath(
                spot.path,
                scrollState.explosionProgress
              );

              return (
                <div
                  key={spot.id}
                  className={`hotspot-node ${visible ? "hotspot-visible" : ""} ${
                    isOpen ? "hotspot-open" : ""
                  } ${isScrollActive ? "hotspot-scroll-active" : ""}`}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  onMouseEnter={() => visible && setActiveHotspot(spot.id)}
                  onMouseLeave={() =>
                    setActiveHotspot((curr) => (curr === spot.id ? null : curr))
                  }
                >
                  <button
                    type="button"
                    className="hotspot-dot"
                    aria-label={`${spot.title} details`}
                    aria-expanded={isOpen}
                    onClick={() =>
                      setActiveHotspot((curr) =>
                        curr === spot.id ? null : spot.id
                      )
                    }
                  >
                    <span className="hotspot-pulse" />
                    <span className="hotspot-core" />
                  </button>

                  <div
                    className={`hotspot-popover ${
                      pos.y < 46 ? "popover-below" : "popover-above"
                    } ${pos.x > 60 ? "popover-left" : ""}`}
                    role="tooltip"
                  >
                    <div className="popover-meta">
                      <span>
                        {spot.index} / {spot.part}
                      </span>
                    </div>
                    <h4>{spot.title}</h4>
                    <div className="popover-spec">{spot.spec}</div>
                    <p>{spot.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Scroll-driven Side Info Slider (docked on the right edge, never center) */}
          <aside
            className={`side-slider ${showSideSlider ? "side-slider-visible" : ""}`}
            aria-label="Active component details"
          >
            <div className="side-slider-rail" aria-hidden="true">
              {HOTSPOTS.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  className={`rail-step ${
                    sliderSpot.id === spot.id ? "rail-step-active" : ""
                  }`}
                  onMouseEnter={() => setActiveHotspot(spot.id)}
                  onMouseLeave={() => setActiveHotspot(null)}
                  onClick={() =>
                    setActiveHotspot((curr) =>
                      curr === spot.id ? null : spot.id
                    )
                  }
                  aria-label={`Inspect ${spot.title}`}
                >
                  <span>{spot.index}</span>
                </button>
              ))}
            </div>

            <div className="side-slider-card" key={sliderSpot.id}>
              <div className="side-slider-meta">
                <span>
                  {sliderSpot.index} / {sliderSpot.part}
                </span>
                <span className="side-slider-live">AUTO · SCROLL</span>
              </div>
              <h4>{sliderSpot.title}</h4>
              <div className="side-slider-spec">{sliderSpot.spec}</div>
              <p>{sliderSpot.desc}</p>
            </div>
          </aside>

          <div className="hud-bottom">
            <span>
              HOVER DOTS TO INSPECT PARTS · SCROLL DOWN TO EXPLODE · SCROLL UP TO
              REASSEMBLE
            </span>
            {totalFrames > 0 && loadedCount < totalFrames && (
              <span className="hud-buffer">
                BUFFERING FRAMES {Math.round((loadedCount / totalFrames) * 100)}%
              </span>
            )}
          </div>
        </div>

        <div className="scroll-note hero-fade-up">
          <span>Scroll to explore</span>
          <span className="scroll-line" />
        </div>

        <div className="hero-index hero-fade-up">
          01<span>/</span>04
        </div>
      </section>

      {/* Section 3: Technical Architecture & Drive CTA */}
      <section className="details-section" id="details">
        <div className="details-inner">
          <div className="details-header">
            <p className="eyebrow eyebrow-light">
              <span className="eyebrow-line" /> Engineered from the inside out
            </p>
            <h2>
              Every layer
              <br />
              has a <em>reason.</em>
            </h2>
            <p className="details-lede">
              Built around a twin-turbocharged 3.0-liter inline-six, carbon-fiber
              structural bracing, and track-calibrated aerodynamics—stripped down
              so nothing stands between input and response.
            </p>
          </div>

          <div className="specs-grid">
            <div className="spec-card">
              <span className="spec-card-num">01 / OUTPUT</span>
              <strong>503 HP</strong>
              <p>
                S58 twin-turbo inline-6 delivering 479 lb-ft of torque across a
                razor-flat curve.
              </p>
            </div>
            <div className="spec-card">
              <span className="spec-card-num">02 / ACCELERATION</span>
              <strong>3.4 SEC</strong>
              <p>
                0–60 mph launch calibration with M Traction Control across 10
                selectable stages.
              </p>
            </div>
            <div className="spec-card">
              <span className="spec-card-num">03 / CHASSIS</span>
              <strong>50 : 50</strong>
              <p>
                Near-neutral axle load distribution reinforced by an aluminum
                front strut brace.
              </p>
            </div>
          </div>

          <div className="drive-banner" id="drive">
            <div>
              <span className="drive-kicker">PRIVATE TRACK SESSION</span>
              <h3>Experience the M4 on tarmac.</h3>
              <p>
                Reserve a closed-circuit telemetry session with an M factory
                instructor.
              </p>
            </div>
            <div className="drive-actions">
              {driveSubmitted ? (
                <div className="drive-confirmed">
                  SESSION REQUESTED — CONCIERGE WILL CONTACT YOU
                </div>
              ) : (
                <button
                  type="button"
                  className="drive-cta"
                  onClick={() => setDriveSubmitted(true)}
                >
                  Book a drive <ArrowUpRight size={16} />
                </button>
              )}
              <a href="#top" onClick={scrollToTop} className="back-top-btn">
                <ArrowUp size={14} /> Replay sequence
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Click-to-Reveal + Scroll-Synced Cloth Unveil */}
      <RevealSection />

      {/* Section 5: Editorial FAQ (Hover Row Invert + Floating Preview) */}
      <FaqSection />

      {showMotion && (
        <div
          className="motion-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Exploded view of the Kinetic M3"
        >
          <button
            className="modal-close"
            type="button"
            onClick={() => setShowMotion(false)}
            aria-label="Close exploded view"
          >
            <X size={20} />
          </button>
          <div className="motion-card">
            <div className="motion-kicker">KINETIC M3 / EXPLODED VIEW</div>
            <video
              src="/exploded-view.mp4"
              autoPlay
              muted
              loop
              playsInline
              poster="/car-video-ref.png"
            />
            <div className="motion-footer">
              <span>Every layer has a reason.</span>
              <span>01—04</span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
