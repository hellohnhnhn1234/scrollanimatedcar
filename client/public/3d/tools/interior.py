import numpy as np, trimesh
from trimesh.transformations import rotation_matrix as R
exec(open('build_car.py').read().split("# ---------- lofting ----------")[0].split("# ---------- coordinate")[0]) if False else None
from trimesh.visual.material import PBRMaterial
def mat(n,rgb,m=0.0,r=0.6):
    return PBRMaterial(name=n,baseColorFactor=[*[int(c*255) for c in rgb],255],metallicFactor=m,roughnessFactor=r)
LEATHER=mat("Leather black",(0.03,0.03,0.035),0,0.55)
LEATHER2=mat("Leather accent",(0.55,0.28,0.12),0,0.5)
PLASTIC=mat("Dash plastic",(0.02,0.02,0.022),0,0.7)
CARPET=mat("Carpet",(0.02,0.02,0.02),0,0.95)
METAL=mat("Aluminium trim",(0.75,0.77,0.8),1,0.3)
SCREEN=PBRMaterial(name="Screen",baseColorFactor=[5,8,14,255],metallicFactor=0,roughnessFactor=0.05,emissiveFactor=[0.05,0.1,0.2])
def hull(pts): return trimesh.convex.convex_hull(np.array(pts,float))
def rbox(c,e,r=0.02):
    # rounded box via hull of shrunk box corners + spheres is heavy; use subdivided hull of inset box
    cx,cy,cz=c; ex,ey,ez=[v/2 for v in e]
    pts=[]
    for sx in(-1,1):
        for sy in(-1,1):
            for sz in(-1,1):
                for t in np.linspace(0,1,3):
                    pass
                pts.append([cx+sx*(ex-r),cy+sy*(ey-r),cz+sz*(ez-r)])
    base=hull(pts)
    # inflate via spheres union by hull of spheres at corners
    sph=[]
    for p in pts:
        s=trimesh.creation.icosphere(subdivisions=2,radius=r); s.apply_translation(p); sph.append(s.vertices)
    return hull(np.vstack(sph))
def to_gltf(m):
    m=m.copy(); v=m.vertices; m.vertices=np.stack([v[:,1],v[:,2],v[:,0]],1); return m
sc=trimesh.Scene()
def put(name,mesh,m,ang=45):
    mm=trimesh.graph.smooth_shade(to_gltf(mesh),angle=np.radians(ang)); mm.visual=trimesh.visual.TextureVisuals(material=m)
    sc.add_geometry(mm,node_name=name,geom_name=name)
# floor + carpet
put("floor",rbox((-0.15,0,0.19),(2.3,1.45,0.04),0.015),CARPET)
# dashboard
dash=hull([[0.55,-0.78,0.80],[0.55,0.78,0.80],[0.86,-0.78,0.93],[0.86,0.78,0.93],[0.52,-0.78,1.02],[0.52,0.78,1.02],[0.68,-0.78,1.04],[0.68,0.78,1.04]])
put("dashboard",dash,PLASTIC)
put("instrument_hood",rbox((0.60,0.36,1.07),(0.14,0.46,0.07),0.025),PLASTIC)
cl=hull([[0.535,0.16,1.025],[0.535,0.56,1.025],[0.535,0.16,1.075],[0.535,0.56,1.075]]); cl=trimesh.creation.box(extents=[0.01,0.38,0.07]); cl.apply_translation([0.525,0.36,1.04])
put("digital_cluster",cl,SCREEN)
scr=trimesh.creation.box(extents=[0.012,0.30,0.12]); scr.apply_translation([0.66,0.0,1.065]); put("infotainment_screen",scr,SCREEN)
# center console
put("center_console",rbox((0.0,0,0.40),(1.0,0.26,0.22),0.03),PLASTIC)
put("shifter",rbox((0.12,0,0.55),(0.06,0.05,0.12),0.015),METAL)
# steering wheel
tor=trimesh.creation.torus(major_radius=0.18,minor_radius=0.017,major_sections=96,minor_sections=24)
tor.apply_transform(R(np.radians(90),[0,1,0])); tor.apply_transform(R(np.radians(-18),[0,1,0]))
tor.apply_translation([0.42,0.36,0.95]); put("steering_wheel",tor,LEATHER,60)
hubm=trimesh.creation.cylinder(radius=0.05,height=0.04,sections=48); hubm.apply_transform(R(np.radians(90),[0,1,0])); hubm.apply_transform(R(np.radians(-18),[0,1,0])); hubm.apply_translation([0.43,0.36,0.95]); put("steering_hub",hubm,PLASTIC)
# seats
def bucket(name,x,y,rear=False):
    base=rbox((x,y,0.34),(0.50,0.46,0.12),0.04)
    back_pts=[]
    back=rbox((x-0.20,y,0.62),(0.12,0.46,0.58),0.045); back.apply_transform(R(np.radians(-12),[0,1,0]) if False else np.eye(4))
    head=rbox((x-0.25,y,0.98),(0.10,0.22,0.16),0.04)
    bolster=rbox((x-0.04,y+0.21,0.40),(0.40,0.06,0.10),0.03); bolster2=rbox((x-0.04,y-0.21,0.40),(0.40,0.06,0.10),0.03)
    put(name+"_cushion",trimesh.util.concatenate([base,bolster,bolster2]),LEATHER)
    put(name+"_backrest",back,LEATHER)
    put(name+"_headrest",head,LEATHER2)
bucket("seat_front_L",0.05,0.36); bucket("seat_front_R",0.05,-0.36)
rear_c=rbox((-0.78,0,0.38),(0.46,1.20,0.12),0.04); put("rear_seat_cushion",rear_c,LEATHER)
put("rear_seat_backrest",rbox((-0.98,0,0.64),(0.12,1.20,0.50),0.045),LEATHER)
# door panels (inside cards)
for s,t in((1,"L"),(-1,"R")):
    d=rbox((0.1,s*0.81,0.70),(1.25,0.05,0.52),0.03); put("door_panel_"+t,d,LEATHER)
    arm=rbox((0.0,s*0.76,0.80),(0.55,0.08,0.05),0.02); put("door_armrest_"+t,arm,LEATHER2)
    trim=rbox((0.1,s*0.785,0.93),(1.2,0.01,0.012),0.004); put("door_trim_"+t,trim,METAL)
# headliner
put("headliner",rbox((-0.15,0,1.36),(1.55,1.05,0.03),0.02),mat("Alcantara",(0.03,0.03,0.03),0,0.9))
sc.export("interior_raw.glb")
print(sum(len(g.faces) for g in sc.geometry.values()),"tris")
