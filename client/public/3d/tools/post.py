import json, struct, sys
def patch(src, dst):
    b = open(src,'rb').read()
    jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20+jl]); rest = b[20+jl:]
    used=set(); exts=set()
    for m in j.get('materials',[]):
        n = m.get('name','')
        ex = m.setdefault('extensions',{})
        if 'paint' in n.lower():
            ex['KHR_materials_clearcoat']={'clearcoatFactor':1.0,'clearcoatRoughnessFactor':0.03}
            m['pbrMetallicRoughness']['metallicFactor']=0.65
            m['pbrMetallicRoughness']['roughnessFactor']=0.32
        if 'glass' in n.lower():
            ex['KHR_materials_ior']={'ior':1.5}; m['doubleSided']=True
        if m.get('emissiveFactor') and any(m['emissiveFactor']):
            ex['KHR_materials_emissive_strength']={'emissiveStrength':3.0}
        if 'tire' in n.lower(): m['pbrMetallicRoughness']['roughnessFactor']=0.88
        if not ex: del m['extensions']
        else: exts.update(ex.keys())
    j['extensionsUsed']=sorted(set(j.get('extensionsUsed',[]))|exts)
    js=json.dumps(j,separators=(',',':')).encode()
    js+=b' '*((4-len(js)%4)%4)
    out=b'glTF'+struct.pack('<II',2,12+8+len(js)+len(rest))+struct.pack('<I',len(js))+b'JSON'+js+rest
    open(dst,'wb').write(out); print(dst,len(out)//1024,'KB',sorted(exts))
patch('car_raw.glb','car.glb'); patch('interior_raw.glb','interior.glb')
