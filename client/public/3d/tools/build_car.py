import numpy as np, trimesh, json, struct, sys
from scipy.interpolate import PchipInterpolator as P
from trimesh.visual.material import PBRMaterial
from trimesh.transformations import rotation_matrix as R, translation_matrix as T

# ---------- coordinate convention while building: X forward, Y lateral, Z up. Converted at export. ----------
def mat(name, rgb, metal=0.0, rough=0.5, alpha=255, emissive=None, mode="OPAQUE"):
    m = PBRMaterial(name=name, baseColorFactor=[*[int(c * 255) for c in rgb], alpha],
                    metallicFactor=metal, roughnessFactor=rough, alphaMode=mode)
    if emissive is not None:
        m.emissiveFactor = list(emissive)
    return m

M = dict(
    paint=mat("Emerald paint", (0.0, 0.40, 0.27), 0.9, 0.28),
    glass=mat("Tinted glass", (0.03, 0.06, 0.07), 0.0, 0.04, 110, mode="BLEND"),
    black=mat("Gloss black", (0.02, 0.02, 0.025), 0.2, 0.22),
    trim=mat("Metal trim", (0.78, 0.8, 0.82), 1.0, 0.22),
    tire=mat("Tire rubber", (0.025, 0.025, 0.028), 0.0, 0.85),
    rim=mat("Bronze alloy", (0.58, 0.42, 0.27), 1.0, 0.28),
    caliper=mat("Brake caliper", (0.75, 0.1, 0.08), 0.2, 0.35),
    disc=mat("Brake disc", (0.45, 0.46, 0.48), 1.0, 0.4),
    led=mat("LED lighting", (0.9, 0.97, 1.0), 0.0, 0.1, emissive=(0.9, 0.97, 1.0)),
    tail=mat("Tail lamps", (0.6, 0.02, 0.03), 0.0, 0.15, emissive=(0.8, 0.02, 0.03)),
    seam=mat("Panel gap", (0.01, 0.01, 0.012), 0.0, 0.9),
    underbody=mat("Underbody", (0.03, 0.03, 0.035), 0.0, 0.8),
)

def setmat(mesh, m):
    mesh.visual = trimesh.visual.TextureVisuals(material=m)
    return mesh

def bool_(op, a, b):
    f = {"d": trimesh.boolean.difference, "i": trimesh.boolean.intersection, "u": trimesh.boolean.union}[op]
    return f([a, b], engine="manifold")

# ---------- lofting ----------
N = 112
TH = np.linspace(0, 2 * np.pi, N, endpoint=False)
def sp(v, n):
    return np.sign(v) * np.abs(v) ** (2.0 / n)

def ring_body(x, zb, zt, w, nt=2.9, nb=8.0, d=0.0):
    c, s = np.cos(TH), np.sin(TH)
    n = np.where(s >= 0, nt, nb)
    y = (w + d) * np.sign(c) * np.abs(c) ** (2 / n)
    zm = (zb + zt) / 2; h = (zt - zb) / 2 + d
    z = zm + h * np.sign(s) * np.abs(s) ** (2 / n)
    return np.stack([np.full(N, x), y, z], 1)

def ring_cabin(x, zb, zt, w, tum=0.32, d=0.0, nt=2.6):
    c, s = np.cos(TH), np.sin(TH)
    n = np.where(s >= 0, nt, 6.0)
    zm = (zb + zt) / 2; h = (zt - zb) / 2 + d
    z = zm + h * np.sign(s) * np.abs(s) ** (2 / n)
    f = np.clip((z - zb) / max(zt - zb, 1e-6), 0, 1)
    y = (w + d) * np.sign(c) * np.abs(c) ** (2 / n) * (1 - tum * f ** 1.3)
    return np.stack([np.full(N, x), y, z], 1)

def loft(rings):
    rings = np.array(rings)
    S = len(rings)
    V = rings.reshape(-1, 3)
    cf = []
    for i in range(S - 1):
        for k in range(N):
            a = i * N + k; b = i * N + (k + 1) % N
            c_ = (i + 1) * N + k; d_ = (i + 1) * N + (k + 1) % N
            cf += [[a, b, d_], [a, d_, c_]]
    c0 = len(V); c1 = c0 + 1
    V = np.vstack([V, rings[0].mean(0), rings[-1].mean(0)])
    for k in range(N):
        cf.append([c0, (k + 1) % N, k])
        cf.append([c1, (S - 1) * N + k, (S - 1) * N + (k + 1) % N])
    m = trimesh.Trimesh(V, np.array(cf), process=True)
    m.fix_normals()
    return m

