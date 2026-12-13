// Derive roof furniture from the compiled triangles, in metres.
// The roof primitives in this model already have their world transforms baked.
function pitchedSurface(m){
 const base=m.onBeforeCompile
 m.onBeforeCompile=function(s,r){
  base.call(this,s,r)
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   {
     vec3 rp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     vec3 rn=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
     float pitch=length(rn.xz);
     // Continuous horizontal courses even on uneven triangulated hips.
     float along=abs(rn.x)>abs(rn.z)?rp.z:rp.x;
     vec2 st=vec2(along/.355,rp.y/.139);
     vec2 fw=max(fwidth(st),vec2(.003));
     float amount=smoothstep(.13,.31,pitch)*smoothstep(.36,.61,rn.y);
     float row=floor(st.y);
     st.x+=mod(row,2.)*.5;
     vec2 phase=fract(st);
     vec2 joint=min(phase,1.-phase);
     vec2 line=(1.-smoothstep(vec2(0.),vec2(.024,.042)+fw*.62,joint))
          *min(vec2(1.),vec2(.058,.085)/fw);
     vec3 rnHash=fract(floor(st).xyx*vec3(.1031,.1030,.0973));
     rnHash+=dot(rnHash,rnHash.yzx+33.33);
     float slice=fract((rnHash.x+rnHash.y)*rnHash.z)-.5;
     float visible=1.-smoothstep(.3,1.1,max(fw.x,fw.y));
     float lap=(.5-phase.y)*.154-.49*line.y-.33*line.x;
     float wash=sin(rp.x*.57+rp.z*.92)*sin(rp.z*.41-rp.x*.62);
     vec3 slate=vec3(1.022,1.063,1.115)*(1.+.057*wash+visible*(.27*slice+lap));
     diffuseColor.rgb*=mix(vec3(1.),slate,amount);
     roughnessFactor=mix(roughnessFactor,.825+.054*slice*visible+.024*wash,amount);
   }`)
 }
}
export function roofDetail(T,model,low){
 const materials=new Set(),tiles=new Map()
 const P=T.Vector3,up=new P(0,1,0)
 const key=p=>[p.x,p.y,p.z].map(x=>Math.round(x*500)).join(',')
 function rail(a,b,profile){
  const side=new P().subVectors(b,a).cross(up).normalize()
  const id=Math.floor(a.x/160)+','+Math.floor(a.z/160)
  if(!tiles.has(id))tiles.set(id,{p:[],c:[],ix:[]})
  const {p,c,ix}=tiles.get(id)
  for(let k=1;k<profile.length;k++){
   const i=p.length/3
   for(const [x,y,g] of [profile[k-1],profile[k]]){
    for(const v of [a,b]){
     p.push(v.x+side.x*x,v.y+y,v.z+side.z*x)
     c.push(.105*g,.098*g,.091*g)
    }
   }
   ix.push(i,i+1,i+2,i+2,i+1,i+3)
  }
 }
 model.traverse(o=>{
  if(!o.isMesh||!['roof','slate'].includes(o.material.name))return
  if(!materials.has(o.material)){materials.add(o.material);pitchedSurface(o.material)}
  if(low||/^Nashville/.test(o.name)||/^Nashville/.test(o.parent?.name))return
  const geo=o.geometry,{position,normal}=geo.attributes,indices=geo.index?.array
  if(!normal||!indices)return
  const edges=new Map()
  for(let j=0;j<indices.length;j+=3){
   const ny=normal.getY(indices[j])
   if(ny<.46||ny>.99999)continue
   const face=[0,1,2].map(i=>new P().fromBufferAttribute(position,indices[j+i]))
   const n=new P().fromBufferAttribute(normal,indices[j])
   for(let i=0;i<3;i++){
    let a=face[i],b=face[(i+1)%3],third=face[(i+2)%3]
    if(a.distanceToSquared(b)<1.21)continue
    const ka=key(a),kb=key(b),id=ka<kb?ka+';'+kb:kb+';'+ka
    if(edges.has(id))edges.get(id).other=n
    else edges.set(id,{a,b,n,third})
   }
  }
  for(let {a,b,n,other,third} of edges.values()){
   const level=Math.abs(a.y-b.y)<.025
   if(other){
    // Keep only convex joints. Exclude valleys and tiny slope changes.
    if(n.dot(other)>.79||other.dot(new P().subVectors(third,a))>=-.08)continue
    rail(a,b,[[-.142,-.059,.71],[-.045,.067,1.13],[.045,.067,1.13],[.142,-.059,.71]])
   }else if(level&&third.y>a.y+.07){
    // Open eaves. Pick the outside of the boundary using the third vertex.
    if(new P().subVectors(b,a).cross(up).dot(new P().subVectors(third,a))>0)[a,b]=[b,a]
    rail(a,b,[[0,.009,.67],[.064,-.105,.48],[.17,-.105,.62],[.224,-.005,1.15],[.192,.017,1.42]])
   }else if(level&&third.y<a.y-.28&&n.y<.974&&a.distanceToSquared(b)>24){
    // Long high edge of a pitched panel (two separate roof boxes).
    rail(a,b,[[-.119,-.036,.66],[0,.073,1.26],[.119,-.036,.66]])
   }
  }
 })
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.46,side:T.DoubleSide})
 mat.name='Folded zinc'
 for(const [name,{p,c,ix}] of tiles){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere()
  const part=new T.Mesh(g,mat)
  part.name='Ridge caps and eaves '+name
  part.castShadow=part.receiveShadow=true
  model.add(part)
 }
}

// Classify elevated, upward-facing concrete vertices. Keep stair treads and
// pavements at grade free of the lapped roof membrane.
export function classifyDeck(T,g,ground){
 const {position:p,normal:n}=g.attributes
 const deck=new Uint8Array(p.count)
 for(let i=0;i<p.count;i++){
   if(n.getY(i)>.999 && p.getY(i)-ground(p.getX(i),p.getZ(i))>5.25)deck[i]=1
 }
 g.setAttribute('deck',new T.BufferAttribute(deck,1))
}
export function deckMaterial(s){
 s.vertexShader='attribute float deck; varying float roofWeight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n roofWeight=deck;')
 s.fragmentShader='varying float roofWeight;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 vec2 deckPos=(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).xz;
 vec2 strips=mat2(.926,.378,-.378,.926)*deckPos;
 vec2 pix=max(fwidth(strips),vec2(.002));
 float course=floor(strips.x/1.53);
 float roll=fract(sin(course*42.28)*532.51);
 vec2 joint=abs(mod(strips+vec2(.765,4.5+roll*3.7),vec2(1.53,9.))-vec2(.765,4.5));
 vec2 lap=(1.-smoothstep(vec2(0.),.032+pix*.7,joint))*min(vec2(1.),.062/pix);
 float deckPatch=sin(strips.x*1.78+roll)*cos(.49*strips.y);
 float weather=.773+.107*roll+.049*deckPatch-.27*max(lap.x,lap.y);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.977,1.,1.02)*weather,roofWeight*(1.-smoothstep(.22,.81,pix.x)));
 `)
}
