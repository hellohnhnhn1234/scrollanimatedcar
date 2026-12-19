import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  ArrowUp,
  Menu,
  MousePointerClick,
  Palette,
  Rotate3d,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  CAR_PARTS,
  PAINT_OPTIONS,
  type CarPartSpec,
  type PaintOption,
} from "@/data/carParts";
import { CarShowroom3D } from "@/components/CarShowroom3D";
import { PartInspectorModal } from "@/components/PartInspectorModal";
import { SubsystemStage3D } from "@/components/SubsystemStage3D";
import { FaqSection } from "@/components/FaqSection";

gsap.registerPlugin(ScrollTrigger);

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedPaint, setSelectedPaint] = useState<PaintOption>(
    PAINT_OPTIONS[0]
  );
  const [inspectedPart, setInspectedPart] = useState<CarPartSpec | null>(null);
  const [driveSubmitted, setDriveSubmitted] = useState(false);
  const [heroScrollProgress, setHeroScrollProgress] = useState(0);
  const [zoomMode, setZoomMode] = useState(false);
  const [isZoomedIn, setIsZoomedIn] = useState(false);

  const heroPinRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const stage = heroPinRef.current;
    if (!stage) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: "top top",
          end: "+=2200",
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          refreshPriority: 10,
          onUpdate: (self) => {
            // Map 0 -> 0.72 of pinned scroll into full car slide & front-facing rotation
            const p = Math.min(1, self.progress / 0.72);
            setHeroScrollProgress(p);
          },
        },
      });

      tl.to({}, { duration: 1 }, 0);

      // Phase 1 (0.00 -> 0.42): Hero copy, stamps, and scroll note fade up & away
      tl.to(
        ".hero-fade-up",
        {
          y: -54,
          opacity: 0,
          stagger: 0.03,
          duration: 0.36,
          ease: "power2.inOut",
        },
        0
      );

      // Phase 2 (0.48 -> 0.78): Showroom heading, paint customizer, & part dock reveal
      tl.fromTo(
        ".showroom-ui",
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.28, ease: "power2.out" },
        0.48
      );
    }, stage);

    ScrollTrigger.refresh();

    return () => ctx.revert();
  }, []);

  const inShowroom = heroScrollProgress >= 0.78;

  const scrollToSection = (id: string, topOverride?: number) => {
    setMenuOpen(false);
    if (typeof topOverride === "number") {
      window.scrollTo({ top: topOverride, behavior: "smooth" });
      return;
    }
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="site-shell">
      {/* SECTION 1 (Hero) -> SECTION 2 (Front-Facing 3D Showroom + Customizer + Clickable Parts) */}
      <section className="hero showroom-stage" id="top" ref={heroPinRef}>
        <div className="hero-grid" aria-hidden="true" />

        <header className="topbar">
          <a
            className="wordmark"
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("top", 0);
            }}
            aria-label="Kinetic M4 home"
          >
            <span className="wordmark-dot" /> KINETIC
            <span className="wordmark-suffix">/M4</span>
          </a>
          <nav
            className={menuOpen ? "nav-links nav-links-open" : "nav-links"}
            aria-label="Primary navigation"
          >
            <a
              href="#showroom"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("showroom", 1600);
              }}
            >
              3D Showroom
            </a>
            <a
              href="#engine"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("engine");
              }}
            >
              Engine
            </a>
            <a
              href="#battery"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("battery");
              }}
            >
              Battery
            </a>
            <a
              href="#interior"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("interior");
              }}
            >
              Interior
            </a>
            <a
              href="#drive"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("drive");
              }}
            >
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

        {/* Section 1 Copy */}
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
            onClick={() => scrollToSection("showroom", 1650)}
          >
            <span className="play-circle">
              <Rotate3d size={14} />
            </span>
            Examine 3D chassis
          </button>
        </div>

        <div className="hero-stamp hero-fade-up" aria-hidden="true">
          <span>EST. 2026</span>
          <span>PRECISION / EMOTION</span>
        </div>

        {/* Live Three.js 3D BMW M4 (Tilted Hero -> Front-Facing Orbit Showroom) */}
        <CarShowroom3D
          scrollProgress={heroScrollProgress}
          paint={selectedPaint}
          interactive={inShowroom}
          zoomMode={zoomMode}
          isZoomedIn={isZoomedIn}
          onToggleZoomIn={() => setIsZoomedIn((z) => !z)}
          onSelectPart={(part) => setInspectedPart(part)}
        />

        {/* Section 2 Showroom UI: Heading facing front + Paint Customizer + Clickable Parts */}
        <div
          className={`showroom-ui ${inShowroom ? "showroom-ui-active" : ""}`}
          id="showroom"
          aria-hidden={!inShowroom}
        >
          <div className="showroom-header">
            <p className="eyebrow">
              <span className="eyebrow-line" /> 02 / 3D SHOWROOM &amp; CUSTOMIZER
            </p>
            <h2>
              Sculpted in <em>360°.</em>
            </h2>
            <p className="showroom-lede">
              Drag to rotate and inspect the G82 chassis from any angle, switch
              factory finishes live, or click any component—headlights, doors,
              wheels, brakes, or grille—to isolate it in 3D.
            </p>
          </div>

          {/* Paint Customizer & Click-to-Zoom Dock (Left) */}
          <div className="customizer-dock">
            <div className="dock-label">
              <Palette size={13} />
              <span>EXTERIOR FINISH · {selectedPaint.name}</span>
            </div>
            <div className="paint-swatches">
              {PAINT_OPTIONS.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  className={`paint-swatch ${
                    selectedPaint.id === swatch.id ? "paint-swatch-active" : ""
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                  title={swatch.name}
                  aria-label={`Select ${swatch.name} paint`}
                  onClick={() => setSelectedPaint(swatch)}
                />
              ))}
            </div>
            <button
              type="button"
              className={`zoom-mode-btn ${zoomMode ? "zoom-mode-active" : ""}`}
              onClick={() => {
                if (zoomMode && isZoomedIn) setIsZoomedIn(false);
                setZoomMode((z) => !z);
              }}
            >
              {isZoomedIn ? <ZoomOut size={13} /> : <ZoomIn size={13} />}
              <span>
                {zoomMode
                  ? isZoomedIn
                    ? "Zoom Active (Click Car to Zoom Out)"
                    : "Zoom Active (Click Car to Zoom In)"
                  : "Enable Click-to-Zoom"}
              </span>
            </button>
          </div>

          {/* Clickable Parts Dock (Bottom) */}
          <div className="parts-dock">
            <div className="dock-hint">
              <MousePointerClick size={13} />
              <span>CLICK ON CAR OR SELECT A PART TO INSPECT IN 3D</span>
            </div>
            <div className="parts-pill-row">
              {CAR_PARTS.map((part) => (
                <button
                  key={part.id}
                  type="button"
                  className="part-pill"
                  onClick={() => setInspectedPart(part)}
                >
                  <span className="part-pill-num">{part.index}</span>
                  <span>{part.name}</span>
                  <ArrowUpRight size={12} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="scroll-note hero-fade-up">
          <span>Scroll to explore</span>
          <span className="scroll-line" />
        </div>

        <div className="hero-index hero-fade-up">
          01<span>/</span>06
        </div>
      </section>

      {/* SECTION 3: Car Explodes & Dissolves -> S58 Engine Pops Out From Below */}
      <SubsystemStage3D
        id="engine"
        index="03"
        eyebrow="POWERTRAIN EXTRACTION"
        title="S58 Twin-Turbo"
        accentWord="Inline-Six."
        description="As the outer shell explodes away, the 3.0-liter closed-deck S58 inline-six rises from the subframe. Built with a forged crankshaft, 3D-printed cylinder head cores, and twin mono-scroll turbochargers."
        glbUrl="/3d-f82/engine.glb"
        mode="engine-explode"
        theme="dark"
        refreshPriority={5}
        specs={[
          { label: "Peak Output", value: "503 HP" },
          { label: "Peak Torque", value: "479 LB-FT" },
          { label: "Redline", value: "7,200 RPM" },
        ]}
      />

      {/* SECTION 4: Dedicated Battery Architecture Showcase */}
      <SubsystemStage3D
        id="battery"
        index="04"
        eyebrow="ENERGY STORAGE"
        title="M Lightweight"
        accentWord="Lithium-Ion."
        description="Mounted low in the rear luggage floor for 50:50 axle balance, the M Lithium-Ion battery cuts 22 lbs over conventional AGM cells while stabilizing high-amperage track telemetry and active chassis electronics."
        glbUrl="/3d/models/battery.glb"
        mode="battery"
        theme="light"
        refreshPriority={4}
        specs={[
          { label: "Chemistry", value: "LiFePO4 12V" },
          { label: "Weight Saving", value: "-22 LBS" },
          { label: "Placement", value: "Rear Axle Low" },
        ]}
      />

      {/* SECTION 5: Inaccessible Interior Cockpit Showcase */}
      <SubsystemStage3D
        id="interior"
        index="05"
        eyebrow="CABIN ARCHITECTURE"
        title="Driver-First"
        accentWord="Cockpit."
        description="Step past the exterior bodywork into the cabin: M Carbon bucket seats, sculpted steering wheel with M1/M2 presets, curved telemetry cluster, and driver-angled center console."
        glbUrl="/3d/models/interior.glb"
        mode="interior"
        theme="dark"
        refreshPriority={3}
        specs={[
          { label: "Seating", value: "CFRP Carbon Bucket" },
          { label: "Weight Saved", value: "-21 LBS / Pair" },
          { label: "Drive Modes", value: "M1 / M2 Tactile" },
        ]}
      />

      {/* SECTION 6: Editorial FAQ */}
      <FaqSection />

      {/* Private Track Session CTA & Attribution Footer */}
      <section className="details-section" id="drive">
        <div className="details-inner">
          <div className="drive-banner">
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
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("top", 0);
                }}
                className="back-top-btn"
              >
                <ArrowUp size={14} /> Back to top
              </a>
            </div>
          </div>

          <footer className="credits-footer">
            <span>KINETIC / M4 — G82 ARCHITECTURE SHOWCASE</span>
            <span>
              3D BASE MODEL: BMW M4 G82 BY ROSEMARIN (SKETCHFAB, CC-BY) · BMW &amp; M4 ARE TRADEMARKS OF BMW AG
            </span>
          </footer>
        </div>
      </section>

      {/* Isolated 3D Individual Part Inspector Modal */}
      <PartInspectorModal
        part={inspectedPart}
        onSelectPart={(part) => setInspectedPart(part)}
        onClose={() => setInspectedPart(null)}
      />
    </main>
  );
}
