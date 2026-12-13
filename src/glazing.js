import * as T from 'three'
// Survey planar glass faces after import. Store actual distances in metres from
// the sill and the left jamb. The disconnected sides of a box share no vertices.
export function measurePanes(model){
 model.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,v=g.attributes.position,n=g.attributes.normal,i=g.index?.array
  if(!i||!n)return
  if(o.material.name==='plain'&&/ISIS/.test(o.parent?.name+' '+o.name)){
   // The export uses opaque placeholder roller shades for this façade.
   // Web shades belong behind the glass, so leave their triangles out here.
   const c=g.attributes.color.array,indices=[]
   for(let k=0;k<i.length;k+=3){
    const a=4*i[k]
    if(c[a]===57&&c[a+1]===63&&c[a+2]===63)continue
    indices.push(i[k],i[k+1],i[k+2])
   }
   g.setIndex(indices)
  }
  if(o.material.name==='metal'&&/Sony/.test(o.parent?.name+' '+o.name)){
   const c=g.attributes.color.array,drop=new Uint8Array(v.count)
   // Isolate the .016 m-deep opaque placeholders from adjoining rails.
   for(let k=0;k<i.length-35;k+=3){
     const a=i[k]
     if(c[a*4]!==103||c[a*4+1]!==114||c[a*4+2]!==108||i[k+35]!==a+21)continue
     const dx=v.getX(a)-v.getX(a+1),dz=v.getZ(a)-v.getZ(a+1)
     if(Math.abs(Math.hypot(dx,dz)-.016)>.0003||v.getY(a)-v.getY(a+2)<.12)continue
     drop.fill(1,a,a+24);k+=33
   }
   g.setIndex(Array.from(i).filter(a=>!drop[a]))
  }
  if(o.material.name!=='glass'||g.attributes.jamb)return
  const bounds=new Float32Array(v.count*4),origins=new Float32Array(v.count*3)
  for(let k=0;k+5<i.length;k+=3){
   const a=i[k]
   if(i[k+1]!==a+2||i[k+2]!==a+1||i[k+3]!==a+2||i[k+4]!==a+3||i[k+5]!==a+1)continue
   k+=3
   if(Math.abs(n.getY(a))>.05)continue
   let u=n.getZ(a),w=-n.getX(a)
   const s=j=>u*(v.getX(a+j)-v.getX(a))+w*(v.getZ(a+j)-v.getZ(a))
   const width=s(1),height=v.getY(a)-v.getY(a+2)
   if(Math.abs(width)<.26||height<.34||height>6||Math.abs(width)>25)continue
   for(let j=0;j<4;j++){
    const pos=4*(a+j)
    origins.set([u*v.getX(a)+w*v.getZ(a)+Math.min(0,width),v.getY(a+2),u*v.getZ(a)-w*v.getX(a)],3*(a+j))
    bounds[pos]=s(j)-Math.min(0,width)
    bounds[pos+1]=v.getY(a+j)-v.getY(a+2)
    bounds[pos+2]=Math.abs(width)
    bounds[pos+3]=height
   }
  }
  // Extruded tracery has no rectangular index fans. Its front and back
  // caps are consecutive triangles with a common normal and plane.
  // Ignore the narrow bevel/rim faces and keep the actual arch silhouette.
  let arches=0
  for(let j=0;j<i.length;){
    const a=i[j],nx=n.getX(a),nz=n.getZ(a)
    if(bounds[a*4+2]||Math.abs(n.getY(a))>.005||i[j+1]!==a+1||i[j+2]!==a+2){j+=3;continue}
    let end=j+3
    const plane=nx*v.getX(a)+nz*v.getZ(a)
    while(end<i.length&&i[end]===a+(end-j)&&
          Math.abs(n.getX(i[end])-nx)+Math.abs(n.getZ(i[end])-nz)<.00005&&
          Math.abs(nx*v.getX(i[end])+nz*v.getZ(i[end])-plane)<.0005)end+=3
    if(end-j>=9){
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
      const horizontal=q=>nz*v.getX(q)-nx*v.getZ(q)
      for(let q=j;q<end;q++){
        const x=horizontal(i[q]),y=v.getY(i[q])
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
      }
      if(x1-x0>.23&&x1-x0<6.6&&y1-y0>.26&&y1-y0<7.5){
        for(let q=j;q<end;q++){
          origins.set([x0,y0,plane],3*i[q])
          bounds.set([horizontal(i[q])-x0,v.getY(i[q])-y0,x0-x1,y1-y0],4*i[q])
        }
        arches++
      }
    }
    j=end
  }
  // Sharing the origin across the entire pane prevents threshold noise in the
  // room ID at oblique angles and near a rounding boundary.
  g.setAttribute('opening',new T.BufferAttribute(origins,3))
  g.userData.archFaces=arches
  g.setAttribute('jamb',new T.BufferAttribute(bounds,4))
 })
}
const roomShader=`
flat in vec3 anchor;
varying vec4 paneBox;
uniform samplerCube streetView;
uniform float hasRef,twilight;
uniform vec3 probeCentre;
float glassRand(vec2 s){
 vec3 p=fract(vec3(s.xyx)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float lineFilter(float t,float w){
 float px=max(fwidth(t),.0001);
 return mix(1.-smoothstep(w-px*.5,w+px*.5,abs(fract(t)-.5)),2.*w,smoothstep(.42,1.1,px));
}
// Trace from the actual viewer through each opening into a shallow proxy room.
// All dividers, ceiling channels and shades remain tied to the façade.
vec3 windowRadiance(vec3 light,vec3 originalNormal,vec3 wallColor){
 vec3 eye=normalize(vViewPosition);
 vec3 v=(vec4(eye,0.)*viewMatrix).xyz;
 vec3 n=normalize((vec4(originalNormal,0.)*viewMatrix).xyz);
 vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 vec3 tangent=vec3(n.z,0.,-n.x);
 float dist=length(vViewPosition);
 vec2 cell=paneBox.xy,wh=abs(paneBox.zw);
 bool historic=paneBox.z<0.;
 bool valid=wh.x>.1;
 float axis=dot(p,tangent),across=anchor.z;
 float seed=glassRand(floor(vec2(anchor.x+across*.8,anchor.y)*8.+.5));
 if(!valid)seed=.41;
 float facing=max(.04,dot(n,v));
 float detail=1.-smoothstep(38.,130.,dist);
 vec2 inPane=cell/max(wh,vec2(.1));
 vec2 gap=min(cell,wh-cell);
 float border=valid?min(gap.x,gap.y):.15;
 float flatness=smoothstep(1.1,2.9,max(wh.x,wh.y));
 float deflect=.0011*(sin(2.2*axis+p.y*1.3)+sin(p.y*2.3+axis));
 vec3 ripple=valid?vec3(0.,inPane.y-.5,0.)*.009+tangent*(inPane.x-.5)*.007:vec3(0.);
 float waviness=.00043*sin(p.y*14.4+4.*axis+seed*6.)*sin(3.9*axis);
 vec3 r=reflect(-v,normalize(n+detail*mix(.69,.16,flatness)*(tangent*(deflect+waviness)+ripple)));
 // Parallax shift for the local cubemap. Distant sky receives nearly no offset.
 vec3 probeRay=normalize(r+(p-probeCentre)*min(.022,1./(dist+22.))*(1.-smoothstep(.1,.7,r.y)));
 vec3 seen=textureLod(streetView,probeRay,clamp(.34+log2(1.+dist*.066),.5,3.)).rgb;
 vec3 skyTint=mix(vec3(.76,.91,1.),vec3(1.,.88,.73),twilight);
 vec3 fallback=mix(vec3(.065,.123,.103),vec3(.34,.51,.73),smoothstep(-.11,.52,r.y));
 seen=mix(fallback,seen,hasRef)*skyTint;
 // Reflections at the two air/glass interfaces separate at oblique angles.
 if(detail>.05 && hasRef>.5){
   vec3 echo=textureLod(streetView,normalize(probeRay+tangent*(.0029+seed*.0011)),1.82).rgb;
   seen=mix(seen,echo*skyTint,.069*detail*(1.-.46*flatness));
 }
 vec3 room=vec3(.011,.018,.019);
 float shade=0.;
 float roomCoating=.5;
 if(valid&&detail>.0){
   vec2 slope=clamp(-vec2(dot(v,tangent),v.y)/facing,vec2(-7.),vec2(7.));
   float roomW=historic?3.65:4.45,roomH=wh.y+1.08;
   float y0=anchor.y;
   float start=anchor.x;
   float tile=floor((start+.5*wh.x+1.41)/roomW);
   float roomID=glassRand(vec2(tile+floor(across*3.+.5),floor(y0*5.+.5)));
   float lit=smoothstep(.58-.24*twilight,.66-.24*twilight,roomID);
   float ceiling=wh.y+.26+.14*roomID;
   // Key furniture, luminaires and blinds to a room, never to the
   // individual lites of a curtain wall. Keep the original glazing edges.
   vec2 lease=vec2(tile+floor(across*3.+.5),floor(y0*5.+.5));
   float style=glassRand(lease+vec2(76.,29.));
   float useType=glassRand(lease+vec2(3.,52.));
   roomCoating=glassRand(lease+vec2(41.,21.));
   lit*=.42+.58*glassRand(lease+vec2(51.,16.));
   float warm=historic?.94:.19+style*.49;
   vec2 entry=vec2(mod(start+wh.x*.5+1.41,roomW)-.5*roomW+cell.x-.5*wh.x,cell.y-ceiling);
   float reachX=(.5*roomW+.63+abs(wh.x*.5)-sign(slope.x)*entry.x)/max(abs(slope.x),.0001);
   float reachY=(slope.y>0.?-entry.y:roomH+entry.y)/max(abs(slope.y),.0001);
   float limit=4.3+roomID*2.;
   float ray=max(.01,min(limit,min(reachX,reachY)));
   vec2 hit=entry+ray*slope;
   vec3 bulb=mix(vec3(.71,.875,1.),vec3(1.,.655,.312),min(1.,warm+twilight*.35));
   float bounce=exp(-ray*.52);
   room=vec3(.013,.018,.020)*(.7+1.71*bounce)+bulb*(.006+.041*lit+.073*lit*twilight);
   // Illuminated rooms spill light along the ceiling and blind. Empty
   // bays retain the blue-grey reflection of the surrounding sky.
   float occupied=twilight*lit*(.66+.56*useType);
   room+=vec3(.163,.079,.031)*occupied*(.57+.43*clamp(cell.y/wh.y,.0,1.));
   float roomLight=.24+lit*(.61+.45*twilight);
   vec3 oak=vec3(.176,.083,.032)*roomLight;
   float warmWall=.51+.49*sin(.68*hit.x+ray*.67+roomID);
   room+=bulb*warmWall*.026*roomLight;
   if(ray==reachY&&slope.y>0.){
     
     
     float lattice=max(lineFilter(hit.x/.61,.014),lineFilter(ray/.61,.014));
     float panel=1.-smoothstep(.193,.215,abs(mod(hit.x+.915,1.83)-.915));
     panel*=1.-smoothstep(.50,.55,abs(mod(ray+1.42,3.05)-1.525));
     if(!historic&&style<.28){
       panel=(1.-smoothstep(.036,.064,abs(abs(hit.x)-.93)))*step(.6,ray)*step(ray,3.7);
       lattice=lineFilter(hit.x/.183,.046)*.73;
     }else if(!historic&&style<.48){
       vec2 lumPos=vec2(mod(hit.x+.875,1.75)-.875,mod(ray+.95,1.9)-.95);
       panel=1.-smoothstep(.08,.115,length(lumPos));
       lattice*=.19;
     }else if(!historic&&useType<.24){
       panel=0.;lattice*=.18;
     }
     if(historic){
       vec2 local=vec2(mod(hit.x+1.,2.)-1.,mod(ray+1.25,2.5)-1.25);
       panel=1.-smoothstep(.07,.126,length(local));
       lattice=max(lineFilter(hit.x/2.8,.009),lineFilter(ray/2.8,.009));
     }
     room*=1.23-.31*lattice;
     room+=bulb*panel*(.014+(.17+twilight*.39)*lit)*(.86+.14*bounce);
   }else if(ray==reachX||ray==limit){
     float w=(ray==limit?hit.x:ray);
     float seams=lineFilter(w*.66,.021);
     float topGlass=smoothstep(-1.05,-.93,hit.y)*(1.-smoothstep(-.52,-.46,hit.y));
     room*=.93-.42*seams;
     room+=bulb*topGlass*(.022+.07*lit)*(1.-seams);
     // Recessed shelving silhouettes, with a darker kick plate.
     vec2 rack=vec2(w*3.1,-hit.y*2.45);
     float joinery=glassRand(lease+vec2(26.,72.));
     float shelves=step(roomH-1.24,-hit.y)*step(.77,joinery);
     room*=mix(1.,.31+.46*glassRand(floor(rack))+.19*lineFilter(rack.y,.045),shelves);
     // Wall treatment and interior door. Use depth coordinates so details
     // remain still as the viewer walks past the window.
     float floorY=roomH+hit.y;
     float frameX=abs(w-(ray==limit?mix(-1.34,1.37,style):mix(1.91,3.76,style)));
     float door=(1.-smoothstep(.43,.46,frameX))*(1.-smoothstep(2.08,2.12,floorY));
     float architrave=1.-smoothstep(.021,.044,min(abs(frameX-.469),abs(floorY-2.13)));
     float lightwell=step(1.03,floorY)*step(floorY,1.93)*step(frameX,.337);
     vec3 doorRad=mix(oak*.75,bulb*(.04+.17*roomLight),lightwell);
     room=mix(room,doorRad,door);
     room*=1.-.43*architrave*step(frameX,.513)*step(floorY,2.19);
     room*=.45+.55*smoothstep(.055,.21,floorY);
     if(historic)room=mix(room,oak*(.66+.28*lineFilter(w*2.,.053)),.84*(1.-smoothstep(.95,.99,floorY)));
     // Handle books in closed bays beneath the high transom.
     float shelfY=mod(floorY,.348),rackX=w+style*3.28;
     float cubby=step(.65,frameX)*step(.22,floorY)*step(floorY,1.88)*step(.77,joinery);
     if(joinery<.34){
       // Fabric acoustic panels and a narrow rail, with occasional picture frames.
       vec2 panel=abs(vec2(mod(w+1.36*style,2.45)-1.225,floorY-1.43));
       float edge=max(panel.x-.43,panel.y-.315);
       vec3 canvas=mix(vec3(.047,.089,.092),vec3(.133,.086,.053),style)*roomLight;
       vec3 artwork=mix(canvas,oak*.59,smoothstep(-.056,-.034,edge));
       room=mix(room,artwork,(1.-smoothstep(-.022,.008,edge))*step(.58,frameX));
       room*=1.-.28*(1.-smoothstep(.008,.024,abs(floorY-.82)));
     }else if(joinery<.61){
       float whiteboard=step(.65,frameX)*step(1.01,floorY)*step(floorY,2.07)*step(abs(w+1.42),2.13);
       room=mix(room,vec3(.146,.158,.152)*roomLight,whiteboard*.64);
     }
     float book=glassRand(vec2(floor(rackX*12.),floor(floorY/.348)));
     vec3 spine=mix(vec3(.046,.082,.084),vec3(.148,.066,.025),book)*(.32+book)*roomLight;
     vec3 boards=mix(spine,oak,step(shelfY,.036));
     room=mix(room,boards,cubby*(1.-smoothstep(.21+book*.06,.31,shelfY))*(1.-smoothstep(26.,51.,dist)));
   
   }else room*=.43;
   // Three depth layers in front of the back wall. Each ray intersects the
   // chair, desk and monitor planes independently, with separate occlusion.
   if(dist<65.&&wh.y>.83&&useType>.24){
     float deskZ=1.02+1.25*style;
     float floorAt=roomH+entry.y;
     float offset=mod(start+wh.x*.5+1.41,roomW)-.5*roomW;
     vec2 at=vec2(entry.x-offset,floorAt)+slope*deskZ;
     float px=clamp(.00082*dist/facing,.003,.084);
     float deskHalf=min(1.06,.38+.39*wh.x);
     float align=.79*(seed-.5);
     at.x-=align;
     float under=1.-smoothstep(ray-.02,ray+.02,deskZ);
     float worktop=(1.-smoothstep(deskHalf-px,deskHalf+px,abs(at.x)))*
          (1.-smoothstep(.037-px,.037+px,abs(at.y-.762)));
     float leg=(1.-smoothstep(.023-px,.023+px,abs(abs(at.x)-deskHalf+.088)))*step(at.y,.743);
     room=mix(room,oak*vec3(.96,1.02,1.15),max(worktop,leg)*under);
     float workstation=glassRand(vec2(style*17.+2.23,offset*3.1+seed*9.));
     float used=step(.426,workstation)*step(.67,wh.x)*step(1.03,wh.y);
     vec2 mon=at+vec2(.56*(.53-seed),-1.071-.088*(workstation-.65))+.21*slope;
     float monitor=1.-smoothstep(-px,px,max(abs(mon.x)-.293,abs(mon.y)-.177));
     float post=step(abs(mon.x),.045)*step(abs(mon.y+.22),.093);
     vec3 screen=mix(vec3(.007,.009,.01),mix(vec3(.09,.16,.18),vec3(.053,.079,.098),seed),lit*step(.686,workstation));
     float lcd=step(abs(mon.x),.274)*step(abs(mon.y),.158);
     vec3 back=mix(vec3(.009,.013,.014),screen,lcd);
     room=mix(room,back,max(monitor,post)*step(deskZ+.21,ray)*used);
     vec2 chair=at+(.46+.54*workstation)*slope+vec2(.41*(1.-style),-.96-.17*seed);
     float seat=1.-smoothstep(.15-px,.15+px,length(max(abs(chair)-vec2(.092,.126),vec2(0.))));
     room=mix(room,vec3(.015,.021,.024)*roomLight,seat*step(deskZ+.67,ray)*used);
     vec2 linerP=cell+slope*.147;
     vec2 margin=min(linerP,wh-linerP);
     float reveal=1.-smoothstep(-px,px,min(margin.x,margin.y));
     room=mix(room,(historic?oak:vec3(.083,.081,.068))*(.58+.52*seed),reveal);
   }
   float coverRoll=glassRand(lease+vec2(22.,37.));
   float shadeLength=(.15+.78*fract(coverRoll*6.83))*wh.y;
   float below=wh.y-cell.y-.116*slope.y;
   shade=(1.-smoothstep(shadeLength-.012,shadeLength+.012,below))*step(.54,coverRoll)*step(.7,wh.y);
   float ribs=lineFilter(below*28.,.105);
   vec3 blind=vec3(.138,.14,.123)*(.82+.29*roomID-.33*ribs)+bulb*lit*.038;
   blind*=.59+.41*smoothstep(.0,.095,below);
   if(historic){
     float folds=(.5+.5*sin((cell.x+.106*slope.x)*39.+seed*27.));
     float part=.083+.39*seed+.12*sin(2.5*cell.y+seed*2.);
     shade=step(.32,seed)*(1.-smoothstep(part-.044,part+.04,min(cell.x,wh.x-cell.x)));
     blind=vec3(.186,.139,.087)*(.51+folds*.64)*(1.-.42*twilight)+bulb*lit*.086;
   }
   if(!historic&&useType>.68){
     float fold=.5+.5*cos((axis+.13*slope.x)*54.);
     blind=mix(vec3(.045,.061,.073),vec3(.134,.115,.096),style)*(.62+.58*fold)+bulb*.05*lit;
   }
   blind+=occupied*vec3(.171,.083,.034)*(1.-.52*ribs);
   room=mix(room,blind,shade*.84);
   float casing=1.-smoothstep(.016,.074,border);
   room+=vec3(.018,.012,.008)*casing;
   room*=.58+.33*roomCoating+.17*lit;
   float liner=1.-smoothstep(.009,.026,border);
   room*=1.-.48*liner;
 }
 float fres=pow(1.-facing,4.);
 float reflectance=(.16+.14*roomCoating+.41*fres)*mix(1.,.81,shade);
 vec3 reflection=seen*reflectance;
 vec3 trans=room*vec3(.88,.98,1.)*(1.06-fres*.67);
 vec3 radiance=trans+reflection+light*.104;
 radiance*=mix(vec3(.96,1.,1.),clamp(wallColor*2.+vec3(.73,.75,.82),vec3(.62),vec3(1.16)),.55);
 radiance*=.76+.24*smoothstep(.005,.085,border);
 return mix(light*.41+seen*.17,radiance,.44+.56*detail);
}`
export function glazedRooms(s,cube,enabled,probe,twilight){
 s.uniforms.streetView={value:cube.texture}
 s.uniforms.hasRef=enabled;s.uniforms.twilight=twilight
 s.uniforms.probeCentre={value:probe.position}
 s.vertexShader='attribute vec4 jamb; attribute vec3 opening; flat out vec3 anchor; varying vec4 paneBox;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n paneBox=jamb; anchor=opening;')
 s.fragmentShader=s.fragmentShader.replace('void main() {',roomShader+'\nvoid main() {')
   .replace('#include <opaque_fragment>', 'outgoingLight=windowRadiance(outgoingLight,normal,diffuseColor.rgb);\n#include <opaque_fragment>')
}
