"""Camera-independent finishes for the four lead locations. World units are metres."""
import re

# Coordinates range from 0.4 to 5 cycles/m. The original normal maps carry
# the finer grain, so the shader doesn't introduce a second aliasing pattern.
_PROFILES = {
    'glass': ((.76,.76,.51), (.945,.977,1.005), (1.04,1.022,1.01), -.059,.019),
    'brick': ((.49,.49,.85), (.855,.817,.795), (1.116,1.062,1.018), -.061,.052),
    'stone': ((.98,.98,4.6), (.886,.882,.854), (1.093,1.081,1.062), -.054,.055),
    'limestone': ((1.2,1.2,5.1), (.89,.864,.826), (1.085,1.087,1.10), -.071,.041),
}
_NAMES = ('wyatt','kirkland','sony','west end tower','zeppos')
_MARK = 'vu_2026_feature_finish'

def _coat(mat,kind):
    nt=mat.node_tree
    bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    add=nt.links.new
    frame=nt.nodes.new('NodeFrame')
    frame.label={'glass':'Float glass | reflection drift','brick':'Kiln tone | oxidation',
                 'stone':'Stone | bedding','limestone':'Limestone | bedding'}[kind]
    frame.location=(bs.location.x-1620,bs.location.y-3900)
    frame.use_custom_color=True
    frame.color=(.11,.19,.22) if kind=='glass' else (.24,.155,.09)
    def node(name,x,y,label):
        n=nt.nodes.new('ShaderNode'+name)
        n.parent=frame
        n.location=(x,y)
        n.label=label
        return n
    def retain(source,dest):
        if source.is_linked:
            add(source.links[0].from_socket,dest)
        else:
            dest.default_value=source.default_value
    scale,dark,light,rmin,rmax=_PROFILES[kind]
    p=node('NewGeometry',0,0,'Fixed world coordinates')
    v=node('VectorMath',200,0,'Metre spacing')
    v.operation='MULTIPLY'
    add(p.outputs['Position'],v.inputs[0])
    v.inputs[1].default_value=scale
    n=node('TexNoise',405,0,'Broad variation')
    n.noise_dimensions='3D'
    n.inputs['Scale'].default_value=1
    n.inputs['Detail'].default_value=0 if kind=='glass' else 1.5
    n.inputs['Roughness'].default_value=.42
    add(v.outputs[0],n.inputs['Vector'])
    f=n.outputs['Fac']
    # Use the same broad field for the colour and the polish, on top of
    # existing albedo textures and the original per-surface specular breakup.
    ramp=node('ValToRGB',630,0,'Mineral tint' if kind!='glass' else 'Sheet tint')
    for el,pos,rgb in zip(ramp.color_ramp.elements,(.27,.73),(dark,light)):
        el.position=pos
        el.color=(*rgb,1.)
    add(f,ramp.inputs[0])
    tint=node('MixRGB',960,0,'Preserve surface detail')
    tint.blend_type='MULTIPLY'
    tint.inputs[0].default_value=1.
    retain(bs.inputs['Base Color'],tint.inputs[1])
    add(ramp.outputs['Color'],tint.inputs[2])
    add(tint.outputs[0],bs.inputs['Base Color'])
    rr=node('MapRange',630,-320,'Polish offset')
    for i,num in enumerate((.27,.73,rmin,rmax),1):
        rr.inputs[i].default_value=num
    add(f,rr.inputs[0])
    rough=node('Math',960,-320,'Polish')
    rough.operation='ADD'
    rough.use_clamp=True
    retain(bs.inputs['Roughness'],rough.inputs[0])
    add(rr.outputs[0],rough.inputs[1])
    add(rough.outputs[0],bs.inputs['Roughness'])
    if kind=='glass':
        # Subtle deflection on the scale of a window. Preserve transparency,
        # transmission, IOR, alpha masks, emission and any existing normals.
        bend=node('Bump',960,-570,'Pane deflection')
        bend.inputs['Distance'].default_value=.0038
        bend.inputs['Strength'].default_value=.62
        add(f,bend.inputs['Height'])
        normal=bs.inputs['Normal']
        if normal.is_linked:
            retain(normal,bend.inputs['Normal'])
        add(bend.outputs['Normal'],normal)
        if not bs.inputs['Coat Normal'].is_linked:
            add(bend.outputs['Normal'],bs.inputs['Coat Normal'])
    mat[_MARK]=kind

def apply(s):
    """Apply once. Restrict shared campus materials to the selected object slots."""
    cache={}
    count={}
    for ob in s.objects:
        if ob.type!='MESH':
            continue
        name=ob.name.casefold()
        hero=any(k in name for k in _NAMES)
        for slot in ob.material_slots:
            src=slot.material
            if not src or src.get(_MARK) or not src.node_tree:
                continue
            label=src.name.casefold()
            if not hero and not label.startswith(('kirkland •','sony •','faye | eased','nicholas | eased')):
                continue
            suffix=re.sub(r'\.\d{3}$','',label).split()[-1]
            kind='glass' if re.fullmatch(r'window\d+|pane',suffix) else suffix
            if kind not in _PROFILES:
                continue
            if not any(n.type=='BSDF_PRINCIPLED' for n in src.node_tree.nodes):
                continue
            key=src.as_pointer()
            if key not in cache:
                m=src.copy() if src.users>1 or ob.data.users>1 else src
                if m!=src:
                    m.name='Feature | '+src.name
                _coat(m,kind)
                cache[key]=m
            if cache[key]!=src:
                if ob.data.users>1:
                    slot.link='OBJECT'
                slot.material=cache[key]
            count[kind]=count.get(kind,0)+1
    print('Feature material slots',count,flush=True)
    return count
