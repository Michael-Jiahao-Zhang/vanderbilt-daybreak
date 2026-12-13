import subprocess as sp, numpy as np, sys, json
from pathlib import Path
from shots import shots,cuts
f=sys.argv[1]
n=int(sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',f]))
raw=sp.check_output(['ffmpeg','-v','error','-xerror','-threads','4','-i',f,'-vf','scale=480:270:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-'])
imgs=np.frombuffer(raw,dtype='uint8').reshape(n,270,480)
def blink(x):
 p,q=x[1:-1]-x[:-2],x[1:-1]-x[2:]
 return np.maximum(np.sign(p*q)*np.minimum(abs(p),abs(q)),0)
stats={}
for key,(a,b) in cuts.items():
 if b>n:break
 x=imgs[a-1:b].astype('f')
 if key=='isis' and n==648:
  assert x[-1].mean()<1 and (np.diff(x[-12:].mean((1,2)))<=.02).all()
  x=x[:57]
 if key=='gold':
  assert x[-1].mean()<1
  x=x[:73]
 d=np.abs(np.diff(x,axis=0)).mean((1,2))
 flash=blink(x.mean((1,2)))
 jumps=blink(x.reshape(len(x),15,18,24,20).mean((2,4)))
 stats[key]=dict(start=a,end=b,avg=float(d.mean()),motionMin=float(d.min()),motionMax=float(d.max()),maxGlobalImpulse=float(flash.max()),blockImpulse99=float(np.percentile(jumps,99)),peakBlock=float(jumps.max()),at=int(np.unravel_index(jumps.argmax(),jumps.shape)[0]+a+1))
 print(key,*(round(v,3)for v in list(stats[key].values())[2:]))
 assert d.min()>.015 and max(flash)<3
with open('feature/master/'+Path(f).stem+'-review.json','w') as fp:json.dump(stats,fp,indent=1)
