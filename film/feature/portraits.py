"""Independent high resolution stills for full-window, HiDPI and zoom. Never used in the movie."""
from engine import *
from shots import cuts
import subprocess as sp
def plates():
 folder=P/'portraits';folder.mkdir(exist_ok=True)
 missing=[k for k in cuts if not (folder/(k+'.png')).is_file()]
 if not missing:return
 s=load(P/'render.blend')
 s.render.resolution_x=3840;s.render.resolution_y=2160
 s.render.use_motion_blur=False;s.cycles.samples=32
 s.cycles.adaptive_threshold=.049
 if hasattr(s.render,'filter_size'):s.render.filter_size=1.12
 for ob in s.objects:
  if ob.type=='CAMERA':ob.data.dof.use_dof=False
 for key in missing:
  a,bf=cuts[key];frame=(a+bf)//2
  out=folder/(key+'.png')
  tmp=folder/(key+'.part.png')
  render(s,frame,tmp)
  tmp.replace(out)
  print('STILL',key,frame,out.stat().st_size,flush=True)
  status=json.loads((P/'status.json').read_text())
  status.update(status='gallery',stills=len(list(folder.glob('*.png'))))
  q=P/'status.photo';q.write_text(json.dumps(status,indent=2));q.replace(P/'status.json')
if __name__=='__main__':
 plates();os._exit(0)
