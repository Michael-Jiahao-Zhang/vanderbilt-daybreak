import {touches} from './handrails.js'
import sony from './sonyWalk.json'
import classic from './classicWalk.json'
const stairways=[...sony,...classic].map(([x,z,u,v,w,a,b,bx=574.681,bz=488.464])=>{
 const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
 return {x,z,dx:dx/len,dz:dz/len,len,r:w*.5,a,b,bx,bz}
})
// Use flat-ended segments, with a short seam allowance where curved flights meet.
const lip=[[1.592,9.52],[1.636,9.029],[1.822,8.697],[2.156,8.403],[2.664,8.131],[3.389,7.927],[4.614,7.686],[5.61,7.391],[6.187,7.052],[6.627,6.542],[6.83,5.914],[6.83,3.592]]
function forecourt(x,z){
 const c=Math.cos(.136),s=Math.sin(.136)
 const u=Math.abs(-c*(x-577.57)-s*(z-474)-1),d=s*(x-577.57)-c*(z-474)-3.1
 if(d>9.52||d<3.592)return false
 for(let k=1;k<lip.length;k++){
   const [a,h]=lip[k-1],[b,l]=lip[k]
   if(d>=l)return u<=a+(b-a)*(h-d)/(h-l)+.018
 }
 return false
}
const musicRowWalk=[[15,15],[15,24.5],[20,25.6],[25.3,28.2],[25.6,39.1],[28.65,39.1],[28.65,29.2],[44.2,29.2],[44.2,26.8],[30.01,26.8],[30.01,15]]
function onWalk(u,d){
 let hit=false
 for(let i=0,j=musicRowWalk.length-1;i<musicRowWalk.length;j=i++){
  const [a,b]=musicRowWalk[i],[m,n]=musicRowWalk[j]
  if((b>d)!==(n>d)&&u<(m-a)*(d-b)/(n-b)+a)hit=!hit
 }
 // Keep the diagonal office facade and both projecting wings solid.
 return hit&&u*.7400+d*.67261>27.459&&!(u>23.84&&d<18.87)&&!(u<19.63&&d>22.61)
}
export function stairHeight(x,z,ground){
 if(x>458&&x<504&&z> -740&&z< -691){
   const dx=x-456.56,dz=z+754.08,u=dx*.866025403784-dz*.5,v=dx*.5+dz*.866025403784
   if(u> -4.53&&u<9.31&&v>20.7&&v<67.86){
     if(v>=23.55&&v<=45.21&&u>=-1.68&&u<=3.25)return -14.32
     if(v>45.20&&v<48.09&&u>1.21&&u<3.26)return u<1.593?-14.60:u<1.999?-14.46:-14.32
     if(v>=54.35&&v<55.78&&u>1.99)return -14.31+.047*Math.max(0,u-5.3)
     const t=Math.max(0,Math.min(1,(-u-1.55)/1.8))
     return ground(x,z)+.079+.086*t*t*(3-2*t)
   }
 }
 // Project into the local 19th Avenue elevation in fallyn.js.
 if(x>448&&x<468&&z> -755&&z< -731){
  const dx=x-456.56,dz=z+754.08,u=dx*.5+dz*.866025403784-10.35,d=dz*.5-dx*.866025403784
  if(Math.abs(u)<10.35&&d>.545){
   if(d<3.39&&Math.abs(u)<4.71)return -15.35+.4085
   if(Math.abs(u+2.37)<1.775&&d<4.372)return -15.35+(d<3.685?.406:d<4.028?.250:.094)
   if(d<4.645)return -15.35-(d<3.475?.04:d<4.485?.065:.045)
   if(d<5.12){
    const t=(d-4.645)/.475
    return (-15.35-.045)*(1-t)+ground(x,z)*t
   }
  }
 }
 if(x>789&&x<816&&z>8&&z<28){
  const u=Math.cos(.14)*(x-774.72)+Math.sin(.14)*(z+9.31)
  const d=Math.cos(.14)*(z+9.31)-Math.sin(.14)*(x-774.72)
  if((u>=28.57&&u<=44.2&&Math.abs(d-28)<1.206)||onWalk(u,d)){
    let step=Math.max(0,Math.min(1,(38.99+1.116-u)/1.116,(u-30)/6.04))
    return ground(791.439,16.751)+1.075*(.138+.42*step)
  }
 }
 let best=1e6,height=null
 for(const s of stairways){
  const u=x-s.x,v=z-s.z,d=u*s.dx+v*s.dz
  if(d<-.105||d>s.len+.105)continue
  let side=Math.abs(v*s.dx-u*s.dz)
  if(side>s.r+.025)continue
  const error=Math.max(-d,0,d-s.len)*18+side*.01
  if(error>=best)continue
  height=ground(s.bx,s.bz)+s.a+(s.b-s.a)*Math.min(1,Math.max(0,d/s.len));best=error
 }
 if(height===null&&x>567&&x<587&&z>458&&z<470&&forecourt(x,z))height=ground(574.681,488.464)+.142
 if(height!==null&&x>577&&x<581&&z<455.88&&z>454){
  const along=-(x-579.18239)*.13558+(z-454.84171)*.99076
  const t=Math.min(1,Math.max(0,(along+.105)/.93))
  const y=ground(x,z)
  height=y+(height-y)*t*t*(3-2*t)
 }
 return height
}
export function floorHeight(x,z,ground){return stairHeight(x,z,ground)??ground(x,z)}
export function permits(x,z,toX,toZ,ground,isBlocked){
 if(touches(x,z,toX,toZ))return false
 const from=stairHeight(x,z,ground),to=stairHeight(toX,toZ,ground)
 if(to!=null||from!=null){
  if(Math.abs((from??ground(x,z))-(to??ground(toX,toZ)))>.319)return false
  if(to!==null||from!==null&&!isBlocked(toX,toZ))return true
 }
 return !isBlocked(toX,toZ)||isBlocked(x,z)
}
