import numpy as np, trimesh
from trimesh.visual.material import PBRMaterial
from trimesh.transformations import translation_matrix as T, rotation_matrix as R

def mat(name, color, metal, rough):
    c = [int(x * 255) for x in color] + [255]
    return PBRMaterial(name=name, baseColorFactor=c, metallicFactor=metal, roughnessFactor=rough)

def box(ext, pos, m, rnd=0.0):
    g = trimesh.creation.box(extents=ext)
    if rnd:
        g = g.bevel(rnd) if hasattr(g, "bevel") else g
    g.apply_translation(pos)
    g.visual = trimesh.visual.TextureVisuals(material=m)
    return g

def cyl(r, h, pos, m, axis="z", sections=96):
    g = trimesh.creation.cylinder(radius=r, height=h, sections=sections)
    if axis == "x":
        g.apply_transform(R(np.pi / 2, [0, 1, 0]))
    if axis == "y":
        g.apply_transform(R(np.pi / 2, [1, 0, 0]))
    g.apply_translation(pos)
    g.visual = trimesh.visual.TextureVisuals(material=m)
    return g

def merge(parts):
    m = trimesh.util.concatenate(parts)
    return m

def save(parts_by_name, path):
    scene = trimesh.Scene()
    for name, parts in parts_by_name.items():
        g = merge(parts) if isinstance(parts, list) else parts
        scene.add_geometry(g, node_name=name, geom_name=name)
    scene.export(path)
    tris = sum(len(g.faces) for g in scene.geometry.values())
    print(path, tris, "tris")

# ---------------- Battery (units: metres, Y-up) ----------------
def battery():
    case = mat("case", (0.02, 0.02, 0.025), 0.0, 0.55)
    lid = mat("lid", (0.05, 0.05, 0.055), 0.0, 0.5)
    lead = mat("terminal", (0.72, 0.72, 0.75), 1.0, 0.25)
    red = mat("cap_red", (0.75, 0.05, 0.04), 0.0, 0.5)
    label = mat("label", (0.9, 0.75, 0.05), 0.0, 0.6)
    W, H, D = 0.24, 0.175, 0.175
    parts = {}
    parts["case"] = [box([W, H, D], [0, H / 2, 0], case)]
    parts["lid"] = [box([W * 1.01, 0.02, D * 1.01], [0, H + 0.01, 0], lid)]
    for i in range(6):
        x = -W / 2 + 0.03 + i * (W - 0.06) / 5
        for z in (-0.04, 0.04):
            parts.setdefault("caps", []).append(cyl(0.011, 0.008, [x, H + 0.024, z], red, "y", 48))
    parts["label"] = [box([0.14, 0.06, 0.002], [0, 0.09, D / 2 + 0.001], label)]
    for s, x in (("pos", -0.085), ("neg", 0.085)):
        parts.setdefault("terminals", []).append(cyl(0.011, 0.03, [x, H + 0.035, D / 2 - 0.025], lead, "y", 64))
        parts["terminals"].append(cyl(0.015, 0.008, [x, H + 0.022, D / 2 - 0.025], lead, "y", 64))
    parts["handle"] = [box([0.12, 0.012, 0.012], [0, H + 0.045, 0], lid)]
    save(parts, "/home/claude/out/models/battery.glb")

