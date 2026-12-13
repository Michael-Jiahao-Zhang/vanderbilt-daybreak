import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const {PI,sin,cos}=Math
export const extra=['chassis','rear wheel','front wheel','fork','chainset','left pedal','right pedal']
// Append to the same inverse-bound colour buffers as the student. No new draw calls.
export function gear(parts,id,bike,hi){
 for(const n of extra)parts.push({v:[],n:[],c:[],f:[]})
 const V=(...p)=>new T.Vector3(...p),p=V(),up=V(0,1,0)
 function add(k,g,c,x=0,y=0,z=0){
  const a=parts[k],base=a.v.length/3,col=new T.Color(c),{position,normal}=g.attributes
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i);a.v.push(p.x+x,p.y+y,p.z+z)
   p.fromBufferAttribute(normal,i);a.n.push(p.x,p.y,p.z)
   a.c.push(col.r,col.g,col.b)
  }
  if(g.index)for(const i of g.index.array)a.f.push(base+i)
  else for(let i=0;i<position.count;i++)a.f.push(base+i)
 }
 function bar(k,c,r,a,b){
  const A=V(...a),B=V(...b),D=B.clone().sub(A)
  const g=new T.CylinderGeometry(r,r,D.length(),hi?9:5)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,D.normalize()))
  add(k,g,c,...A.lerp(B,.5))
 }
 function box(k,c,w,h,d,x,y,z,r=.005){
  add(k,hi?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z)
 }
 function oval(k,c,w,h,d,x,y,z){
  add(k,new T.SphereGeometry(1,hi?14:8,hi?9:5).scale(w,h,d),c,x,y,z)
 }
 const dark=0x21232a,rim=0xb0b8b9,grip=0x372e29,rubber=0x171819,white=0xeee9dc
 const paint=[0x458c93,0xae4438,0xd6a34a,0x30415b,0x739585,0xc67245,0x52668a][id%7]
 const R=bike?.342:.126,B=bike?.52:.428,H=bike?1.013:1.224,W=bike?.251:.218
 const ring=(k,c,r,t,x=0)=>add(k,new T.TorusGeometry(r,t,hi?9:5,hi?44:20).rotateY(PI/2),c,x)
 for(const k of [14,15]){
  const t=bike?.023:.033
  ring(k,rubber,R-t,t)
  ring(k,bike?rim:dark,R-2*t,.011)
  bar(k,dark,bike?.032:.068,[-.049,0,0],[.049,0,0])
  const n=bike?(hi?24:8):5
  for(let j=0;j<n;j++){
   const a=j*2*PI/n,r=R-2*t
   bar(k,bike?0x777f86:rim,bike?.0017:.008,[j%2?.032:-.032,0,0],[0,r*sin(a),r*cos(a)])
  }
  if(hi&&bike){
   ring(k,0x827e79,.074,.008,-.042)
   for(let j=0;j<6;j++)bar(k,rim,.004,[-.042,0,0],[-.042,.074*sin(j*PI/3),.074*cos(j*PI/3)])
   for(let side of [-1,1])box(k,0xf09a36,.015,.066,.019,0,side*.241,0)
  }else if(!bike)for(let side of [-1,1])bar(k,paint,.028,[side*.048,0,0],[side*.052,0,0])
 }
 // Fork and controls pivot about the front hub together.
 const G=H-R,Z=bike?-.127:-.121
 bar(16,paint,bike?.019:.026,[0,bike?.36:.09,-.055],[0,G,Z])
 bar(16,dark,.014,[-W-.05,G,Z],[W+.05,G,Z])
 bar(16,rim,.028,[0,G-.14,Z+.006],[0,G-.087,Z+.006])
 box(16,white,.046,.033,.023,0,G-.115,Z+.035)
 for(const side of [-1,1]){
  bar(16,dark,.017,[side*.056,0,0],[side*.027,bike?.38:.108,-.055])
  bar(16,grip,.021,[side*(W-.075),G,Z],[side*(W+.062),G,Z])
  if(hi){
   bar(16,rim,.007,[side*(W-.07),G,Z],[side*(W-.05),G-.046,Z+.041])
   bar(16,dark,.006,[side*(W-.05),G-.046,Z+.041],[side*(W+.04),G-.038,Z+.04])
   bar(16,dark,.003,[side*(W-.07),G,Z],[side*.081,G-.185,Z+.067])
   bar(16,dark,.003,[side*.081,G-.185,Z+.067],[0,.14,Z*.6])
  }
 }
 if(bike){
  const crank=[0,.292,-.028],seat=[0,.775,-.163],head=[0,.767,.455],top=[0,.666,.449]
  bar(13,paint,.024,crank,seat);bar(13,paint,.025,crank,top);bar(13,paint,.018,seat,head)
  bar(13,rim,.015,seat,[0,.888,-.195]);oval(13,grip,.096,.032,.116,0,.891,-.211)
  oval(13,grip,.038,.026,.107,0,.896,-.115)
  bar(13,dark,.036,[0,.676,.45],head)
  box(13,0xaa3225,.06,.028,.035,0,.802,-.198)
  ring(17,dark,.088,.009,.073)
  for(const s of [-1,1]){
   const axle=[s*.052,R,-B]
   bar(13,paint,.012,axle,[s*.023,.292,-.028])
   bar(13,paint,.011,axle,[s*.017,.775,-.163])
   bar(13,0x424044,.005,[.072,.292+s*.088,-.028],[.072,R+s*.038,-B])
   bar(17,dark,.014,[s*.076,0,0],[s*.076,s*.161,0])
   bar(17,rim,.008,[s*.076,s*.161,0],[s*.128,s*.161,0])
   box(s<0?18:19,dark,.102,.023,.085,0,0,0)
   if(hi)box(s<0?18:19,0xeca640,.048,.013,.005,0,0,-.044)
  }
  if(hi){
   for(let j=0;j<5;j++)bar(17,0x5e6063,.008,[.073,0,0],[.073,.088*cos(j*1.257),.088*sin(j*1.257)])
   bar(13,white,.032,[0,.409,.01],[0,.55,-.031])
   bar(13,paint,.024,[0,.55,-.031],[0,.572,-.038])
  }
 }else{
  box(13,dark,.179,.069,.64,0,.113,-.011,.021)
  box(13,0x383c40,.17,.01,.607,0,.152,-.011)
  bar(13,paint,.036,[0,.115,.233],[0,.279,.36])
  for(const s of [-1,1]){
   box(13,paint,.007,.028,.559,s*.089,.112,0)
   bar(13,dark,.019,[s*.051,.123,-.278],[s*.051,R,-B])
  }
  add(13,new T.TorusGeometry(.151,.017,7,18,PI*.88).rotateZ(.18).rotateY(PI/2).scale(2.77,1,1),dark,0,R,-B)
  box(13,0xca372a,.052,.031,.027,0,.207,-.548)
  box(16,dark,.066,.033,.098,0,G+.009,Z)
  box(16,0x8cadb8,.042,.005,.053,0,G+.027,Z)
 }
 // Reflective trouser clips and sewn, two-tone ankle cuffs.
 if(hi){
  const r=id===0||id===22?.044:.058
  bar(11,dark,r,[0,-.371,0],[0,-.326,0])
  bar(11,0xc3cb90,r+.003,[0,-.359,0],[0,-.339,0])
  box(11,0x767979,.008,.027,.021,r,-.351,0)
  for(const side of [-1,1]){
   const shoe=side<0?7:12
   box(shoe,0xcecbc3,.026,.013,.007,0,.008,-.071)
   box(shoe,paint,.019,.009,.007,0,-.008,-.075)
  }
 }
 // Moulded cycle helmet, webbing and a rear reflector.
 const lid=new T.SphereGeometry(1,hi?22:10,hi?11:6,0,PI*2,0,1.64)
 add(2,lid.scale(.113,.119,.135),id%2?white:paint,0,.18,-.006)
 oval(2,dark,.114,.017,.136,0,.176,-.006)
 box(2,0xb95748,.044,.019,.009,0,.193,-.14)
 if(hi)for(const s of [-1,1]){
  bar(2,dark,.004,[s*.098,.173,.042],[s*.062,.049,.019])
  bar(2,dark,.004,[s*.095,.173,-.049],[s*.062,.049,.019])
  bar(2,dark,.005,[s*.062,.049,.019],[0,.015,.032])
  for(let i=0;i<2;i++)oval(2,dark,.008,.008,.044,s*(.025+i*.035),.294-i*.016,-.006)
 }
}
