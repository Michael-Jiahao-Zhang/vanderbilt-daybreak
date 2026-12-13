from pathlib import Path
import os,sys,json,math,time,hashlib
import bpy as b
from mathutils import Vector,Quaternion
P=Path(__file__).resolve().parent
OUT=P.parent.parent/'outputs'
orig=OUT/'Vanderbilt-Cycles.blend'
dest=OUT/'Vanderbilt-Pathtraced.blend'
def load(source):
 b.ops.wm.open_mainfile(filepath=str(source))
 pref=b.context.preferences.addons['cycles'].preferences
 pref.compute_device_type='METAL';pref.refresh_devices()
 print('Devices:',[(d.type,d.name) for d in pref.devices],flush=True)
 for d in pref.devices:d.use=d.type=='METAL'
 scene=b.context.scene
 s=scene.cycles
 s.device='GPU'
 s.use_auto_tile=False
 s.denoiser='OPENIMAGEDENOISE';s.denoising_use_gpu=True
 s.denoising_prefilter='FAST';s.denoising_input_passes='RGB_ALBEDO_NORMAL'
 s.use_denoising=True;s.use_adaptive_sampling=True
 s.use_animated_seed=False;s.seed=19321
 s.adaptive_min_samples=6;s.adaptive_threshold=.06
 s.samples=24
 s.max_bounces=3;s.diffuse_bounces=2;s.glossy_bounces=2;s.transparent_max_bounces=14
 scene.render.engine='CYCLES';scene.render.resolution_percentage=100
 scene.render.use_persistent_data=True
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_depth='16';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.compression=18
 scene.render.use_motion_blur=True;scene.render.motion_blur_shutter=.48
 scene.render.resolution_x=1920;scene.render.resolution_y=1080
 scene.render.use_file_extension=True
 return scene
def render(s,f,path):
 t=time.monotonic();s.frame_set(f);s.render.filepath=str(path)
 print('FRAME',f,s.camera.name,tuple(s.camera.location),s.camera.data.lens,s.cycles.samples,flush=True)
 assert b.ops.render.render(write_still=True)=={'FINISHED'}
 print('WROTE',f,round(time.monotonic()-t,2),flush=True)
if __name__=='__main__':
 s=load(orig)
 for i in [99,100,3]:
  render(s,i,P/'test'/f'speed{i}.png')
 os._exit(0)
