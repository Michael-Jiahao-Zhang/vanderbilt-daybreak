// build.js projects these materials in metres before the UV division. Recover
// the continuous surface coordinates without wrapping at texture boundaries.
const metres={brick:1.12,paver:2.36,stone:3.65,limestone:7.75,asphalt:4,concrete:3.4}
const variation=`
// A lattice shared by all triangles in each surface. Integer mixing keeps the
// centimetre scale field stable even at the far edge of the campus.
highp uvec4 mineralHash(highp uvec4 x){
  x ^= x >> 16u; x *= 0x7feb352du;
  x ^= x >> 15u; x *= 0x846ca68bu;
  return x ^ (x >> 16u);
}
float mineralNoise(vec2 p){
  highp uvec2 tile=uvec2(ivec2(floor(p)));
  highp uvec4 k=tile.x*1597334677u+tile.y*3812015801u+
    uvec4(0u,1597334677u,3812015801u,1114383182u);
  vec4 h=vec4(mineralHash(k)>>8u)*(1./16777216.);
  vec2 f=fract(p); f=f*f*(3.-2.*f);
  vec2 l=mix(h.xz,h.yw,f.x);
  return mix(l.x,l.y,f.y);
}
// A rounded piece of aggregate, or a void where a grain has fallen out.
// The stone and its sloping lip are filtered over the same pixel footprint.
vec4 aggregateAt(vec2 p,float px){
  highp uvec2 cell=uvec2(ivec2(floor(p)));
  highp uint key=cell.x*1597334677u+cell.y*3812015801u;
  vec4 r=vec4(mineralHash(key+uvec4(1u,13u,47u,71u))>>8u)*(1./16777216.);
  vec2 delta=fract(p)-.5-(r.xy-.5)*.45;
  float radius=.062+.178*r.z*r.z;
  vec2 q=delta*vec2(1.,1.+.71*r.y);
  float d=length(q);
  float bw=.023+.47*px;
  float cover=1.-smoothstep(radius-bw,radius+bw,d);
  float slope=cover*(1.-cover)*3.;
  return vec4(delta*(slope/max(d,.001)),cover,r.w);
}
`
export function patina(shader,kind){
 if(!(kind in metres))return
 const clay=kind==='brick',rock=kind==='stone'||kind==='limestone'
 const rate=clay?62:rock?43:kind==='asphalt'?71:54
 shader.fragmentShader=variation+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 #if defined(USE_MAP) && defined(USE_NORMALMAP_TANGENTSPACE)
 {
   vec2 uvM=vMapUv*${metres[kind].toFixed(3)};
   float pixel=max(length(dFdx(uvM)),length(dFdy(uvM)));
   float nearWeight=1.-smoothstep(.021,.085,pixel);
   if(nearWeight>.0${kind==='limestone'?'&&isCarved<.5':''}){
     // Slight diagonal grain and local variations in the binder. Do not
     // distort the original mortar courses, expansion joints or normal map.
     vec2 cut=mat2(.924,.382,-.382,.924)*uvM;
     float patchN=mineralNoise(cut*3.74);
     float chipsN=mineralNoise(cut*15.9+.78*patchN);
     chipsN=mix(chipsN,.5,smoothstep(.013,.043,pixel));
     ${clay?`
       float clayBody=smoothstep(.04,.29,(diffuseColor.r-diffuseColor.g)/max(diffuseColor.r,.01));
       // Fourteen beds per 1.12 m repeat, five stretchers per course.
       // Sample the clay body only, leaving the scanned lime joints intact.
       float rowBrick=vMapUv.y*14.-.177;
       vec2 bondUV=vec2(vMapUv.x*5.-.437-.5*mod(floor(rowBrick),2.),rowBrick);
       vec2 edgeBond=abs(fract(bondUV)-.5);
       float bodyBond=(1.-smoothstep(.363,.483,edgeBond.x))*(1.-smoothstep(.309,.46,edgeBond.y))*clayBody;
       float glazeBatch=mineralNoise(floor(bondUV)+vec2(12.,27.))-.5;
       float firedBatch=mineralNoise(floor(bondUV)+vec2(72.,54.))-.5;
       float visibleBond=1.-smoothstep(.013,.062,pixel);
       diffuseColor.rgb*=1.+visibleBond*bodyBond*(glazeBatch*vec3(.37,.292,.234)+firedBatch*vec3(.028,.169,.262));
       float lime=(1.-clayBody)*visibleBond;
       diffuseColor.rgb*=1.-.116*lime;
       roughnessFactor=clamp(roughnessFactor-visibleBond*bodyBond*(.097+.17*glazeBatch)+.052*lime,.52,1.);
       float firing=mineralNoise(uvM*vec2(2.6,6.3)+.33*patchN);
       float salt=smoothstep(.60,.84,patchN*.37+chipsN*.41+firing*.22);
       diffuseColor.rgb*=1.+nearWeight*clayBody*((firing-.5)*vec3(.21,.12,.074)+(chipsN-.5)*.11);
       diffuseColor.rgb+=nearWeight*salt*vec3(.014,.012,.011);
     `:rock?`
       // Keep variation in the solid stone. The sandstone has unequal
       // course heights, the square limestone uses a ten-by-ten repeat.
       ${kind==='limestone'?`
       vec2 unitStone=vMapUv*10.+vec2(.009,-.008);
       `:`
       float blockY=fract(vMapUv.y);
       float courseY=step(.013,blockY)+step(.162,blockY)+step(.318,blockY)+step(.469,blockY)+step(.628,blockY)+step(.744,blockY)+step(.857,blockY);
       float levelY=floor(vMapUv.y)*7.+courseY;
       vec2 unitStone=vec2(vMapUv.x*3.2+.44*mod(levelY,2.),levelY+.5);
       `}
       float bedRand=mineralNoise(floor(unitStone)+vec2(24.,81.))-.5;
       float ironRand=mineralNoise(floor(unitStone)+vec2(32.,22.))-.5;
       vec2 cutSpace=abs(fract(unitStone)-.5);
       float ashlarCore=(1.-smoothstep(.39,.50,max(cutSpace.x,cutSpace.y)))*smoothstep(.037,.164,diffuseColor.r);
       diffuseColor.rgb*=1.+nearWeight*ashlarCore*(bedRand*vec3(.257,.306,.364)+ironRand*vec3(.112,.049,-.091));
       roughnessFactor=clamp(roughnessFactor-.13*nearWeight*ashlarCore*(.61+bedRand),.58,1.);
       float vein=mineralNoise(uvM*vec2(1.47,13.6)+.42*patchN+.13*chipsN);
       float stain=smoothstep(.62,.91,.44*vein+.56*patchN);
       diffuseColor.rgb*=1.+nearWeight*((chipsN-.5)*.135+(vein-.5)*.082-stain*vec3(.08,.11,.15));
     `:`
       float worn=smoothstep(.4,.89,patchN*.65+.35*chipsN);
       diffuseColor.rgb*=1.+nearWeight*((chipsN-.5)*.14+(patchN-.5)*vec3(.094,.13,.176));
       roughnessFactor-=.09*worn*nearWeight;
     `}
     float footprint=pixel*${rate}.;
     if(footprint<.49){
       vec4 grain=aggregateAt(cut*${rate}.,footprint);
       float visible=1.-smoothstep(.086,.49,footprint);
       float raised=smoothstep(${clay?'.815':rock?'.73':'.58'},.92,grain.w);
       float signN=2.*raised-1.;
       vec2 tilt=mat2(.924,-.382,.382,.924)*grain.xy;
       normal=normalize(normal+(tbn*vec3(tilt,0.))*(visible*signN*.27));
       float grit=visible*grain.z;
       diffuseColor.rgb*=1.+grit*mix(vec3(.36,.38,.39)*-1.,vec3(.235,.212,.184),raised);
       roughnessFactor=clamp(roughnessFactor-grit*signN*.19,.32,1.);
     }
   }
 }
 #endif
 `)
}

// The two stone portals are carved, not assembled from tiled masonry.
// Select triangles by their centroids in the same local frames as
// detail/workshop.py. Preserve the remaining limestone's original UVs.
export function quarry(T,o){
 const g=o.geometry
 if(o.material.name!=='limestone'||g.attributes.carved)return
 const p=g.attributes.position,ix=g.index?.array
 const mark=new Uint8Array(p.count)
 if(ix){
  const masks=[[-71.86,-356.72,1.87,2.111902,.21,0,4.05,18.04,23.55,3.1,12.8],
               [577.57,474,12.56,-.136,-1,-3.1,3.15,-.21,2.28,2.99,8.82]]
  g.computeBoundingBox()
  for(const [x,z,h,yaw,offset,far,w,low,high,min,max] of masks){
   const bounds=g.boundingBox
   if(bounds.max.x<x-26||bounds.min.x>x+26||bounds.max.z<z-26||bounds.min.z>z+26)continue
   const co=Math.cos(yaw),si=Math.sin(yaw)
   for(let t=0;t<ix.length;t+=3){
    const a=ix[t],b=ix[t+1],c=ix[t+2]
    const y=(p.getY(a)+p.getY(b)+p.getY(c))/3-h
    if(y<=min||y>=max)continue
    const dx=(p.getX(a)+p.getX(b)+p.getX(c))/3-x
    const dz=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3-z
    const d=(dx*si+dz*co-far)*(far<0?-1:1)
    if(d>low&&d<high&&Math.abs(dx*co-dz*si-offset)<w)mark[a]=mark[b]=mark[c]=1
   }
  }
 }
 g.setAttribute('carved',new T.Uint8BufferAttribute(mark,1))
}

export function finishWear(s,k,low){
 if(k==='limestone'){
  s.vertexShader='attribute float carved;varying float isCarved;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n isCarved=carved;')
  s.fragmentShader='varying float isCarved;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  if(isCarved>.5){
   // Tri-axial calcite grain follows the radius of the shaft, with no
   // dependence on UV seams or the changing normal of a round surface.
   vec2 calciteP=field.xz+field.y*vec2(.52,.83);
   float mineral=(mottled(calciteP*6.8)-.5)*.41+(mottled(field.xy*1.31+field.z*.76)-.5)*.15;
   float fleck=mottled(calciteP*78.)-.5;
   float softStone=1.-smoothstep(4.,16.,length(vViewPosition));
   diffuseColor.rgb=diffuse.rgb*vec3(.515,.487,.465)*(1.+mineral+.108*fleck*softStone);
   #if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
    diffuseColor.rgb*=vColor.rgb;
   #endif
   normal=nonPerturbedNormal;
   roughnessFactor=.69+.2*mineral;
  }`)
 }
 if(low||!['brick','metal','limestone','stone','paver','asphalt','concrete'].includes(k))return
 // Restrict vertical stains to the weather face. Evaluate the material after
 // fine grain and beveling, leaving the normal's highlight profile intact.
 s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
 #include <emissivemap_fragment>
 if(local>.0){
  vec2 wearUV=field.xz+vec2(.46,.22)*field.y;
  float diffuseWash=mottled(wearUV*.78);
  float drip=mottled(field.xz*vec2(6.9,8.4)+field.y*.115+diffuseWash*.31);
  float runnel=smoothstep(.58,.89,drip*.68+diffuseWash*.32);
  float baseMask=1.-smoothstep(.018,.93+.37*diffuseWash,abs(field.y-elevationAt(field.xz)));
  float upright=1.-abs(face.y);
  ${k==='metal'?`
   float finishAge=runnel*upright;
   float abrasion=(1.-smoothstep(.002,.014,ed))*smoothstep(.0001,.002,ed)
      *(1.-smoothstep(.003,.023,length(grad)))*(.32+.68*diffuseWash);
   // Very dark baked enamel collects dust at its base. Preserve bright reds.
   float powder=(1.-smoothstep(.045,.18,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))))*baseMask;
   diffuseColor.rgb+=local*(powder*vec3(.0072,.0058,.0046)*(.45+.6*drip)+abrasion*vec3(.014,.012,.01));
   roughnessFactor=clamp(roughnessFactor+local*(.139*finishAge+.062*powder-.088*abrasion),.195,.95);
  `:`
   float rinse=local*upright*(runnel*.09+baseMask*(.076+.16*drip));
   diffuseColor.rgb*=1.-rinse*vec3(.89,.96,1.);
   roughnessFactor=clamp(roughnessFactor+.17*rinse,.36,.99);
   ${['paver','concrete','asphalt','stone'].includes(k)?`
    if(face.y>.76 && field.z< -665. && field.x>405. && field.x<550.){
      vec2 ave=mat2(.85543,.51792,-.51792,.85543)*(field.xz-vec2(445.7,-750.3));
      float gutter=1.-smoothstep(.043,.32+.18*drip,abs(abs(ave.x)-3.92));
      float drain=1.-smoothstep(.3,1.06,min(min(abs(ave.y-5.43),abs(ave.y-14.73)),min(abs(ave.y-25.93),abs(ave.y-53.43))));
      float silt=gutter*(.16+.24*drain)*(.46+.68*diffuseWash);
      vec2 court=mat2(.8660254,.5,-.5,.8660254)*(field.xz-vec2(456.56,-754.08));
      vec2 hb=vec2(court.y-46.8,3.25-court.x),fl=vec2(court.y-10.35,-court.x);
      float apron=(1.-smoothstep(.01,.22,abs(fl.y-3.78)))*step(abs(fl.x),10.31)*step(1.84,abs(fl.x+2.37));
      float shoe=0.;
      if(abs(hb.x+.115)<1.44 && hb.y>0. && hb.y<2.07){
        shoe=(1.-smoothstep(.22,1.27,abs(hb.x+.115)))*(.48+.52*diffuseWash);
      }
      if(abs(fl.x+2.37)<1.78 && fl.y>.35 && fl.y<4.42){
        shoe=(1.-smoothstep(.38,1.52,abs(fl.x+2.37)))*(.44+.56*drip);
      }
      diffuseColor.rgb*=1.+local*(.116*shoe-(silt+.16*apron)*vec3(.84,.94,1.07));
      roughnessFactor=clamp(roughnessFactor+local*(.14*silt-.145*shoe),.35,.99);
    }
   `:''}
  `}
 }`)
}
