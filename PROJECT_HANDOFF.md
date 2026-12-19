# KINETIC / M3 — AI Handoff & Design/Engineering Specification

This document describes the complete architecture, visual design system, scroll choreography, video-scrubbing engine, and deployment setup for the **Kinetic M3 / G82 M4** interactive showcase so another AI or developer can immediately understand, extend, or debug every part of the site.

---

## 1. Tech Stack & Dependencies

- **Framework**: React 19 + TypeScript + Vite 7 (`client/` root configured in `vite.config.ts`)
- **Routing**: `wouter` (`client/src/App.tsx`)
- **Scroll & Animation**: `gsap` (`^3.15.1`) + `gsap/ScrollTrigger` (plus `framer-motion` and `lucide-react` available)
- **Styling**: Tailwind CSS v4 + custom architectural CSS in `client/src/index.css`
- **Package Manager**: `pnpm` (`package.json` includes `gsap: ^3.15.1`)

---

## 2. Design System & Typography

### Color Palette (`:root` in `client/src/index.css`)
- **Primary Accent (Electric Lime)**: `--lime: #D3FF45`
- **Light Surface (Warm Paper)**: `--paper: #F2F1E9`
- **Dark Surface / Ink (Carbon Black)**: `--ink: #10110F` (`--ink-soft: #20221d`)
- **Hairline Grid / Borders**: `--line: rgba(16, 17, 15, .18)`

### Typography (`client/index.html` + `client/src/index.css`)
- **Headings (`--display`)**: `"PP Neue Montreal", "Neue Montreal", "Helvetica Neue", Arial, sans-serif` (loaded via `https://fonts.cdnfonts.com/css/pp-neue-montreal`)
  - Display `h1`: `clamp(68px, 9.4vw, 148px)`, `line-height: 0.78`, `letter-spacing: -0.075em`, uppercase, bold. Emphasized `em` uses `--lime` fill with `1px var(--ink)` stroke and `5px 5px 0 var(--ink)` hard offset shadow.
- **Body / Paragraphs (`--body`)**: `"Aeonik", "Helvetica Neue", Arial, sans-serif` (loaded via `https://fonts.cdnfonts.com/css/aeonik`)
- **Editorial Tone**: Swiss-grid minimalism, hairline dividers, uppercase micro-labels (`letter-spacing: 0.12em–0.16em`), high-contrast `#F2F1E9` ↔ `#10110F` section alternation, and `#D3FF45` telemetry/active indicators.

---

## 3. File Map & Assets

### Key Source Files
- `client/index.html` — Page metadata (`theme-color: #F2F1E9`), `PP Neue Montreal` & `Aeonik` font links.
- `client/src/index.css` — All design tokens, hero layout, exploded-view canvas/HUD, hotspot dots & popovers, left-docked side slider, engineering details, reveal section, and FAQ styles.
- `client/src/hooks/useVideoFrames.ts` — Custom React hook that pre-extracts MP4 frames into offscreen `<canvas>` elements for 60fps bidirectional scroll scrubbing.
- `client/src/pages/Home.tsx` — Main page: Hero + Pinned Exploded-View Scroll Stage + Left Side Slider + Moving Hotspots + Engineering Details (`#details`) + Book a Drive (`#drive`) + `<RevealSection />` + `<FaqSection />` + motion modal.
- `client/src/components/RevealSection.tsx` — Section 4 (`#unveil`): Click-to-reveal + scroll-synced silk-cover video section.
- `client/src/components/FaqSection.tsx` — Section 5 (`#faq`): 5-row editorial FAQ with `#10110F` row inversion, floating hover preview card, and smooth CSS-grid accordion.

### Public Assets (`client/public/`)
- `car-cutout.png` — Transparent PNG cutout of the Isle of Man Green BMW M4 (used in the Hero and FAQ hover previews).
- `car-video-ref.png` — 16:9 poster/reference frame used before canvas frames finish decoding and in FAQ hover previews.
- `exploded-view.mp4` — Main exploded-view animation video (~4.5 MB).
- `reveal-car.mp4` — Cloth-cover unveil animation video (~1.7 MB).

---

## 4. Core Engine: Frame Extraction (`client/src/hooks/useVideoFrames.ts`)

Browsers lag when scrubbing `<video>.currentTime` directly on scroll due to keyframe decoding. `useVideoFrames(videoSrc, targetFps, maxFrames)` solves this:
1. Fetches the MP4 as a `Blob` and creates a local `URL.createObjectURL(blob)` so all seeks happen in memory with zero network range-request latency.
2. Attaches to an offscreen `<video>` (`muted`, `playsInline`, `preload="auto"`) and waits for the `canplay` event (`readyState >= 3`) so pixel data is guaranteed decoded.
3. Steps sequentially from `0` to `duration - 0.01`, waiting for `seeked` + `requestAnimationFrame`, and draws each frame onto an offscreen `HTMLCanvasElement` stored in `framesRef.current`.
4. Exposes `framesRef`, `totalFramesRef`, `dimensionsRef`, `durationRef`, `totalFrames`, `loadedCount`, and `isReady`.
   - **Important pattern**: `Home.tsx` and `RevealSection.tsx` read `framesRef`, `totalFramesRef`, and `dimensionsRef` via refs inside GSAP `ScrollTrigger` callbacks so `ScrollTrigger` is **never** torn down or recreated as frames stream in.

---

## 5. Page Sections & Scroll Choreography (Top to Bottom)

