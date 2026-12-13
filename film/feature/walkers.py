"""24 fps students. Animate the returned empty in +X at speed m/s."""
import bpy, json, math, random
import numpy as np
from pathlib import Path
from mathutils import Euler, Vector, Quaternion
from math import sin, cos, pi
_BASE=Path(__file__).resolve().parent.parent/'people'
_CACHE={}
_HEIGHT=[1.82,1.67,1.71,1.86,1.76,1.61,1.69,1.74,1.87,1.73,1.64,1.8,1.68,1.79,1.84,1.7,1.65,1.78,1.84,1.72,1.69,1.76,1.88,1.63]
_PROP='- cup book phone - book phone - cup - book - cup - book - phone cup - - cup book - book'.split()

def _load(i):
    if i in _CACHE:return _CACHE[i]
    if 'parts' not in _CACHE:
        d=json.loads((_BASE/'animation.json').read_text())
        _CACHE.update(parts=d['parts'],names=d['joints'])
        m=bpy.data.materials.new('Campus • dyed cotton and canvas')
        m.use_nodes=True
        nt=m.node_tree
        bs=nt.nodes.get('Principled BSDF')
        vc=nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name='Print'
        vc.location=(-360,280)
        nt.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
        bs.inputs['Roughness'].default_value=.69
        bs.inputs['Specular IOR Level'].default_value=.25
        _CACHE['mat']=m
    arr=[]
    with (_BASE/'meshes.bin').open('rb') as stream:
        stream.seek(sum(v*36+f*12 for parts in _CACHE['parts'][:i] for v,f in parts))
        for j,(v,f) in enumerate(_CACHE['parts'][i]):
            p,n,col=np.fromfile(stream,dtype='f',count=v*9).reshape(3,v,3)
            tri=np.fromfile(stream,dtype=np.int32,count=f*3).reshape(-1,3)
            g=bpy.data.meshes.new('Classmate %02d • '%(i+1)+_CACHE['names'][j])
            g.from_pydata(p.tolist(),[],tri.tolist())
            g.materials.append(_CACHE['mat'])
            co=g.color_attributes.new(name='Print',type='FLOAT_COLOR',domain='POINT')
            co.data.foreach_set('color',np.column_stack((col,np.ones(v,dtype='f'))).ravel())
            g.color_attributes.active_color=co
            g.polygons.foreach_set('use_smooth',np.ones(f,dtype=bool))
            g.update()
            g.normals_split_custom_set_from_vertices(n.tolist())
            arr.append(g)
    _CACHE[i]=arr
    return arr

