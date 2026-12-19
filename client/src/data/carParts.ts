export interface PaintOption {
  id: string;
  name: string;
  hex: string;
  metalness: number;
  roughness: number;
}

export const PAINT_OPTIONS: PaintOption[] = [
  {
    id: "isle-of-man",
    name: "Isle of Man Green",
    hex: "#0d6b4b",
    metalness: 0.72,
    roughness: 0.22,
  },
  {
    id: "acid-lime",
    name: "Kinetic Lime",
    hex: "#c4f035",
    metalness: 0.58,
    roughness: 0.26,
  },
  {
    id: "frozen-black",
    name: "Frozen Black Matte",
    hex: "#1b1d1b",
    metalness: 0.4,
    roughness: 0.58,
  },
  {
    id: "toronto-red",
    name: "Toronto Red",
    hex: "#b81d24",
    metalness: 0.72,
    roughness: 0.22,
  },
  {
    id: "alpine-white",
    name: "Alpine Paper",
    hex: "#ecebe3",
    metalness: 0.35,
    roughness: 0.24,
  },
  {
    id: "portimao-blue",
    name: "Portimao Blue",
    hex: "#16489a",
    metalness: 0.76,
    roughness: 0.2,
  },
];

export interface CarPartSpec {
  id: string;
  index: string;
  category: string;
  name: string;
  glbUrl: string;
  headlineStat: string;
  description: string;
  specs: { label: string; value: string }[];
  /** Normalized anchor on the front/3-quarter car for quick-select pins */
  hotspot?: { x: number; y: number };
  /** Substrings matched against Three.js mesh/node names on raycast click */
  meshKeywords: string[];
  /** Optional initial camera distance multiplier */
  cameraScale?: number;
}