# ---------- body profiles ----------
XS = np.linspace(-2.39, 2.39, 150)
def sm(keys):
    k = np.array(keys); return P(k[:, 0], k[:, 1])
# half width
W = sm([(-2.39, 0.60), (-2.30, 0.80), (-2.10, 0.915), (-1.7, 0.945), (-1.3, 0.95), (-0.6, 0.92), (0.2, 0.925), (1.2, 0.935), (1.9, 0.93), (2.2, 0.90), (2.33, 0.82), (2.39, 0.66)])
# top line (hood / shoulder / deck)
ZT = sm([(-2.39, 0.66), (-2.33, 0.80), (-2.15, 0.93), (-1.7, 0.985), (-1.4, 0.99), (-0.4, 0.985), (0.6, 0.975), (1.3, 0.965), (1.9, 0.93), (2.2, 0.88), (2.33, 0.80), (2.39, 0.68)])
# floor line
ZB = sm([(-2.39, 0.36), (-2.2, 0.27), (-2.0, 0.19), (-1.0, 0.16), (1.0, 0.16), (2.0, 0.17), (2.25, 0.20), (2.39, 0.30)])

def body(d=0.0):
    rings = [ring_body(x, ZB(x), ZT(x), W(x), d=d) for x in XS]
    return loft(rings)

# cabin
CX = np.linspace(-1.48, 1.2, 100)
CW = sm([(-1.48, 0.55), (-1.3, 0.76), (-0.8, 0.83), (0.0, 0.84), (0.7, 0.82), (1.2, 0.76)])
CR = sm([(-1.48, 0.95), (-1.40, 1.03), (-1.15, 1.20), (-0.8, 1.345), (-0.3, 1.395), (0.2, 1.395), (0.6, 1.31), (0.95, 1.12), (1.2, 0.96)])
def cabin(d=0.0, base=0.93):
    return loft([ring_cabin(x, base, CR(x), CW(x), d=d) for x in CX])

def prism(pts_xz, y0, y1):
    p = []
    for (x, z) in pts_xz:
        p += [[x, y0, z], [x, y1, z]]
    return trimesh.convex.convex_hull(np.array(p))

def prism_yz(pts_yz, x0, x1):
    p = []
    for (y, z) in pts_yz:
        p += [[x0, y, z], [x1, y, z]]
    return trimesh.convex.convex_hull(np.array(p))

def obox(center, dxz, length, width_y, thick):
    b = trimesh.creation.box(extents=[length, width_y, thick])
    ang = np.arctan2(-dxz[1], dxz[0])
    b.apply_transform(R(ang, [0, 1, 0]))
    b.apply_translation(center)
    return b

def mirror_y(m):
    m = m.copy(); m.vertices = m.vertices * np.array([1, -1, 1]); m.invert(); return m

def smooth(m, ang=38):
    m = trimesh.graph.smooth_shade(m, angle=np.radians(ang))
    return m

print("building body...")
B0 = body(0.0)
B_out = body(0.004)
B_in = body(-0.02)
B_skin = bool_("d", B_out, B_in)  # thin outer shell used for conformal parts

# wheel arches
WHEELS = {"FL": (1.42, 0.80, 0.352, 0.350), "FR": (1.42, -0.80, 0.352, 0.350),
          "RL": (-1.48, 0.80, 0.355, 0.355), "RR": (-1.48, -0.80, 0.355, 0.355)}
def arch_cutter(x, r):
    c = trimesh.creation.cylinder(radius=r, height=2.4, sections=96)
    c.apply_transform(R(np.pi / 2, [1, 0, 0]))
    c.apply_translation([x, 0, 0.352])
    # slight upward elongation so the arch isn't a perfect circle
    c2 = c.copy(); c2.apply_translation([0, 0, 0.03])
    return bool_("u", c, c2)

# cut arches from full body, but only on outer 0.30 beyond |y|>0.58 (leave tunnel wall)
def wheel_well(x):
    c = arch_cutter(x, 0.415)
    keep_mid = trimesh.creation.box(extents=[3, 1.16, 3]); keep_mid.apply_translation([x, 0, 0.7])
    return bool_("d", c, keep_mid)
print("arches...")
wells = bool_("u", wheel_well(1.42), wheel_well(-1.48))
B1 = bool_("d", B0, wells)
B_skin = bool_("d", B_skin, wells)

# ---------- conformal parts (grille, lights, vents, seams) ----------
def conform(region):
    return bool_("i", region, B_skin)

pieces = {}  # name -> (mesh, material)
cuts = []    # volumes subtracted from the paint body

def add_piece(name, region, mat_):
    p = conform(region)
    if len(p.faces) == 0:
        print("empty:", name); return
    pieces[name] = (p, mat_)
    cuts.append(p)

