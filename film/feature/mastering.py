"""Run from work/. --proof exercises titles, chapters and mux from small test stills, never published."""
import os,json,sys,struct,subprocess as sp,hashlib
from pathlib import Path
from shots import shots,cuts
from PIL import Image
import numpy as np
D=Path('feature');out=Path('../outputs');proof='--proof' in sys.argv
P=D/('proof' if proof else 'master');P.mkdir(exist_ok=True)
W,H=(640,360) if proof else (1920,1080)
def sha(f):
 with open(f,'rb') as src:return hashlib.file_digest(src,'sha256').hexdigest()
def verify():
 records=[];fingerprint=sha(D/'render.blend')
 for k,(a,z) in cuts.items():
  for i in range(a,z+1):
   p=D/'frames'/f'{i:04d}.png'
   r=json.loads((D/'record'/f'{i:04d}.json').read_text())
   assert (r['frame'],r['shot'],r['engine'],r['source'],r['fps'],r['bytes'])==(i,k,'CYCLES',fingerprint,24,p.stat().st_size)
   assert r['sha256']==sha(p) and (r['width'],r['height'])==(1920,1080),i
   records.append(r)
 assert len(set(r['sha256'] for r in records))==len(set(str(r['matrix']) for r in records))==len(records)==960
 (out/'Vanderbilt-Pathtraced-Frames.json').write_text(json.dumps(records,ensure_ascii=False,indent=1))
def run(*cmd):
 sp.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-xerror','-y',*map(str,cmd)],check=True)
def parts(buf,a,z):
 while a+8<=z:
  size,kind=struct.unpack_from('>I4s',buf,a)
  assert size>=8 and a+size<=z
  yield kind,a+8,a+size
  a+=size
def validate(f,w,h,subs=True):
 if subs:
  import mmap
  with open(f,'r+b') as stream,mmap.mmap(stream.fileno(),0) as b:
   count=0
   for kind,a,z in parts(b,0,len(b)):
    if kind!=b'moov':continue
    for q,i,j in parts(b,a,z):
     if q==b'trak' and b'Landmarks' in b[i:j] and b'tx3g' in b[i:j]:
      for typ,lo,hi in parts(b,i,j):
       if typ==b'tkhd':b[lo+3]&=254;count+=1
   assert count==1
 info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-show_chapters','-of','json',f]))
 v,a,*rest=info['streams']
 assert (v['width'],v['height'],v['nb_frames'],v['avg_frame_rate'],v['color_space'])==(w,h,'960','24/1','bt709'),v
 assert abs(float(a['duration'])-40)<.025 and a['channels']==2 and abs(float(v['duration'])-40)<.002
 if subs:assert len(info['chapters'])==12 and rest[0]['disposition']['default']==0
 raw=sp.check_output(['ffmpeg','-v','error','-xerror','-threads','5','-i',f,'-map','0:v:0','-vf','scale=160:90:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-'])
 frames=np.frombuffer(raw,'uint8').reshape(960,90,160)
 lum=frames.mean((1,2));diff=np.abs(np.diff(frames.astype('int16'),axis=0)).mean((1,2))
 assert np.all((lum[:939]>12)&(lum[:939]<240)) and (proof or np.all(diff[:938]>0))
 report=dict(width=w,height=h,frames=len(lum),audio_seconds=float(a['duration']),min_motion=float(diff[:938].min()),sha256=sha(f),size=f.stat().st_size,chapters=len(info['chapters']))
 (P/(f.stem+'.json')).write_text(json.dumps(report,indent=2))
 print(f,report,flush=True)
def titles():
 for num in (1,2):
  im=Image.open(f'cinema/title{num}.png').convert('RGBA').resize((W,H),Image.Resampling.LANCZOS)
  x=np.linspace(0,1,W,dtype='f')[None,:];y=np.linspace(0,1,H,dtype='f')[:,None]
  alpha=125*np.clip((y-.5)*2.6,0,1)*np.clip(1.42-2.4*x,0,1) if num==1 else np.broadcast_to(77+62*y**4,(H,W))
  bg=Image.new('RGBA',(W,H),(6,12,14,0));bg.putalpha(Image.fromarray(alpha.astype('uint8')))
  bg.alpha_composite(im);bg.save(P/f't{num}.png')
 chap=';FFMETADATA1\ntitle=Vanderbilt • The Hills at Daybreak\n';srt=''
 for n,(key,secs,title,*_) in enumerate(shots,1):
  a,z=cuts[key];start=(a-1)//24;end=z//24
  chap+=f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={start*1000}\nEND={end*1000}\ntitle={title}\n'
  srt+=f'{n}\n00:00:{start:02d},080 --> 00:00:{end-1:02d},820\n{title}\n\n'
 (P/'cuts.txt').write_text(chap);(P/'labels.srt').write_text(srt)
def main():
 if proof:
  for k,(a,z) in cuts.items():
   Image.open(D/'test'/f'{k}.png').convert('RGB').resize((W,H)).save(P/f'{k}.png')
   for i in range(a,z+1):
    file=P/f'{i:04d}.png'
    if not file.exists():file.symlink_to(k+'.png')
 else:verify()
 titles()
 src=(P if proof else D/'frames')/'%04d.png'
 # Match the edge contrast at the switch between supersampled and native 1080p.
 graph="[0:v]scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd,format=yuv444p,gblur=sigma=0.32:steps=3:enable='lt(n,61)',unsharp=3:3:0.24:enable='gte(n,61)',hqdn3d=0.45:0.35:1.5:1.1,vignette=angle=0.245[b];"
 for n,t,u in [(1,4.12,6.32),(2,36.18,39.21)]:
  graph+=f'[{n}:v]scale=out_color_matrix=bt709,format=yuva444p,fade=in:st={t}:d=0.58:alpha=1,fade=out:st={u}:d=0.59:alpha=1[t{n}];'
 graph+='[b][t1]overlay=shortest=1:format=yuv444[o];[o][t2]overlay=shortest=1:format=yuv444,fade=out:st=39.125:d=0.833,format=yuv420p[v]'
 enc=['-c:v','libx264','-threads','7','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart']
 sub=['-c:s','mov_text','-metadata:s:s:0','handler_name=Landmarks','-metadata:s:s:0','language=eng','-disposition:s:0','0']
 fn=P/'master.mp4'
 run('-filter_complex_threads',4,'-threads',4,'-framerate',24,'-start_number',1,'-i',src,'-loop',1,'-framerate',24,'-i',P/'t1.png','-loop',1,'-framerate',24,'-i',P/'t2.png','-i','cinema/sound.wav','-f','ffmetadata','-i',P/'cuts.txt','-i',P/'labels.srt','-filter_complex',graph,'-map','[v]','-map','3:a','-map','5:s','-map_metadata',4,'-map_chapters',4,*enc,'-preset','fast','-crf','14.7','-c:a','aac','-b:a','320k',*sub,fn)
 validate(fn,W,H)
 if proof:return
 hd=fn;web=P/'daybreak.mp4'
 for rate in [4250,3800]:
  run('-i',hd,'-map','0:v','-map','0:a','-map_chapters',-1,*enc,'-preset','slow','-b:v',str(rate)+'k','-maxrate',str(rate+100)+'k','-bufsize','6200k','-c:a','aac','-b:a','192k',web)
  if web.stat().st_size<24*1024**2:break
 validate(web,1920,1080,False)
 os.replace(fn,out/'Vanderbilt-Pathtraced-HD.mp4')
if __name__=='__main__':main()