export const CAR_PARTS: CarPartSpec[] = [
  {
    id: "headlight",
    index: "01",
    category: "OPTICS",
    name: "M Shadowline Laser Headlight",
    glbUrl: "/3d/models/parts/headlight_L.glb",
    headlineStat: "600M LASER REACH",
    description:
      "Iconic twin-L daytime running light signatures housed inside darkened Shadowline housings with adaptive cornering optics.",
    specs: [
      { label: "Technology", value: "Adaptive LED + Laserlight" },
      { label: "DRL Signature", value: "Yellow / White Motorsport" },
      { label: "Housing", value: "Shadowline Polycarbonate" },
    ],
    hotspot: { x: 35, y: 54 },
    meshKeywords: ["headlight", "lamp_front", "light_front", "drl"],
    cameraScale: 1.5,
  },
  {
    id: "grille",
    index: "02",
    category: "AIRFLOW",
    name: "Vertical M Kidney Grille",
    glbUrl: "/3d/models/parts/kidney_grille_L.glb",
    headlineStat: "HIGH-FLOW INTAKE",
    description:
      "Frameless horizontal-slat kidney grille engineered to feed maximum cooling air to the twin-turbo S58 radiator stack.",
    specs: [
      { label: "Geometry", value: "Frameless Horizontal Slats" },
      { label: "Finish", value: "High-Gloss Shadowline" },
      { label: "Sensors", value: "Integrated PDC & Radar" },
    ],
    hotspot: { x: 48, y: 58 },
    meshKeywords: ["grille", "kidney"],
    cameraScale: 1.6,
  },
  {
    id: "wheel",
    index: "03",
    category: "WHEEL & TIRE",
    name: "826M Forged Wheel & Tire",
    glbUrl: "/3d/models/parts/wheel.glb",
    headlineStat: "19\" FRONT / 20\" REAR",
    description:
      "Lightweight forged Y-spoke alloy wrapped in Michelin Pilot Sport 4S rubber for maximum lateral grip under track load.",
    specs: [
      { label: "Construction", value: "Forged Aluminum Alloy" },
      { label: "Tire", value: "275/35 ZR19 (Front)" },
      { label: "Offset", value: "Staggered Track Spec" },
    ],
    hotspot: { x: 30, y: 69 },
    meshKeywords: ["wheel", "tire", "rim"],
    cameraScale: 1.5,
  },
  {
    id: "brake",
    index: "04",
    category: "STOPPING POWER",
    name: "M Carbon-Ceramic Brake",
    glbUrl: "/3d/models/parts/brake_front.glb",
    headlineStat: "400MM · 6-PISTON",
    description:
      "Cross-drilled carbon-ceramic rotor paired with a 6-piston fixed caliper—delivering fade-free deceleration past 1,000°C.",
    specs: [
      { label: "Rotor Diameter", value: "400 mm Front / 380 mm Rear" },
      { label: "Caliper", value: "6-Piston Fixed Monobloc" },
      { label: "Weight Saving", value: "-31 lbs Unsprung Mass" },
    ],
    hotspot: { x: 69, y: 69 },
    meshKeywords: ["brake", "caliper", "rotor", "disc"],
    cameraScale: 1.6,
  },
  {
    id: "door",
    index: "05",
    category: "BODYWORK",
    name: "Sculpted Aluminum Aero Door",
    glbUrl: "/3d/models/parts/door_L.glb",
    headlineStat: "ALUMINUM SKIN",
    description:
      "Lightweight stamped aluminum door shell contoured to channel turbulent wheel-well air cleanly along the side skirt.",
    specs: [
      { label: "Material", value: "High-Strength Aluminum" },
      { label: "Glass", value: "Frameless Acoustic Coupe" },
      { label: "Integration", value: "Flush Aero Handle" },
    ],
    hotspot: { x: 73, y: 54 },
    meshKeywords: ["door"],
    cameraScale: 1.4,
  },
  {
    id: "mirror",
    index: "06",
    category: "AERODYNAMICS",
    name: "M Twin-Stalk Aero Mirror",
    glbUrl: "/3d/models/parts/mirror_L.glb",
    headlineStat: "CFD WIND-TUNNEL",
    description:
      "Signature twin-stalk M mirror cap sculpted in the wind tunnel to reduce drag and guide airflow over the rear haunches.",
    specs: [
      { label: "Design", value: "M Twin-Stalk Winglet" },
      { label: "Cap", value: "CFRP Carbon Weave" },
      { label: "Optics", value: "Auto-Dimming + Blind Spot" },
    ],
    hotspot: { x: 64, y: 41 },
    meshKeywords: ["mirror"],
    cameraScale: 1.6,
  },
  {
    id: "hood_vents",
    index: "07",
    category: "THERMAL AERO",
    name: "M Powerdome Hood Vents",
    glbUrl: "/3d/models/parts/hood_vents.glb",
    headlineStat: "HEAT EXTRACTION",
    description:
      "Recessed dual hood louvers that evacuate under-hood thermal pressure while reinforcing the aggressive M4 powerdome.",
    specs: [
      { label: "Function", value: "Low-Pressure Extraction" },
      { label: "Finish", value: "Exposed Carbon / Satin" },
      { label: "Placement", value: "Twin-Scroll Plenum Zone" },
    ],
    hotspot: { x: 48, y: 45 },
    meshKeywords: ["hood", "vent", "bonnet"],
    cameraScale: 1.5,
  },
  {
    id: "taillamp",
    index: "08",
    category: "REAR OPTICS",
    name: "M Laserlight Tail Lamp",
    glbUrl: "/3d/models/parts/tail_lamp_L.glb",
    headlineStat: "3D L-BLADE OLED",
    description:
      "Sculpted 3D L-shaped rear light blades featuring intricate laser-lit filaments for unmistakable presence at night.",
    specs: [
      { label: "Elements", value: "3D Sculpted Light Blades" },
      { label: "Response", value: "Instant-On LED Matrix" },
      { label: "Housing", value: "Smoked Tinted Lens" },
    ],
    meshKeywords: ["tail", "rear_lamp"],
    cameraScale: 1.5,
  },
  {
    id: "diffuser",
    index: "09",
    category: "DOWNFORCE",
    name: "M Carbon Rear Diffuser",
    glbUrl: "/3d/models/parts/rear_diffuser.glb",
    headlineStat: "VENTURI TUNNEL",
    description:
      "Quad-channel carbon-fiber rear diffuser that accelerates underbody air to generate rear-axle downforce at high speed.",
    specs: [
      { label: "Material", value: "Autoclave CFRP Carbon" },
      { label: "Channels", value: "4-Fin Venturi Array" },
      { label: "Exhaust Cutout", value: "100mm Quad Titanium" },
    ],
    meshKeywords: ["diffuser", "bumper_rear", "skirt"],
    cameraScale: 1.4,
  },
];