def both(name, make, mat_):
    add_piece(name + "_L", make(1), mat_)
    add_piece(name + "_R", make(-1), mat_)

# kidney grilles (front, x>2.0)
def kidney(s):
    pts = [(s * 0.05, 0.43), (s * 0.05, 0.81), (s * 0.50, 0.785), (s * 0.43, 0.43)]
    return prism_yz(pts, 1.9, 2.5)
both("kidney_grille", kidney, M["black"])
# lower intakes
def intake(s):
    pts = [(s * 0.55, 0.23), (s * 0.55, 0.40), (s * 0.84, 0.43), (s * 0.84, 0.25)]
    return prism_yz(pts, 1.9, 2.5)
both("lower_intake", intake, M["black"])
add_piece("center_intake", prism_yz([(-0.45, 0.23), (-0.45, 0.33), (0.45, 0.33), (0.45, 0.23)], 1.9, 2.5), M["black"])
# headlights
def headlight(s):
    pts = [(s * 0.60, 0.80), (s * 0.60, 0.865), (s * 0.90, 0.86), (s * 0.935, 0.80), (s * 0.80, 0.74)]
    return prism_yz(pts, 1.8, 2.5)
both("headlight", headlight, M["led"])
# tail lamps
def tail(s):
    pts = [(s * 0.20, 0.80), (s * 0.20, 0.87), (s * 0.90, 0.90), (s * 0.935, 0.78), (s * 0.7, 0.76)]
    return prism_yz(pts, -2.5, -2.0)
both("tail_lamp", tail, M["tail"])
# rear diffuser
add_piece("rear_diffuser", prism_yz([(-0.62, 0.30), (-0.62, 0.50), (0.62, 0.50), (0.62, 0.30)], -2.5, -2.0), M["black"])
# front splitter lip
add_piece("front_splitter", prism_yz([(-0.90, 0.19), (-0.90, 0.24), (0.90, 0.24), (0.90, 0.19)], 1.9, 2.5), M["black"])
# hood vents
def hoodvent(s):
    return prism([(1.15, 0), (1.15, 0), (1.72, 0), (1.72, 0)], 0, 0) if False else \
        trimesh.convex.convex_hull(np.array([[x, y, z] for x, y in
            [(1.12, s * 0.30), (1.12, s * 0.46), (1.74, s * 0.40), (1.74, s * 0.29)] for z in (0.85, 1.05)]))
both("hood_vent", hoodvent, M["black"])
# side skirts
def skirt(s):
    return prism([(-1.0, 0.16), (-1.0, 0.27), (1.0, 0.27), (1.0, 0.16)], s * 0.80, s * 1.2)
both("side_skirt", skirt, M["black"])
# side vents behind front wheel
def sidevent(s):
    return prism([(1.78, 0.42), (1.78, 0.62), (1.95, 0.62), (1.95, 0.42)], s * 0.80, s * 1.2)
both("fender_vent", sidevent, M["black"])

# door panel gaps are cut as thin black slots, doors are separate skins
print("doors...")
def door_region(s):
    return prism([(-0.55, 0.22), (-0.55, 0.985), (0.76, 0.985), (0.76, 0.22)], s * 0.5, s * 1.2)
doors = {}
for s, tag in ((1, "L"), (-1, "R")):
    reg = door_region(s)
    skin = bool_("i", reg, bool_("d", body(0.0), body(-0.018)))
    # inset door by 2.5 mm each side to leave a panel gap
    inset = prism([(-0.547, 0.226), (-0.547, 0.982), (0.757, 0.982), (0.757, 0.226)], s * 0.5, s * 1.2)
    doors[tag] = bool_("i", skin, inset)
    gap_vol = bool_("i", reg, bool_("d", body(0.0), body(-0.03)))
    cuts.append(gap_vol)

# paint body = body - all conformal pieces/gaps
print("carving paint body...")
paint = B1
for c in cuts:
    paint = bool_("d", paint, c)

# handles on doors
def handle(s):
    h = prism([(-0.33, 0.80), (-0.33, 0.835), (-0.09, 0.835), (-0.09, 0.80)], s * 0.80, s * 1.2)
    sh = bool_("d", body(0.014), body(-0.002))
    return bool_("i", h, sh)

# ---------- cabin ----------
print("cabin...")
C_out = cabin(0.006); C_mid = cabin(0.0); C_in = cabin(-0.02)
shell_paint = bool_("d", C_out, C_in)
glass_shell = bool_("d", C_mid, C_in)

