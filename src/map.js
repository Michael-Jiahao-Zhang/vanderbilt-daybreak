// North-up campus guide. The projection matches the metre grid of the 3D scene.
import trees from './trees.json';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function trace(path,p,close=true) {
  if(!p?.length)return;
  path.moveTo(p[0][0],p[0][1]);
  for(let j=1;j<p.length;j++)path.lineTo(p[j][0],p[j][1]);
  if(close)path.closePath();
}
const abbreviated={
  zeppos:'West End Tower',esb:'ESB',fgh:'Featheringill',
  stevenson:'Stevenson',sarratt:'Sarratt & Rand',ingram:'Ingram College',
  rec:'Recreation',blair:'Blair School',triangle:'Triangle',
  memorial:'Memorial Gym',commons:'The Commons',oldgym:'Old Gym',
  stadium:'FirstBank Stadium',hawkins:'Hawkins Field',fallyn:'Fallyn',hattiebs:'Hattie B’s'
};
// Label anchors are on the road centre lines, in the same projected grid as plan.json.
const streets=[
  [-395,-324,-.535,'West End Ave'],[222,-152,-1.46,'21st Ave S'],[-262,377,-1.46,'24th Ave S'],
  [-434,476,-1.459,'25th Ave S'],[647,457,.14,'Horton Ave'],[450,134,.12,'Edgehill Ave'],
  [777,319,-1.423,'16th Ave S'],[-640,727,.129,'Blakemore Ave'],[-764,490,-1.438,'Natchez Trace'],
  [-320,-54,-.54,'Vanderbilt Pl'],[-151,178,-.012,'Garland Ave'],[-717,126,-1.44,'Natchez Trace'],
  [-38,-541,-.54,'West End Ave'],[149,484,-1.45,'21st Ave S'],[-456,-10,1.08,'25th Ave S'],
  [461,-725,1.026,'19th Ave S'],[517,-690,-.853,'Broadway']
];
function rect(c,x,y,w,h,r){
  c.beginPath();c.roundRect(x,y,w,h,r);
}
function disk(c,x,y,r,fill,edge,stroke=1) {
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=stroke;c.stroke();}
}
export function atlas(canvas,plan,places,views,onSelect) {
  const ctx=canvas.getContext('2d'),cache=document.createElement('canvas'),c=cache.getContext('2d');
  canvas.style.touchAction='none';canvas.style.cursor='grab';
  const markers=places.flatMap(p=>{
    const v=views[p.id]||p.view;
    if(!v||p.id==='all'||['fallyn-entry','hattiebs-detail','sony-steps','isis-detail','kirkland-detail','stevenson-detail'].includes(p.id))return [];
    // This camera looks at the lettering. Anchor the map just inside the storefront instead.
    return [{...p,x:p.id==='hattiebs'?482.7:v[2],z:p.id==='hattiebs'?-719.5:v[3]}];
  });
  const byId=new Map(markers.map(m=>[m.id,m]));
  const bounds=[[Infinity,Infinity],[-Infinity,-Infinity]];
  for(const {x,z} of markers){
    bounds[0][0]=Math.min(x,bounds[0][0]);bounds[0][1]=Math.min(z,bounds[0][1]);
    bounds[1][0]=Math.max(x,bounds[1][0]);bounds[1][1]=Math.max(z,bounds[1][1]);
  }
  const campus=new Path2D(),sports=new Path2D(),construction=new Path2D(),bld=[new Path2D(),new Path2D(),new Path2D()];
  trace(campus,plan.outline);trace(construction,plan.construction);
  const roads=new Map();
  for(const [width,p] of plan.roads){
    if(!roads.has(width))roads.set(width,new Path2D());
    trace(roads.get(width),p,false);
  }
  const streetGroups=[...roads.entries()].sort((a,b)=>a[0]-b[0]);
  for(const p of plan.fields)trace(sports,p);
  for(const [pts,name,q] of plan.b)trace(bld[q===2?1:0],pts);
  if(!plan.b.some(([,name])=>/hattie/i.test(name))){
    // Restaurant and covered porch in the shared 19th Avenue local frame.
    const outline=[[3.25,23.55],[9.28,23.55],[9.28,54.35],[3.25,54.35],[3.25,45.2],[-1.68,45.2],[-1.68,23.55]]
    trace(bld[1],outline.map(([x,z])=>[456.56+x*.8660254+z*.5,-754.08-x*.5+z*.8660254]))
  }
  const crowns=[new Path2D(),new Path2D(),new Path2D()];
  for(const [x,y,z,h,r,seed] of trees){
    if(x<-1160||x>1000||z<-790||z>950)continue;
    const p=crowns[seed%3],radius=Math.min(8,r*.77+1.348);
    p.moveTo(x+radius,z);p.arc(x,z,radius,0,TAU);
  }
  let width=0,height=0,dpr=0,fit=.4,zoomFactor=1,x0=0,z0=0;
  let language='zh',currentId='all',state=null,routeIds=[],hover='',dirty=true,initialized=false;
  let hits=[];
  const screen=(x,z)=>[(x-x0)*fit*zoomFactor+width/2,(z-z0)*fit*zoomFactor+height/2];
  const world=(x,y)=>[(x-width/2)/(fit*zoomFactor)+x0,(y-height/2)/(fit*zoomFactor)+z0];
  const player=()=>state&&state.mode==='fly'&&Number.isFinite(state.tx+state.tz)?[state.tx,state.tz]:state?[state.x,state.z]:null;
  const ink='#242923',gold='#d3aa51',paper='#fffdf4',halo='rgba(255,255,247,.94)';
  const font=(weight,px)=>Math.round(weight/100)*100+' '+px+'px "Helvetica Neue", Arial, "PingFang SC", sans-serif';
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio||1,2.5);
    if(w<=0||h<=0)return false;
    if(width===w&&height===h&&r===dpr)return true;
    width=w;height=h;dpr=r;
    canvas.width=cache.width=Math.round(w*dpr);canvas.height=cache.height=Math.round(h*dpr);
    const padX=width<480?24:57,padY=height<360?31:49;
    fit=Math.max(.03,Math.min((width-padX*2)/(bounds[1][0]-bounds[0][0]),(height-padY*2)/(bounds[1][1]-bounds[0][1])));
    if(!initialized){
      x0=(bounds[1][0]+bounds[0][0])/2;z0=(bounds[1][1]+bounds[0][1])/2;
      initialized=true;
    }
    dirty=true;return true;
  }
  function base(){
    c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#efede5';c.fillRect(0,0,width,height);
    const k=fit*zoomFactor;
    c.save();c.translate(width/2,height/2);c.scale(k,k);c.translate(-x0,-z0);
    c.lineJoin='round';c.lineCap='round';
    const fill=(path,color)=>{c.fillStyle=color;c.fill(path);};
    const stroke=(path,color,line)=>{c.strokeStyle=color;c.lineWidth=line;c.stroke(path);};
    fill(campus,'#dae6d3');stroke(campus,'#bdd1b9',1.2/k);
    fill(sports,'#afcfa6');stroke(sports,'#eff6e5',1.2/k);
    fill(construction,'#eadfcb');
    // Draw all casings before all surfaces so road intersections stay open.
    for(const large of [false,true]){
      for(const outline of [true,false]){
        for(const [w,path] of streetGroups){
          if((w>4.5)!==large)continue;
          const px=Math.max(w*k,large?2.65:1.09);
          stroke(path,outline?(large?'#cccdc4':'#c9d4bf'):(large?'#fffdf8':'#fcfbed'),
            (px+(outline?(large?1.36:.52):0))/k);
        }
      }
    }
    c.globalAlpha=.63;
    crowns.forEach((g,i)=>fill(g,['#a5c598','#8db589','#b4ca8e'][i]));c.globalAlpha=1;
    c.save();c.translate(1.1/k,1.56/k);
    fill(bld[0],'#cbc9be');fill(bld[1],'#b4b89b');c.restore();
    for(let j=0;j<2;j++){
      fill(bld[j],j?'#d9c6a9':'#e0ddd5');stroke(bld[j],j?'#b4a78e':'#c9c5bc',.78/k);
      if(k>1.14){
        c.save();c.clip(bld[j]);c.translate(0,1.49/k);
        stroke(bld[j],'#f7efe0',1.17/k);c.restore();
      }
    }
    c.restore();
    const blocked=[[width-82,height-166,width,height],[width-68,0,width,78],[0,height-56,133,height]];
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineCap='round';
    hits=[];
    const route=routeIds.map(id=>byId.get(id)).filter(Boolean);
    if(route.length>1){
      c.beginPath();route.forEach((m,i)=>{const [x,y]=screen(m.x,m.z);if(i)c.lineTo(x,y);else c.moveTo(x,y);});
      c.strokeStyle=halo;c.lineWidth=5.9;c.stroke();
      c.strokeStyle='#84652c';c.lineWidth=2.82;c.stroke();
      c.setLineDash([3,6]);c.strokeStyle='#f0c669';c.lineWidth=1.74;c.stroke();c.setLineDash([]);
    }
    const priority=['kirkland','stadium','sony','wyatt','zeppos','isis','esb','library','rec','blair','kissam','fgh','alumni-lawn','fallyn','hattiebs'];
    const rank=m=>m.id===currentId?-90:m.id===hover?-80:routeIds.includes(m.id)?-55+routeIds.indexOf(m.id):priority.includes(m.id)?priority.indexOf(m.id):30;
    const visible=[];
    for(const m of markers){
      const [x,y]=screen(m.x,m.z);if(x<-12||x>width+12||y<-12||y>height+12)continue;
      const n=routeIds.indexOf(m.id)+1,active=m.id===currentId,hot=m.id===hover;
      const r=n?(active?11:9.25):active||hot?8.3:width<420?4.4:5.25;
      const item={m,x,y,n,r,active,hot};visible.push(item);
      blocked.push([x-r-2,y-r-2,x+r+2,y+r+2]);
    }
    const cam=player();
    if(cam){
      const [x,y]=screen(...cam);blocked.push([x-12,y-12,x+12,y+12]);
    }
    visible.sort((a,b)=>rank(a.m)-rank(b.m));
    const collides=([x1,y1,x2,y2])=>x1<5||x2>width-5||y1<5||y2>height-5||
      blocked.some(([l,t,r,b])=>x1<r&&l<x2&&y1<b&&t<y2);
    for(const point of visible){
      const {m,x,y,n,r,active,hot}=point;
      hits.push({id:m.id,x,y,r});
      if(route.length&&!n&&!active&&!hot&&zoomFactor<2)continue;
      const strong=active||hot;
      const label=(zoomFactor<1.94||width<475)&&abbreviated[m.id]?abbreviated[m.id]:m.en;
      const size=width<460?10.8:zoomFactor>2?13:11.85;
      const f=font(strong?700:n?650:570,size);c.font=f;
      const w=c.measureText(label).width+(strong?16:5),h=size+(strong?9:5);
      const pad=r+(strong?5:3.5);
      const sides=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]];
      for(const [sx,sy] of sides){
        const xx=x+sx*(pad+w/2),yy=y+sy*(pad+h/2);
        const box=[xx-w/2,yy-h/2,xx+w/2,yy+h/2];
        if(collides(box))continue;
        if(strong){
          rect(c,box[0],box[1],w,h,6);c.fillStyle=ink;c.fill();
          c.fillStyle=paper;
        }else {
          c.strokeStyle=halo;c.lineWidth=3.76;c.strokeText(label,xx,yy+.8);
          c.fillStyle=n?'#66440c':'#394639';
        }
        c.fillText(label,xx,yy+.8);blocked.push([box[0]-2,box[1]-1,box[2]+2,box[3]+1]);
        hits.push({id:m.id,box});break;
      }
    }
    if(k>.295)for(const [x,z,angle,name] of streets){
      const [u,v]=screen(x,z);c.font=font(480,k>.95?10.6:9.1);
      const hw=c.measureText(name).width/2+2,offX=Math.abs(Math.cos(angle))*hw+5,offY=Math.abs(Math.sin(angle))*hw+5;
      const box=[u-offX,v-offY,u+offX,v+offY];
      if(collides(box))continue;
      c.save();c.translate(u,v);c.rotate(angle);c.strokeStyle='#faf8f0';c.lineWidth=2.95;
      c.strokeText(name,0,0);c.fillStyle='#79796e';c.fillText(name,0,0);c.restore();blocked.push(box);
    }
    for(const {x,y,r,n,active,hot} of visible.reverse()){
      if(active||hot)disk(c,x,y,r+4,gold,halo,1.9);
      disk(c,x,y,r,active||hot||n?ink:route.length?'#8b9689':'#495b49',paper,1.53);
      if(n){
        c.font=font(700,n>9?9.6:11);c.fillStyle=active?'#ffe1a0':paper;c.fillText(String(n),x,y+.42);
      }else disk(c,x,y,active||hot?3.72:2.18,active||hot?gold:paper);
    }
    // North and a rounded metric scale use CSS pixels, independent of device DPR.
    c.save();c.translate(width-30,36);disk(c,0,0,20,'rgba(255,254,248,.93)','#d6d4c7');
    c.fillStyle=ink;c.font=font(700,9);c.fillText('N',0,-10.2);
    c.beginPath();c.moveTo(0,-4.55);c.lineTo(5.9,11.52);c.lineTo(0,8.07);c.lineTo(-5.9,11.52);c.closePath();c.fill();
    c.beginPath();c.moveTo(0,-4.55);c.lineTo(5.9,11.52);c.lineTo(0,8.07);c.closePath();c.fillStyle=gold;c.fill();
    c.restore();
    const meters=[1,2,5,10,20,25,50,100,200,250,500,1000,2000].filter(a=>a*k<93).at(-1)||1;
    const pixels=meters*k;
    const txt=meters+(language==='zh'?' 米':' m');
    c.font=font(560,10.9);
    rect(c,11,height-40,Math.max(c.measureText(txt).width,pixels)+19,30,5);c.fillStyle='rgba(255,254,248,.87)';c.fill();
    c.fillStyle=ink;c.textAlign='left';c.fillText(txt,20,height-30.5);
    c.beginPath();c.moveTo(20,height-22);c.lineTo(20,height-17);c.lineTo(20+pixels,height-17);c.lineTo(20+pixels,height-22);
    c.strokeStyle=ink;c.lineWidth=1.6;c.stroke();
  }
  function repaint(){
    if(!resize())return;
    if(dirty){base();dirty=false;}
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(cache,0,0);
    const pt=player();if(!pt)return;
    const [x,y]=screen(...pt);
    if(x<-42||x>width+42||y<-42||y>height+42)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.save();ctx.translate(x,y);ctx.rotate(state.angle||0);
    const gradient=ctx.createRadialGradient(0,0,6,0,0,37);
    gradient.addColorStop(0,'rgba(44,119,211,.42)');gradient.addColorStop(1,'rgba(44,119,211,0)');
    ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,37,-2.21,-.93);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(0,-14.55);ctx.lineTo(8.4,7.9);ctx.lineTo(0,4.4);ctx.lineTo(-8.4,7.9);ctx.closePath();
    ctx.strokeStyle='white';ctx.lineWidth=3;ctx.lineJoin='round';ctx.fillStyle='#1e70c6';ctx.stroke();ctx.fill();ctx.restore();
  }
  function clampCenter(){
    const k=fit*zoomFactor;
    x0=clamp(x0,-1250-Math.min(0,1600-width/k)*.03,1040+Math.min(0,1600-width/k)*.03);
    z0=clamp(z0,-760,1060);
  }
  function move(x,z){
    x0=x;z0=z;clampCenter();dirty=true;repaint();
  }
  function zoom(factor,px=width/2,py=height/2,fromX=px,fromY=py) {
    if(!resize()||!(factor>0))return;
    const [a,b]=world(fromX,fromY);
    zoomFactor=clamp(zoomFactor*factor,.63,Math.max(12,5.8/fit));
    move(a-(px-width/2)/(fit*zoomFactor),b-(py-height/2)/(fit*zoomFactor));
  }
  function reset(){
    zoomFactor=1;hover='';move((bounds[0][0]+bounds[1][0])/2,(bounds[0][1]+bounds[1][1])/2);
  }
  function locate(){
    const p=player(),m=byId.get(currentId);
    const pos=p||m&&[m.x,m.z];
    if(!pos)return reset();
    zoomFactor=Math.max(zoomFactor,Math.min(6,1.12/fit));
    move(pos[0],pos[1]);
  }
  function hit(x,y){
    let best=null,distance=Infinity;
    for(const h of hits){
      if(h.box){
        const [l,t,r,b]=h.box;
        if(x>=l&&x<=r&&y>=t&&y<=b)return h.id;
      }else{
        const d=Math.hypot(x-h.x,y-h.y);
        if(d<Math.max(h.r+6,12)&&d<distance){best=h.id;distance=d;}
      }
    }
    return best;
  }
  function point(e){
    const rect=canvas.getBoundingClientRect();
    return [(e.clientX-rect.left)*width/rect.width,(e.clientY-rect.top)*height/rect.height];
  }
  let start=null,drag=false;
  const pointers=new Map();
  function two(){
    const [[x,y],[u,v]]=[...pointers.values()];
    return [(x+u)/2,(y+v)/2,Math.max(2,Math.hypot(x-u,y-v))];
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    const p=point(e);pointers.set(e.pointerId,p);
    if(pointers.size===1){start=[...p];drag=false;}else drag=true;
    canvas.style.cursor='grabbing';
  });
  canvas.addEventListener('pointermove',e=>{
    const [x,y]=point(e);
    if(!pointers.has(e.pointerId)){
      if(e.pointerType!=='mouse'||pointers.size)return;
      const id=hit(x,y)||'';
      canvas.style.cursor=id?'pointer':'grab';
      if(id!==hover){hover=id;dirty=true;repaint();}
      return;
    }
    const [u,v]=pointers.get(e.pointerId),old=pointers.size===2?two():null;
    pointers.set(e.pointerId,[x,y]);
    if(old){
      const [px,py,d]=two();zoom(d/old[2],px,py,old[0],old[1]);return;
    }
    if(!drag&&start&&Math.hypot(x-start[0],y-start[1])>4)drag=true;
    if(drag&&pointers.size===1){hover='';move(x0-(x-u)/(fit*zoomFactor),z0-(y-v)/(fit*zoomFactor));}
  });
  function end(e){
    if(!pointers.delete(e.pointerId))return;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(!pointers.size){
      canvas.style.cursor='grab';
      const id=!drag&&e.type==='pointerup'?hit(...point(e)):null;
      start=null;drag=false;
      if(id){hover='';onSelect(id);}
    }
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end);
  canvas.addEventListener('pointerleave',()=>{if(!pointers.size&&hover){hover='';dirty=true;repaint();}});
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();e.stopPropagation();
    const amount=clamp(e.deltaY*(e.deltaMode===1?17:e.deltaMode===2?height:1),-168,168);
    zoom(Math.exp(-amount*.0026),...point(e));
  },{passive:false});
  canvas.addEventListener('dblclick',e=>{if(!hit(...point(e)))zoom(1.73,...point(e));});
  function draw(lang,id,next,ids=[]){
    const streetPair=k=>k==='hattiebs'||k==='fallyn';
    const changed=currentId!==id,wasStreet=streetPair(currentId);
    const path=ids||[];
    if(language!==lang||currentId!==id||routeIds.join(',')!==path.join(','))dirty=true;
    language=lang==='zh'?'zh':'en';currentId=id;routeIds=[...path];state=next;
    // At campus scale the neighboring pins are only a few pixels apart.
    if(changed&&streetPair(id)&&byId.has('hattiebs')&&byId.has('fallyn')&&resize()){
      const a=byId.get('hattiebs'),b=byId.get('fallyn');
      zoomFactor=Math.min(1.85,Math.min(width,height)/88)/fit;
      move((a.x+b.x)/2,(a.z+b.z)/2);
      return;
    }
    if(changed&&wasStreet&&!streetPair(id)&&initialized)return reset();
    repaint();
  }
  return {draw,zoom,reset,locate};
}
