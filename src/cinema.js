import {glazedRooms} from './glazing.js'
import * as T from 'three'
// Depth-aware contact shading and ambient bounce, computed in linear light.
export function cinema(R,scene,camera,low){
 const color=R.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 const rt=new T.WebGLRenderTarget(16,16,{type:color,depthTexture:new T.DepthTexture(16,16),samples:low?0:4})
 const history=new T.WebGLRenderTarget(16,16,{type:color,depthBuffer:false})
 const dim=new T.Vector2()
 const fullscreen=new T.Scene(),screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={orbitHeight:{value:0},extinction:{value:0},weight:{value:1},subframe:{value:0},colorBuf:{value:rt.texture},zBuf:{value:rt.depthTexture},size:{value:dim},range:{value:new T.Vector2()},proj:{value:new T.Vector2()}}
 const surface=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
  transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 coord;
  uniform sampler2D colorBuf,zBuf;uniform float weight,subframe,extinction,orbitHeight;
  uniform vec2 size,range,proj;
  float zdist(vec2 uv){float z=texture2D(zBuf,uv).r;return range.x*range.y/(range.y-z*(range.y-range.x));}
  vec3 pointAt(vec2 uv){return vec3((uv*2.-1.)*proj,-1.)*zdist(uv);}
  float occlusion(vec3 p){
    if(p.z< -2600.)return 1.;
    vec2 dx=vec2(1./size.x,0.),dy=vec2(0.,1./size.y);
    vec3 a=pointAt(coord+dx)-p,b=p-pointAt(coord-dx),c=pointAt(coord+dy)-p,d=p-pointAt(coord-dy);
    vec3 edgeX=abs(a.z)<abs(b.z)?a:b,edgeY=abs(c.z)<abs(d.z)?c:d;
    vec3 cr=cross(edgeX,edgeY);
    vec3 n=cr/max(0.000000003,length(cr));
    float angle=6.2831853*fract(.37*dot(coord,vec2(.71,1.))+subframe*.381966);
    vec2 v=vec2(cos(angle),sin(angle));
    float radius=clamp(.59-.022*p.z,.59,4.6)+smoothstep(130.,900.,-p.z)*18.;
    float r=clamp(.5*radius/(-p.z*proj.y)*size.y,4.,64.);
    float j=0.;
    for(int i=0;i<32;i++){
      float f=(float(i)+.53)/32.;
      vec2 uv=coord+(max(1.8,r*f*f)*v)/size;
      vec3 mp=pointAt(uv)-p;
      float dist=length(mp);
      j+=max(0.,dot(n,mp)/(dist+.0001)-.106)*max(0.,1.-dist/radius);
      v=mat2(-.737369,.67549,-.67549,-.737369)*v;
    }
    // Fog has already been composited. Do not occlude scattered skylight.
    float optical=p.z*extinction;
    float Tair=exp(-1.75*optical*optical);
    float strength=.109+.045*smoothstep(15.,87.,-p.z);
    // Soften depth discontinuities on the low-detail skyline only.
    Tair*=1.-.89*smoothstep(315.,850.,orbitHeight)*smoothstep(1740.,2630.,-p.z);
    return 1.-Tair*min(.66,j*strength);
  }
  void main(){
    vec3 p=pointAt(coord);
    vec3 rgb=texture2D(colorBuf,coord).rgb;
    vec3 bloom=vec3(0.);
    for(int i=0;i<8;i++){
      float a=6.28318*float(i)/8.;
      bloom+=max(vec3(0.),texture2D(colorBuf,coord+vec2(cos(a),sin(a))*5./size).rgb-1.12);
    }
    rgb*=occlusion(p);
    rgb+=min(bloom*.016,vec3(.19));
    rgb*=vec3(1.006,1.,.996);
    rgb*=1.-.17*dot(coord-.5,coord-.5);
    gl_FragColor=vec4(min(rgb,vec3(6.)),weight);
  }`})
 const plane=new T.PlaneGeometry(2,2)
 fullscreen.add(new T.Mesh(plane,surface))
 const output=new T.Scene()
 const resolve=new T.ShaderMaterial({depthTest:false,depthWrite:false,
  uniforms:{resolvedColor:{value:history.texture}},
  vertexShader:surface.vertexShader,
  fragmentShader:`varying vec2 coord;uniform sampler2D resolvedColor;
  void main(){
    vec3 light=texture2D(resolvedColor,coord).rgb;
    gl_FragColor=vec4(light,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb=clamp((gl_FragColor.rgb-.41)*1.034+.412,0.,1.);
  }`})
 output.add(new T.Mesh(plane,resolve))
 // Accumulate in linear HDR. Start a new history for every camera/light change.
 // Each pair straddles the pixel centre. MSAA resolves silhouettes within a pass.
 const pattern=[[0,0],[.25,-.375],[-.25,.375],[.375,.1875],[-.375,-.1875],[-.125,-.3125],[.125,.3125],[.4375,-.0625],[-.4375,.0625],[.0625,-.4375],[-.0625,.4375],[.3125,.4375],[-.3125,-.4375]]
 let count=0
 const original=new T.Vector3()
 function render(reset=true,limit=9){
  if(reset)count=0
  if(low||color===T.UnsignedByteType){R.render(scene,camera);count=100;return false}
  if(count>=limit||count>=pattern.length)return false
  R.getDrawingBufferSize(dim)
  rt.setSize(dim.x,dim.y);history.setSize(dim.x,dim.y)
  const proj=camera.projectionMatrix,prevX=proj.elements[8],prevY=proj.elements[9]
  const [jx,jy]=pattern[count]
  proj.elements[8]=prevX+2*jx/dim.x;proj.elements[9]=prevY+2*jy/dim.y
  // Sample a 3.2 mm pupil across subframes in the low lawn shot.
  // The centre of focus stays still while rays converge at 0.72 metres.
  const close=camera.userData.nearLens&&count>0
  if(close){
    const r=Math.sqrt((count-.33)/Math.max(1,limit-1))*.0016
    const dx=Math.sin(count*2.39996)*r,dy=Math.cos(count*2.39996)*r
    original.copy(camera.position)
    camera.translateX(dx);camera.translateY(dy);camera.updateMatrixWorld()
    proj.elements[8]-=dx*proj.elements[0]/.72
    proj.elements[9]-=dy*proj.elements[5]/.72
  }
  camera.projectionMatrixInverse.copy(proj).invert()
  uniforms.range.value.set(camera.near,camera.far);uniforms.proj.value.set(1/proj.elements[0],1/proj.elements[5])
  uniforms.orbitHeight.value=camera.position.y
  uniforms.extinction.value=scene.fog.density;uniforms.subframe.value=count;uniforms.weight.value=1/(count+1)
  R.setRenderTarget(rt);R.render(scene,camera)
  if(close){camera.position.copy(original);camera.updateMatrixWorld()}
  proj.elements[8]=prevX;proj.elements[9]=prevY;camera.projectionMatrixInverse.copy(proj).invert()
  R.setRenderTarget(history)
  R.autoClear=count===0;R.render(fullscreen,screenCamera);R.autoClear=true
  R.setRenderTarget(null);R.render(output,screenCamera)
  count++
  return count<limit
 }
 render.more=(limit=9)=>count<limit
 return render
}
export function reflect(R,scene,m,low,foyerPane,hbPane){
 if(!m||low)return ()=>{}
 const cube=new T.WebGLCubeRenderTarget(1024,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 const probe=new T.CubeCamera(.28,380,cube)
 let enabled={value:0}
 m.metalness=.13;m.roughness=.225;m.envMapIntensity=.25
 const twilight={value:0}
 m.onBeforeCompile=s=>glazedRooms(s,cube,enabled,probe,twilight)
 // Retain a view of the real room behind the street reflection. Sample
 // the existing exterior probe without an additional cube render.
 for(const pane of [foyerPane,hbPane]){
 if(!pane)continue
 const lobby=pane===foyerPane
 pane.opacity=lobby?.20:.148
 pane.customProgramCacheKey=()=>lobby?'atrium-v3':'counter-v3'
 pane.onBeforeCompile=s=>{
  s.vertexShader='varying float canopyHeight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n canopyHeight=position.y;')
  s.fragmentShader='varying float canopyHeight;\n'+s.fragmentShader
  s.uniforms.streetLobby={value:cube.texture};s.uniforms.lobbyDusk=twilight
  s.fragmentShader='uniform samplerCube streetLobby;uniform float lobbyDusk;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   vec3 bounce=normalize((vec4(reflect(-eye,normal),0.)*viewMatrix).xyz);
   vec3 street=textureLod(streetLobby,bounce,1.4).rgb;
   float edge=pow(1.-abs(dot(eye,normal)),3.);
   float transom=smoothstep(-11.6,-11.24,canopyHeight)*(1.-smoothstep(-7.72,-7.26,canopyHeight));
   street*=1.-.29*transom;
   diffuseColor.a+=.125*transom;
   outgoingLight=outgoingLight*.42+street*mix(${lobby?".52":".43"},.179,lobbyDusk);
   diffuseColor.a+=${lobby?".37":".27"}*edge;
   #include <opaque_fragment>`)
 }
 }
 let last=new T.Vector3(999,999,999)
 const draw=(c,focus)=>{
  if(c.position.y>68){enabled.value=0;return}
  if(last.distanceTo(c.position)<11&&enabled.value)return
  let f=c.getWorldDirection(new T.Vector3())
  probe.position.copy(c.position).addScaledVector(f,Math.min(3.65,focus*.15))
  probe.position.y+=2
  last.copy(c.position);m.visible=false
  if(foyerPane)foyerPane.visible=false
  if(hbPane)hbPane.visible=false
  try{probe.update(R,scene)}finally{m.visible=true;if(foyerPane)foyerPane.visible=true;if(hbPane)hbPane.visible=true}
  enabled.value=1
 }
 draw.reset=golden=>{enabled.value=0;twilight.value=golden?1:0}
 return draw
}
