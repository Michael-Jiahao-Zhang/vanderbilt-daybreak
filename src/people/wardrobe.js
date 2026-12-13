// Student wardrobe. Dimensions are metres from the pelvis. A single indexed
// draw per torso includes draped clothing, applique, webbing and pack hardware.
// Sleeves are attached to the animated upper arms by the parent character.
export function wardrobe(T,i,shirt,bag,female,detail) {
 const style=i%6, hoodie=style===1, polo=style===2, varsity=style===3, rib=!!(style%2)
 const packed=![4,9,14,17,22].includes(i), gym=i===8||i===21, sling=i===6||i===20
 const V=(x,y,z)=>new T.Vector3(x,y,z), rgb=n=>new T.Color(n)
 const main=rgb(shirt), cotton=rgb(0xede6da), gold=rgb(0xd8b16a), slate=rgb(0x24303b)
 const canvas=rgb(bag), leather=rgb(0x956043), binding=canvas.clone().multiplyScalar(.54)
 const label=main.getHSL({}).l>.62?slate:cotton, trim=main.clone().multiplyScalar(.76)
 const bright=main.clone().lerp(label,.16), dark=rgb(0x262830), metal=rgb(0x9fa39f)
 const TAU=Math.PI*2, {sin,cos,abs}=Math
 const clamp=t=>Math.max(0,Math.min(1,t)), mix=(a,b,t)=>a+(b-a)*t
 const sp=(a,n)=>Math.sign(a)*Math.pow(abs(a),n)
 const vertex=[],color=[],faces=[]
 function vert(p,c,k=1){
  vertex.push(p.x,p.y,p.z)
  color.push(c.r*k,c.g*k,c.b*k)
 }
 // For closed bands, wrap the index at the first column to share normals.
 function grid(cols,rows,closed,emit,flip=false) {
  const start=vertex.length/3, stride=closed?cols:cols+1
  for(let row=0;row<=rows;row++)for(let col=0;col<stride;col++){
   emit(col/cols,row/rows,col,row)
   if(row===rows||col===cols)continue
   const a=start+row*stride+col,b=start+row*stride+(col+1)%stride,c=a+stride,d=b+stride
   if(flip)faces.push(a,c,b,b,c,d)
   else faces.push(a,b,c,b,d,c)
  }
 }
 function band(rows,c,n,shape=.83) {
  const start=vertex.length/3
  grid(n,rows.length-1,true,(u,v,a,b)=>{
   const [y,xr,zr,z=0,x=0,k=1]=rows[b],t=u*TAU
   vert(V(x+xr*sp(sin(t),shape),y,z+zr*sp(cos(t),shape)),c,k)
  })
  for(const k of [0,rows.length-1]){
   const [y,,,z=0,x=0]=rows[k],mid=vertex.length/3
   vert(V(x,y,z),c,k===0?.62:.96)
   for(let j=0;j<n;j++){
    const a=start+k*n+j,b=start+k*n+(j+1)%n
    if(k===0)faces.push(mid,b,a)
    else faces.push(mid,a,b)
   }
  }
 }
 // Rotate a flattened or circular section around a continuous centreline.
 function pipe(points,r,c,sides=5,thin=1,axis=V(1,0,0)){
  const tangent=V(),right=V(),up=V()
  grid(sides,points.length-1,true,(u,v,a,b)=>{
   if(!a){
    tangent.subVectors(points[Math.min(points.length-1,b+1)],points[Math.max(0,b-1)]).normalize()
    right.copy(axis)
    if(abs(tangent.dot(axis))>.97)right.set(0,0,1)
    up.crossVectors(right,tangent).normalize()
    right.crossVectors(tangent,up).normalize()
   }
   const w=typeof r==='function'?r(v,b):r
   vert(points[b].clone().addScaledVector(right,w*sin(TAU*u)).addScaledVector(up,w*thin*cos(TAU*u)),c)
  })
 }
 const path=(n,f)=>Array.from({length:n+1},(_,a)=>f(a/n))
 const gather=hoodie?.013:varsity?.01:rib?.007:.003
 const d=female?.018:0, w=female?.017:0, shoulder=.19-d
 const rows=[
  [-.077,.083,.052,0,.56],
  [-.076,.187+gather,.139,.005,.82],
  [-.061,.188+gather,.139,.005],
  [-.025,.182+gather,.134,.004],
  [-.019,.180+gather*1.7,.133+gather,.003,.86],
  [.010,.178+gather,.125+gather,.002],
  [.056,.168+gather,.116+gather,.003],
  [.101,.160+gather,.110+gather,.002],
  [.159,.155+gather-w*.60,.106+gather,.002],
  [.212,.159+gather-w*.67,.108+gather,.001],
  [.263,.166+gather-w*.69,.114+gather,.002],
  [.309,.172+gather-w*.73,.119+gather,.004+d*.18],
  [.345,.176+gather-w*.80,.122+gather,.006+d*.35],
  [.382,.178+gather-w*.76,.119+gather,.005+d*.25],
  [.431,shoulder+gather-.005,.113+gather,0],
  [.470,shoulder+gather,.101+gather,-.004],
  [.495,shoulder-.016+gather,.090+gather,-.008],
  [.512,shoulder-.045,.080+gather,-.009],
  [.527,.092+gather,.069+gather,-.009],
  [.535,.063,.062,-.007],
  [.533,.048,.047,-.008]
 ]
 // All applied trim follows the same waist gathers and diagonal folds.
 function torso(t,y,out=0){
  let j=1
  while(j<rows.length-2&&rows[j][0]<y)j++
  const a=rows[j-1],b=rows[j],u=clamp((y-a[0])/(b[0]-a[0]))
  const hem=clamp((.110-y)/.186),curve=.88-.23*hem
  const x=sp(sin(t),curve),z=sp(cos(t),curve),front=Math.max(0,z)
  const h=clamp((y-.475)/.06)
  let f=0
  if(detail){
   const waist=clamp(1-abs(y-.037)/.21)
   f=(.0037*sin(10*t+5*y+i)+.0020*cos(17*t-12*y+i*.7))*clamp((.47-y)/.19)*clamp((y+.062)/.049)
   f+=waist*(.0048*sin(79*y+3.4*x+i)+.003*sin(117*y+4.5*x*x))*(.3+abs(x))
   f+=.0023*clamp(1-abs(y-.37)/.115)*cos(21*t+32*y)*abs(x)
  }
  const xr=mix(a[1],b[1],u),zr=mix(a[2],b[2],u)
  return V(x*(xr+f+out),y+hem*(.034+.009*front)-h*front**4*(polo?.009:.019),z*(zr+f+out)+mix(a[3],b[3],u))
 }
 const n=detail?36:12
 const profile=detail?rows.map((r,k)=>k):[0,1,4,6,8,11,13,15,17,19]
 grid(n,profile.length-1,true,(u,v,a,b)=>{
  const j=profile[b],r=rows[j],t=u*TAU
  let p=torso(t,r[0])
  if(j===rows.length-1)p=V(r[1]*sin(t),.519,r[2]*cos(t)-.008)
  const y=r[0],fold=clamp(1-abs(y-.073)/.23)
  const ao=(r[4]??1)*(1-.19*clamp((y-.29)/.15)*sin(t)**6)*(packed&&y>.01?.99-.20*Math.max(0,-cos(t)):1)
    *(1+fold*(.032*sin(t*6+y*12+i)+.035*sin(y*79+3.4*sin(t)+i)))
  vert(p,rib&&j<4?trim:main,ao)
 })
 function ring(y1,y2,c,out=.002,segments=1) {
  grid(n,segments,true,(u,v)=>vert(torso(TAU*u,mix(y1,y2,v),out),c))
 }
 function panel(y1,y2,t1,t2,c,out=.003,nx=1,ny=1) {
  grid(nx,ny,false,(u,v)=>{
   const a=typeof t1==='function'?t1(v):t1,b=typeof t2==='function'?t2(v):t2
   vert(torso(mix(a,b,u),mix(y1,y2,v),typeof out==='function'?out(u,v):out),c)
  })
 }
 if(detail){
  ring(-.068,-.066,rib?bright:trim)
  ring(rib?-.027:-.064,rib?-.021:-.062,trim)
  if(varsity){
   ring(-.056,-.050,label)
   ring(-.042,-.039,gold)
  }
  // Inset seam and contrasting rib knit around the neckline.
  ring(.522,.535,trim,.003,3)
  ring(.523,.526,varsity?gold:bright,.0038)
  if(style===4){
   const base=i===10?.27:.24
   ring(base,base+.039,label,.0034,3)
   ring(base+.05,base+.059,label,.003)
   ring(base+.066,base+.07,gold,.003)
  }
 }else if(style===4)ring(.24,.30,label,.005)
 // A two-tone serif varsity letter. The vertices wrap over the cloth.
 function monogram(x,y,s){
  for(const edge of (detail?[true,false]:[false])){
   const ink=edge?(label===cotton?slate:gold):label, o=edge?.005:.007
   const gap=edge?.029*s:0
   for(const side of [-1,1]){
    const inner=v=>x+side*s*(.002+.179*v)
    const outer=v=>x+side*s*(.079+.239*v)
    panel(y-(edge?.002:0),y+.097*s,side<0?v=>outer(v)-gap:v=>inner(v)-gap,side<0?v=>inner(v)+gap:v=>outer(v)+gap,ink,o,1,detail?4:1)
    panel(y+.090*s-(edge?.002:0),y+.103*s+(edge?.002:0),x+side*.242*s-.10*s-gap,x+side*.242*s+.10*s+gap,ink,o+.0008,detail?2:1)
   }
   panel(y-(edge?.002:0),y+.013*s,x-.071*s-gap,x+.071*s+gap,ink,o+.0009)
  }
 }
 if(style===0||i===7||i===17)monogram(0,.319,.96)
 if(varsity||polo||i===23)monogram(-.258,.36,polo?.22:varsity?.46:.32)
 if(polo||varsity){
  const y0=polo?.379:-.071
  panel(y0,.518,-.061,.061,trim,.004,2,detail?(polo?6:17):3)
  if(detail){
   panel(y0,.515,.036,.049,bright,.005,1,polo?6:17)
   const count=varsity?7:3
   for(let k=0;k<count;k++){
    const centre=torso(-.008,mix(y0+.024,.493,k/(count-1)),.006)
    const r=varsity?.0065:.0051
    grid(8,2,true,(u,v)=>{
     const outer=v===.5
     vert(centre.clone().add(V(sin(u*TAU)*r*(outer?1:.15),cos(u*TAU)*r*(outer?1:.15),.006*v)),varsity?metal:cotton)
    })
   }
   for(const side of [-1,1])if(varsity){
    panel(.054,.16,v=>side*(.436+.437*v)-.061,v=>side*(.436+.437*v)+.061,trim,.005,2,8)
    panel(.054,.16,v=>side*(.436+.437*v)-.019,v=>side*(.436+.437*v)+.019,label,.008,2,8)
   }
  }
 }
 if(polo)for(const side of [-1,1]){
  // Turned-down collar leaves folded over the adjacent placket.
  const fold=v=>side*(.39+.019*v)
  panel(.447,.53,v=>fold(v)-.033-.34*v,v=>fold(v)+.033+.34*v,trim,.009,4,5)
  if(detail){
   panel(.454,.53,v=>fold(v)-.035-.320*v,v=>fold(v)+.035+.320*v,main,.011,4,5)
   for(const d of [-1,1])pipe(path(8,t=>torso(fold(t)+d*(.036+.35*t),mix(.449,.528,t),.014)),.0018,bright)
  }
 }
 if(hoodie){
  band([[.372,.056,.03,-.106],[.395,.118,.047,-.117],[.449,.142,.061,-.115],[.503,.135,.07,-.099],[.549,.092,.062,-.063],[.557,.042,.038,-.074]],trim,detail?24:10)
  for(const side of [-1,1]){
   const folds=[V(.008*side,.494,.096),V(.047*side,.517,.079),V(.076*side,.535,.021),V(.083*side,.547,-.044),V(.070*side,.543,-.100),V(.012*side,.535,-.14)]
   pipe(folds,.028,main,detail?10:5,.85,V(.25,1,0).normalize())
   if(detail){
    const len=side<0?.123:.155
    const cord=path(10,u=>torso(side*(.16+.064*u+.027*sin(7*u)),.495-len*u,.013))
    pipe(cord,.0027,label,5)
    pipe(cord.slice(-2),.0036,metal,6)
    pipe([cord[0],cord[0].clone().add(V(0,0,.006))],.0061,dark,8)
   }
  }
  const width=v=>.88-.339*clamp((v-.31)/.69)
  panel(.018,.173,v=>-width(v),width,main,(u,v)=>.008+.009*sin(u*Math.PI)*sin(v*Math.PI),detail?17:6,detail?7:2)
  if(detail){
   for(const side of [-1,1])pipe(path(11,v=>torso(side*width(v),mix(.018,.173,v),.008)),v=>v<.33?.0024:.0048,trim)
   pipe(path(15,v=>torso(mix(-.53,.53,v),.173,.008)),.0024,bright,4,1,V(0,1,0))
  }
 }
 // Printed student badge on a breakaway fabric lanyard.
 if((i===2||i===11||i===16||i===18)&&detail){
  for(const s of [-1,1]){
   const strand=path(14,u=>torso(s*(.529*(1-u)+.032),mix(.522,.225,u),.019))
   pipe(strand,.0083,slate,6,.23)
   pipe(strand.map(p=>p.clone().add(V(.003,0,.0018))),.0014,gold,4)
  }
  panel(.119,.223,-.162,.162,dark,.02,4,4)
  panel(.124,.219,-.144,.144,cotton,.021,4,4)
  panel(.201,.218,-.14,.14,gold,.022,4)
  panel(.152,.195,-.12,.003,metal,.022,3)
  for(let k=0;k<3;k++)panel(.185-.011*k,.189-.011*k,.017,.118,slate,.022)
  panel(.131,.144,-.12,.121,slate,.022,3)
 }
 if(packed){
  const wide=sling?.175:gym?.137:.148-(female?.006:0)
  const z=sling?-.157:gym?-.156:-.175, deep=sling?.054:gym?.066:.080
  const base=sling?-.032:.047-(i%4)*.011
  const top=sling?.236:gym?.39:.466-(i%4)*.015
  const H=top-base
  const body=[
   [base,.62,.46,.70],[base+.008,.86,.78,.80],[base+.029,.973,.96,.94],
   [base+H*.29,1,1],[base+H*.57,.971,.985],[base+H*.74,.932,.957],
   [base+H*.85,.851,.872],[base+H*.925,.683,.745],[top-.008,.426,.493],[top,.21,.29]
  ]
  const shell=(detail?body:[body[0],body[2],body[4],body[6],body[9]]).map(([y,w,d,k])=>[y,w*wide,d*deep,z,0,k])
  band(shell,canvas,detail?24:10,gym?.9:.67)
  if(detail){
   const p=path(14,u=>V(.039*cos(Math.PI*u),top-.018+.048*sin(Math.PI*u),z+.021))
   pipe(p,.0088,binding,6,.49,V(0,0,1))
   if(!gym){
    // A two-way zip around the top with a pair of corded sliders.
    const zip=[...body.map(([y,w])=>V(w*wide+.001,y,z)),V(0,top+.001,z),...body.map(([y,w])=>V(-w*wide-.001,y,z)).reverse()]
    pipe(zip,.005,binding,6,1,V(0,0,1))
    for(const j of [5,6]){
     const p=zip[j]
     pipe([p,p.clone().add(V(.006,-.011,-.014)),p.clone().add(V(.008,-.029,-.019))],.003,metal,5)
    }
   }
  }
  if(gym){
   if(detail)for(let k=-4;k<=4;k++){
    const x=k*.21
    pipe(body.slice(2).map(([y,w,d])=>V(x*w*wide,y,z-deep*d*Math.sqrt(1-x*x)-.001)),.0024,binding,4)
   }
  }else{
   const face=z-deep+.002, lip=sling?.018:.033
   const pocket=[
    [base+.024,wide*.5,lip*.42,face,0,.64],
    [base+.04,wide*.78,lip*.88,face,0,.81],
    [base+H*.31,wide*.82,lip,face],
    [base+H*.48,wide*.78,lip*.98,face],
    [base+H*.575,wide*.67,lip*.70,face],
    [base+H*.609,wide*.54,lip*.45,face]
   ]
   band(detail?pocket:[pocket[0],pocket[2],pocket[4]],i%3===1?binding:canvas,detail?18:8,.61)
   if(detail){
    const zip=path(16,t=>V(wide*(1.47*t-.735),base+H*(.443+.057*sin(Math.PI*t)),face-lip*(.84+.18*sin(Math.PI*t))))
    pipe(zip,.005,binding,5,1,V(0,1,0))
    const q=zip[12]
    pipe([q,q.clone().add(V(-.006,-.021,-.01)),q.clone().add(V(-.001,-.037,-.007))],.0032,metal,5)
    pipe(zip.map(p=>p.clone().add(V(0,.008,0))),.0013,metal,4,1,V(0,1,0))
    // Leather square with two punched lash slots.
    const patch=(x0,x1,y0,y1,d,c)=>grid(1,1,false,(u,v)=>vert(V(mix(x1,x0,u),base+H*mix(y0,y1,v),face-lip-d),c))
    patch(-.026,.026,.207,.317,.0028,i%4===1?slate:leather)
    for(const s of [-1,1])patch(s*.007-.002,s*.007+.002,.23,.294,.0038,dark)
   }
  }
  if(!sling&&!gym&&i%3!==2&&detail){
   // Powder-coated steel flask nested in a stretch mesh sleeve.
   const x=wide-.008,bz=z-.037, h=base+.044
   const flask=[0x69918e,0xc09e57,0xd8c4bc,0x394351,0x6b727d][i%5]
   const cyl=(r,c)=>band(r.map(([y,r])=>[h+y,r,r,bz,x]),c,12,1)
   cyl([[.02,.031],[.171,.033],[.188,.032],[.199,.027],[.204,.022]],rgb(flask))
   cyl([[.202,.023],[.211,.022]],metal)
   cyl([[.21,.025],[.231,.025],[.233,.021],[.234,.0005]],dark)
   cyl([[.001,.024],[.011,.036],[.117,.038],[.124,.036]],binding)
   cyl([[.119,.039],[.13,.038]],canvas)
  }
  // Two padded shoulder straps or a single diagonal messenger strap.
  for(const s of sling?[1]:[-1,1]){
   const web=gym?.009:sling?.028:.024
   const offset=hoodie?.02:.014
   const front=path(detail?17:6,v=>{
    const t=sling?mix(-1.23,.99,v):.726+.108*sin(4*v)+.422*(1-v)**5+.281*v**5
    return torso(t*s,mix(.074,.501,v),offset)
   })
   const a=front[front.length-1],b=hoodie?.545:.522
   const shoulderLine=[V(a.x*.96,b-.011,.035),V(a.x*.93,b,-.01),V(a.x*.93,b-.015,-.065),V(a.x*.91,.479,-.110),V(wide*.62*s,top-.047,z+.029)]
   if(!sling)front.unshift(V(s*(wide-.013),base+.044,z+.016),V((.166+gather)*s,.052,-.065),V((.169+gather)*s,.059,-.006))
   else front.unshift(V(-.130,.136,z+.005),V(-.154,.104,-.104),V(-.169,.082,-.051),V(-.182,.071,.011))
   const pts=front.concat(shoulderLine)
   pipe(pts,(u,k)=>web*(sling||k>(detail?5:3)?1:.61),gym?binding:canvas,detail?8:4,gym?.83:.245,sling?V(-.63,.776,0):V(1,0,0))
   if(detail&&!gym){
    const stitching=front.slice(sling?3:6).map(p=>p.clone().add(V(-s*.014,0,.0055)))
    pipe(stitching,.0011,binding,4)
    if(!sling){
     const buckle=front.slice(5,7)
     pipe(buckle,.025,dark,8,.37)
     pipe(buckle.map((p,k)=>p.clone().lerp(buckle[1-k],.17).add(V(0,0,.006))),.016,binding,8,.25)
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertex,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
 geo.setIndex(faces)
 geo.computeVertexNormals()
 const fabric=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.89}))
 fabric.name=['College tee','Hooded fleece','Polo','Varsity jacket','Stripe tee','Crewneck'][style]+(packed?(gym?' & gym sack':sling?' & satchel':' & daypack'):'')
 const group=new T.Group()
 group.add(fabric)
 return group
}