# ---------------- Inline-6 engine ----------------
def engine():
    alu = mat("block", (0.55, 0.56, 0.58), 1.0, 0.45)
    head = mat("head", (0.1, 0.1, 0.11), 0.6, 0.4)
    cover = mat("cover", (0.02, 0.02, 0.03), 0.3, 0.35)
    accent = mat("accent", (0.05, 0.2, 0.7), 0.4, 0.3)
    steel = mat("steel", (0.75, 0.75, 0.78), 1.0, 0.25)
    turbo_m = mat("turbo", (0.35, 0.33, 0.32), 1.0, 0.4)
    copper = mat("manifold", (0.45, 0.25, 0.15), 1.0, 0.5)
    L = 0.72
    pitch = L / 6
    xs = [-L / 2 + pitch * (i + 0.5) for i in range(6)]
    P = {}
    P["block"] = [box([L, 0.26, 0.24], [0, 0.13, 0], alu)]
    P["oilpan"] = [box([L * 0.92, 0.08, 0.26], [0, -0.04, 0], head)]
    P["head"] = [box([L, 0.09, 0.22], [0, 0.305, 0], head)]
    P["valvecover"] = [box([L * 0.96, 0.06, 0.18], [0, 0.38, 0], cover)]
    P["accent_strip"] = [box([L * 0.9, 0.004, 0.025], [0, 0.411, 0], accent)]
    for x in xs:
        P.setdefault("coilpacks", []).append(cyl(0.018, 0.07, [x, 0.43, 0.04], cover, "y", 48))
        P["coilpacks"].append(cyl(0.018, 0.07, [x, 0.43, -0.04], cover, "y", 48))
        P.setdefault("pistons_visible", []).append(cyl(0.04, 0.02, [x, 0.27, 0.125], steel, "z", 64))
    # intake manifold (front)
    P["intake"] = [box([L * 0.85, 0.09, 0.07], [0, 0.34, 0.16], head)]
    for x in xs:
        P["intake"].append(cyl(0.025, 0.1, [x, 0.34, 0.135], head, "z", 48))
    # exhaust manifold (back) and runners
    P["manifold"] = [box([L * 0.9, 0.05, 0.05], [0, 0.22, -0.17], copper)]
    for x in xs:
        P["manifold"].append(cyl(0.02, 0.07, [x, 0.25, -0.145], copper, "z", 48))
    # twin turbos
    for i, xt in enumerate((-0.12, 0.12)):
        P.setdefault("turbos", []).append(cyl(0.065, 0.07, [xt, 0.22, -0.26], turbo_m, "z", 96))
        P["turbos"].append(cyl(0.05, 0.06, [xt, 0.22, -0.32], steel, "z", 96))
        P["turbos"].append(cyl(0.03, 0.14, [xt, 0.22, -0.21], steel, "z", 64))
    # crank pulley and belt
    P["pulley"] = [cyl(0.06, 0.03, [-L / 2 - 0.02, 0.1, 0], steel, "x", 96)]
    P["belt"] = [cyl(0.075, 0.02, [-L / 2 - 0.02, 0.1, 0], cover, "x", 96)]
    P["flywheel_housing"] = [cyl(0.15, 0.1, [L / 2 + 0.05, 0.13, 0], alu, "x", 96)]
    # bolts
    for x in xs:
        for z in (-0.1, 0.1):
            P.setdefault("bolts", []).append(cyl(0.008, 0.01, [x, 0.415, z], steel, "y", 24))
    save(P, "/home/claude/out/models/engine.glb")

# ---------------- Studio HDRI (Radiance .hdr, equirect) ----------------
def hdri(w=2048, h=1024):
    u = (np.arange(w) + 0.5) / w * 2 * np.pi - np.pi
    v = (np.arange(h) + 0.5) / h * np.pi
    U, V = np.meshgrid(u, v)
    dirs = np.stack([np.sin(V) * np.sin(U), np.cos(V), np.sin(V) * np.cos(U)], -1)
    base = 0.04 + 0.06 * np.clip(dirs[..., 1], 0, 1)
    img = np.stack([base, base, base * 1.05], -1)
    def softbox(d, c, size, power, col):
        d = np.array(d) / np.linalg.norm(d)
        dot = np.clip((dirs * d).sum(-1), -1, 1)
        ang = np.arccos(dot)
        m = np.clip(1 - (ang / size) ** 4, 0, 1)
        return (m[..., None] * power) * np.array(col)
    img += softbox([0, 1, 0.1], 0, 0.9, 6.0, [1, 1, 1])          # top strip
    img += softbox([1, 0.3, 0.6], 0, 0.5, 10.0, [1, 0.96, 0.9])   # key
    img += softbox([-1, 0.2, 0.4], 0, 0.45, 5.0, [0.9, 0.95, 1])  # fill
    img += softbox([0, 0.2, -1], 0, 0.5, 8.0, [1, 1, 1])          # rim
    img += softbox([0.2, -0.6, 0.8], 0, 0.7, 0.8, [1, 1, 1])      # floor bounce
    m = img.max(-1)
    e = np.where(m > 1e-32, np.ceil(np.log2(np.maximum(m, 1e-32))), 0)
    scale = np.where(m > 1e-32, 256.0 / (2.0 ** e), 0)
    rgbe = np.zeros((h, w, 4), np.uint8)
    rgbe[..., :3] = np.clip(img * scale[..., None], 0, 255).astype(np.uint8)
    rgbe[..., 3] = np.clip(e + 128, 0, 255).astype(np.uint8)
    with open("/home/claude/out/hdri/studio.hdr", "wb") as f:
        f.write(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n")
        f.write(f"-Y {h} +X {w}\n".encode())
        f.write(rgbe.tobytes())
    print("hdr ok")

battery(); engine(); hdri()
