// A deterministic mix of occupied and shaded bays for the simpler upper floors.
export function upperFloors(T,o,dusk){
 const g=o.geometry, pos=g.attributes.position, ix=g.index.array
 const seeds=new Float32Array(pos.count)
 for(let j=0;j<ix.length-5;j+=6){
  const i=ix[j],h=Math.sin(pos.getX(i)*31.734+pos.getY(i)*79.17+pos.getZ(i)*51.52)*12791
  for(let k=0;k<6;k++)seeds[ix[j+k]]=h-Math.floor(h)
 }
 g.setAttribute('roomSeed',new T.BufferAttribute(seeds,1))
 const m=o.material
 m.onBeforeCompile=s=>{
  s.uniforms.duskLevel=dusk
  s.vertexShader='attribute float roomSeed; flat out float bay;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bay=roomSeed;')
  s.fragmentShader='uniform float duskLevel; flat in float bay;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 uvBay=vMapUv;
   vec2 edgeBay=min(uvBay,1.-uvBay);
   float pxBay=clamp(max(fwidth(uvBay.x),fwidth(uvBay.y)),.002,.21);
   float maskBay=smoothstep(.086-pxBay*.4,.103+pxBay*.4,edgeBay.x)*smoothstep(.061-pxBay*.4,.079+pxBay*.4,edgeBay.y);
   float paneLum=dot(texture2D(map,vMapUv).rgb,vec3(.2126,.7152,.0722));
   maskBay*=1.-smoothstep(.30,.54,paneLum);
   vec3 viewBay=normalize(vViewPosition);
   vec3 surfBay=normalize((vec4(normal,0.)*viewMatrix).xyz);
   vec3 eyeBay=(vec4(viewBay,0.)*viewMatrix).xyz;
   float facingBay=max(.21,dot(surfBay,eyeBay));
   vec2 slide=vec2(dot(eyeBay,vec3(surfBay.z,0.,-surfBay.x)),eyeBay.y)/facingBay;
   vec2 backBay=uvBay-vec2(.14,-.105)*slide;
   float curtainBay=step(.62,bay)*(1.-smoothstep(.12,.15,min(backBay.x,1.-backBay.x)));
   float dropBay=smoothstep(-pxBay,pxBay,.09+.5*fract(33.67*bay)-backBay.y)*step(.49,fract(bay*8.73));
   float warmBay=step(.58,bay)*duskLevel*(.78+.19*bay);
   vec3 insideBay=mix(vec3(.018,.027,.031),vec3(.58,.295,.105),warmBay)*(.4+.55*fract(12.26*bay));
   insideBay+=vec3(.106,.092,.071)*max(dropBay,curtainBay);
   insideBay*=.76+.24*smoothstep(.07,.23,edgeBay.x);
   float horizonBay=smoothstep(-.18,.37,reflect(-eyeBay,surfBay).y);
   vec3 reflectedBay=mix(vec3(.016,.038,.034),vec3(.247,.351,.46),horizonBay)*(.34+.45*bay+pow(1.-clamp(facingBay,0.,1.),4.));
   outgoingLight=mix(outgoingLight,insideBay+reflectedBay+outgoingLight*.27,maskBay*.82);
   #include <opaque_fragment>`)
 }
}
