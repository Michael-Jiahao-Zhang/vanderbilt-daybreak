from pathlib import Path
import sys,subprocess as sp,os,json,time,fcntl,shutil,hashlib,datetime
from shots import cuts
D=Path('feature').resolve();out=D.parent.parent/'outputs'
lock=(D/'render.lock').open('w')
fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
def completed():
 return sorted(int(i.stem) for i in (D/'record').glob('????.json') if (D/'frames'/(i.stem+'.png')).exists())
def report(status,**extra):
 n=completed()
 agg=[json.loads((D/'record'/f'{j:04d}.json').read_text())['seconds'] for j in n]
 obj=dict(status=status,frames=len(n),total=960,render_seconds=round(sum(agg),2),time=datetime.datetime.now().astimezone().isoformat(),**extra)
 tmp=D/'status.tmp';tmp.write_text(json.dumps(obj,indent=2));tmp.replace(D/'status.json')
 print(obj,flush=True)
if not (D/'render.blend').is_file():shutil.copyfile(out/'Vanderbilt-Pathtraced.blend',D/'render.blend')
count=0
while len(completed())<960:
 was=completed();start=next(i for i in range(1,961) if i not in was)
 stop=next(limit for limit in [240,480,720,960] if limit>=start)
 report('rendering',first=start,last=stop)
 with (D/'logs'/f'cycles-{start:04d}-{int(time.time())}.log').open('w') as log:
  proc=sp.Popen(['blender-env/bin/python','-u','feature/trace.py',str(start),str(stop)],stdout=log,stderr=sp.STDOUT)
  seen=len(was);tick=time.monotonic()
  while proc.poll() is None:
   time.sleep(5)
   emitted=completed()
   if len(emitted)>seen:
    tick=time.monotonic();seen=len(emitted)
    report('rendering',latest=emitted[-1])
   if time.monotonic()-tick>1800:
    proc.terminate()
    try:proc.wait(timeout=45)
    except sp.TimeoutExpired:proc.kill();proc.wait()
    break
 count=0 if len(completed())>len(was) else count+1
 if count>=3:
  report('stopped',reason='repeated error',first=start);sys.exit(1)
 if proc.returncode:time.sleep(12)
report('mastering')
sp.run(['./py','feature/mastering.py'],check=True)
report('complete')