### Section 1 & 2: Hero → Pinned Exploded View (`client/src/pages/Home.tsx`)
- **ScrollTrigger Setup**:
  - `trigger: heroPinRef.current` (`.hero.scroll-stage-viewport`)
  - `start: "top top"`, `end: "+=7200"`, `pin: true`, `scrub: 0.75`, `anticipatePin: 1`, `refreshPriority: 10`
  - Master timeline has a `tl.to({}, { duration: 1 }, 0)` anchor so timeline timestamps (`0.00–1.00`) map 1:1 with `ScrollTrigger` `self.progress`.
  - **CSS Gotcha**: `.site-shell` uses `overflow-x: clip` (never `overflow: hidden`), and `html` omits `scroll-behavior: smooth` so GSAP pinning and scrub calculations stay exact.
- **Timeline Phases**:
  1. **`0.00 → 0.16`**: `.hero-fade-up` (eyebrow, `BUILT TO MOVE YOU.`, lede, CTA button, stamps, scroll note, index), `.topbar`, and `.car-frame` wireframes fade up and out (`y: -64, opacity: 0`).
  2. **`0.00 → 0.18`**: `.car-stage` (using `/car-cutout.png` only—no backgrounded `/car-source.png`) glides smoothly to dead-center (`right: "50%", xPercent: 50, bottom: "50%", yPercent: 50, scale: 1.06, ease: "sine.inOut"`).
  3. **`0.17 → 0.29`**: Slow cross-dissolve from `#F2F1E9` paper to `#10110F` dark backdrop (`backgroundColor: "#10110F"`), fading `.exploded-canvas-wrap` in (`0.18 → 0.29`) and `.car-stage` out (`0.19 → 0.29`).
  4. **`0.24 → 0.87`**: `explosionProgress` (`0 → 1`) scrubs `120` extracted frames (`24 fps`) of `/exploded-view.mp4` forward on scroll down and backward on scroll up. When `expProgress >= 0.98`, it snaps to frame `0` (closed car) so fast scrolling never leaves the car half-open before unpinning.
- **Moving Hotspots & Left-Side Slider**:
  - 5 `HOTSPOTS` (`01 Engine`, `02 Headlight`, `03 Tyre / Wheel`, `04 Bucket Seat`, `05 Green Door`) use `interpolatePath(spot.path, scrollState.explosionProgress)` to track the moving car parts across keyframes `(t, x%, y%)`.
  - Dots fade in sequentially (`0.25 → 0.45`), stay **all visible together** at peak explosion (`0.45 → 0.85`), and fade out (`0.85 → 0.93`).
  - Hovering/clicking any dot opens its `.hotspot-popover`.
  - **Left-Docked Side Slider (`.side-slider`)**: Docked at `left: 32px; top: 50%` so it never blocks the car. Automatically advances through parts `01–05` as the user scrolls, highlights the matching dot (`.hotspot-scroll-active`), and supports hovering/clicking the `01–05` rail steps.

### Section 3: Engineering Details & Drive CTA (`#details` / `#drive` in `Home.tsx`)
- High-contrast `#10110F` section with `#F2F1E9` type and `#D3FF45` accents.
- 3-column spec grid (`503 HP`, `3.4 SEC`, `50 : 50`) + `#F2F1E9` **Book a drive** banner with interactive confirmation state and a **Replay sequence** button.

### Section 4: Click-to-Reveal + Scroll Unveil (`client/src/components/RevealSection.tsx`)
- Full-bleed `100vh` `#10110F` section with bold top-left Neue Montreal heading (`02 / THE UNVEIL` — `UNMASKED. PURE PRESENCE.`) positioned clear of the car.
- Uses `useVideoFrames("/reveal-car.mp4", 24, 120)` and `REVEAL_HANDOFF = 0.54`.
- **Two-stage interaction**:
  1. `phase === "idle"`: Displays frame `0` (silk-covered car) with a `#D3FF45` `Click the car to unveil` trigger. Clicking anywhere on the section auto-plays `0 → 0.54` over `2.4s` (`power2.inOut`).
  2. `phase === "scroll"`: Hands control to `ScrollTrigger` (`end: "+=2600"`, `pin: true`, `scrub: 0.65`, `refreshPriority: 1`) so scrolling scrubs the remaining `0.54 → 1.00` forward and backward.
- **Important GSAP Ordering Rule**: `Home.tsx` uses `refreshPriority: 10` and `RevealSection.tsx` uses `refreshPriority: 1`, with `ScrollTrigger.refresh()` called after `Home`'s setup. Because React runs child `useEffect`s before parent `useEffect`s, this priority guarantees `RevealSection` calculates its start offset *after* `Home`'s `7200px` pin-spacer.

### Section 5: Editorial FAQ (`client/src/components/FaqSection.tsx`)
- Styled after the Spyker reference layout: `#F2F1E9` background, `1px` horizontal dividers, 5 performance/engineering FAQs (`speed`, `engine`, `weight`, `brakes`, `chassis`).
- Hovering a row inverts it to `#10110F` with `#D3FF45` metadata and reveals a floating `.faq-hover-preview` image card on the right; clicking toggles the CSS-grid accordion answer.

---

## 6. Deployment & Build Configuration

- **`vercel.json`**:
  - `installCommand`: `pnpm install --no-frozen-lockfile`
  - `buildCommand`: `pnpm run build:static` (`vite build`)
  - `outputDirectory`: `dist/public`
  - SPA rewrite `/(.*) -> /index.html`
- **`netlify.toml`**:
  - `command`: `pnpm run build:static`
  - `publish`: `dist/public`
  - SPA redirect `/* -> /index.html` (`200`)
- **Local Dev**: `node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port 3000`
