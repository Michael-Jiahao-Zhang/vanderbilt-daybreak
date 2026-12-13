import * as T from 'three'

// Build a small local map of sky obstruction, including geometry outside
// the camera frame. The three channels store structures at different heights.
function elevationMap(alt){
 const w=alt.w/5,h=alt.h/5,data=new Uint8Array(w*h*2)
 for(let i=0;i<w*h;i++){
   const k=Math.round((alt.y[i]+128)*256)
   data[i*2]=k>>8;data[i*2+1]=k&255
 }
 const t=new T.DataTexture(data,w,h,T.RGFormat)
 t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t
}
const groundSource=`
uniform sampler2D landHeights;
float elevationAt(vec2 p){
 vec2 uv=(p+vec2(1362.5,962.5))/vec2(2560.,2240.);
 return dot(texture2D(landHeights,uv).rg,vec2(255.,255./256.))-128.;
}`
export function contactPass(R,model,alt,low){
 const landHeights={value:elevationMap(alt)},centre={value:new T.Vector3(99999,99999,0)}
 const side=128
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{landHeights},
   vertexShader:`varying vec3 coord;
    void main(){
      coord=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(coord,1.);
    }`,
   fragmentShader:groundSource+`
    varying vec3 coord;
    void main(){
      float h=max(0.,coord.y-elevationAt(coord.xz));
      gl_FragColor=vec4(smoothstep(.125,.445,h),smoothstep(.22,2.3,h),smoothstep(1.,8.,h),1.);
    }`})
 const rt=new T.WebGLRenderTarget(low?16:2048,low?16:2048,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 const cam=new T.OrthographicCamera(-64,64,64,-64,1,490)
 cam.up.set(0,0,-1)
 const pass=new T.Scene()
 pass.background=new T.Color(0)
 model.updateMatrixWorld()
 if(!low)model.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||!o.visible)return
   const k=o.material.name
   if(!['plain','brick','concrete','limestone','metal','wood','stone','roof','slate'].includes(k))return
   const m=new T.Mesh(o.geometry,material)
   m.matrix.copy(o.matrixWorld);m.matrixAutoUpdate=false
   pass.add(m)
 })
 function update(p,near){
   if(low||!near){centre.value.z=0;return}
   const prev=centre.value
   prev.z=1
   if(Math.max(Math.abs(p.x-prev.x),Math.abs(p.z-prev.y))<16)return
   const x=Math.round(p.x),z=Math.round(p.z)
   centre.value.set(x,z,1);cam.position.set(x,240,z);cam.lookAt(x,0,z)
   const prevTarget=R.getRenderTarget(),before=R.shadowMap.needsUpdate
   R.shadowMap.needsUpdate=false
   R.setRenderTarget(rt);R.render(pass,cam);R.setRenderTarget(prevTarget)
   R.shadowMap.needsUpdate=before
 }
 function apply(s,name){
   s.uniforms.coverCentre=centre;s.uniforms.coverMap={value:rt.texture};s.uniforms.landHeights=landHeights
   s.fragmentShader=groundSource+`
   uniform vec3 coverCentre;
   uniform sampler2D coverMap;
   float siteOcclusion(vec3 p,float above,vec3 orientation){
     vec2 o=p.xz-coverCentre.xy;
     float fade=coverCentre.z*(1.-smoothstep(35.,62.,max(abs(o.x),abs(o.y))));
     if(fade<.001||above>21.)return 1.;
     vec2 st=.5+(o+orientation.xz*.28)*vec2(1.,-1.)/128.;
     float shelter=textureLod(coverMap,st,6.86).b*.32+textureLod(coverMap,st,5.1).g*.29;
     vec2 footingUV=.5+(o+orientation.xz*.072)*vec2(1.,-1.)/128.;
     float contact=textureLod(coverMap,st,3.2).r*.38+textureLod(coverMap,footingUV,1.65).r*.49;
     float ob=shelter*(1.-smoothstep(1.1,18.,above))*(.49+.51*max(0.,orientation.y));
     ob+=contact*(1.-smoothstep(.06,.64,above))*(.76+.24*max(0.,orientation.y));
     float seam=textureLod(coverMap,footingUV,1.07).r*(1.-smoothstep(.01,.20,above));
     return 1.-fade*min(.68,.93*ob+.22*seam);
   }`+'\n'+s.fragmentShader
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 siteP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec3 siteN=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz);
      float heightOff=siteP.y-elevationAt(siteP.xz);
      float foot=(1.-smoothstep(.015,.68,heightOff))*(1.-abs(siteN.y));
      float skylight=siteOcclusion(siteP,heightOff,siteN);
      outgoingLight*=mix(vec3(.92,.935,.932),vec3(1.),skylight)*mix(.22,1.,skylight);
      outgoingLight*=1.-.46*foot;
      ${['limestone','stone','brick','concrete'].includes(name)?`
      float splashCourse=(1.-smoothstep(.045,.91,heightOff))*(1.-abs(siteN.y));
      outgoingLight*=vec3(1.)-splashCourse*vec3(.208,.19,.163);
      `:''}
      outgoingLight*=1.-.19*foot*(1.-smoothstep(.016,.166,heightOff));
      #include <opaque_fragment>`)
 }
 // The lawn has its own mesh above the ground. Carry the same shade up
 // through the blades, particularly below slatted benches and at walls.
 function shelter(s){
   if(low)return
   s.uniforms.coverCentre=centre;s.uniforms.coverMap={value:rt.texture}
   s.vertexShader='uniform vec3 coverCentre;uniform sampler2D coverMap;\n'+s.vertexShader.replace('#include <project_vertex>',`
    if(coverCentre.z>.5 && fade>.001){
      vec2 st=.5+(transformed.xz-coverCentre.xy)*vec2(1.,-1.)/128.;
      float local=textureLod(coverMap,st,2.15).r;
      float wide=textureLod(coverMap,st,4.34).r;
      vColor.rgb*=1.-(.49*local+.32*wide)*(1.-.23*blade.y);
    }
    #include <project_vertex>`)
 }
 return {apply,update,shelter}
}
