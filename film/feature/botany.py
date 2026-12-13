"""Static arboretum pass for the Cycles film, run once before animation."""
import bpy
import numpy as np


def _habit(mesh, seed):
    # Work on the shared botanical master, never its individual instances.
    # A continuous field keeps forks, shoots and leaf cards joined. Zero
    # displacement at the lower trunk preserves the surveyed root position.
    if mesh.get("autumn_habit") or mesh.shape_keys or not mesh.vertices:
        return
    xyz = np.empty((len(mesh.vertices), 3), dtype='f')
    mesh.vertices.foreach_get('co', xyz.ravel())
    span = np.ptp(xyz, axis=0)
    if span.min() < 1e-6:
        return
    low = xyz.min(axis=0)
    k = int(np.argmin(abs(low / span)))  # vertical axis starts at the root
    a, b = (k+1)%3, (k+2)%3
    x, y, h = xyz[:,a]/span[a], xyz[:,b]/span[b], (xyz[:,k]-low[k])/span[k]
    t = np.clip((h-.245)*1.98, 0, 1)
    t = t*t*(3-2*t)
    p = 2.39996 * seed
    lobe = np.sin(10*x+5*y+p+6*h) * np.cos(8*y-4*h+p)
    tier = np.sin(13*y-6*x+7*h+p)
    # Unequal branch extension, occasional gaps between crown lobes,
    # slightly broader outer shoot angles. Keep the top height stable.
    spread = 1+t*(.091*lobe+.046*tier-.033)
    dx = span[a]*t*(.021*np.sin(p+5*h)+.011*np.cos(9*y+5*x+p))
    dy = span[b]*t*(.018*np.cos(7*h-p)+.011*np.sin(10*x+8*h))
    dz = span[k]*t*(.021*tier+.012*lobe-.007)*np.clip((1-h)*6,0,1)
    xyz[:,a] = xyz[:,a]*spread + dx
    xyz[:,b] = xyz[:,b]*spread + dy
    xyz[:,k] += dz
    mesh.vertices.foreach_set('co', xyz.ravel())
    mesh.update()
    mesh["autumn_habit"] = True


def _pigment(mat):
    if mat is None or not mat.node_tree or mat.get("autumn_pigment"):
        return
    nt = mat.node_tree
    bs = nt.nodes.get("Principled BSDF")
    if not bs or not bs.inputs['Base Color'].is_linked:
        return
    def node(kind, x, y, label):
        n = nt.nodes.new('ShaderNode'+kind)
        n.location = (bs.location.x+x, bs.location.y+y)
        n.label = label
        return n
    def ramp(src, stops, y, name):
        r = node('ValToRGB',-910,y,name)
        nt.links.new(src,r.inputs[0])
        c = r.color_ramp
        for i,(v,tint) in enumerate(stops):
            e = c.elements[i] if i < 2 else c.elements.new(v)
            e.position = v
            e.color = (*tint,1.)
        return r.outputs[0]
    def product(src, tint, x, label):
        n = node('VectorMath',x,-1490,label)
        n.operation = 'MULTIPLY'
        nt.links.new(src,n.inputs[0])
        nt.links.new(tint,n.inputs[1])
        return n.outputs[0]
    # Generated coordinates move with the crowns. The low-frequency colour
    # patches stay attached to a branch when the instance is transformed.
    tc = node('TexCoord',-1540,-1590,'Local crown')
    noise = node('TexNoise',-1260,-1600,'Branch groups')
    noise.inputs['Scale'].default_value = 4.95
    noise.inputs['Detail'].default_value = 1.25
    nt.links.new(tc.outputs['Generated'],noise.inputs['Vector'])
    group = ramp(noise.outputs['Fac'],[
        (.25,(.57,.67,.82)),(.75,(1.17,1.06,.91)),(.51,(.91,.92,1.0))
    ],-1720,'Shaded leaves to turning tips')
    tree = node('ObjectInfo',-1250,-1190,'Stable per-tree colour')
    palette = ramp(tree.outputs['Random'],[
        (0,(.53,.67,.83)),(1,(.93,.72,.59)),(.4,(.71,.79,.85)),(.76,(.79,.74,.76))
    ],-1330,'September greens and amber')
    base = bs.inputs['Base Color'].links[0].from_socket
    # Redirect all original users including the tinted transmission path;
    # never change cutout opacity or normals.
    destinations = [e.to_socket for e in base.links]
    shade = product(product(base,group,-555,'Canopy depth'),palette,-315,'Leaf pigment')
    for inp in destinations:
        nt.links.new(shade,inp)
    bs.inputs['Emission Strength'].default_value = .019
    bs.inputs['Specular IOR Level'].default_value = .155
    bs.inputs['Roughness'].default_value = .725
    mat["autumn_pigment"] = True


def apply(s):
    # Retain the existing full-resolution camera trees. Extend that LOD
    # across the Kirkland aerial approach and its immediate backdrop.
    upgraded = 0
    masters = {}
    for ob in s.objects:
        if ob.type!='MESH' or not ob.data.name.startswith(('Canopy ','Specimen ')):
            continue
        key = ob.data.name.split()[-1]
        if not key.isdigit():
            continue
        x,y,_ = ob.matrix_world.translation
        if ob.data.name.startswith('Canopy ') and (
            ((x+56)/101)**2+((y-360)/111)**2 < 1 or
            ((x-272)/68)**2+((y+531)/54)**2 < 1 or
            ((x+461)/66)**2+((y-223)/54)**2 < 1):
            ref = bpy.data.meshes.get('Specimen '+key)
            if ref is not None:
                ob.data = ref
                upgraded += 1
        masters[ob.data.name] = (ob.data,int(key))
    for mesh,seed in masters.values():
        _habit(mesh,seed)
    _pigment(bpy.data.materials.get('leaves'))
    print('ARBORETUM',len(masters),'shared meshes,',upgraded,'linked specimen upgrades',flush=True)