def side_win(s):
    return prism([(0.98, 1.0), (0.60, 1.275), (-0.66, 1.32), (-1.10, 1.12), (-1.15, 1.0)], s * 0.45, s * 1.2)
def windshield():
    return obox([0.86, 0, 1.135], (-0.87, 0.50), 0.60, 1.22, 0.4)
def rearwin():
    return obox([-1.08, 0, 1.19], (-0.55, -0.83), 0.50, 1.15, 0.4)
wins = bool_("u", bool_("u", side_win(1), side_win(-1)), bool_("u", windshield(), rearwin()))
glass = bool_("i", glass_shell, wins)
cabin_paint = bool_("d", shell_paint, wins)
# cabin must not poke below beltline on the outside
belt_clip = trimesh.creation.box(extents=[6, 3, 3]); belt_clip.apply_translation([0, 0, 0.93 + 1.5])
cabin_paint = bool_("i", cabin_paint, belt_clip)
glass = bool_("i", glass, belt_clip)

# ---------- wheels ----------
def revolve(profile, sections=128):
    # profile: list of (r, a) points forming open/closed path; returns mesh around local Z axis
    prof = np.array(profile)
    th = np.linspace(0, 2 * np.pi, sections, endpoint=False)
    P_ = len(prof)
    V = np.zeros((P_ * sections, 3))
    for j, t in enumerate(th):
        V[j * P_:(j + 1) * P_] = np.stack([prof[:, 0] * np.cos(t), prof[:, 0] * np.sin(t), prof[:, 1]], 1)
    F = []
    for j in range(sections):
        j2 = (j + 1) % sections
        for i in range(P_):
            i2 = (i + 1) % P_
            a, b, c, d = j * P_ + i, j * P_ + i2, j2 * P_ + i2, j2 * P_ + i
            F += [[a, b, c], [a, c, d]]
    m = trimesh.Trimesh(V, np.array(F), process=True)
    m.fix_normals()
    return m

def tire_mesh(R_, width):
    hw = width / 2
    rim_r = R_ - 0.095  # sidewall height
    prof = [(rim_r - 0.012, hw * 0.78), (rim_r + 0.004, hw * 0.88), (rim_r + 0.045, hw * 0.98), (R_ - 0.035, hw * 1.0),
            (R_ - 0.012, hw * 0.88), (R_ - 0.002, hw * 0.55), (R_, hw * 0.25), (R_, -hw * 0.25), (R_ - 0.002, -hw * 0.55),
            (R_ - 0.012, -hw * 0.88), (R_ - 0.035, -hw * 1.0), (rim_r + 0.045, -hw * 0.98), (rim_r + 0.004, -hw * 0.88),
            (rim_r - 0.012, -hw * 0.78)]
    return revolve(prof, 160)

def rim_parts(R_, width):
    hw = width / 2
    rr = R_ - 0.095
    barrel = revolve([(rr - 0.012, hw * 0.72), (rr + 0.004, hw * 0.8), (rr + 0.004, hw * 0.74), (rr - 0.020, hw * 0.55),
                      (rr - 0.020, -hw * 0.7), (rr - 0.012, -hw * 0.72)], 128)
    # concave face disc
    face = revolve([(0.0, hw * 0.52), (0.07, hw * 0.55), (rr - 0.02, hw * 0.62), (rr - 0.02, hw * 0.55),
                    (0.075, hw * 0.47), (0.0, hw * 0.45)], 128)
    spokes = []
    for k in range(10):
        a = 2 * np.pi * k / 10
        pts = []
        for r, w_, t in ((0.06, 0.020, 0.030), (rr - 0.015, 0.032, 0.028)):
            for sw in (-1, 1):
                for tz in (-1, 1):
                    pts.append([r, sw * w_ / 2, hw * 0.52 + tz * t / 2])
        h = trimesh.convex.convex_hull(np.array(pts))
        h.apply_transform(R(a, [0, 0, 1]))
        spokes.append(h)
    hub = revolve([(0.0, hw * 0.66), (0.04, hw * 0.66), (0.045, hw * 0.58), (0.0, hw * 0.58)], 64)
    return trimesh.util.concatenate([barrel, face] + spokes), hub

def disc_caliper(R_, width):
    hw = width / 2
    dr = R_ * 0.52
    disc = revolve([(0.06, hw * 0.12), (dr, hw * 0.12), (dr, -hw * 0.02), (0.06, -hw * 0.02)], 128)
    pts = []
    for a in np.radians([-25, 25]):
        for r in (dr * 0.78, dr + 0.012):
            for z in (-hw * 0.2, hw * 0.28):
                pts.append([r * np.cos(a), r * np.sin(a), z])
    cal = trimesh.convex.convex_hull(np.array(pts))
    cal.apply_transform(R(np.radians(90), [0, 0, 1]))
    return disc, cal

