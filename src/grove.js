import {gardenBeds} from './foliage-beds.js'
// Vanderbilt Arboretum. Instanced, multi-resolution deciduous trees rooted in the DEM.
// Each source tree uses the original terrain height, LiDAR canopy radius and crown height.
const TAU=2*Math.PI,{sin,cos,sqrt,hypot}=Math;
function rng(seed){
  let v=seed|0;
  return ()=>{ v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296; };
}
function canvas(w,h){
  const c=document.createElement('canvas'); c.width=w;c.height=h;
  return c.getContext('2d',{alpha:true});
}
function paintFoliage(living=false){
  const tile=512,ctx=canvas(3*tile,3*tile),r=rng(306123);ctx.scale(1.5,1.5);
  const rgba=(l,t=0)=>'rgb('+Math.min(255,l+t)+','+l+','+Math.min(255,l-t)+')';
  function stroke(x,y,u,v,w,col){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke();
  }
  function leaf(x,y,angle,len,l,form) {
    const w=len*(.233+.158*r()), t=(r()-.4)*44;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.fillStyle=rgba(l,t);
    if(living){
      const g=ctx.createLinearGradient(0,0,w*.39,-len);
      g.addColorStop(0,rgba(.78*l,t-3));
      g.addColorStop(.49,rgba(.97*l,t));
      g.addColorStop(1,rgba(1.11*l,t+7));
      ctx.fillStyle=g;
    }
    ctx.beginPath();ctx.moveTo(0,0);
    if(living&&form===1){
      // Palmate outline. Unequal lobes read as a broken edge against the sky.
      for(const [u,v] of [[-.94,.208],[-.68,.31],[-1.18,.563],[-.83,.528],[-.8,.69],[-.338,.56],[-.463,.781],[-.23,.759],[0,1],[.295,.742],[.479,.809],[.366,.563],[.91,.688],[.882,.538],[1.197,.59],[.759,.298],[.956,.246]])
        ctx.lineTo(w*u,-len*v);
    }else if(living&&form===2){
      ctx.bezierCurveTo(-1.22*w,-len*.15,-.932*w,-len*.792,-.238*w,-len*.858);
      ctx.lineTo(0,-len);
      ctx.bezierCurveTo(.585*w,-len*.81,1.487*w,-len*.206,0,0);
    }else if(living&&form===3){
      // Four pairs of rounded lobes around a long central rib.
      for(const sign of [-1,1]){
        if(sign>0){ctx.lineTo(0,0);ctx.moveTo(0,0)}
        for(let i=0;i<4;i++){
          const m=(i+.5)*.193+.097,k=(.85+.27*sin(i*1.57))*w*sign;
          ctx.bezierCurveTo(k,-len*(m-.121),k*1.18,-len*(m+.134),k*.47,-len*(m+.062));
        }
        ctx.quadraticCurveTo(sign*.741*w,-len*.967,0,-len);
      }
    }else if(form===1){
      ctx.lineTo(-w,-len*.23);ctx.lineTo(-w*.53,-len*.34);ctx.lineTo(-w*1.07,-len*.67);
      ctx.lineTo(-w*.37,-len*.61);ctx.lineTo(0,-len);
      ctx.lineTo(w*.46,-len*.614);ctx.lineTo(w,-len*.71);ctx.lineTo(w*.62,-len*.352);ctx.lineTo(w,-len*.28);
    }else{
      ctx.bezierCurveTo(-w,-len*.314,-w,-len*.66,0,-len);
      ctx.bezierCurveTo(w,-len*.71,w,-len*.24,0,0);
    }
    ctx.closePath();ctx.fill();
    if(len>12){
      ctx.fillStyle='rgba(255,254,226,0.20)';
      ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(w*1.04,-len*.48,0,-len);ctx.lineTo(0,0);ctx.fill();
      stroke(0,1,0,-len*.88,.61,'rgba(248,246,209,0.6)');
      if(len>21)for(let j=1;j<4;j++){
        const w1=w*(.54+r()*.15);
        stroke(-w1,-len*(.19+j*.167),0,-len*j*.167,.42,'rgba(244,230,184,.46)');
        stroke(w1,-len*(.2+j*.167),0,-len*j*.167,.42,'rgba(244,230,184,.46)');
      }
    }
    ctx.restore();
  }
  ctx.lineCap='round';
  // A tile is a spray of twigs, with the base at the bottom centre. Individual leaves
  // have a highlighted fold, side veins and an irregular outline at close range.
  for(let q=0;q<4;q++){
    ctx.save();ctx.translate((q%2)*tile,(q>>1)*tile);
    if(living){ctx.beginPath();ctx.rect(5,5,502,502);ctx.clip()}
    const ends=[],sprays=[];
    function twig(x,y,u,v,w){
      const midx=(x+u)*.5+6*r()-3,midy=(y+v)*.5+7*r()-3;
      stroke(x,y,midx,midy,w,'rgb(99,76,65)');stroke(midx,midy,u,v,w*.71,'rgb(111,93,74)');
      stroke(x+.9,y,midx+.9,midy,w*.21,'rgb(157,141,108)');
    }
    const xx=224+r()*64;
    twig(256,502,xx,238,6.8);
    twig(xx,238,247,56,3.6);
    for(let j=0;j<15;j++){
      const s=j%2?-1:1,k=j/15, a=.17+k*1.28+.19*r();
      const u=252+s*(.65+.27*r())*214*sin(a);
      const v=235-169*cos(a)+k*k*129+16*r();
      const yy=144+k*298;
      twig(xx+(256-xx)*(yy-238)/264,yy,u,v,2.68+1.32*k);
      ends.push([u,v,s]);
      for(let h=0;h<6;h++){
        const e=(h+.5)/6,dx=(r()-.5)*61;
        const x=(1-e)*xx+e*u, y=yy*(1-e)+e*v;
        const ex=Math.max(42,Math.min(470,x+dx+s*14)),ey=y-22-24*r();
        twig(x,y,ex,ey,1.51);
        sprays.push([ex,ey,s]);
      }
    }
    for(const [x,y,s] of sprays){
      const l=124+77*r();
      const leafCount=living?3+Math.floor(r()*3):5;
      for(let i=0;i<leafCount;i++){
        const dx=(r()-.5)*45;
        leaf(x+dx,y+r()*47-10,s*.68+dx*.042+1.65*(r()-.5),17+r()*(living?22:26),l+r()*32,living?q:q%2);
      }
    }
    for(const [x,y,s] of [...ends,...sprays.filter((_,i)=>i%2===0)]){
      if(x<32||x>476||y<33)continue;
      const cluster=living?2+Math.floor(r()*3):4;
      for(let i=0;i<cluster;i++) {
        const a=(r()-.48)*4.11+s*.37;
        leaf(x+10*sin(a),y-11*cos(a),a,13+26*r(),174+r()*81,living?q:q%2);
      }
    }
    ctx.restore();
  }
  // Pale edge growth catches light at the outermost twigs.
  ctx.setTransform(1,0,0,1,0,0);
  // Dilate RGB into transparent texels to prevent dark mip halos on fine silhouettes.
  const buf=ctx.getImageData(0,0,1536,1536);
  for(let i=0;i<buf.data.length;i+=4)if(buf.data[i+3]===0){
    buf.data[i]=170;buf.data[i+1]=174;buf.data[i+2]=159;
  }
  ctx.putImageData(buf,0,0);return ctx.canvas;
}
function paintBark(){
  const w=512,h=1024,ctx=canvas(w,h),r=rng(665643);
  ctx.fillStyle='#705d4a';ctx.fillRect(0,0,w,h);
  ctx.lineJoin='round';ctx.lineCap='round';
  for(let i=0;i<4600;i++){
    const x=w*r(), y=(h+122)*r()-110, len=8+Math.pow(r(),2)*122,th=.51+r()*6;
    const pts=Array.from({length:7},(_,j)=>[x+4.25*sin(j*1.16+x)+r()*3.2,y+j*len/6]);
    for(const [offset,l,t] of [[1.64,129+r()*54,th*1.05],[-.9,48+r()*72,th]]){
      ctx.beginPath();ctx.strokeStyle='rgba('+(l+12)+','+l+','+(l-12)+',.67)';
      ctx.lineWidth=t;ctx.moveTo(pts[0][0]+offset,pts[0][1]);
      for(const [u,v] of pts)ctx.lineTo(u+offset,v);
      ctx.stroke();
    }
  }
  const a=ctx.getImageData(0,0,w,h);
  for(let i=0;i<a.data.length;i+=4) {
    const x=(i/4)%w,y=Math.floor(i/(4*w));
    const l=(r()+r()-1)*39+11*sin(22*TAU*x/w+sin(y*.012)+.54*sin(y*.036))+8*cos(.032*x+.8*sin(.043*y));
    for(let j=0;j<3;j++)a.data[i+j]+=l;
  }
  ctx.putImageData(a,0,0);return ctx.canvas;
}
function geometrySet(T,variant,lod,living=false,interactive=false) {
  const V=(x,y,z)=>new T.Vector3(x,y,z);
  const r=rng(991337+variant*8251),leafR=rng(4049177+variant*2851+lod*7177);
  const close=lod===0, mid=lod===1, far=lod===2;
  const seed=variant%4;
  const life=rng(339547+variant*5729);
  // All resolutions share the same growth habit. Each row specifies the
  // low, middle and high spread, height of the lowest fork, and leaf form.
  const [lower,middle,upper,fork,form]=[
    [.79,.93,1.14,1.05,2], [1,.982,1.04,1,0], [.718,.861,.798,.782,1],
    [1,.962,.992,1,3], [1.111,.811,.69,.942,0], [.99,.976,.935,1,2],
    [.832,1.078,1.105,1.125,1], [1.114,.947,.703,.81,3], [1.062,.799,1.016,.929,2]
  ][variant%9];
  const trim=variant===1||variant===5||variant===3;
  const angleOrigin=life()*TAU;
  const crownRadius=(layer,t)=>[lower,middle,upper,.93][layer]*
    (1+(trim?.037:.163)*sin(2*t+.733*layer+angleOrigin)+.055*sin(3*t+variant));
  function buffer(){
    const pos=[],nrm=[],uv=[],col=[],idx=[];
    function vertex(p,n,x,y,b,green=1,blue=1){
      pos.push(p.x,p.y,p.z);nrm.push(n.x,n.y,n.z);uv.push(x,y);col.push(b,b*green,b*blue);
      return pos.length/3-1;
    }
    function finish(){
      const g=new T.BufferGeometry();
      for(const [name,data,size] of [['position',pos,3],['normal',nrm,3],['uv',uv,2],['color',col,3]])
        g.setAttribute(name,new T.Float32BufferAttribute(data,size));
      g.setIndex(idx);g.computeBoundingSphere();return g;
    }
    return {vertex,idx,finish};
  }
  const wood=buffer(),leaves=buffer(),twigs=buffer();
  const twigRand=rng(18712+variant*193),pick=(a,b)=>a+(b-a)*twigRand();
  function stem(p,q,a,b,n){
    const dir=q.clone().sub(p),len=dir.length();dir.normalize();
    const u=dir.clone().cross(Math.abs(dir.y)>.96?V(1,0,0):V(0,1,0)).normalize();
    const v=dir.clone().cross(u);
    for(let j=0;j<=n;j++){
      const ang=TAU*j/n,nn=u.clone().multiplyScalar(cos(ang)).addScaledVector(v,sin(ang));
      const off=.98+.062*sin(ang*5+seed)+.026*cos(ang*9);
      const y0=Math.min(.96,1.02-p.y*.184),y1=Math.min(.94,1.01-q.y*.177);
      const u0=living?j/n*.25:j/n,scale=living?5:.88;
      const i=wood.vertex(p.clone().addScaledVector(nn,a*off),nn,u0,p.y*scale,y0);
      wood.vertex(q.clone().addScaledVector(nn,b*off),nn,u0,(p.y+len)*scale,y1);
      if(j)wood.idx.push(i-2,i,i-1,i,i+1,i-1);
    }
  }
  // Smooth tubes for primary boughs, with transported tangent frames so bends
  // are continuous and bark does not break into independent cylinders.
  function bough(p,joint,q,rad,segments,n,rootId=null){
    const control=joint.clone().multiplyScalar(2).addScaledVector(p,-.5).addScaledVector(q,-.5);
    const rooted=interactive&&rootId!==null;
    const phase=rooted?variant*1.948+rootId*5.54:0;
    let path=new T.QuadraticBezierCurve3(p,control,q);
    if(rooted){
      const side=V(q.z-p.z,0,p.x-q.x).normalize();
      const toe=joint.clone().lerp(q,.52).addScaledVector(side,rad*.62*sin(phase+1.94));
      toe.y=.003+.008*cos(phase*1.34);
      const rise=p.clone().lerp(joint,.54).addScaledVector(side,rad*.276*cos(phase*.73));
      rise.y-=.007;
      path=new T.CatmullRomCurve3([p,rise,joint,toe,q],false,'centripetal');
    }
    const f=path.computeFrenetFrames(segments,false),len=path.getLength();
    for(let j=0;j<=segments;j++){
      const t=j/segments,c=path.getPointAt(t);
      // Swollen branch collar at the union. The first half keeps a larger
      // diameter and finer branches taper down to the leaf clusters.
      let amp=living?rad*(1.024-.669*t+.256*Math.exp(-t*t*28)+.037*sin(13*t+p.y)):rad*(1.035-.624*t);
      if(rooted)amp*=1.02+.11*sin(9.3*t+phase)+.058*cos(17.*t-phase);
      for(let k=0;k<=n;k++){
        const angle=TAU*k/n;
        const nn=f.normals[j].clone().multiplyScalar(cos(angle)).addScaledVector(f.binormals[j],sin(angle));
        const width=living?rad>.014?1:.38:1;
        const ridge=living?.067*sin(5*angle+1.1*t+q.x)+.045*cos(3*angle+4*t+q.z):0;
        const barkValue=rooted?.69+.13*sin(angle*4.+phase+t*2.)+.17*Math.max(0,nn.y)+.056*cos(t*7.1+phase):1;
        const id=wood.vertex(c.clone().addScaledVector(nn,amp*(1+ridge)),nn,width*k/n+(living?p.x:0),
          t*len*(living?3.14:.94)+(living?p.y:0),(.992-.196*c.y)*(1+ridge)*barkValue);
        if(j&&k){const lo=id-n-1;wood.idx.push(lo-1,lo,id-1,lo,id,id-1);}
      }
    }
    return path;
  }
  const head=2.018+[-.024,.075,.144,-.159][seed];

  // Narrow, three-dimensional shoots extend past the texture silhouette.
  // Leaf bases share a point with the woody tip, and each blade has a folded
  // midrib with individually rolled edges.
  function spray(root,end){
    const vector=end.clone().sub(root),length=vector.length();
    if(length<.02)return;
    const axis=vector.clone().normalize(),across=axis.clone().cross(V(0,1,0)).normalize();
    const sky=V(0,1,0),phase=pick(-.7,.7);
    const dir=axis.clone().cross(across).normalize();
    const shade=.55+.36*Math.min(1,hypot(end.x,(end.y-head)*.815,end.z));
    const s=.00122,tip=.00046;
    for(const n of [across,dir]){
      const a=twigs.vertex(root.clone().addScaledVector(n,-s),sky,0,0,.182,.71,.84);
      twigs.vertex(root.clone().addScaledVector(n,s),sky,0,0,.182,.71,.84);
      twigs.vertex(end.clone().addScaledVector(n,-tip),sky,0,0,.34,.74,.86);
      twigs.vertex(end.clone().addScaledVector(n,tip),sky,0,0,.34,.74,.86);
      twigs.idx.push(a,a+1,a+2,a+2,a+1,a+3);
    }
    const count=length<.094?6:form===0?12:9;
    for(let j=0;j<count;j++){
      const f=Math.min(1,(j+1+pick(.13,.94))/count);
      const base=root.clone().addScaledVector(vector,f);
      const left=across.clone().applyAxisAngle(axis,phase+j*(form===1?.114:.552)+pick(-.343,.343));
      const u=axis.clone().multiplyScalar(.46+.36*f).addScaledVector(left,(j%2?1:-1)*(j===count-1?.01:1)).normalize();
      const side=u.clone().cross(sky).normalize().applyAxisAngle(u,pick(-.81,.81));
      const up=side.clone().cross(u).normalize();
      const L=pick(.016,.032),W=L*pick(.202,.286)*[.808,1.478,1.24,1.037][form],hang=pick(-.83,.021)*L;
      const sun=up.clone().addScaledVector(axis,.47).normalize();
      const l=shade*(.62+.44*f)*pick(.67,1.23),warmth=pick(.68,1.29);
      const n=twigs.vertex(base,sun,0,0,l*.56,.97,warmth);
      const middle=base.clone().addScaledVector(u,L*.463).addScaledVector(sky,hang*.214+.122*L);
      for(const sideSign of [-1,1]){
        const normal=sun.clone().addScaledVector(side,-.32*sideSign).normalize();
        const t=.292+.045*sideSign,roll=sin(j+f)*W*sideSign;
        const near=base.clone().addScaledVector(u,L*t).addScaledVector(sky,hang*t*t+.092*L);
        const far=base.clone().addScaledVector(u,L*.631).addScaledVector(sky,hang*.398+.105*L);
        twigs.vertex(near.addScaledVector(side,W*sideSign).addScaledVector(up,-roll*.15),normal,0,0,l*(sideSign===1?.72:.83),.983,warmth);
        twigs.vertex(far.addScaledVector(side,.812*W*sideSign).addScaledVector(up,roll*.21),normal,0,0,l*(sideSign===1?.92:1.04),.956,warmth);
      }
      twigs.vertex(middle.clone().addScaledVector(up,.21*W),sun,0,0,l*1.17,.98,warmth);
      twigs.vertex(base.clone().addScaledVector(u,L).addScaledVector(sky,hang),sun,0,0,l*1.04,.947,warmth*.86);
      twigs.idx.push(n,n+1,n+5,n,n+5,n+3,n+1,n+2,n+5,n+3,n+5,n+4,n+2,n+6,n+5,n+5,n+6,n+4);
    }
  }

  function card(root,end,width,roll,light) {
    const flush=interactive&&!far?.5+.5*sin(root.x*8.16+root.z*6.13+root.y*4.27+variant):.5
    if(interactive&&!far){
      width*=.73+.30*flush
      light*=.78+.38*flush
      end=end.clone().lerp(root,.16*(1.-flush))
      roll+=.37*(flush-.5)
    }
    const axis=end.clone().sub(root).normalize();
    if(living){
      // A long, almost edge-on fan looks like a single streak in the sky.
      // Limit the broadest fans and rotate adjacent planes independently.
      const aspect=width/root.distanceTo(end);
      width*=aspect>1.3?.823:.946;
      roll+=.363*sin(root.x*171+root.y*79+root.z*118);
    }
    const side=axis.clone().cross(Math.abs(axis.y)>.97?V(1,0,0):V(0,1,0)).normalize().applyAxisAngle(axis,roll).multiplyScalar(width/2);
    const mix=leafR(),alt=(leafR()*4)|0,tile=living&&mix<.87?form:alt,uvx=.5*(tile%2),uvy=.5*(tile>>1);
    function corner(pos,x,y){
      const n=V(pos.x*.81,pos.y-head+.3,pos.z*.81).addScaledVector(axis,.367).normalize();
      if(living&&!far)n.addScaledVector(side.clone().normalize(),(x-.5)*.493).addScaledVector(V(0,1,0),.176).normalize();
      const shell=Math.min(1,hypot(pos.x,(pos.y-head)*.815,pos.z));
      const h=Math.max(.168,Math.min(1.51,(.115+(pos.y-.815)*.264+shell*.531)*light*(.78+.33*y)));
      
      if(interactive&&!far){
        const depthTone=.81+.26*shell+.074*y
        return leaves.vertex(pos,n,uvx+.002+x*.496,uvy+.002+y*.496,h*depthTone,
          1.114+.133*mix-.215*flush,.79+.54*mix+.25*(1.-flush));
      }
      return leaves.vertex(pos,n,uvx+.002+x*.496,uvy+.002+y*.496,h,.924+.161*mix,.721+.579*mix);
    }
    if(living&&close){
      // A rolled and drooping shoot. Each strip has two continuous edges and a
      // raised spine so the outer foliage never collapses into a flat plane.
      const curve=side.clone().cross(axis).multiplyScalar(.114+leafR()*.337);
      for(let j=0;j<3;j++){
        const s=j*.5;
        const p=root.clone().lerp(end,s).addScaledVector(curve,j===1?.83:.06);
        if(j===1)p.y+=.017;
        const chord=side.clone().applyAxisAngle(axis,(s-.5)*.423);
        const k=corner(p.clone().sub(chord),0,s);
        corner(p.clone().addScaledVector(curve,.72),.5,s);
        corner(p.clone().add(chord),1,s);
        if(j)leaves.idx.push(k-3,k,k+1,k-3,k+1,k-2,k-2,k+1,k+2,k-2,k+2,k-1);
      }
      return;
    }
    if(living&&mid){
      // Bend the middle tier around a ridge, so the canopy also has visible
      // volume along tree-lined avenues beyond the close geometry radius.
      const chord=side.clone().applyAxisAngle(axis,.663);
      const bend=root.clone().lerp(end,.47).addScaledVector(side.clone().cross(axis),.512);
      const i=corner(root.clone().sub(side),0,0);
      corner(root.clone().add(side),1,0);
      corner(bend.clone().sub(side),0,.47);
      corner(bend.clone().add(side),1,.47);
      corner(end.clone().sub(chord),0,1);
      corner(end.clone().add(chord),1,1);
      leaves.idx.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4,i+4,i+3,i+5);
      return;
    }
    const i=corner(root.clone().sub(side),0,0);
    corner(root.clone().add(side),1,0);corner(end.clone().add(side),1,1);corner(end.clone().sub(side),0,1);
    if(close){
      const bend=root.clone().lerp(end,.48).addScaledVector(side.clone().cross(axis),.17+leafR()*.276);
      corner(bend,.5,.51);leaves.idx.push(i,i+1,i+4,i+1,i+2,i+4,i+2,i+3,i+4,i+3,i,i+4);
    }else leaves.idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Generate the same branching skeleton at each distance. Detailed geometry
  // thins out progressively, with unchanged crown centres and trunk silhouette.
  const lean=.061+r()*.12, sx=sin(variant*1.972)*lean,sz=cos(variant*1.972)*lean;
  const core=y=>V(sx*y*.618+sin(3.12*y)*.037,y,sz*y*.491+sin(4.1*y)*.023);
  const trunkRadius=(living?[.053,.052,.044,.063,.055,.046,.056,.072,.049]:[.05,.053,.045,.063])[living?variant%9:seed];
  const knots=far?[[-.04,1.37],[.83,.95],[2.12,.47]]:[[-.062,1.67],[.081,1.17],[.37,1],[.77,.865],[1.07,.785],[1.37,.631],[1.72,.578],[2.118,.329],[2.61,.072]];
  if(living&&close){
    knots.splice(1,2,[.022,1.382],[.079,1.206],[.159,1.068],[.285,1],[.44,.975],[.606,.907]);
    knots.splice(8,0,[.891,.856]);
  }
  // Continuous horizontal rings keep bark UVs and normals aligned across the bole.
  const count=close?(living?28:19):mid?8:5;
  const barkPhase=.454*variant;
  for(let i=0;i<knots.length;i++){
    const [y,scale]=knots[i],p=core(y),rad=scale*trunkRadius;
    const light=Math.min(.996,.645+Math.min(y,.31)*1.11)*Math.max(.5,1.05-y*.171);
    for(let j=0;j<=count;j++){
      const angle=TAU*j/count;
      let ripple=.974+.064*sin(5*angle+seed)+.043*cos(7*angle+seed*1.99);
      const n=V(sin(angle),0,cos(angle));
      let tint=light,u=j/count,h=y*.779;
      if(living){
        const swell=Math.max(0,1-y*5.56),flute=angle*6+angleOrigin;
        const ridge=sin(flute+y*.931),fold=cos(11*angle+3.517*y+seed);
        ripple+=.032*fold+.044*ridge+.248*swell*Math.max(0,ridge);
        const slope=(.21+.218*swell)*cos(flute+y*.931)-.154*sin(11*angle+3.517*y+seed);
        n.addScaledVector(V(-cos(angle),0,sin(angle)),slope);
        n.y=.057+.288*swell;
        n.normalize();
        tint*=.983+ridge*.069+fold*.056+.063*cos(2*angle+3.13*y);
        u=2*j/count+.043*sin(4*angle+3*y)+.073*y+barkPhase;
        h=y*(1.967+.195*(variant%4))+.031*sin(3*angle+1.159*y)+.743*variant;
      }
      const id=wood.vertex(p.clone().addScaledVector(V(sin(angle),0,cos(angle)),rad*ripple),n,u,h,tint,
         living?1+.056*sin(barkPhase*2):1,living?.941+.12*cos(barkPhase):1);
      if(i&&j){const lo=id-count-1;wood.idx.push(lo-1,lo,id-1,lo,id,id-1);}
    }
  }
  if(close&&living)for(let j=0;j<6;j++){
    const t=TAU*j/6+Math.PI/12-angleOrigin/6+.118*(life()-.5);
    const reach=.135+.195*life(),bend=(life()-.5)*.867;
    const knee=V(reach*.425*sin(t),.024+life()*.019,reach*.425*cos(t));
    const end=V(reach*sin(t+bend),-.027,reach*cos(t+bend));
    const base=core(.073+.119*life()),w=trunkRadius*(.53+.264*life());
    if(interactive){
      const side=V(cos(t),0,-sin(t));
      knee.addScaledVector(side,w*.68*cos(j*2.63+variant));
      knee.y*=.72+.21*sin(j*2.45+variant);
      end.multiplyScalar(.91+.18*sin(j*6.97-variant));
    }
    const path=interactive?bough(base,knee,end,w,14,10,j):bough(base,knee,end,w,6,8);
    if(interactive&&j%2===1){
      const branch=path.getPoint(.39+.072*cos(j*5.8+variant));
      const dir=t+.33+.4*sin(j*4.+variant);
      const off=branch.clone().add(V(reach*.43*sin(dir),0,reach*.43*cos(dir)));
      off.y=-.014;
      const split=branch.clone().lerp(off,.48).add(V(.013*cos(dir),.003,-.013*sin(dir)));
      bough(branch,split,off,w*(.32+.086*cos(variant+j)),7,6,j+7);
    }
    if(j%2===0){
      const off=path.getPoint(.425);
      const toe=V(reach*.96*sin(t-bend-.403),-.019,reach*.96*cos(t-bend-.403));
      bough(off,off.clone().lerp(toe,.42).add(V(0,.007,0)),toe,w*.45,interactive?8:3,5,interactive?j+2:null);
    }
  }
  if(close&&!living)for(let j=0;j<8;j++){
    const t=TAU*j/8+.174*leafR(),z=.123+.107*leafR();
    bough(core(.069+.048*leafR()),V(.33*z*sin(t),.032,.33*z*cos(t)),V(z*sin(t),-.027,z*cos(t)),trunkRadius*.65,3,6);
  }
  for(let j=0;j<19;j++){
    const t=2.39996*j+seed*.67+r()*.304;
    const layer=j<6?0:j<13?1:j<18?2:3;
    const radius=[.664,.662,.423,.093][layer]*(.693+.439*r())*(living?crownRadius(layer,t):1);
    const crownTilt=living&&!trim?.146*sin(t+angleOrigin)*[1,.9,.56,.131][layer]:0;
    const h=head+[-.538,-.023,.478,.665][layer]+(r()-.5)*[.477,.451,.391,.078][layer]+crownTilt;
    const center=V(sin(t)*radius+sx,h,cos(t)*radius+sz);
    const startY=[.704,1.137,1.471,2.127][layer]+r()*.237;
    const base=core(startY*(living&&layer<2?fork:1));
    const knuckle=base.clone().lerp(center,.441).add(V((r()-.5)*.142,-.037-r()*.109,(r()-.5)*.142));
    if(living&&!trim){
      const elbow=.174*sin(4*t+angleOrigin);
      knuckle.add(V(elbow*cos(t),.139*sin(2.21*t+variant),-elbow*sin(t)));
    }
    const tip=knuckle.clone().lerp(center,.713);
    const thick=trunkRadius*(.403+.238*r())*(layer===2?.756:1);
    let main;
    if(close)main=bough(base,knuckle,tip,thick,living?8:5,living?10:8);
    else if(mid){
      stem(base,knuckle,thick,thick*.752,4);
      stem(knuckle,tip,thick*.754,thick*.393,4);
    }
    const spread=[1.069,1.053,1.012,1.019][seed]*[1.03,1,.943,.889][layer]*
      (living?.961+(trim?.048:.119)*cos(t*4.035+layer+angleOrigin):1);
    for(let m=0;m<5;m++){
      const angle=t+m*TAU/5, ratio=.184+.071*r();
      const v=V(sin(angle)*ratio,(r()-.528)*.396,cos(angle)*ratio);
      const sprig=center.clone().addScaledVector(v,spread);
      if(interactive&&!far){
        sprig.x+=.057*sin(4.2*t+m*.985+layer)
        sprig.z+=.051*cos(3.9*t-m*1.26)
        sprig.y+=.073*sin(angle*3.83+layer+variant)
      }
      const offset=.309+r()*.674;
      const joint=main?main.getPoint(.5+offset*.5):knuckle.clone().lerp(tip,offset);
      const elbow=joint.clone().lerp(sprig,.456).add(V(v.x*.355,-.041,v.z*.296));
      if(close){
        bough(joint,elbow,sprig,thick*.533,3,5);
        // Three branch tips around a knot, two independently bent sprays per tip.
        for(let l=0;l<3;l++){
          const a=angle+(l-1)*1.567+leafR()*.183;
          const branch=V(.149*sin(a),-.166+leafR()*.327,.149*cos(a));
          const stemEnd=sprig.clone().add(branch);
          if(living){
            const kink=sprig.clone().lerp(stemEnd,.47).add(V(pick(-.018,.018),-.016,pick(-.018,.018)));
            stem(sprig,kink,.0051,.0032,4);
            stem(kink,stemEnd,.0033,.0012,4);
          }else stem(sprig,stemEnd,.0069,.0021,3);
          for(let c=0;c<2;c++){
            const theta=a+1.33*(c-.5);
            const p=sprig.clone().lerp(stemEnd,.339);
            const q=V(.259*sin(theta),.337*leafR()-.138,.259*cos(theta)).multiplyScalar(spread);
            if(j>=16)q.y+=.072;
            card(p,p.clone().add(q),(.261+.211*leafR())*spread,(.289+c*1.402+leafR()*1.098),.846+.596*leafR());
          }
          // Drooping branch ends break the canopy silhouette into fine irregular sprays.
          const spill=leafR()-.5;
          const fringe=living?.12+pick(.002,.093):.179;
          const edge=stemEnd.clone().add(V(fringe*sin(a+spill),-.186+leafR()*.275,fringe*cos(a+spill)));
          card(stemEnd,edge,.237+leafR()*.117,leafR()*TAU,1.108+.434*leafR());
          if(living){
            const attach=stemEnd.clone().lerp(edge,.584);
            const extend=edge.clone().addScaledVector(branch,pick(.194,.4));
            attach.y+=pick(.006,.048);
            extend.y-=pick(.011,.046);
            spray(stemEnd,attach);
            spray(attach,extend);
            if(twigRand()<.235){
              const forkTip=edge.clone().add(V(.06*cos(a),-.096,-.06*sin(a)));
              spray(attach,forkTip);
            }
          }
        }
        const p=elbow.clone().lerp(sprig,.39);
        card(p,sprig.clone().add(V(.051,.208,.077)),.461*spread,leafR()*TAU,1.054);
      }else if(mid){
        if(m%2===0)stem(joint,sprig,thick*.403,.0051,3);
        const base=center.clone().lerp(joint,.374);
        base.y-=.113;
        card(base,sprig.clone().add(V(v.x*.89,.215,v.z*.89)),.772*spread,.27+m*.94,.841+leafR()*.443);
        if(m%2===1)card(center.clone().sub(V(v.x*.41,.188,v.z*.42)),sprig.clone().add(V(v.x*.71,.164,v.z*.81)),.749*spread,1.877+m*.805,.938+leafR()*.384);
      }
    }
    if(close&&layer<3){
      const drape=.244+leafR()*.211;
      const start=tip.clone().lerp(center,.451);
      if(living)stem(tip,start,.009,.0063,4);
      for(let i=-1;i<=1;i++){
        const reach=living?pick(.177,.367):.294;
        const drop=living?drape*pick(.54,trim?.99:1.156):drape;
        const inner=start.clone().add(V(.17*sin(t+i),living?-.43*drop:-.222,.17*cos(t+i)));
        const end=start.clone().add(V(reach*sin(t+i),-drop,reach*cos(t+i)));
        bough(start,inner,end,.0068,2,3);
        card(inner,end,.394,TAU*leafR(),.98+leafR()*.227);
        if(living)spray(end,end.clone().add(V(.088*sin(t+i),-.087,.088*cos(t+i))));
      }
    }
    if(far){
      const root=center.clone().add(V(-sin(t)*.212,-.501,-cos(t)*.212));
      const end=center.clone().add(V(sin(t)*.301,.393,cos(t)*.301));
      card(root,end,1.048*spread,.218+1.102*leafR(),1.084);
      if(j%2===0){
        const dir=V(sin(t+.777),.208,cos(t+.777));
        card(center.clone().addScaledVector(dir,-.51),center.clone().addScaledVector(dir,.517),.98*spread,1.661+leafR()*.484,1.208);
      }
    }
  }
  const source=[wood.finish(),leaves.finish()];
  if(living&&close)source.push(twigs.finish());
  return source;
}

