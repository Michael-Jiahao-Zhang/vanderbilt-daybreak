import * as T from 'three'
import {students,rand,pose,locate} from '../../people/motion.js'
const {sin,cos,atan2,hypot,min,max,sqrt,PI}=Math
const vec=()=>new T.Vector3(),delta=(a,b)=>atan2(sin(a-b),cos(a-b))
const smooth=t=>(t=max(0,min(1,t)),t*t*(3-2*t))
export function distribute(paths,lanes){
 for(const {id,bike,path} of lanes){
  const r=paths[id],s=r.group[0]
  const pool=[0,7,13,19,22]
  s.id=pool[(id*17+Math.floor(id/5))%pool.length]
  s.scale=students[s.id].height/1.75
  s.type=bike?1:2
  const points=path.map(p=>p.map(v=>v*.001)),n=path.length
  const get=i=>points[(i+n)%n]
  const v=(bike?3.24:2.85)+.51*rand(123+id)
  const nodes=points.map(([x,y,z],i)=>{
   const a=get(i-2),b=get(i+2),p=get(i+1)
   const len=hypot(p[0]-x,p[2]-z,p[1]-y)
   return {x,y,z,len,dir:atan2(b[0]-a[0],b[2]-a[2]),grade:(b[1]-a[1])/hypot(b[0]-a[0],b[2]-a[2])}
  })
  const sample=i=>nodes[(i+n)%n]
  nodes.forEach((a,i)=>{
   const b=sample(i-3),c=sample(i+3)
   a.curve=delta(c.dir,b.dir)/(a.len*6)
   a.v=min(v,sqrt(1.72/(Math.abs(a.curve)+.005)))
  })
  // Braking and pickup are bounded in acceleration, even across the seam.
  for(let i=n*2-1;i>=0;i--){
   const a=sample(i)
   a.v=min(a.v,sqrt(sample(i+1).v**2+2*1.59*a.len))
  }
  for(let i=0;i<2*n;i++){
   const a=sample(i),b=sample(i-1)
   a.v=min(a.v,sqrt(b.v**2+2*1.17*b.len))
  }
  let period=0,total=0
  for(let i=0;i<n;i++){
   const a=nodes[i],b=sample(i+1)
   a.duration=2*a.len/(a.v+b.v);a.time=period;a.d=total
   period+=a.duration;total+=a.len
  }
  s.loop={nodes,period,total,start:s.seed*period}
 }
}
// Both tyres follow the surveyed pavement even during the tight return arc.
// Fit an axle chord to the curve in 3D instead of extending the tangent.
function axle(loop,d,out){
 const {nodes,total}=loop
 d=(d+total)%total
 let lo=0,hi=nodes.length
 while(hi-lo>1){const k=(lo+hi)>>1;if(nodes[k].d<=d)lo=k;else hi=k}
 const a=nodes[lo],b=nodes[(lo+1)%nodes.length],f=(d-a.d)/a.len
 out.set(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,a.z+(b.z-a.z)*f)
}
const front=vec(),rear=vec()
export function rolling(s,time){
 const {nodes,period,total,start}=s.loop,t=(time+start)%period
 let lo=0,hi=nodes.length
 while(hi-lo>1){const k=(lo+hi)>>1;if(nodes[k].time<=t)lo=k;else hi=k}
 const a=nodes[lo],b=nodes[(lo+1)%nodes.length],f=(t-a.time)/a.duration
 const mix=k=>a[k]+(b[k]-a[k])*f
 const speed=mix('v'),curve=mix('curve')
 const position=a.d+a.len*f,base=s.scale*(s.type===1?.52:.428)
 let half=base
 for(let j=0;j<3;j++){
  axle(s.loop,position+half,front);axle(s.loop,position-half,rear)
  half*=2*base/front.distanceTo(rear)
 }
 const heading=atan2(front.x-rear.x,front.z-rear.z)
 const grade=(front.y-rear.y)/hypot(front.x-rear.x,front.z-rear.z)
 const distance=(Math.floor((time+start)/period)*total+a.d+a.len*f)/s.scale
 return {x:(front.x+rear.x)/2,y:(front.y+rear.y)/2,z:(front.z+rear.z)/2,heading,grade,dir:heading,
  steer:Math.atan(curve*(s.type===1?.89:.76)),bank:-Math.atan(curve*speed*speed/9.81),
  distance,phase:distance/4.07,walk:0,chat:0}
}
const e=new T.Euler()
function at(m,x,y,z,rx=0,ry=0,rz=0){
 return m.makeRotationFromEuler(e.set(rx,ry,rz,'YXZ')).setPosition(x,y,z)
}
const d=vec(),sideV=vec(),joint=vec(),down=vec().set(0,-1,0),tmp=vec(),rot=new T.Quaternion()
function segment(m,a,b){
 m.makeRotationFromQuaternion(rot.setFromUnitVectors(down,tmp.subVectors(b,a).normalize())).setPosition(a)
}
function chain(m,k,a,b,arm,side){
 const r=arm?.304:.423,l=arm?.323:.423
 d.subVectors(b,a)
 const L=min(r+l-.0001,d.length()),q=(r*r-l*l+L*L)/(2*L)
 d.normalize()
 sideV.set(side*(arm?.26:.041),arm?-.98:0,arm?-.65:1)
 sideV.addScaledVector(d,-sideV.dot(d)).normalize()
 joint.copy(a).addScaledVector(d,q).addScaledVector(sideV,sqrt(max(0,r*r-q*q)))
 segment(m[k],a,joint);segment(m[k+1],joint,b)
 if(arm&&b.distanceTo(joint)>l)m[k+1].scale(tmp.set(1,b.distanceTo(joint)/l,1))
}
const root=vec(),end=vec()
export function ride(m,s,p){
 const bike=s.type===1,angle=2*PI*p.phase,turn=p.steer
 const B=bike?.52:.428,R=bike?.342:.126,H=bike?1.013:1.224,W=bike?.251:.218
 m[13].identity()
 at(m[14],0,R,-B,p.distance/R)
 at(m[15],0,R,B,p.distance/R,turn)
 at(m[16],0,R,B,0,turn)
 at(m[17],0,.292,-.028,angle)
 const sway=.009*sin(angle),height=bike?.994+.004*cos(2*angle):1.087+.006*sin(angle*.73)
 const lean=bike?.44+.021*cos(angle)+.16*turn*turn:.144+.012*sin(angle)
 const z=bike?-.171:-.048
 at(m[0],sway,height,z,0,bike?.032*sin(angle):.17,bike?.026*sin(angle):.012)
 at(m[1],sway,height,z,lean,.37*turn,-.024*cos(angle))
 at(m[2],0,.575,.006,-lean+.09,.34*turn+.044*sin(angle*.32)).premultiply(m[1])
 for(const side of [-1,1]){
  const k=side<0?3:8
  root.set(side*students[s.id].shoulder,.462,.002).applyMatrix4(m[1])
  end.set(side*W,H-R,bike?-.127:-.121).applyMatrix4(m[16])
  chain(m,k,root,end,true,side)
  root.set(side*.09,-.035,0).applyMatrix4(m[0])
  if(bike){
   const y=.292+side*.161*cos(angle),z=-.028+side*.161*sin(angle)
   at(m[side<0?18:19],side*.126,y,z)
   end.set(side*.126,y+.101,z-.066)
  }else end.set(side*.041,.246,side*.139-.053)
  at(m[k+4],...end,0,bike?side*.023:.14)
  chain(m,k+2,root,end,false,side)
 }
}
// Ease forward travel to a stop before changing direction. Reparameterise
// the existing trip instead of changing its route, companion, or period.
export function walking(r,s,time){
 const {trip,turn,offset}=r
 const t=(time+offset)%(trip+turn)
 if(r.idle||t>=trip)return locate(r,s,time)
 const T=.41,u=min(t,trip-t),f=min(1,u/T)
 const integrated=u<T?T*(f**3-.5*f**4):u-T*.5
 const q=integrated*trip/(trip-T)
 const p=locate(r,s,time+(t>trip*.5?trip-q:q)-t)
 p.walk=smooth(f)
 return p
}
export function stride(m,s,p){
 const {phase,walk,chat,grade,heading,dir}=p
 pose(m,s.id,phase,walk,chat)
 if(!walk)return
 const slope=grade*cos(heading-dir)
 const hip=m[0],a=phase*PI*2
 // Smooth the head and shoulder bob and allow slight side-to-side head turns.
 m[2].elements[13]-=.006*sin(a*2)*walk
 m[2].multiply(at(temp,0,0,0,0,.068*sin(.34*a+s.seed*PI)*walk))
 for(const side of [-1,1]){
  const k=side<0?5:10,t=(phase+(side<0?.5:0))%1
  const f=(t-.5)*2,flight=max(0,sin(PI*f))
  const toe=.30*smooth((t-.39)/.12)*(1-smooth((t-.56)/.24))
  const heel=.141*(1-smooth(t/.11)+smooth((t-.88)/.12))
  const roll=(toe-heel)*walk
  // Recovery includes the backward velocity at toe-off and heel strike.
  const dz=t<=.5?1-4*t:1-2*smooth(1-f)-2*f*(1-f)*(1-2*f)
  const foot=.316*walk*dz+(1-walk)*side*.053
  const ankle=.089+foot*slope+walk*.117*flight**2+max(roll*.177,-roll*.076)
  root.set(side*(students[s.id].female?.088:.092),-.035,0).applyMatrix4(hip)
  end.set(side*.092,ankle,foot)
  chain(m,k,root,end,false,side)
  at(m[k+2],...end,roll-Math.atan(slope),side*.064)
 }
}
const temp=new T.Matrix4()
