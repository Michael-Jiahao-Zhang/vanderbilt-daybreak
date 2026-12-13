// World units are metres. Rig faces +Z. The same poses are sampled by Blender.
import {Matrix4, Euler, Vector3} from 'three'
const {sin,cos,PI,sqrt,atan2,acos,min,max}=Math, TAU=2*PI
export const students=Array.from({length:24},(_,i)=>{
 const female=[1,2,5,6,9,10,12,15,16,19,20,23].includes(i)
 const pick=(s)=>parseInt(s.split(' ')[i],16)
 return {i,female,shoulder:female?.17:.19,
  skin:pick('b67450 e3a981 8b5038 e7b290 d1986d efbb9c 643728 c47d50 edb694 b86e46 d69573 804835 d9a17f 9c5b42 ecc09f d6936b 95523a e7b58f 643626 d39978 da9870 e8ad8a a46144 78432e'),
  hair:pick('211818 35221b 1c1312 754530 191718 b67a45 161314 30201b 6e4328 1e1817 43261e 231916 27191a 191316 996133 603124 1b1517 3e281d 1b1513 2d1e18 4c2f21 221d1b 171616 241912'),
  shirt:pick('232428 e8dcbe c9d7cb 27374b cdc4ac 923e36 eae4d4 424f48 4a626f 242123 c9a06a 83858b 7b353b c4b289 d1d9e2 494f3f e7d7cb 263b54 d5b474 58727c f2eee1 252525 6c8673 3a383a'),
  pants:pick('61738b 29272e 7188a5 b99873 243243 516785 657265 212a33 393736 b5a98e 334257 aa9278 313337 465970 8d8069 3d484e 556c89 b5ab94 212226 383a45 8b9ab3 52687b 3a3736 48657b'),
  bag:pick('695139 4c514c 1f2931 393536 57624c a27c58 784334 86755e 2e3948 b6874d 492e29 26343e 343135 513b32 233232 b88d60 2b2423 664848 3b444a 826e59 353239 545a43 603a30 a58156'),
  height:[1.82,1.67,1.71,1.86,1.76,1.61,1.69,1.74,1.87,1.73,1.64,1.8,1.68,1.79,1.84,1.7,1.65,1.78,1.84,1.72,1.69,1.76,1.88,1.63][i],
  shorts:[0,4,6,8,11,15,17,18,22].includes(i),prop:['none','cup','book','phone','none','book','phone','none','cup','none','book','none','cup','none','book','none','phone','cup','none','none','cup','book','none','book'][i]}
})
export const joints=['waist','chest','head',...['left','right'].flatMap(p=>['upper arm','forearm','thigh','shin','shoe'].map(q=>p+' '+q))]
export function matrices(){return joints.map(()=>new Matrix4())}
const E=new Euler(),u=new Vector3()
function place(m,x,y,z,rx=0,ry=0,rz=0,base=null){
 m.makeRotationFromEuler(E.set(rx,ry,rz,'YXZ')).setPosition(x,y,z)
 if(base)m.premultiply(base)
 return m
}
export function pose(m,id,phase,walk=1,chat=0){
 const p=students[id],a=TAU*phase,q=cos(a)*walk,s=sin(a)*walk,breathe=sin(a+id)*.004
 const phone=p.prop==='phone',w=.96-.03*walk+.022*(-cos(2*a))*walk
 place(m[0],.021*s,w,0,0,-.075*q,.037*s)
 place(m[1],.021*s,w+breathe,0,.043+.043*phone,.122*q,-.024*s)
 place(m[2],0,.575,0,(phone?.34:-.014)+.038*sin(a),chat*(.24+.078*sin(a))+.052*sin(a+id)-.08*q,.028*sin(a),m[1])
 for(const side of [-1,1]){
  const k=side<0?3:8, carry=side===1&&p.prop!=='none',book=carry&&p.prop==='book',cup=carry&&p.prop==='cup'
  const talk=side<0?Math.abs(chat)*(1-walk)*(.69+.57*sin(a+id)):0
  const swing=side*q
  place(m[k],side*p.shoulder,.462,.002,carry?(book?.05:phone?-.25:-.09)+swing*.037:.11+swing*.39-.33*talk,0,side*(.118+.02*swing),m[1])
  place(m[k+1],0,-.304,0,carry?(book?-.34:phone?-1.55:-1.31):-.24-.13*walk-.095*swing-.84*talk,carry?(book?0:-.46):.09-.26*side*talk,side*-.06,m[k])
  // Two-link leg, linear stance speed, heel recovery and lateral weight transfer.
  const t=(phase+(side<0?.5:0))%1,f=(t-.5)*2
  const lift=t<=.5?0:sin(f*PI)**2
  const foot=(t<=.5?1-t*4:-cos(f*PI))*.316*walk+(1-walk)*side*.053
  const ankle=.089+lift*.14*walk
  const hip=u.set(side*(p.female?.088:.092),-.035,0).applyMatrix4(m[0])
  const dy=hip.y-ankle,dz=foot-hip.z,d=Math.hypot(dy,dz)
  const b=acos(min(1,d/.846))
  const bend=atan2(dz,dy)+b
  place(m[k+2],hip.x,hip.y,hip.z,-bend,0,0)
  place(m[k+3],0,-.423,0,2*b,0,0,m[k+2])
  place(m[k+4],hip.x,ankle,foot,walk*(.51*lift*(1-f)-.19*lift*f),side*.064,0)
 }
 return m
}
export const rand=n=>{let x=Math.sin(n*83.72+14.17)*14253.491;return x-Math.floor(x)}
export function prepare(routes){
 return routes.map(({path,count,idle},j)=>{
  const lengths=[0]
  for(let k=1;k<path.length;k++)lengths.push(lengths[k-1]+Math.hypot(path[k][0]-path[k-1][0],path[k][2]-path[k-1][2]))
  const length=lengths.at(-1),speed=1.07+.39*rand(j+113),trip=length/speed,turn=1.3
  const first=Math.floor(rand(j*3)*24)
  return {path,count,idle,lengths,length,speed,trip,turn,offset:rand(j+391)*(trip+turn)*2,
   group:Array.from({length:count},(_,n)=>{let id=(first+n*(1+Math.floor(rand(17*j)*23)))%24
    return {id,lane:count===1?0:n===0?-.402:.402,scale:students[id].height/1.75*(.979+.042*rand(j+2*n+11)),seed:rand(834+j*2+n)}})}
 })
}
export function locate(r,student,time){
 const {lengths,path,length,trip,turn,speed,idle}=r
 const {scale,seed,lane}=student
 const elapsed=(time+r.offset)%(2*(trip+turn)),back=elapsed>=trip+turn,t=elapsed%(trip+turn)
 const smooth=x=>x*x*(3-2*x)
 const rot=idle?0:smooth(max(0,(t-trip)/turn))
 const d=idle?0:min(length,max(0,(back?trip-t:t)*speed))
 let j=1
 while(lengths[j]<d&&j<path.length-1)j++
 const [x,y,z]=path[j-1],b=path[j],part=(d-lengths[j-1])/(lengths[j]-lengths[j-1])
 const tangent=k=>atan2(path[k][0]-path[k-1][0],path[k][2]-path[k-1][2])
 const base=tangent(j),near=tangent(part<.5?max(1,j-1):min(path.length-1,j+1))
 const dir=base+atan2(sin(near-base),cos(near-base))*.5*smooth(Math.abs(2*part-1))
 const heading=dir+(idle?(lane===0?.12:-Math.sign(lane)*1.41):(rot+Number(back))*PI)
 const walk=idle?0:smooth(min(1,max(0,min(t,trip-t)/.32)))
 const chat=lane===0?0:-Math.sign(lane)*(idle?.48:back?-1:1)
 const phase=seed+time*(idle?.26:speed/(1.264*scale))
 return {x:x+(b[0]-x)*part+lane*cos(dir),y:y+(b[1]-y)*part,z:z+(b[2]-z)*part-lane*sin(dir),heading,walk,chat,phase,dir,grade:(b[1]-y)/(lengths[j]-lengths[j-1])}
}
