from engine import *
from shots import *
import finishes,botany,ensemble
from math import sin,cos,pi,radians,tan
s=load(orig)
s.timeline_markers.clear()
b.context.preferences.filepaths.save_version=0
sun=s.objects['Midmorning sun']
sun.animation_data_clear();sun.data.animation_data_clear()
s.world.animation_data_clear()
s.world.mist_settings.start=112;s.world.mist_settings.depth=485;s.world.mist_settings.falloff='LINEAR'
s.view_layers[0].use_pass_mist=True
s.use_nodes=True;nt=s.node_tree;nt.nodes.clear()
rl=nt.nodes.new('CompositorNodeRLayers');out=nt.nodes.new('CompositorNodeComposite')
k=nt.nodes.new('CompositorNodeMath');k.operation='MULTIPLY';k.location=(280,-210)
h=nt.nodes.new('CompositorNodeMixRGB');h.location=(510,120);out.location=(755,120)
nt.links.new(rl.outputs['Mist'],k.inputs[0]);nt.links.new(k.outputs[0],h.inputs[0]);nt.links.new(rl.outputs['Image'],h.inputs[1]);nt.links.new(h.outputs[0],out.inputs[0])
def camvec(x,y,z):return Vector((x,-z,y))
coll=b.data.collections.new('Director | Independent Cycles takes');s.collection.children.link(coll)
up=Vector((0,0,1))
for j,(key,secs,title,v,move,d,e,depth,stop) in enumerate(shots):
 a,bf=cuts[key]
 name=f'{j+1:02d} | {title}'
 lens=b.data.cameras.new(name)
 cam=b.data.objects.new(name,lens);coll.objects.link(cam)
 lens.sensor_fit='VERTICAL';lens.sensor_height=24;lens.clip_start=.075;lens.clip_end=8000
 lens.lens=12/tan(radians(v[6]/2))
 lens.dof.use_dof=True;lens.dof.aperture_fstop=stop;lens.dof.aperture_blades=9
 cam.rotation_mode='QUATERNION'
 mid=camvec(*v[:3]);aim=camvec(*v[3:6])
 forward=(aim-mid).normalized();right=forward.cross(up).normalized()
 dx,lift,push,slide,tilt=move
 old=None
 for f in range(a-2,bf+3):
  t=(f-a+.5)/(secs*24)
  u=t+.21*t*(1-t)*(2*t-1)-.5
  arc=(1-4*u*u)
  drift=arc*.037*math.hypot(push,dx)
  cam.location=mid+u*(dx*right+up*lift+push*forward)+drift*(forward if abs(dx)>abs(push) else right)+up*arc*.052*lift
  target=aim+u*(right*slide+up*tilt)
  rot=(target-cam.location).to_track_quat('-Z','Y')
  if old and old.dot(rot)<0:rot.negate()
  old=rot;cam.rotation_quaternion=rot
  lens.dof.focus_distance=depth-push*u
  cam.keyframe_insert(data_path='location',frame=f);cam.keyframe_insert(data_path='rotation_quaternion',frame=f)
  lens.keyframe_insert(data_path='dof.focus_distance',frame=f)
 for f in (a,bf):
  sun.rotation_euler=(-Vector(d)).to_track_quat('-Z','Y').to_euler();sun.keyframe_insert(data_path='rotation_euler',frame=f)
  sun.data.energy=e;sun.data.color=(1,.823,.653) if key!='gold' else (1,.62,.365)
  sun.data.keyframe_insert(data_path='energy',frame=f);sun.data.keyframe_insert(data_path='color',frame=f)
  k.inputs[1].default_value=.37 if key=='gold' else .35 if key=='ingram' else .065
  h.inputs[2].default_value=(1.20,.926,.702,1) if key=='gold' else (.677,.754,.862,1)
  k.inputs[1].keyframe_insert(data_path='default_value',frame=f)
  h.inputs[2].keyframe_insert(data_path='default_value',frame=f)
 s.timeline_markers.new(name,frame=a).camera=cam
for item in [sun,sun.data,nt]:
 for curve in item.animation_data.action.fcurves:
  for keypoint in curve.keyframe_points:keypoint.interpolation='CONSTANT'
s.view_settings.exposure=.235
sun.data.angle=radians(1.48)
finishes._NAMES+=('peabody library','bronson ingram','engineering and science','old gym','isis building')
finishes.apply(s);botany.apply(s)
trees=0
for ob in s.objects:
 if ob.type!='MESH' or not ob.name.startswith('Tree '):continue
 x,y,_=ob.matrix_world.translation
 if not any((x-a)**2+(y-b0)**2 < r*r for a,b0,r in [(274,-505,33),(-50,370,25),(576,-458,17),(265,-279,25),(-369,-195,31),(814,-16,22)]):continue
 # Slight coherent lean at the root, master branches maintain their original shape.
 mat=ob.rotation_euler.to_quaternion() if ob.rotation_mode!='QUATERNION' else ob.rotation_quaternion.copy()
 ob.rotation_mode='QUATERNION';wave=x*.16+y*.08
 for fr in range(-8,978,12):
  phase=wave+fr*.064
  bend=.0019*sin(phase)+.00075*sin(fr*.113+wave*.2)
  ob.rotation_quaternion=Quaternion((.23,.93,0),bend)@mat
  ob.keyframe_insert(data_path='rotation_quaternion',frame=fr)
 trees+=1
print('WIND',trees)
ensemble.apply(s)
s.frame_set(1);s.camera=coll.objects[0]
s['Controls']='12 animated cameras. Frames 1–960, 24 fps, 3840 × 2160. Full path tracing including animated students, bicycles and scooters.'
s['Notes']='No projected plates. Titles and sound are composited separately. Original modeled architecture and approximate landscape.'
s.render.filepath='//Daybreak-frames/shot-'
for screen in b.data.screens:
 for ar in screen.areas:
  if ar.type=='VIEW_3D':
   sp=ar.spaces.active;sp.camera=s.camera;sp.region_3d.view_perspective='CAMERA'
for j,(name,(a,bf)) in enumerate(cuts.items()):
 s.frame_set(a);cam=s.camera
 assert cam==coll.objects[j],(name,cam.name)
 pos=cam.matrix_world.copy()
 s.frame_set(bf);assert s.camera==cam and s.camera.matrix_world!=pos
 print('SHOT',name,a,bf,cam.name)
s.frame_set(1)
assert len(s.timeline_markers)==12
b.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
print('SAVED',dest,flush=True)
if 'preview' in sys.argv:
 s.render.resolution_percentage=25;s.cycles.samples=5;s.cycles.adaptive_min_samples=3
 for name in ['wyatt','library','esb','isis','ingram','gym','gold','tower','crown','sony','arch','dial']:
  a,bf=cuts[name]
  render(s,(a+bf)//2,P/'test'/(name+'.png'))
os._exit(0)