wheel_meshes = {}
for name, (x, y, z, r) in WHEELS.items():
    width = 0.275 if name[0] == "F" else 0.305
    parts = {"tire": (tire_mesh(r, width), M["tire"])}
    rim, hub = rim_parts(r, width)
    parts["rim"] = (rim, M["rim"]); parts["hub_cap"] = (hub, M["black"])
    d, c = disc_caliper(r, width)
    parts["brake_disc"] = (d, M["disc"]); parts["caliper"] = (c, M["caliper"])
    wheel_meshes[name] = parts

# ---------- mirrors ----------
def mirror_mesh(s):
    sph = trimesh.creation.uv_sphere(radius=1.0, count=[32, 48])
    sph.apply_scale([0.10, 0.12, 0.065]); sph.apply_translation([0.79, s * 1.015, 1.065])
    stem = trimesh.convex.convex_hull(np.array([[0.70, s*0.88, 1.00], [0.84, s*0.88, 1.00], [0.70, s*0.88, 1.03], [0.84, s*0.88, 1.03],
                                                 [0.76, s*0.98, 1.045], [0.84, s*0.98, 1.045], [0.76, s*0.98, 1.07], [0.84, s*0.98, 1.07]]))
    return sph, stem

# ---------- assemble scene (convert to glTF Y-up, +Z forward) ----------
def to_gltf(m):
    m = m.copy()
    v = m.vertices
    m.vertices = np.stack([v[:, 1], v[:, 2], v[:, 0]], 1)  # (x,y,z)->(y,z,x), proper rotation
    return m

scene = trimesh.Scene()
def put(name, mesh, mat_, ang=38, parent=None, tf=None, shade=True):
    mm = to_gltf(mesh) if tf is None else mesh.copy()
    mm = smooth(mm, ang) if shade else mm
    setmat(mm, mat_)
    if parent:
        scene.add_geometry(mm, node_name=name, geom_name=name, parent_node_name=parent, transform=tf)
    else:
        scene.add_geometry(mm, node_name=name, geom_name=name)

print("assembling...")
put("body_paint", paint, M["paint"], 40)
put("roof_pillars_paint", cabin_paint, M["paint"], 40)
put("glass", glass, M["glass"], 60)
for k, (m, mt) in pieces.items():
    put(k, m, mt, 45)
for tag, d in doors.items():
    put("door_" + tag, d, M["paint"], 40)
for s, tag in ((1, "L"), (-1, "R")):
    put("door_handle_" + tag, handle(s), M["black"], 40)
    sph, stem = mirror_mesh(s)
    put("mirror_" + tag, sph, M["paint"], 60)
    put("mirror_stem_" + tag, stem, M["black"], 60)
# underbody plate
ub = trimesh.creation.box(extents=[3.3, 1.5, 0.03]); ub.apply_translation([0, 0, 0.145])
put("underbody", ub, M["underbody"], 60)

for name, parts in wheel_meshes.items():
    x, y, z, r = WHEELS[name]
    side = 1 if y > 0 else -1
    # local wheel axis Z -> glTF axis X (lateral). glTF coords: (lateral, up, forward) = (y, z, x)
    # local (a,b,c) with axis c: map to (lateral=c*side, up=b, forward=a)
    Mx = np.eye(4)
    Mx[:3, :3] = np.array([[0, 0, side], [0, 1, 0], [1, 0, 0]], float)
    if side < 0:  # keep a proper rotation (det +1): flip forward axis sign handled by tire symmetry
        Mx[:3, :3] = np.array([[0, 0, -1], [0, 1, 0], [-1, 0, 0]], float) @ np.diag([1, 1, 1])
        Mx[:3, :3] = np.array([[0, 0, -1], [0, -1, 0], [-1, 0, 0]], float)
        Mx[:3, :3] = Mx[:3, :3] * 1
    pos = np.array([y, z, x])
    wn = "wheel_" + name
    scene.graph.update(frame_to=wn, frame_from=scene.graph.base_frame, matrix=T(pos))
    for pn, (m, mt) in parts.items():
        mm = m.copy(); mm.apply_transform(Mx)
        mm = smooth(mm, 50); setmat(mm, mt)
        scene.add_geometry(mm, node_name=f"{wn}_{pn}", geom_name=f"{wn}_{pn}", parent_node_name=wn)

out = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/car/car_raw.glb"
scene.export(out)
tris = sum(len(g.faces) for g in scene.geometry.values())
print("exported", out, tris, "tris,", len(scene.geometry), "meshes")
