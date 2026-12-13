"""Metric local-space bicycle and electric scooter riders, facing +X."""
import bpy
from math import pi, sin, cos, atan2, acos, hypot
from mathutils import Vector as V

def rider(s,kind,index,speed):
    assert kind in ('bike','scooter')
    bike=kind=='bike'
    fps=s.render.fps/s.render.fps_base
    i=int(index)
    def empty(name,xyz=(0,0,0),parent=None):
        obj=bpy.data.objects.new(name,None)
        obj.parent=parent
        obj.location=xyz
        obj.empty_display_size=.05
        s.collection.objects.link(obj)
        return obj
    root=empty(f'{kind} / {i}')
    # Batch meshes by rigid link and assign individual surface materials.
    batches={}
    parent=root
    def surface(rows,c,caps=True,closed=False):
        v,f,m=batches.setdefault(parent,([],[],[]))
        n=len(rows[0]);k=len(v)
        for row in rows:v.extend(row)
        start=len(f)
        for j in range(len(rows)-1+int(closed)):
            a=k+j*n;b=k+((j+1)%len(rows))*n
            for t in range(n):
                u=(t+1)%n
                f.append((a+t,a+u,b+u,b+t))
        if caps:
            f.extend([tuple(range(k+n-1,k-1,-1)),tuple(range(k+len(rows)*n-n,k+len(rows)*n))])
        m.extend([c]*(len(f)-start))
    def angles(n):
        return [2*pi*j/n for j in range(n)]
    def tube(a,b,r,c,end=None,n=12):
        a,b=V(a),V(b)
        z=(b-a).normalized()
        x=z.orthogonal().normalized();y=z.cross(x)
        dirs=[x*cos(t)+y*sin(t) for t in angles(n)]
        surface([[p+d*w for d in dirs] for p,w in [(a,r),(b,end or r)]],c)
    def oval(p,r,c,tilt=0):
        rows=[]
        for j in range(11):
            a=(j-5)*.313
            row=[]
            for t in angles(16):
                x,y,z=r[0]*cos(a)*cos(t),r[1]*cos(a)*sin(t),r[2]*sin(a)
                row.append((p[0]+x*cos(tilt)+z*sin(tilt),p[1]+y,p[2]+z*cos(tilt)-x*sin(tilt)))
            rows.append(row)
        surface(rows,c)
    def ring(p,R,r,c,n=56):
        surface([[(p[0]+(R+r*cos(u))*cos(t),p[1]+r*sin(u),p[2]+(R+r*cos(u))*sin(t)) for u in angles(10)] for t in angles(n)],c,False,True)
    def spin(ob,w):
        ob.driver_add('rotation_euler',1).driver.expression=f'frame*{w/fps:.9f}'
    black='1b2029';steel='9aabb3';gold='efb849';white='f1eee3'
    paint=['387e85','c05833','365089','dfac51','6c7a69'][i%5]
    top=['c58c32','32496d','80474e','e2d4b8','347a73','694b76'][i%6]
    pants=['30394b','43444b','435c74'][i%3]
    skin=['b87754','e3af84','76452f','cd9369','965f43'][i%5]
    hair=['34241f','563624','1c191c','986538'][i%4]
    bag=['2f403d','643d2c','202c40'][i%3]
    R=.342 if bike else .125
    for X in ([-.46,.59] if bike else [-.42,.49]):
        parent=empty('Axle',(X,0,R),root)
        spin(parent,speed/R)
        r=.023 if bike else .031
        ring((0,0,0),R-r,r,black)
        ring((0,0,0),R-2*r,.009,steel)
        tube((0,-.049,0),(0,.049,0),.025 if bike else .068,black)
        for j,t in enumerate(angles(24 if bike else 6)):
            tube((0,.025*(-1)**j,0),((R-2*r)*cos(t),0,(R-2*r)*sin(t)),.0017 if bike else .008,steel,n=6)
        if bike:
            for d in (-1,1):oval((d*.236,0,0),(.019,.007,.008),gold)
    parent=root
    if bike:
        C=(0,0,.315);A=(-.139,0,.831);B=(.416,0,.796)
        for u,v,r in [(C,A,.021),(A,B,.018),(C,(.465,0,.662),.027),((.469,0,.65),(.36,0,.96),.024)]:
            tube(u,v,r,paint)
        for d in (-1,1):
            rear=(-.46,d*.052,R)
            tube(rear,C,.014,paint);tube(rear,A,.012,paint)
            tube((.59,d*.054,R),(.465,d*.028,.665),.013,black,.023)
            tube((-.46,-.068,R+d*.044),(0,-.068,.315+d*.086),.004,black)
        ring((-.46,-.068,R),.044,.009,steel,28)
        ring((0,-.068,.315),.086,.008,black,32)
        tube(A,(-.165,0,.923),.015,steel)
        oval((-.14,0,.915),(.132,.079,.031),black)
        tube((.36,0,.96),(.48,0,1.023),.018,black)
        handle=(.48,0,1.023)
        parent=empty('Cranks',C,root)
        for d in (-1,1):
            tube((0,.084*d,0),(.164*d,.084*d,0),.014,steel)
            tube((0,-.068,0),(.085*d,-.068,0),.011,steel)
        w=min(9.0,speed/.82)
        spin(parent,w)
        parent=root
    else:
        for y in (-.046,0,.046):tube((-.334,y,.121),(.333,y,.121),.033,black)
        tube((-.31,-.078,.125),(.325,-.078,.125),.008,paint)
        for d in (-1,1):
            tube((-.42,.055*d,R),(-.26,.055*d,.118),.017,black)
            tube((.49,.055*d,R),(.455,.034*d,.338),.019,black)
        tube((.255,0,.118),(.45,0,.316),.033,paint)
        tube((.456,0,.281),(.344,0,1.274),.025,black)
        tube((.447,0,.36),(.434,0,.48),.028,paint)
        handle=(.344,0,1.274)
        oval((.383,0,1.233),(.025,.042,.032),white)
        oval((-.342,0,.16),(.024,.06,.016),'c52522')
    x,_,z=handle
    tube((x,-.298,z),(x,.298,z),.014,steel)
    def shoe():
        oval((.049,0,-.031),(.138,.052,.053),white,.071)
        oval((.051,0,-.069),(.14,.053,.018),black)
        oval((.02,0,-.012),(.071,.054,.046),top)
        for a in (.041,.061,.081):tube((a,-.036,.018-a*.24),(a,.036,.018-a*.24),.004,white)
    hip=V((-.15,0,1.015) if bike else (-.102,0,1.04))
    lean=.57 if bike else .114
    up=V((sin(lean),0,cos(lean)))
    back=V((-cos(lean),0,sin(lean)))
    shoulder=hip+up*.505
    oval(hip,(.149,.162,.117),pants,lean)
    oval(hip+up*.276,(.141,.193,.311),top,lean)
    oval(hip+up*.416,(.133,.209,.156),top,lean)
    oval(hip+up*.325+back*.177,(.087,.157,.228),bag,lean)
    oval(hip+up*.268+back*.245,(.049,.13,.147),bag,lean)
    tube(hip+up*.283+back*.291+V((0,-.091,0)),hip+up*.283+back*.291+V((0,.091,0)),.008,white)
    for d in (-1,1):
        side=V((0,d,0))
        a=shoulder+side*.18
        hand=V((x,d*.25,z+.021))
        tube((x,d*.194,z),(x,d*.306,z),.024,black)
        elbow=(a+hand)*.5+V((-.061 if bike else -.038,d*.05,-.068 if bike else -.158))
        tube(a,elbow,.073,top,.052)
        oval(a,(.079,.078,.078),top)
        oval(elbow,(.053,.053,.053),top)
        tube(elbow,hand,.05,skin,.031)
        oval(hand,(.052,.046,.038),skin)
        strap=shoulder+side*.122+up*.047
        tube(strap,hip+side*.141+up*.301-back*.104,.024,bag)
        tube(strap,strap+back*.175-up*.103,.023,bag)
        h=hip+side*.116
        if bike:
            # Equal-length two-link inverse kinematics in the sagittal plane.
            q=f'(frame*{w/fps:.9f}+{0 if d==1 else pi:.8f})'
            dx=f'(.099+.164*cos({q}))';dz=f'(.606+.164*sin({q}))'
            alpha=f'atan2({dx},{dz})'
            beta=f'acos(sqrt({dx}**2+{dz}**2)/.83)'
            parent=empty('Thigh',h,root)
            parent.driver_add('rotation_euler',1).driver.expression=f'pi-{alpha}-{beta}'
            tube((0,0,0),(0,0,.415),.093,pants,.062)
            oval((0,0,.415),(.066,.065,.068),pants)
            parent=empty('Shin',(0,0,.415),parent)
            parent.driver_add('rotation_euler',1).driver.expression=f'2*{beta}'
            tube((0,0,0),(0,0,.415),.062,pants,.039)
            parent=empty('Pedal and sneaker',(0,d*.116,.409),root)
            parent.driver_add('location',0).driver.expression=f'-.051+.164*cos({q})'
            parent.driver_add('location',2).driver.expression=f'.409-.164*sin({q})'
            tube((.051,-.052,-.094),(.051,.052,-.094),.014,black)
        else:
            foot=V((d*.166-.082,d*.031,.239))
            knee=(h+foot)*.5+V((.083,d*.015,.006))
            tube(h,knee,.092,pants,.065)
            oval(knee,(.065,.064,.07),pants)
            tube(knee,foot,.062,pants,.04)
            parent=empty('Deck sneaker',foot,root)
        shoe();parent=root
    head=shoulder+V((.097 if bike else .034,0,.173))
    tube(shoulder,head,.062,skin)
    oval(head,(.103,.089,.131),skin)
    oval(head+V((-.028,0,.042)),(.099,.102,.117),hair)
    oval(head+V((.098,0,-.012)),(.022,.017,.024),skin)
    for d in (-1,1):
        oval(head+V((0,d*.087,-.008)),(.021,.015,.032),skin)
        oval(head+V((.094,d*.04,.018)),(.014,.039,.023),black)
        tube(head+V((.087,d*.066,.017)),head+V((-.029,d*.09,.024)),.006,black)
        tube(head+V((-.042,d*.091,.066)),head+V((.041,d*.047,-.102)),.008,black)
    oval(head+V((0,0,.099)),(.135,.113,.079),white if i%2 else paint)
    oval(head+V((.091,0,.068)),(.071,.097,.014),black)
    for y in (-.058,-.021,.021,.058):
        oval(head+V((0,y,.171-2.9*y*y)),(.058,.009,.01),black)
    for link,(v,f,m) in batches.items():
        mesh=bpy.data.meshes.new(link.name+' surfaces')
        mesh.from_pydata(v,[],f)
        ids={}
        for c in dict.fromkeys(m):
            name='Cycle / '+c
            mat=bpy.data.materials.get(name)
            if mat is None:
                mat=bpy.data.materials.new(name)
                rgba=tuple((int(c[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1,)
                mat.diffuse_color=rgba
                mat.use_nodes=True
                bs=mat.node_tree.nodes.get('Principled BSDF')
                bs.inputs['Base Color'].default_value=rgba
                bs.inputs['Roughness'].default_value=.37 if c in (paint,steel) else .62
                if c==steel:bs.inputs['Metallic'].default_value=.76
            ids[c]=len(mesh.materials)
            mesh.materials.append(mat)
        mesh.polygons.foreach_set('material_index',[ids[c] for c in m])
        mesh.polygons.foreach_set('use_smooth',[True]*len(m))
        mesh.update()
        obj=bpy.data.objects.new(link.name+' geometry',mesh)
        s.collection.objects.link(obj)
        obj.parent=link
    return root
