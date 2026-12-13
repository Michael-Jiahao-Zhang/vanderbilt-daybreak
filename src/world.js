import {classroom} from './people/live.js'
import {roadbed} from './roadbed.js'
import {midtown} from './midtown.js'
import {patina,quarry,finishWear} from './patina.js'
import {roofDetail,classifyDeck,deckMaterial} from './roof-detail.js'
import {upperFloors} from './upper.js'
import {walkwayLighting} from './lamp-light.js'
import {contactPass} from './ground-light.js'
import {lawnMaterial,panelEdges,stonework} from './surfaces.js'
import {barkMaps} from './foliage-bark.js'
import {measurePanes} from './glazing.js'
import {skyTexture,lawnTexture,skyCode} from './atmosphere.js'
import {touches} from './handrails.js'
import {floorHeight,permits} from './footsteps.js'
import {cinema,reflect} from './cinema.js'
import {meadow} from './grass.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {grove} from './grove.js'
import alt from './alt.json'
import trees from './trees.json'
import plan from './plan.json'
import views from './views.json'
export {plan,views}
const N=alt.w/5,M=alt.h/5,A=alt.y,clamp=T.MathUtils.clamp,pi=Math.PI
export function ground(x,z){
 let i=clamp((x-alt.x)/5,0,N-1.001),j=clamp((z-alt.z)/5,0,M-1.001),b=(i|0)+(j|0)*N,u=i%1,v=j%1
 return A[b]*(1-u)*(1-v)+A[b+1]*u*(1-v)+A[b+N]*v*(1-u)+A[b+N+1]*v*u
}
function blocked(x,z){
 return walls.some(([left,right,top,bottom,p])=>{
  if(x<left||x>right||z<top||z>bottom)return false
  let inside=false
  for(let j=0,k=p.length-1;j<p.length;k=j++){
   const [a,b]=p[j],[u,v]=p[k]
   if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
  }
  return inside
 })
}
const walls=plan.b.filter(([p,n,q,id])=>id!=='187083441'&&id!=='649567381').map(([p])=>{
 let xs=p.map(a=>a[0]),zs=p.map(a=>a[1])
 return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),p]
})
const skyV='varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const skyF=skyCode
export async function create(canvas,data,notify){
 const low=matchMedia('(max-width:760px)').matches||navigator.deviceMemory<6
 // Stable Vogel kernel suppresses screen-fixed PCF noise on handrails and fine stonework.
 if(!low){
  T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(/float phi = interleavedGradientNoise\( gl_FragCoord.xy \) \* PI2;\s*shadow = \([\s\S]*?\) \* 0.2;/,
   'float phi = 0.46; shadow=0.; for(int tap=0;tap<13;tap++){shadow+=texture(shadowMap,vec3(shadowCoord.xy+vogelDiskSample(tap,13,phi)*radius,shadowCoord.z));} shadow*=1./13.;')
 }
 const R=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.12,6500)
 R.setPixelRatio(Math.min(devicePixelRatio,low?1.35:Math.max(1,Math.min(2,Math.sqrt(5529600/Math.max(1,innerWidth*innerHeight)))))); R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false
 R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.01
 scene.background=new T.Color(0xd4e1e6)
 scene.fog=new T.FogExp2(0xd0d6dc,.00048)
 let evening=false
 const skyDay=skyTexture(false),skyDusk=skyTexture(true),lawn=await lawnTexture()
 const skyParams={cloudDeck:{value:skyDay},panorama:{value:skyDay},rim:{value:scene.fog.color.clone().convertLinearToSRGB()},evening:{value:0},sunPosition:{value:new T.Vector3(.82,.64,-.29)}}
 let sky=new T.Mesh(new T.SphereGeometry(5000,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyParams,vertexShader:skyV,fragmentShader:skyF}))
 sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky)
 const skyScene=new T.Scene(),smallSky=sky.clone();smallSky.scale.setScalar(.001);skyScene.add(smallSky)
 const pm=new T.PMREMGenerator(R)
 const noonEnv=pm.fromScene(skyScene,.035,.1,10).texture
 smallSky.material.uniforms.panorama.value=skyDusk;skyParams.evening.value=1
 const duskEnv=pm.fromScene(skyScene,.035,.1,10).texture
 smallSky.material.uniforms.panorama.value=skyDay;skyParams.evening.value=0
 scene.environment=noonEnv;scene.environmentIntensity=.233;pm.dispose()
 const sun=new T.DirectionalLight(0xffead0,3.61)
 sun.castShadow=true;scene.add(sun,sun.target)
 const shadow=sun.shadow
 shadow.mapSize.setScalar(low?2048:4096)
 shadow.radius=1.5;shadow.intensity=.97
 const hemi=new T.HemisphereLight(0xc8ddff,0xf1d8bc,.81);scene.add(hemi)
 let lightFill=new T.DirectionalLight(0xc3dcff,.22);lightFill.position.set(-80,50,80);scene.add(lightFill)
 notify(.3)
 const loader=new GLTFLoader()
 loader.register(parser=>({name:'runtime-grove',beforeRoot(){for(const n of parser.json.nodes)if(n.name==='GROVE')n.children=[]}}))
 const {scene:model}=await loader.parseAsync(data,'')
 if(!low)measurePanes(model)
 roofDetail(T,model,low)
 midtown(T,model,alt,skyParams.evening)
 notify(.68)
 const smallMaps=[],facades=[]
 let unique=new Set()
 model.traverse(o=>{
  if(!o.isMesh)return
  let m=o.material
  if(!o.isInstancedMesh&&/^(plain|brick|glass|stone|limestone|concrete|hbPane|window[0-9]+)$/.test(m.name))facades.push(o)
  o.receiveShadow=true;o.castShadow=m.name!=='terrain'&&!m.name.startsWith('sign')
  if(m.name.startsWith('sign')&&m.emissiveMap)m.emissiveIntensity=evening?2.45:1.24
  if(m.name==='foliar'){
   m.roughness=.76;m.side=T.DoubleSide
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`vec3 leafBack=.064*diffuseColor.rgb*vec3(.99,1.07,.82);
     #if NUM_DIR_LIGHTS > 0
      leafBack+=diffuseColor.rgb*.21*directionalLights[0].color*max(0.,dot(-normal,directionalLights[0].direction));
     #endif
     outgoingLight+=leafBack;
     #include <opaque_fragment>`)
   }
  }
  if(m.name==='foyerPane'){o.castShadow=false;m.depthWrite=false;m.envMapIntensity=.68}
  if(m.name==='foyerLight')m.emissiveIntensity=2.25
  if(m.name==='hbPane'){
   o.castShadow=false;m.depthWrite=false;m.envMapIntensity=1.15;m.side=T.DoubleSide
  }
  if(m.name==='hbScreen'&&!low){
   // A punched metal scrim. Fade the tiny perforations before the pixel
   // footprint reaches their pitch, retaining large-scale seams and mullions.
   m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 panelP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n panelP=position;')
    s.fragmentShader='varying vec3 panelP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec2 q=vec2(dot(panelP.xz,vec2(.8660254,-.5)),panelP.y)*vec2(17.,21.);
       float attenuation=smoothstep(.18,.83,max(fwidth(q.x),fwidth(q.y)));
       q.x+=mod(floor(q.y),2.)*.5;
       float aperture=smoothstep(.245,.33,length(fract(q)-.5));
       diffuseColor.rgb*=mix(.30+.97*aperture,.986,attenuation);`)
   }
  }
  quarry(T,o)
  if(!low)panelEdges(o)
  if(!low&&/^window[0-4]$/.test(m.name))upperFloors(T,o,skyParams.evening)
  if(!low&&m.name==='concrete')classifyDeck(T,o.geometry,ground)
  if(unique.has(m))return
  unique.add(m)
  if(low && m.map && m.name==='terrain' && m.map.image.width>4096 && window.createImageBitmap){
   const source=m.map.image
   smallMaps.push(createImageBitmap(source,{resizeWidth:4096,resizeHeight:3584,resizeQuality:'high'}).then(sm=>{
     m.map.image=sm;m.map.needsUpdate=true;source.close?.()
   }).catch(()=>{}))
  }
  if(m.map)m.map.anisotropy=Math.min(R.capabilities.getMaxAnisotropy(),m.name==='terrain'?12:10)
  if(!m.normalMap&&['roof','wood','plaza'].includes(m.name)){m.bumpMap=m.map;m.bumpScale=.019}
  if(m.normalMap){
   m.normalMap.anisotropy=low?4:10
   const mult={brick:'1.89,1.43,1.26',stone:'1.34,1.48,1.63',limestone:'1.26,1.27,1.31',wood:'1.54,1.48,1.39',concrete:'2.24,2.27,2.65',asphalt:'1.49',paver:'3.35,3.81,4.34'}[m.name]||'1.'
   m.onBeforeCompile=s=>{
    // Restrict microcontrast at distance without erasing mortar or edge detail.
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    vec4 albedo=texture2D(map,vMapUv);
    vec3 medium=textureLod(map,vMapUv,clamp(log2(max(1.,length(fwidth(vMapUv)*vec2(textureSize(map,0))))*.55)+1.3,1.45,9.)).rgb;
    albedo.rgb=mix(albedo.rgb,medium,${m.name==='stone'?'.39':m.name==='asphalt'?'.33':'.18'});
    diffuseColor.rgb*=albedo.rgb*vec3(${mult});`)
    if(!low){
      patina(s,m.name)
      if(m.name==='concrete')deckMaterial(s)
    }
   }
  }
  if(m.name==='glass'){
   m.envMapIntensity=.5
   m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 ref=reflect(-normalize(vViewPosition),normalize(vNormal));
    float hy=(vec4(ref,0.)*viewMatrix).y;
    diffuseColor.rgb+=mix(vec3(.008,.019,.015),vec3(.084,.159,.202),smoothstep(-.12,.36,hy));`)}
  }
  if(m.name==='terrain'||m.name==='grass')m.onBeforeCompile=s=>lawnMaterial(s,lawn,m.name==='grass',groundMaterial.map)
 })
 await Promise.all(smallMaps)
 scene.add(model)
 const groundMaterial=[...unique].find(m=>m.name==='terrain')
 let foliage=grove(T,scene,trees,await barkMaps(T,low),ground)
 const lanterns=walkwayLighting(scene,model,unique,low,ground)
 const localLight=contactPass(R,model,alt,low)
 const streets=roadbed(T,scene,unique,alt)
 const grass=meadow(T,scene,groundMaterial.map,ground,localLight)
 const paper=document.createElement('canvas');paper.width=1024;paper.height=896
 const ctx=paper.getContext('2d')
 ctx.fillStyle='#000';ctx.fillRect(0,0,1024,896);ctx.fillStyle='#fff';ctx.filter='blur(17px)'
 for(const ring of [plan.outline,[[512,501],[454,192],[606,-47],[854,-65],[838,110],[655,600],[515,604]]]){
  ctx.beginPath();ring.forEach(([x,z])=>ctx.lineTo((x+1360)*.4,(z+960)*.4));ctx.closePath();ctx.fill()
 }
 // Attenuate the medical district in the aerial view.
 ctx.fillStyle='rgba(0,0,0,.43)';ctx.filter='blur(22px)'
 ctx.beginPath();for(const [x,z] of [[-265,204],[-160,214],[-125,181],[-61,182],[-62,105],[194,130],[123,674],[-197,751],[-281,711]])ctx.lineTo((x+1360)*.4,(z+960)*.4)
 ctx.closePath();ctx.fill()
 const renderCinema=cinema(R,scene,cam,low),reflection=reflect(R,scene,[...unique].find(m=>m.name==='glass'),low,[...unique].find(m=>m.name==='foyerPane'),[...unique].find(m=>m.name==='hbPane'))
 scene.traverse(o=>{if(o.isMesh && o.name.startsWith('Arboretum') && (o.material.isMeshStandardMaterial||o.material.isMeshLambertMaterial))unique.add(o.material)})
 const mask=new T.CanvasTexture(paper);mask.flipY=false
 // Canopy and footprint masks provide off-screen ground contact even when
 // the moving high-detail contact atlas is beyond its 128 m footprint.
 const veil=document.createElement('canvas')
 veil.width=2048;veil.height=1792
 const vc=veil.getContext('2d')
 vc.fillStyle='#fff';vc.fillRect(0,0,2048,1792)
 vc.setTransform(.8,0,0,.8,1088,768)
 vc.fillStyle='#707070';vc.beginPath()
 for(const [points] of plan.b){
   for(let j=0;j<points.length;j++)vc[j?'lineTo':'moveTo'](...points[j])
   vc.closePath()
 }
 vc.fill()
 // One shared radial brush. Preserve local openings between crowns.
 const brush=document.createElement('canvas');brush.width=brush.height=48
 const bc=brush.getContext('2d'),fade=bc.createRadialGradient(24,24,0,24,24,24)
 fade.addColorStop(0,'rgba(0,0,0,.44)');fade.addColorStop(.5,'rgba(0,0,0,.24)');fade.addColorStop(1,'rgba(0,0,0,0)')
 bc.fillStyle=fade;bc.fillRect(0,0,48,48)
 for(const [x,y,z,h,r] of trees){
   const b=Math.max(1.6,r*1.48)
   vc.drawImage(brush,x-b,z-b,2*b,2*b)
 }
 const cover=new T.CanvasTexture(veil);cover.flipY=false
 // The same air-light function is evaluated on each side of the survey
 // boundary. At altitude, distance along the ground controls visibility.
 const hazeColor={value:new T.Color()},urbanColor={value:new T.Color()}
 // A common projection on the y=0 datum prevents the 39 m difference
 // between background ground and surveyed terrain opening a bright strip.
 const backstreets={value:null}
 const suburbanAir=`
 uniform sampler2D backstreets;
 uniform vec3 urbanColor,hazeColor;
 vec3 suburbanBase(vec3 point){
   float rangeAir=length(point.xz-cameraPosition.xz);
   float fadeAir=smoothstep(880.,4100.,rangeAir);
   vec3 baseAir=mix(urbanColor,hazeColor,fadeAir);
   float orbit=smoothstep(280.,825.,cameraPosition.y);
   if(orbit>.001){
     vec2 datum=cameraPosition.xz+(point.xz-cameraPosition.xz)*cameraPosition.y/max(cameraPosition.y-point.y,30.);
     float footprintAir=length(datum-cameraPosition.xz);
     vec2 beyond=abs(datum-vec2(-82.5,157.5))-vec2(1277.5,1117.5);
     float fringe=max(beyond.x,beyond.y);
     float outerHaze=smoothstep(-220.,1180.,fringe);
     float longRay=smoothstep(1370.,4420.,footprintAir);
     float hazeFactor=mix(.025,.93*longRay+.07,outerHaze);
     float roadTex=texture2D(backstreets,.5+datum*(.28/2048.)).r;
     float mapped=1.-smoothstep(2530.,3510.,length(datum));
     float roadLayer=(roadTex-.45)*mapped*(1.-smoothstep(.18,.96,hazeFactor));
     vec3 atmosphere=mix(mix(vec3(.16,.172,.18),urbanColor,.26),hazeColor,hazeFactor);
     baseAir=mix(baseAir,atmosphere*(1.+roadLayer*.99),orbit);
   }
   return baseAir;
 }`
 function addAir(shader){
   shader.uniforms.backstreets=backstreets
   shader.uniforms.urbanColor=urbanColor
   shader.uniforms.hazeColor=hazeColor
   shader.fragmentShader=suburbanAir+'\n'+shader.fragmentShader
 }
 for(const mat of unique){
  const prev=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>mat.name+String(prev)
  mat.onBeforeCompile=(shader,r)=>{
   prev.call(mat,shader,r)
   if(!mat.isMeshLambertMaterial){
    stonework(shader,mat.name,low)
    finishWear(shader,mat.name,low)
    if(!low&&['grass','paver','limestone','stone','brick','asphalt','concrete','plaza','metal','plain','wood','terrain'].includes(mat.name))localLight.apply(shader,mat.name)
   }
   if(mat.name==='terrain'||mat.name==='grass'||mat.name==='paver'){
    shader.uniforms.aerialCover={value:cover}
    shader.fragmentShader='uniform sampler2D aerialCover;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 fp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec2 zone=(fp.xz+vec2(1360.,960.))/vec2(2560.,2240.);
     float maskLight=textureLod(aerialCover,zone,clamp(log2(length(vViewPosition)*.006),.35,4.)).r;
     float covered=smoothstep(22.,65.,length(vViewPosition))*(1.-max(.29,maskLight));
     outgoingLight*=vec3(1.)-covered*vec3(.83,.76,.63);
     #include <opaque_fragment>`)
   }
   addAir(shader)
   shader.uniforms.campusStencil={value:mask}
   shader.fragmentShader='uniform sampler2D campusStencil;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
    float heightMix=smoothstep(118.,765.,cameraPosition.y);
    if(heightMix>.001){
      vec3 pos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec2 tile=(pos.xz+vec2(1360.,960.))/vec2(2560.,2240.);
      float interior=texture2D(campusStencil,tile).r;
      float edge=min(min(tile.x,tile.y),min(1.-tile.x,1.-tile.y));
      vec3 passive=vec3(.080,.088,.092)+vec3(.36,.384,.39)*dot(gl_FragColor.rgb,vec3(.31,.56,.13));
      vec3 outer=mix(passive,gl_FragColor.rgb,.14);
      vec3 aerial=mix(outer,gl_FragColor.rgb*vec3(1.2,1.18,1.12),interior);
      vec2 surveyGap=vec2(1277.5,1117.5)-abs(pos.xz-vec2(-82.5,157.5));
      float contour=sin(pos.z*.017+pos.x*.004)*32.+sin(pos.x*.012-pos.z*.006)*35.
                   +sin(pos.x*.042+pos.z*.033)*15.;
      float localFade=smoothstep(6.,295.+contour,min(surveyGap.x,surveyGap.y));
      float transition=mix(smoothstep(.0,.117,edge),localFade,smoothstep(280.,825.,cameraPosition.y));
      vec3 rich=mix(suburbanBase(pos),aerial,transition);
      rich=mix(rich,suburbanBase(pos),.21*(1.-interior)*smoothstep(830.,3150.,length(pos.xz-cameraPosition.xz)));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,rich,heightMix);
    }
   `)
  }
 }
 // Distant buildings and streets are illustrative. Blocks follow their
 // own street axes, with staggered parcels and stepped silhouettes.
 const farMat=new T.MeshBasicMaterial({fog:false,toneMapped:false})
 const distant=new T.Mesh(new T.PlaneGeometry(16500,16500),farMat)
 distant.rotation.x=-Math.PI/2;distant.position.y=-39;scene.add(distant)
 const parcels=document.createElement('canvas');parcels.width=parcels.height=2048
 const pc=parcels.getContext('2d')
 pc.fillStyle='#888';pc.fillRect(0,0,2048,2048)
 pc.setTransform(.28,0,0,.28,1024,1024)
 let outside=[],state=84117
 const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 for(let a=-3550;a<3550;a+=154)for(let b=-3550;b<3550;b+=116){
   const yaw=.137+.068*Math.sin(a*.004+b*.003)
   const x=.99*a+.139*b,z=.99*b-.139*a
   if(x>-1230&&x<1070&&z>-830&&z<1140)continue
   pc.save();pc.translate(x,z);pc.rotate(-yaw)
   const val=91+rng()*43|0
   pc.fillStyle='rgb('+val+','+val+','+val+')';pc.fillRect(-72,-53,144,106)
   const dens=rng(),downtown=x>960&&z< -900
   const columns=rng()>.47?3:4
   for(let col=0;col<columns;col++)for(let row=0;row<2;row++){
     if(rng()<.11+.32*dens)continue
     const u=((col+.5)/columns-.5)*142+(rng()-.5)*6,v=(row-.5)*50+8*rng()-4
     const dx=x+u*Math.cos(yaw)+v*Math.sin(yaw),dz=z+v*Math.cos(yaw)-u*Math.sin(yaw)
     if(dx> -1379&&dx<1219&&dz> -979&&dz<1299)continue
     const w=(.48+.39*rng())*142/columns,d=17+23*rng()
     const h=11+rng()*13+36*rng()**4+(downtown?127*rng()**4:0)
     const tone=rng()
     outside.push([dx,dz,w,d,h,yaw,tone])
     pc.fillStyle='#29292988';pc.fillRect(u-w*.5-h*.32,v-d*.5+h*.1,w+h*.31,d)
     if(h>28||rng()<.44){
       outside.push([dx+w*.073,dz-d*.096,w*(.32+.42*rng()),d*.56,h+2+8*rng(),yaw,tone*.66])
       if(h>63)outside.push([dx-w*.1,dz,w*.32,d*.22,h+12+5*rng(),yaw,.3])
     }
   }
   pc.restore()
 }
 const landTex=new T.CanvasTexture(parcels);landTex.flipY=false
 // Extend a low-contrast street and canopy atlas into the survey footprint.
 // Both shaders sample its same continuous coordinates, including under
 // the closest ring of simplified buildings. Distances are in metres.
 const belt=document.createElement('canvas');belt.width=belt.height=2048
 const roads=belt.getContext('2d')
 roads.fillStyle='#a2a2a2';roads.fillRect(0,0,2048,2048)
 roads.setTransform(.28,0,0,.28,1024,1024)
 const gray=n=>'rgb('+[n|0,n|0,n|0].join(',')+')'
 for(let x=-3900;x<3900;){
   const width=85+122*rng()
   for(let y=-3900;y<3900;){
     const depth=72+110*rng()
     const a=x+width*.5,b=y+depth*.5
     roads.save()
     roads.translate(.99*a+.139*b+27*Math.sin(b*.002),.99*b-.139*a+31*Math.sin(a*.003))
     roads.rotate(-.139+.09*Math.cos(a*.003))
     roads.fillStyle=gray(82+41*rng());roads.fillRect(5-width*.5,5-depth*.5,width-10,depth-10)
     const rowCount=Math.ceil(depth/65),cols=Math.ceil(width/(29+rng()*37))
     for(let j=0;j<rowCount;j++)for(let i=0;i<cols;i++){
       const cellW=(width-10)/cols,cellH=(depth-10)/rowCount
       const u=5-width*.5+cellW*i,v=5-depth*.5+cellH*j
       const w=cellW*(.29+.55*rng()),d=cellH*(.24+.57*rng())
       const sx=u+rng()*(cellW-w),sy=v+rng()*(cellH-d)
       if(rng()>.27){
         const shade=4+12*rng()
         roads.fillStyle='#252525be';roads.fillRect(sx-shade,sy+3,w+shade,d+2)
         roads.fillStyle=gray(123+69*rng());roads.fillRect(sx,sy,w,d)
       }
       for(let k=0;k<5;k++){
         const qx=u+cellW*rng(),qy=v+cellH*rng(),r=3+7*rng()
         roads.fillStyle='#34343477';roads.beginPath();roads.arc(qx-r*.6,qy+r*.3,r*1.2,0,6.284);roads.fill()
         roads.fillStyle=gray(69+53*rng());roads.beginPath();roads.arc(qx,qy,r,0,6.284);roads.fill()
       }
     }
     roads.restore()
     y+=depth
   }
   x+=width
 }
 backstreets.value=new T.CanvasTexture(belt);backstreets.value.flipY=false
 farMat.onBeforeCompile=shader=>{
   addAir(shader)
   shader.uniforms.parcelMap={value:landTex}
   shader.vertexShader='varying vec3 outsidePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     outsidePoint=(modelMatrix*vec4(position,1.)).xyz;`)
   shader.fragmentShader='varying vec3 outsidePoint;uniform sampler2D parcelMap;\n'+shader.fragmentShader.replace('#include <colorspace_fragment>',`
     vec2 survey=abs(outsidePoint.xz-vec2(-80.,160.))-vec2(1280.,1120.);
     float rimFade=smoothstep(2.,95.,max(survey.x,survey.y))*(1.-smoothstep(2450.,3450.,length(outsidePoint.xz)));
     float land=texture2D(parcelMap,.5+outsidePoint.xz*.28/2048.).r;
     gl_FragColor.rgb=suburbanBase(outsidePoint)*(1.+rimFade*(land-.45)*mix(.69,.17,smoothstep(280.,825.,cameraPosition.y)));
     #include <colorspace_fragment>`)
 }
 const city=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0xb4b4ac}),outside.length)
 let ob=new T.Object3D()
 outside.forEach(([x,z,a,b,h,angle,r],i)=>{
    ob.position.set(x,h*.5-39,z);ob.scale.set(a,h,b);ob.rotation.y=angle;ob.updateMatrix()
    city.setMatrixAt(i,ob.matrix)
    city.setColorAt(i,new T.Color(.52+.43*r,.58+.31*r,.62+.24*r))
 })
 city.material.onBeforeCompile=shader=>{
   addAir(shader)
   shader.vertexShader='varying vec3 parcelCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    parcelCoord=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`)
   shader.fragmentShader='varying vec3 parcelCoord;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 bays=vec2(parcelCoord.x+parcelCoord.z,parcelCoord.y)/vec2(3.05,3.55);
    vec2 dev=abs(fract(bays)-.5);
    float frame=max(dev.x,dev.y);
    float dd=max(.015,fwidth(frame));
    float roof=abs((vec4(normalize(vNormal),0.)*viewMatrix).y);
    float glass=(1.-smoothstep(.28-dd,.31+dd,frame))*(1.-roof);
    diffuseColor.rgb*=mix(vec3(.88),vec3(.34,.425,.51),glass);
    diffuseColor.rgb*=1.-roof*.19;`).replace('#include <fog_fragment>',`
    vec3 cp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec2 survey=abs(cp.xz-vec2(-80.,160.))-vec2(1280.,1120.);
    float show=smoothstep(-3.,108.,max(survey.x,survey.y));
    show*=1.-smoothstep(2510.,3480.,length(cp.xz));
    show*=1.-smoothstep(1020.,3430.,length(vViewPosition));
    float topDown=smoothstep(90.,750.,cameraPosition.y);
    float emergence=smoothstep(10.,80.,cameraPosition.y);
    show*=emergence*mix(.68,.50,topDown);
    float orbitHeight=smoothstep(280.,825.,cameraPosition.y);
    float contextMass=.34+.28*sin(cp.x*.011+cp.z*.019)+.19*cos(cp.z*.009-cp.x*.008);
    show*=mix(1.,clamp(contextMass,.045,.79),orbitHeight);
    vec3 shell=mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.27,.57,.16))),.54);
    gl_FragColor.rgb=mix(suburbanBase(cp),shell,show);`)
 }
 scene.add(city)
 const crowd=classroom(scene,cam,low)
 let walkingHeight=1.72
 let mode='fly',target=new T.Vector3(-100,2,95),heading=0,pitch=-.95,dist=1500,keys=new Set(),drag=null,dirty=true,last=performance.now(),stick={x:0,y:0,lift:0},lock=false
 let lastShadow=new T.Vector3(1e6,1e6,1e6),lastSpan=0,hook=()=>{}
 const dir=new T.Vector3(),cursor=new T.Vector3(),vec=new T.Vector3(),flat=new T.Vector3()
 function direction(){return dir.set(Math.sin(heading)*Math.cos(pitch),Math.sin(pitch),-Math.cos(heading)*Math.cos(pitch))}
 function pose(){

  cam.lookAt(vec.copy(cam.position).add(direction()));cam.updateMatrixWorld()
 }
 // Aim past the mobile controls on narrow screens. Reapply only the
 // delta on resize so an existing hand-turned view keeps its bearing.
 let hbAdjust=[0,0],hbPreset=null
 function frameHb(v){
   const amount=1-T.MathUtils.smoothstep(cam.aspect,.45,1.14)
   return v===views['hattiebs-detail']?[.352*amount,-.012*amount]:
          v===views.hattiebs?[.317*amount,-.018*amount]:[0,0]
 }
 function resize(w=canvas.clientWidth,h=canvas.clientHeight){
  cam.aspect=w/Math.max(1,h)
  if(hbPreset&&mode==='walk'){
   const adj=frameHb(hbPreset)
   heading+=adj[0]-hbAdjust[0];pitch+=adj[1]-hbAdjust[1]
   hbAdjust=adj;pose()
  }
  R.setSize(w,h,false);dirty=true
 }
 function view(v){
  walkingHeight=v&&v[4]<1.65?v[4]:1.72
  stopMotion();launch=null
  hbPreset=v===views.hattiebs||v===views['hattiebs-detail']?v:null
  if(!v){
   mode='fly';pitch=-.696;heading=-.077;target.set(-99,4,424)
   dist=Math.max(1528,2605/Math.max(.58,cam.aspect));cam.position.copy(target).addScaledVector(direction(),-dist);pose()
  }else{
   let [x,z,u,w,y=1.72,ty=6]=v
   cam.position.set(x,(y<14?floorHeight(x,z,ground):ground(x,z))+y,z)
   let dx=u-x,dz=w-z,dy=ground(u,w)+ty-cam.position.y
   heading=Math.atan2(dx,-dz);pitch=Math.atan2(dy,Math.hypot(dx,dz))
   if(hbPreset){
    hbAdjust=frameHb(hbPreset);heading+=hbAdjust[0];pitch+=hbAdjust[1]
   }
   if(v===views['isis-detail']&&cam.aspect<1.14){
    const portrait=1-T.MathUtils.smoothstep(cam.aspect,.43,1.14)
    heading-=.025*portrait;pitch-=.085*portrait
   }
   mode=y>=14?'fly':'walk'
   if(mode==='fly'){target.set(u,ground(u,w)+ty,w);dist=Math.hypot(dx,dy,dz)}
   pose()
  }
  dirty=true
 }
 // The eye is authoritative in both modes. A focus point is only a
 // convenience for orbit, map fallback and the dynamic shadow frustum.
 let launch=null
 const bounds=(x,z)=>x>=-1215&&x<=1070&&z>=-840&&z<=1110
 const heightAGL=()=>cam.position.y-floorHeight(cam.position.x,cam.position.z,ground)
 function focus(){
  const p=cam.position
  p.x=clamp(p.x,-4200,4200);p.z=clamp(p.z,-4200,4800)
  p.y=clamp(p.y,floorHeight(p.x,p.z,ground)+1.72,3800)
  dist=clamp(heightAGL()/Math.max(.32,-Math.sin(pitch)),8,4700)
  target.copy(p).addScaledVector(direction(),dist)
  dirty=true
 }
 // March the picked ray over the same terrain used by the walking solver.
 // A plane at y=0 can miss a street by tens of metres at oblique angles.
 function groundHit(u=0,v=0){
  pose()
  const ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(u,v),cam)
  const a=ray.ray.origin,d=ray.ray.direction
  if(d.y>=0)return null
  const h=t=>a.y+t*d.y-ground(a.x+t*d.x,a.z+t*d.z)
  let lo=0
  for(let n=0;n<1800;n++){
   const hi=lo+clamp(h(lo)*.65,.45,10)
   if(hi>8500)return null
   if(h(hi)<=0){
    let end=hi
    for(let i=0;i<15;i++){let mid=(lo+end)*.5;if(h(mid)>0)lo=mid;else end=mid}
    return ray.ray.at(end,new T.Vector3())
   }
   lo=hi
  }
  return null
 }
 function landing(x,z,allowClose){
  x=clamp(x,-1214,1069);z=clamp(z,-839,1109)
  const safe=(a,b)=>bounds(a,b)&&!blocked(a,b)&&!touches(a,b,a,b)
  const dx=Math.sin(heading),dz=-Math.cos(heading)
  // Leave enough room to look ahead when touching down on a building.
  // Exact vertical round trips from the sidewalk keep their original spot.
  const clear=(a,b)=>safe(a,b)&&!blocked(a+dx*2,b+dz*2)&&!blocked(a+dx*5,b+dz*5)
    &&!blocked(a+dx*10,b+dz*10)
    &&!blocked(a-dz*1.25,b+dx*1.25)&&!blocked(a+dz*1.25,b-dx*1.25)
    &&!blocked(a-dx,b-dz)
  if((allowClose&&safe(x,z))||clear(x,z))return [x,z]
  // Search all sides, preferring the near side of a picked building.
  for(let r=.65;r<195;r+=r<8?.65:2){
   for(let i=0;i<24;i++){
    let angle=heading+i*pi/12,a=x-Math.sin(angle)*r,b=z+Math.cos(angle)*r
    if(clear(a,b))return [a,b]
   }
  }
  return null
 }
 // The rendered facade can extend past the footprint. Check once at
 // touchdown rather than raycasting against millions of faces per stride.
 function clearView(spot){
  if(!spot)return null
  const [x,z]=spot
  const at=new T.Vector3(x,floorHeight(x,z,ground)+1.72,z)
  const front=new T.Vector3(Math.sin(heading),0,-Math.cos(heading))
  const hit=new T.Raycaster(at,front,.01,8).intersectObjects(facades,false)[0]
  if(!hit)return spot
  const offset=10-hit.distance
  return landing(x-front.x*offset,z-front.z*offset,false)||spot
 }
 function switchMode(m,picked=null){
  if(m===mode)return
  const p=cam.position
  if(m==='walk'){
   const hit=picked||(bounds(p.x,p.z)?p:groundHit()||target)
   const same=launch&&p.x===launch.x&&p.z===launch.z
   const exact=hit===p&&(same||heightAGL()<8)
   let spot=landing(hit.x,hit.z,exact)
   if(!exact)spot=clearView(spot)
   if(!spot)return
   const [x,z]=spot
   walkingHeight=1.72
   p.set(x,floorHeight(x,z,ground)+walkingHeight,z)
   pitch=clamp(pitch,-.065,.35)
   stick.lift=0
  }else{
   launch=p.clone()
   p.y=Math.max(p.y,floorHeight(p.x,p.z,ground)+3.2)
   focus()
  }
  hbPreset=null;mode=m;pose();dirty=true
 }
 let refineAfter=0
 function frame(){
  pose()
  let p=cam.position,fly=mode==='fly'

  cam.near=fly?Math.max(.18,dist*.0025):.105
  cam.userData.nearLens=!fly&&walkingHeight<.8
  cam.far=9000;cam.fov=fly?50:68;cam.updateProjectionMatrix()
  sky.position.copy(p)
  let flying=Math.min(1,Math.max(0,(p.y-220)/600))
  distant.visible=true;city.visible=p.y>10
  farMat.color.copy(scene.fog.color)
  hazeColor.value.copy(scene.fog.color)
  urbanColor.value.copy(hazeColor.value).lerp(new T.Color(evening?0x95877d:0x858d8e),T.MathUtils.smoothstep(p.y,32,595))
  skyParams.rim.value.copy(farMat.color)
  if(low||!R.extensions.has("EXT_color_buffer_float"))skyParams.rim.value.convertLinearToSRGB()
  R.toneMappingExposure=(evening?1.075:1.03)-flying*.08
  scene.fog.density=fly?T.MathUtils.lerp(.00091,Math.min(.00067,.22/dist),T.MathUtils.smoothstep(p.y,106,635)):.00137
  const span=fly?clamp(dist*1.12,86,1350):62
  if(fly){cursor.copy(target);cursor.y=ground(cursor.x,cursor.z)+3}
  else cursor.copy(p).addScaledVector(flat.set(Math.sin(heading),0,-Math.cos(heading)),22)
  if(Math.abs(lastSpan-span)>span*.22||cursor.distanceTo(lastShadow)>span*.20||lastSpan===0){
   lastSpan=span;lastShadow.copy(cursor)
   let s=shadow.camera
   Object.assign(s,{top:span,bottom:-span,left:-span,right:span,near:fly?5:1750,far:fly?4900:2560})
   s.updateProjectionMatrix()
   sun.target.position.copy(cursor)
   sun.position.copy(cursor).addScaledVector((evening?vec.set(-.89,.298,-.36):vec.set(.82,.64-.23*flying,-.29)).normalize(),2200)
   shadow.bias=fly?-clamp(span*.000000065,.000011,.000056):-.000008;shadow.normalBias=span*(fly?.00036:.00026);R.shadowMap.needsUpdate=true
  }
  streets(p);foliage.update(cam,low);grass.update(cam,low)
  localLight.update(p,!fly||p.y<48);lanterns(p,evening)
  crowd.update(evening)
  reflection(cam,mode==='fly'?dist:36);renderCinema(true);refineAfter=performance.now()+100
  const local=bounds(p.x,p.z)
  dirty=false;hook({x:p.x,z:p.z,angle:heading,pitch,altitude:heightAGL(),mode,dist,tx:local?p.x:target.x,tz:local?p.z:target.z})
 }
 function daylight(golden){
  evening=golden
  for(const m of unique){
   if(m.name==='foyer')m.emissiveIntensity=golden?1.27:1
   if(m.name==='foyerLight')m.emissiveIntensity=golden?4.25:2.25
   if(m.name==='hbGlow')m.emissiveIntensity=golden?2.25:1
   if(m.name==='hbBulb')m.emissiveIntensity=golden?5.1:2.35
   if(m.name==='hbPanel')m.emissiveIntensity=golden?1.19:.62
  }
  for(const m of unique)if(m.name.startsWith("sign")&&m.emissiveMap)m.emissiveIntensity=golden?2.45:1.24
  scene.environment=golden?duskEnv:noonEnv
  skyParams.panorama.value=golden?skyDusk:skyDay
  skyParams.evening.value=golden?1:0
  skyParams.sunPosition.value.set(...(golden?[-.89,.298,-.36]:[.82,.64,-.29]))
  sun.color.setHex(golden?0xffb46b:0xffe6c1);sun.intensity=golden?4.43:3.84
  hemi.intensity=golden?.885:.83;hemi.color.setHex(golden?0xbad4ff:0xc8ddff);hemi.groundColor.setHex(golden?0xfbd8bf:0xf1d8bc)
  lightFill.position.set(golden?104:-80,golden?33:50,golden?55:80)
  lightFill.intensity=golden?.47:.22
  scene.environmentIntensity=golden?.35:.233
  shadow.radius=golden?2.3:1.5
  scene.fog.color.setHex(golden?0xdabda8:0xbfcfdc)
  lastSpan=0;dirty=true;reflection.reset?.(golden)
 }
 function advance(dx,dz,dy=0){
  let c=Math.cos(heading),s=Math.sin(heading),p=cam.position
  let a=clamp(p.x+dx*c+dz*s,-1215,1070),b=clamp(p.z+dx*s-dz*c,-840,1110)
  if(mode==='walk'){
   const n=Math.max(1,Math.ceil(Math.hypot(a-p.x,b-p.z)/.14)),ux=(a-p.x)/n,uz=(b-p.z)/n
   for(let i=0;i<n;i++){
    if(permits(p.x,p.z,p.x+ux,p.z+uz,ground,blocked)){p.x+=ux;p.z+=uz}
    else {
     if(permits(p.x,p.z,p.x+ux,p.z,ground,blocked))p.x+=ux
     if(permits(p.x,p.z,p.x,p.z+uz,ground,blocked))p.z+=uz
    }
   }
   p.y=T.MathUtils.lerp(p.y,floorHeight(p.x,p.z,ground)+walkingHeight,.73)
  }else{
   p.x+=dx*c+dz*s;p.z+=dx*s-dz*c;p.y+=dy;focus()
  }
  dirty=true
 }
 function look(yaw,tilt,orbit=false){
  const fly=mode==='fly'
  heading+=yaw
  pitch=clamp(pitch+tilt,fly?-1.562:-1.43,fly?1.562:1.48)
  if(fly){
   if(orbit){
    cam.position.copy(target).addScaledVector(direction(),-dist)
    if(heightAGL()<1.72||cam.position.y>3800||Math.abs(cam.position.x)>4200||cam.position.z>4800||cam.position.z< -4200)focus()
   }else focus()
  }
  dirty=true
 }
 function zoom(d){
  if(mode==='fly'){
   const step=dist*(1-Math.exp(clamp(d,-330,330)*.00175))
   cam.position.addScaledVector(direction(),step);focus()
  }else advance(0,-d*.012)
 }
 const taps=new Set()
 function stopMotion(){
  keys.clear();taps.clear();stick.x=stick.y=stick.lift=0
  drag=null;pts.clear();prevLen=0
 }
 function run(now){
  const dt=clamp((now-last)*.001,0,.09);last=now
  if(!lock){
   // Consume short taps even if keydown and keyup both landed between frames.
   const pressed=(...codes)=>+codes.some(k=>keys.has(k)||taps.has(k))
   const fly=mode==='fly'
   let dx=pressed('KeyD')-pressed('KeyA')+stick.x,dz=pressed('KeyW')-pressed('KeyS')-stick.y
   let yaw=pressed('ArrowRight')-pressed('ArrowLeft'),tilt=pressed('ArrowUp')-pressed('ArrowDown')
   let dy=fly?pressed('Space','KeyE')-pressed('KeyQ','KeyC')+stick.lift:0
   const tick=taps.size?Math.max(.034,dt):dt
   const boost=pressed('ShiftLeft','ShiftRight')?2.75:1
   taps.clear()
   if(fly){
    if(yaw||tilt)look(yaw*1.43*tick,tilt*1.08*tick)
   }else{dx+=yaw;dz+=tilt}
   if(dx||dz||dy){
    const scale=fly?clamp(heightAGL()*.68,9,680):walkingHeight<1.65?2.15:4.4
    const speed=scale*boost*tick/Math.max(1,Math.hypot(dx,dz))
    advance(dx*speed,dz*speed,clamp(dy,-1,1)*scale*.78*boost*tick)
   }
   const animatePeople=crowd.tick(dt,now)
   if(dirty)frame()
   else if(animatePeople){crowd.update(evening);renderCinema(true);refineAfter=now+100}
   else if(now>=refineAfter&&renderCinema.more())renderCinema(false)
  }
  requestAnimationFrame(run)
 }
 let pts=new Map(),prevLen=0
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
  if(lock)return
  canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY,e.shiftKey||e.button===2,e.altKey||e.button===1];prevLen=0
 }
 canvas.onpointermove=e=>{
  if(!lock&&document.pointerLockElement===canvas){look(e.movementX*.003,-e.movementY*.003);return}
  if(!drag||lock||!pts.has(e.pointerId))return
  pts.set(e.pointerId,[e.clientX,e.clientY])
  let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag[0]=e.clientX;drag[1]=e.clientY
  if(pts.size===2){
   let [a,b]=[...pts.values()],l=Math.hypot(a[0]-b[0],a[1]-b[1])
   if(prevLen&&l>1)zoom(550*Math.log(prevLen/l));prevLen=l
  }else if(drag[2]&&mode==='fly')advance(-dx*dist/canvas.clientHeight,dy*dist/canvas.clientHeight)
  else if(drag[3]&&mode==='fly')look(dx*.005,-dy*.0035,true)
  else look(-dx*.004,dy*.0035)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(!pts.delete(e.pointerId))return;prevLen=0;if(!pts.size)drag=null;else drag=[...[...pts.values()][0],false]}
 canvas.ondblclick=e=>{
  if(lock||e.button!==0)return
  if(mode==='walk')canvas.requestPointerLock?.()?.catch(()=>{})
  else{
   const rect=canvas.getBoundingClientRect()
   const hit=groundHit((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height)
   if(hit&&bounds(hit.x,hit.z))switchMode('walk',hit)
  }
 }
 canvas.onwheel=e=>{if(!lock){e.preventDefault();zoom(clamp(e.deltaY,-166,166))}}
 canvas.addEventListener('wheel',e=>e.preventDefault(),{passive:false})
 const motion=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyC','Space','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','ShiftLeft','ShiftRight'])
 let tabbing=false
 addEventListener('pointerdown',()=>tabbing=false,true)
 addEventListener('keydown',e=>{
  if(e.code==='Tab')tabbing=true
  if(lock||e.defaultPrevented||e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey||!motion.has(e.code)
     ||e.target.matches?.('input,textarea,select,[contenteditable=true]'))return
  if(e.code==='Space'&&tabbing&&e.target.closest?.('button,a'))return
  if(!e.code.startsWith('Shift'))e.preventDefault()
  if(e.repeat)return
  if(e.code==='Space'&&mode==='walk')switchMode('fly')
  keys.add(e.code)
  if(!e.code.startsWith('Shift'))taps.add(e.code)
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',stopMotion)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMotion()})
 addEventListener('resize',()=>resize())
 resize();view(null);notify(.88)
 frame();requestAnimationFrame(run)
 return {people(setting,reset=false){crowd.set(setting,reset);dirty=true},view,advance,refine:(n=9)=>{while(renderCinema.more(n))renderCinema(false,n)},daylight,switchMode,zoom,resize,frame,cam,R,scene,stick,get mode(){return mode},set hook(fn){hook=fn;dirty=true},set lock(b){lock=b;stopMotion();if(document.pointerLockElement)document.exitPointerLock()},lift(sign){if(mode==="fly")advance(0,0,sign*clamp(heightAGL()*.042,.58,42))},level(){look(0,-pitch)},recenter(){look(-heading,0)}}
}
