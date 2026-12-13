import * as T from 'three'
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js'
import daylight from './skies/kloofendal_48d_partly_cloudy_puresky.hdr'
import dusk from './skies/qwantani_dusk_2_puresky.hdr'
import grassBytes from './materials/leafy_grass_diff.jpg'
// Solar azimuth and elevation are matched to the light. No scenery is baked into the view.
export function skyTexture(golden) {
 const bytes=golden?dusk:daylight
 const raw=new HDRLoader().setDataType(T.HalfFloatType).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
 const t=new T.DataTexture(raw.data,raw.width,raw.height,T.RGBAFormat,T.HalfFloatType)
 t.colorSpace=T.LinearSRGBColorSpace
 t.wrapS=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.flipY=false;t.needsUpdate=true
 return t
}
export async function lawnTexture(){
 const image=await createImageBitmap(new Blob([grassBytes],{type:'image/jpeg'}))
 const t=new T.Texture(image);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 t.needsUpdate=true
 return t
}
export const skyCode=`
varying vec3 dir;
uniform sampler2D panorama,cloudDeck;
uniform float evening;
uniform vec3 rim,sunPosition;
void main(){
 vec3 d=normalize(dir);
 vec3 sun=normalize(sunPosition);
 float elev=asin(max(0.,d.y)),alt=asin(sun.y);
 float relative=atan(d.z,d.x)-atan(sun.z,sun.x);
 float sunH=mix(.8376,.2209,evening);
 float tilt=elev<alt?elev*sunH/alt:sunH+(elev-alt)*(1.570796-sunH)/(1.570796-alt);
 vec2 uv=vec2(relative/6.283185+mix(.59473,.59131,evening),.5-tilt/3.141592);
 vec3 capture=texture2D(panorama,uv).rgb;
 float l=dot(capture,vec3(.2126,.7152,.0722));
 float s=max(dot(d,sun),0.);
 // Keep the directional dusk panorama. Blend in optical density from
 // the measured cloud deck, using the same sun-relative azimuth.
 vec3 cool=mix(capture,vec3(l),.047)*vec3(.96,1.125,1.35)*1.33/(1.+.146*l);
 vec3 deck=texture2D(cloudDeck,vec2(relative/6.283185+.59473,.5-elev/3.141592)).rgb;
 float opticalCloud=smoothstep(.084,.455,dot(deck,vec3(.45,.45,.10)));
 vec3 warm=capture/(1.+l*.36)*mix(vec3(.43,.59,.72),vec3(.86,.69,.57),smoothstep(.28,1.,s));
 vec3 scatterTint=mix(vec3(.27,.385,.64),vec3(1.29,.75,.43),pow(s,4.));
 float cloudDepth=mix(.55,1.07,opticalCloud);
 warm=mix(warm*cloudDepth,scatterTint*(.50+.67*opticalCloud),.29);
 warm+=vec3(1.,.45,.17)*(.17+.22*opticalCloud)*pow(s,6.);
 vec3 c=mix(cool,warm,evening);
 c+=mix(vec3(1.,.93,.8),vec3(1.,.53,.158),evening)*(.23*pow(s,12.)+1.96*pow(s,701.)+28.*pow(s,38500.));
 if(d.y<0.)c=mix(c,vec3(.126,.152,.167),smoothstep(0.,.29,-d.y));
 gl_FragColor=vec4(min(c,vec3(28.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb=mix(rim,gl_FragColor.rgb,smoothstep(-.034,.094,d.y));
}`