export function grove(THREE,scene,trees,maps=null,ground=null) {
  const T=THREE;
  scene.userData.arboretumRoots=trees
  const borders=gardenBeds(T,scene,ground,true)
  const branchTex=new T.CanvasTexture(paintFoliage(true)),barkTex=maps?.map||new T.CanvasTexture(paintBark());
  branchTex.colorSpace=T.SRGBColorSpace;branchTex.anisotropy=4;
  barkTex.colorSpace=T.SRGBColorSpace;barkTex.wrapS=barkTex.wrapT=T.RepeatWrapping;
  const bark=new T.MeshStandardMaterial({vertexColors:true,roughness:.975,envMapIntensity:.31,...(maps||{map:barkTex,bumpMap:barkTex,bumpScale:.011})});
  const leafMaterials=[.478,.311,.166,0].map(alphaTest=>{
    const m=new T.MeshLambertMaterial({map:alphaTest?branchTex:null,alphaTest,alphaToCoverage:!!alphaTest,side:T.DoubleSide,vertexColors:true});
    // Use the normal of the crown instead of the individual card. A small diffuse
    // transmission term keeps leaf undersides translucent against the sky.
    m.onBeforeCompile=shader=>{
      const normal=T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;','');
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <normal_fragment_begin>',normal)
        .replace('#include <lights_lambert_pars_fragment>',T.ShaderChunk.lights_lambert_pars_fragment
           .replace('vec3 irradiance = dotNL * directLight.color;',`
           float lightSide=dot(geometryNormal,directLight.direction);
           float through=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.);
           vec3 transmission=(.128+.46*through)*max(0.,-lightSide)*vec3(1.41,1.12,.59);
           vec3 irradiance = (vec3(dotNL)+transmission) * directLight.color;`))
        .replace('#include <lights_lambert_fragment>','totalEmissiveRadiance += diffuseColor.rgb * vec3(0.078,0.092,0.059);\n#include <lights_lambert_fragment>');
    };
    return m;
  });
  const summer=[0x8e9f50,0x789f5d,0x839e55,0x9ba45f,0x608547,0x648b56,0x7f9d53,0x768951,0x899d54,0x9fa954,0x7b9144,0x587c4a];
  const yellow=[0xdbca66,0xd5af45,0xd49e43,0xd5ab4a,0xe8b554,0xdb9e3c,0xc6b450];
  const sienna=[0xc2542c,0xc44d2d,0xae432a,0xcc632a,0xc47531,0xcd752b];
  const buckets=Array.from({length:9},()=>[]);
  for(const [x,y,z,h,radius,seed] of trees){
    if(!Number.isFinite(h+radius+x+y+z)||h<=0||radius<=0)continue;
    const r=rng(seed*16691),i=seed%100;
    const v=rng(seed*293427+905);
    const wide=radius/h>.39;
    const preserve=(x-573)**2+(z-457)**2<24**2||(x-816)**2+(z-27)**2<22**2;
    const variant=h/radius>3.7?2:wide?(preserve?3:[3,6,7,8][Math.floor(v()*4)]):Math.floor(r()*6);
    const palette=i<14?yellow:i<18?sienna:summer;
    const leafColor=new T.Color(palette[Math.floor(palette.length*r())]).multiplyScalar(1.013+r()*.327);
    const woodColor=new T.Color().setScalar(.807+.36*r());
    woodColor.multiplyScalar(.863+.243*v());
    const mat=new T.Matrix4().makeRotationY(TAU*r());
    // Trim the door-facing edge of the avenue canopy to keep the carving legible.
    const trim=x===576&&z===454?.913:1;
    mat.scale(new T.Vector3(radius*trim,h/3,radius*trim*(.884+r()*.193))).setPosition(x,y-.025,z);
    // A small lean breaks rows of identical stems while keeping the tree
    // rooted at its surveyed position. Use the same transform for shadows.
    if(!preserve){
      mat.elements[4]=radius*(v()-.5)*.154;
      mat.elements[6]=radius*(v()-.5)*.154;
    }
    buckets[variant].push({center:new T.Vector3(x,y+.56*h,z),bound:h*.554+radius*.38,mat,leafColor,woodColor});
  }
  const batches=buckets.map((bucket,j)=>{
    if(!bucket.length)return [];
    return [0,1,2].map(lod=>geometrySet(T,j,lod,true,true).map((geo,k)=>{
      const o=new T.InstancedMesh(geo,k===2?leafMaterials[3]:k?leafMaterials[lod]:bark,bucket.length);
      o.name='Arboretum • '+(k?'foliage':'branches')+' '+j+' / '+lod;
      o.count=0;o.frustumCulled=false;o.receiveShadow=lod!==2;o.castShadow=k!==2&&(lod!==2||!!k);
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      o.setColorAt(0,new T.Color());o.instanceColor.setUsage(T.DynamicDrawUsage);
      scene.add(o);return o;
    }));
  });
  const clip=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere(),last=new T.Vector3(1e7,1e7,1e7),rotation=new T.Quaternion();
  let lastLow,projectionScale=0;
  function update(camera,low=false) {
    const cp=camera.position;
    borders(camera,low)
    if(lastLow===low&&cp.distanceToSquared(last)<3.24&&Math.abs(camera.quaternion.dot(rotation))>.99977&&projectionScale===camera.projectionMatrix.elements[5])return;
    last.copy(cp);rotation.copy(camera.quaternion);lastLow=low;projectionScale=camera.projectionMatrix.elements[5];
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(let j=0;j<buckets.length;j++){
      const bucket=buckets[j],bs=batches[j];if(!bucket.length)continue;
      const counts=[0,0,0];let sprigCount=0;
      for(const tree of bucket){
        const {center,bound,mat,leafColor,woodColor}=tree;
        const dist=cp.distanceTo(center)-bound;
        if(cp.y<48 && dist>(low?1090:1640))continue;
        if(dist>(low?54:97)){
          sphere.center.copy(center);sphere.radius=bound+15+dist*.079;
          if(!frustum.intersectsSphere(sphere))continue;
        }
        // Stagger the middle-to-far transition by crown size.
        const level=dist<(low?13:32)?0:dist<(low?76:157)+Math.min(44,bound*2.4)?1:2;
        const [a,b]=bs[level],i=counts[level]++;
        a.setMatrixAt(i,mat);a.setColorAt(i,woodColor);
        b.setMatrixAt(i,mat);b.setColorAt(i,leafColor);
        if(level===0&&dist<(low?2:8)){
          const c=bs[level][2];
          c.setMatrixAt(sprigCount,mat);c.setColorAt(sprigCount++,leafColor);
        }
      }
      for(let l=0;l<3;l++)for(const m of bs[l]){
        m.count=m===bs[0][2]?sprigCount:counts[l];m.visible=m.count>0;
        if(m.visible){
          for(const attr of [m.instanceMatrix,m.instanceColor]) {
            attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true;
          }
          m.boundingSphere=null;
        }
      }
    }
  }
  return {update};
}

export {geometrySet,paintFoliage,paintBark}