def _pose(i,t,stride,gesture):
    amplitude,bias,gaze,clearance,lean=gesture
    a=2*pi*t
    q=cos(a)
    sway=sin(a)
    w=.926-.023*cos(2*a)
    phone=_PROP[i]=='phone'
    joints=[None]*13
    def put(k,p,x,y=0,z=0,parent=None):
        p=Vector(p)
        rot=Euler((x,y,z),'YXZ').to_quaternion()
        if parent is not None:
            o,b=joints[parent]
            p=o+b@p
            rot=b@rot
        joints[k]=(p,rot)
    put(0,(.018*sway,w,0),0,-.08*q,.033*sway)
    put(1,(.018*sway,w+.004*sin(a+i),0),lean+.045*phone,.105*q,-.019*sway)
    put(2,(0,.575,0),(.34 if phone else -.014)+.024*sway,gaze+.045*sin(a+i)-.087*q,.022*sway,1)
    slim=i in (1,2,5,6,9,10,12,15,16,19,20,23)
    for side,k in [(-1,3),(1,8)]:
        prop=_PROP[i] if side==1 else '-'
        carry=prop!='-'
        swing=side*cos(a+bias)
        upper=({'book':.05,'phone':-.25,'cup':-.09}[prop]+swing*.037 if carry else .11+swing*amplitude)
        elbow=({'book':-.34,'phone':-1.55,'cup':-1.31}[prop] if carry else -.36-.11*swing+bias*.45)
        put(k,(side*(.17 if slim else .19),.462,.002),upper,0,side*(.118+.02*swing),1)
        put(k+1,(0,-.304,0),elbow,(-.46 if carry and prop!='book' else .09),side*-.06,k)
        # Locked lateral and longitudinal position during ground contact.
        # The recovery cubic matches stance velocity across both boundaries.
        f=(t+(.5 if side<0 else 0))%1
        u=max(0.,2*f-1)
        lift=sin(pi*u)**2
        foot=stride*(.25-f+u*u*(3-2*u))
        ankle=Vector((side*.09,.089+clearance*lift,foot))
        hip=joints[0][0]+joints[0][1]@Vector((side*(.088 if slim else .092),-.035,0))
        delta=ankle-hip
        bend=math.acos(min(1.,delta.length/.846))
        # Aiming from hip to ankle includes lateral weight transfer.
        aim=Vector((0,-1,0)).rotation_difference(delta.normalized())
        thigh=aim@Quaternion((1,0,0),-bend)
        knee=hip+thigh@Vector((0,-.423,0))
        joints[k+2]=(hip,thigh)
        joints[k+3]=(knee,aim@Quaternion((1,0,0),bend))
        put(k+4,ankle,(.50-.74*u)*lift,side*.064)
    return joints

def walker(s,index,speed,start=0):
    r=random.Random(18261+int(index)*717)
    i=int(index)*11%24
    scale=_HEIGHT[i]/1.75*r.uniform(.98,1.02)
    stride=min(1.30,max(.89,1.206+.33*(speed/scale-1.24)+r.uniform(-.055,.055)))
    period=24*stride*scale/max(.01,speed)
    gesture=(r.uniform(.265,.416),r.uniform(-.14,.16),r.uniform(-.14,.14),r.uniform(.118,.147),r.uniform(.025,.072))
    offset=float(start)-r.random()*period
    root=bpy.data.objects.new('Student %03d • %s'%(index,_PROP[i] if _PROP[i]!='-' else 'crossing'),None)
    s.collection.objects.link(root)
    root.empty_display_size=.12
    root['speed_mps']=speed
    root['stride_m']=stride*scale
    rig=bpy.data.collections.new(root.name+' • gait')
    root.instance_type='COLLECTION'
    root.instance_collection=rig
    # Rotate original Y-up / Z-forward coordinates to Z-up / X-forward.
    basis=Quaternion((.5,.5,.5,.5))
    steps=32
    poses=[_pose(i,k/steps,stride,gesture) for k in range(steps)]
    poses.append(poses[0])
    for j,mesh in enumerate(_load(i)):
        ob=bpy.data.objects.new(mesh.name,mesh)
        rig.objects.link(ob)
        ob.rotation_mode='QUATERNION'
        rows=[]
        prev=None
        for k,pose in enumerate(poses):
            p,q=pose[j]
            rot=basis@q
            if prev is not None and prev.dot(rot)<0:rot.negate()
            prev=rot
            rows.append([offset+k*period/steps,*(basis@p*scale),*rot])
        ob.scale=(scale,)*3
        ob.location=rows[0][1:4]
        ob.rotation_quaternion=rows[0][4:]
        act=bpy.data.actions.new(ob.name+' • stride')
        for col in range(7):
            curve=act.fcurves.new(data_path='location' if col<3 else 'rotation_quaternion',index=col if col<3 else col-3)
            curve.keyframe_points.add(len(rows))
            curve.keyframe_points.foreach_set('co',[v for row in rows for v in (row[0],row[1+col])])
            for pt in curve.keyframe_points:pt.interpolation='LINEAR'
            curve.modifiers.new('CYCLES')
            curve.update()
        ob.animation_data_create().action=act
    return root
