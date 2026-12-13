import datetime,struct,shutil
from engine import *
from shots import cuts
def sha(p):
 with open(p,'rb') as src:return hashlib.file_digest(src,'sha256').hexdigest()
def save(path,rec):
 tmp=path.with_suffix('.tmp')
 tmp.write_text(json.dumps(rec,ensure_ascii=False,indent=1))
 tmp.replace(path)
def run():
 if not (P/"portraits/complete").exists():
  import subprocess
  if subprocess.run([sys.executable,"-u",str(P/"portraits.py")]).returncode==0:(P/"portraits/complete").touch()
 source=P/'render.blend'
 fingerprint=sha(source)
 s=load(source)
 assert s.frame_start==1 and s.frame_end==960 and len(s.timeline_markers)==12 and s.render.engine=='CYCLES'
 assert s.render.resolution_x==1920 and s.render.resolution_y==1080 and s.render.resolution_percentage==100
 assert len([i for i in b.data.images if not i.packed_file and i.source=='FILE'])==0
 assert not any(t.type=='IMAGE' for t in s.node_tree.nodes)
 expected={f:k for k,(a,z) in cuts.items() for f in range(a,z+1)}
 assert len(expected)==960
 assert not s.render.use_simplify
 first=int(sys.argv[1]);last=int(sys.argv[2])
 for f in range(first,last+1):
  name=f'{f:04d}';dst=P/'frames'/(name+'.png');stamp=P/'record'/(name+'.json')
  if stamp.is_file() and dst.is_file():
   r=json.loads(stamp.read_text())
   if r['frame']==f and r['source']==fingerprint and r['sha256']==sha(dst):continue
  free=shutil.disk_usage(P).free
  if free<18*1024**3:raise OSError('Low disk space')
  temp=dst.with_suffix('.rendering.png')
  t=time.monotonic()
  render(s,f,temp)
  dur=time.monotonic()-t
  camera=s.camera
  assert camera.name.startswith(f'{list(cuts).index(expected[f])+1:02d} |')
  invalid=[ob.name for ob in s.objects if ob.animation_data and any(not v.is_valid for v in ob.animation_data.drivers)]
  if invalid:raise RuntimeError(f'Driver error {invalid[:3]}')
  with open(temp,'rb') as h:
   assert h.read(8)==b'\x89PNG\r\n\x1a\n'
   h.seek(16);assert struct.unpack('>IIBB',h.read(10))==(1920,1080,16,2)
   h.seek(-8,2);assert h.read(4)==b'IEND'
  temp.replace(dst)
  rec={'source':fingerprint,'frame':f,'shot':expected[f],'width':1920,'height':1080,'fps':24,'lens':camera.data.lens,'camera':camera.name,'matrix':[list(v)for v in camera.matrix_world],'engine':s.render.engine,'version':b.app.version_string,'device':s.cycles.device,'max_samples':s.cycles.samples,'adaptive_threshold':s.cycles.adaptive_threshold,'shutter':s.render.motion_blur_shutter,'bytes':dst.stat().st_size,'seconds':round(dur,3),'finished':datetime.datetime.now().astimezone().isoformat(),'sha256':sha(dst)}
  save(stamp,rec)
  print('VERIFIED',f,expected[f],rec['seconds'],rec['sha256'],flush=True)
 print('BATCH COMPLETE',first,last,flush=True)
if __name__=='__main__':
 run();os._exit(0)
