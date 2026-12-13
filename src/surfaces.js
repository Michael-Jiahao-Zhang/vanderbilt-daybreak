import * as T from 'three'
// Store the distance to each edge of disconnected quad faces in millimetres.
// Thin edge normals catch the light on sill caps, ironwork and stair nosings.
const bevel={limestone:.012,stone:.012,concrete:.009,metal:.0042,wood:.005}
export function panelEdges(o){
 const g=o.geometry,k=o.material.name
 if(!bevel[k]||g.attributes.reveal||!g.index)return
 const p=g.attributes.position,i=g.index.array,edges=new Uint16Array(p.count*4)
 const distance=(a,b)=>Math.min(65535,Math.round(1000*Math.hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b),p.getZ(a)-p.getZ(b))))
 for(let j=0;j+5<i.length;j+=3){
   const a=i[j]
   if(i[j+1]!==a+2||i[j+2]!==a+1||i[j+3]!==a+2||i[j+4]!==a+3||i[j+5]!==a+1)continue
   j+=3
   const w=distance(a,a+1),h=distance(a,a+2)
   if(w<16||h<16)continue
   for(let m=0;m<4;m++){
     edges[(a+m)*4+(m%2)]=w
     edges[(a+m)*4+(m>1?1:0)+2]=h
   }
 }
 g.setAttribute('reveal',new T.Uint16BufferAttribute(edges,4))
}
// Band-limited variation. Coordinates are locked to the building or terrain,
// so the tint of the stone never changes as the camera turns.
const aging=`
float mottled(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec3 v=vec3(i.xyx)*vec3(.1031,.103,.0973);
 vec4 a=fract((i.x+vec4(0.,1.,0.,1.))*.1031);
 vec4 b=fract((i.y+vec4(0.,0.,1.,1.))*.0973);
 vec4 w=(a+.13)*(b+31.32)+(b+.58)*(a+21.23);
 vec4 h=fract((a+w)*(b+w));
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
`
const earth=`
uniform sampler2D nearGrass;
// The colour field also drives the individual tuft heights and hues.
// Power-of-two modulus matches the CPU table in grass.js.
float lawnField(vec2 p){
 vec2 i=floor(p),f=smoothstep(vec2(0.),vec2(1.),fract(p));
 vec4 v=mod(i.x*145.+i.y*201.+vec4(0.,145.,201.,346.),512.);
 vec4 h=fract(v*(v+173.)/512.);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
vec3 groundCover(vec3 src,vec2 meters,float fade){
 vec2 warp=vec2(mottled(meters*.59),mottled(meters*.78+1.9));
 vec3 lawnA=texture2D(nearGrass,meters*.39+warp*.074).rgb;
 vec3 lawnB=texture2D(nearGrass,mat2(.212,.161,-.161,.212)*meters+warp*.032).rgb;
 vec3 detail=clamp(mix(lawnA,lawnB,.23+.38*warp.y)*vec3(2.4,2.33,2.91),vec3(.40),vec3(1.47));
 float footprint=length(fwidth(meters));
 float drift=lawnField(mat2(.216,.113,-.113,.216)*meters);
 float patchiness=lawnField(mat2(.86,-.51,.51,.86)*meters);
 patchiness=mix(patchiness,.5,smoothstep(.30,1.45,footprint));
 float vigor=(patchiness-.5)*1.38+(drift-.5)*.62;
 float dry=clamp((drift*.54+patchiness*.46-.55)*3.7,0.,1.);
 float a=mottled(meters*.108+warp*.15);
 vec3 turf=src*vec3(.537,.68,.565)*mix(vec3(1.),detail,fade*.83);
 turf*=mix(vec3(.87,.92,.90),vec3(1.17,1.08,1.04),a);
 turf*=1.+.13*vigor;
 // Chaff, small bunches and a broad mottling survive independently into
 // the distance. Filter against pixel footprint to avoid glancing shimmer.
 float clumps=mottled(meters*3.25+warp*1.38)-.5;
 float strands=mottled(meters*10.1+warp*2.03)-.5;
 float strips=mottled(meters*vec2(.75,1.32)+warp*1.11)-.5;
 float volume=strips*.29*(1.-smoothstep(.33,1.15,footprint))+
     clumps*.39*(1.-smoothstep(.14,.49,footprint))+
     strands*.34*(1.-smoothstep(.045,.19,footprint));
 turf*=1.+fade*volume*vec3(1.21,.95,.92);
 return turf*mix(vec3(1.),vec3(1.26,1.045,.915),dry);
}`
export function lawnMaterial(s,lawn,plate,terrain){
 if(plate)s.uniforms.belowTurf={value:terrain}
 s.uniforms.nearGrass={value:lawn}
 s.fragmentShader=aging+earth+(plate?'uniform sampler2D belowTurf;':'')+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 worldUV=(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).xz;
     float rangeToEye=length(vViewPosition);
     float fade=1.-smoothstep(21.,105.,rangeToEye);
     float greenery=${plate?'smoothstep(.002,.012,diffuseColor.g-diffuseColor.r)':'smoothstep(.017,.076,diffuseColor.g-diffuseColor.r)'};
     float sidewalk=smoothstep(.32,.62,diffuseColor.r)*(1.-greenery);
     vec3 turfBase=diffuseColor.rgb;
     ${plate?`vec3 under=texture2D(belowTurf,(worldUV+vec2(1360.,960.))/vec2(2560.,2240.)).rgb;
       float sod=smoothstep(.024,.047,under.g-under.r)*smoothstep(.052,.085,under.g-under.b);
       float horton=(1.-smoothstep(24.,45.,distance(worldUV,vec2(579.,459.))));
       turfBase=mix(turfBase,under,sod*horton);`:''}
     vec3 soil=groundCover(turfBase,worldUV,1.-smoothstep(26.,156.,rangeToEye));
     // Gaps in the canopy expose occluded thatch rather than sunlit turf.
     float thatchCover=1.-smoothstep(.88,3.95,rangeToEye);
     float thatchValue=mottled(worldUV*47.+mottled(worldUV*7.));
     vec3 thatchTint=vec3(.162,.182,.142)*(.71+.58*thatchValue);
     soil*=mix(vec3(mix(.66,1.,smoothstep(1.3,9.2,rangeToEye))),thatchTint,thatchCover);
     diffuseColor.rgb=mix(diffuseColor.rgb,soil,greenery);
     vec2 seam=abs(fract(worldUV*.58+.21)-.5);
     float lines=1.-smoothstep(0.,.009+fwidth(worldUV.x)*.48,min(seam.x,seam.y));
     diffuseColor.rgb*=1.-.26*lines*sidewalk*fade;`)
}
export function stonework(s,k,low){
 const width=bevel[k]
 const hasEdge=width&&!low
 if(hasEdge){
   s.vertexShader='attribute vec4 reveal;varying vec4 edgeLengths;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nedgeLengths=reveal*.001;')
   s.fragmentShader='varying vec4 edgeLengths;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float ed=min(min(edgeLengths.x,edgeLengths.y),min(edgeLengths.z,edgeLengths.w));
    vec2 grad=vec2(dFdx(ed),dFdy(ed));
    float rw=${width};
    float bend=(1.-smoothstep(.0,rw+.58*length(grad),ed))*min(1.,1.85*rw/max(.0001,length(grad)));
    vec3 bevelN=vec3(grad,0.);
    bevelN-=normal*dot(normal,bevelN);
    normal=normalize(normal-.57*bend*bevelN/max(.00001,length(bevelN)));
    roughnessFactor*=1.-.29*bend;
    ${['paver','stone','limestone','concrete'].includes(k)?`
    // The exposed lip is worn smoother than the centre of each tread.
    float noseScale=1.-smoothstep(.011,.043,ed);
    float noseFacing=smoothstep(.77,.94,(vec4(nonPerturbedNormal,0.)*viewMatrix).y);
    float wearLip=noseScale*noseFacing*(1.-smoothstep(.011,.069,length(grad)));
    diffuseColor.rgb*=1.+wearLip*(.091+.139*mottled(field.xz*5.52));
    roughnessFactor*=1.-.232*wearLip;
    `:''}`)
 }
 if(!['paver','limestone','concrete','stone','asphalt','brick','plaza','metal','wood','plain'].includes(k))return
 const road=['paver','limestone','concrete','asphalt','plaza','stone'].includes(k)
 const brick=k==='brick'
 s.fragmentShader=aging+'\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec3 field=(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz);
    vec3 face=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
    float local=1.-smoothstep(18.,99.,length(vViewPosition));
    if(local>.0){
      bool flatSurface=abs(face.y)>.62;
      vec2 st=flatSurface?field.xz:vec2(dot(field.xz,vec2(face.z,-face.x)),field.y);
      float weather=mottled(st*.54+.189);
      float patchy=mottled(st*1.36+weather*.52);
      float grain=mottled(st*9.8);
      float lichen=smoothstep(.47,.9,.48*weather+.29*patchy+.23*grain);
      float patina=.56*weather+.27*patchy+.17*grain-.5;
      ${road?`
        ${['paver','plaza','concrete'].includes(k)?`
        // Narrow tooled joints and a pale arris. Lock the paving courses
        // to the courtyard axes, with subtle batch changes between pours.
        if(face.y>.86){
          vec2 unitJoint=mat2(.9952018,-.0978432,.0978432,.9952018)*field.xz;
          if(field.x>180.&&field.z>150.)unitJoint=mat2(.993,.118,-.118,.993)*field.xz;
          if(field.z< -520.)unitJoint=mat2(.85543,.51792,-.51792,.85543)*field.xz;
          vec2 jointPitch=vec2(${k==='plaza'?'1.24,.827':'1.86,1.64'});
          vec2 gridJoint=unitJoint/jointPitch;
          vec2 jointDist=abs(fract(gridJoint+.5)-.5)*jointPitch;
          float seamJoint=min(jointDist.x,jointDist.y);
          float wJoint=clamp(length(fwidth(unitJoint))*.42,.001,.068);
          float seamLine=1.-smoothstep(.004-wJoint,.006+wJoint,seamJoint);
          float bevelLine=1.-smoothstep(.003,.009+wJoint,abs(seamJoint-.014));
          float slabTint=mottled(floor(gridJoint)*17.2)-.5;
          float fadingJoint=(1.-smoothstep(.013,.098,wJoint))*local;
          diffuseColor.rgb*=1.+fadingJoint*(.14*slabTint+(.125*bevelLine-.51*seamLine)*min(1.,.009/wJoint));
        }`:''}
        float puddle=flatSurface?1.:.45;
        float tone=1.+patina*.34-.14*lichen;
        float fine=mottled(st*86.);
        tone+=puddle*(fine-.5)*.21*(1.-smoothstep(.006,.022,length(fwidth(st))));
        vec3 aged=vec3(.98,.98,.982)*tone;
        aged*=mix(vec3(1.),vec3(.927,.889,.83),puddle*lichen);
        diffuseColor.rgb*=mix(vec3(1.),aged,local);
        roughnessFactor=clamp(roughnessFactor+local*(patina*.26-.104),.42,1.);
      `:brick?`
        // Fine vertical streaks under drips, plus irregular clay firing tones.
        float trail=mottled(st*vec2(6.2,.74)+grain*.047);
        float streak=smoothstep(.58,.875,trail*.5+weather*.31+patchy*.19);
        float tint=dot(diffuseColor.rgb,vec3(.32,.52,.16));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(tint),.092);
        diffuseColor.rgb*=1.+local*(patina*.32-.147*streak-.046*lichen);
        roughnessFactor=clamp(.77+patina*.27,.57,.97);
      `:k==='plain'?`
        if(flatSurface&&diffuseColor.r>.29){
          float wear=mottled(st*21.3);
          float grit=mottled(st*67.2);
          float worn=smoothstep(.59,.9,grit*.4+wear*.29+weather*.31);
          diffuseColor.rgb*=1.+local*(patina*.18-.48*worn);
        }
      `:`
        diffuseColor.rgb*=1.+patina*local*.27;
        roughnessFactor=clamp(roughnessFactor+patina*.23,.24,.89);
      `}
    }
    ${k==='concrete'?`
      // Custom slab on 19th Ave. The existing entry has real joints at
      // 1.82 m. Remove the concrete map's second set of world-aligned joints.
      vec2 localDoor=mat2(.8660254,.5,-.5,.8660254)*(field.xz-vec2(456.56,-754.08));
      vec2 slab=vec2(localDoor.y-10.35,-localDoor.x);
      bool isPorch=abs(slab.x)<10.4 && slab.y>.05 && slab.y<4.57 &&
         abs(field.y+15.40)<.09 && face.y>.85;
      if(isPorch){
         float tintDoor=mottled(slab*vec2(7.86,8.14))-.5;
         float mottleDoor=mottled(slab*.82)-.5;
         float jointDoor=abs(fract(slab.x/1.82+.5)-.5)*1.82;
         float seatDoor=length(max(vec2(abs(abs(slab.x)-7.6)-1.68,abs(slab.y-1.21)-.57),vec2(0.)));
         float postDoor=length(vec2(abs(slab.x)-5.36,slab.y-2.63));
         float contactDoor=smoothstep(.0,.26,min(seatDoor,min(postDoor,slab.y-.31)));
         float gradeDoor=1.+.12*tintDoor+.16*mottleDoor+.13*(mottled(slab*78.)-.5);
         diffuseColor.rgb=vec3(.354,.328,.297)*gradeDoor*(.62+.38*contactDoor)*(.80+.20*smoothstep(.005,.035,jointDoor));

         roughnessFactor=.84+tintDoor*.08;
      }
    `:''}
    `)
 if(k==='concrete')s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     if(isPorch)normal=normalize(mix(normal,nonPerturbedNormal,.95));`)
 if(k==='wood')s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 courtyardXZ=mat2(.9952018,-.0978432,.0978432,.9952018)*field.xz;
   float bedId=round((courtyardXZ.x+25.)/5.2);
   vec2 gardenUV=courtyardXZ-vec2(-25.+bedId*5.2,-1.43);
   if(bedId>=0.&&bedId<5.&&abs(gardenUV.x)<1.81&&abs(gardenUV.y)<.59&&face.y>.86){
     vec2 woodChip=mat2(.737,.676,-.676,.737)*gardenUV;
     float litter=mottled(woodChip*vec2(19.,66.));
     float husks=mottled(woodChip.yx*vec2(28.,85.)+1.2);
     float footDist=length(vec2(mod(gardenUV.x+.3505,.701)-.3505,abs(gardenUV.y)-.224));
     float diffuseShade=.46+.54*smoothstep(.03,.32,footDist);
     float sideShade=.68+.32*smoothstep(.0,.104,min(1.8-abs(gardenUV.x),.578-abs(gardenUV.y)));
     float mulchLight=smoothstep(.22,.87,litter*.59+husks*.41);
     diffuseColor.rgb=mix(vec3(.043,.019,.008),vec3(.23,.112,.041),mulchLight)*diffuseShade*sideShade;
     roughnessFactor=.96;
   }`)
}
