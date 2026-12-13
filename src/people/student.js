import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {wardrobe} from './wardrobe.js'
import {head} from './head.js'
import {students,joints} from './motion.js'
// Build in joint space, then batch each material into an RGB attribute.
function combine(root) {
 root.updateMatrixWorld(true)
 const v=[],f=[],n=[],c=[],h=new T.Vector3(),m=new T.Matrix3()
 root.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,{position:p,normal:a,color:col}=g.attributes
  const b=o.material.color,base=v.length/3
  if(!a)g.computeVertexNormals()
  m.getNormalMatrix(o.matrixWorld)
  for(let j=0;j<p.count;j++){
   h.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld)
   v.push(h.x,h.y,h.z)
   h.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(m)
   n.push(h.x,h.y,h.z)
   if(col)c.push(b.r*col.getX(j),b.g*col.getY(j),b.b*col.getZ(j))
   else c.push(b.r,b.g,b.b)
  }
  const rev=o.matrixWorld.determinant()<0
  for(let j=0;j<(g.index?.count??p.count);j+=3){
   const t=k=>base+(g.index?g.index.getX(k+j):j+k)
   f.push(t(0),t(rev?2:1),t(rev?1:2))
  }
 })
 return {v,n,c,f}
}
export function model(i,detail=true){
 const {female,skin,hair,shirt,bag,pants,prop,shorts}=students[i]
 const parts=joints.map(()=>new T.Group())
 let root=parts[0]
 const mat=new Map()
 function mesh(g,color,x=0,y=0,z=0){
  if(!mat.has(color))mat.set(color,new T.MeshStandardMaterial({color}))
  const o=new T.Mesh(g,mat.get(color));root.add(o);o.position.set(x,y,z);return o
 }
 function ring(color,rows,k=detail?16:7,fold=0){
  // elliptical cross sections from bottom to top, y rx rz [z x]
  const pp=[],ff=[]
  for(let j=0;j<rows.length;j++){
   const [y,w,d,z=0,x=0]=rows[j]
   for(let a=0;a<k;a++){
    const t=a/k*Math.PI*2,l=j*k+a,b=j*k+(a+1)%k
    const wrinkle=detail?fold*Math.sin(t*5+j*1.9)*Math.cos(t*2-.6*j):0
    pp.push(x+Math.sin(t)*w*(1+wrinkle),y+wrinkle*.05,z+Math.cos(t)*d*(1+wrinkle))
    if(j)ff.push(l-k,b-k,l,l,b-k,b)
    if(j===0&&a&&a<k-1)ff.push(0,b,l)
    if(j===rows.length-1&&a&&a<k-1)ff.push(j*k,l,b)
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setIndex(ff);g.computeVertexNormals()
  return mesh(g,color)
 }
 const oval=(color,x,y,z,a,b,d)=>{const o=mesh(new T.SphereGeometry(1,detail?12:7,detail?8:4),color,x,y,z);o.scale.set(a,b,d);return o}
 const box=(color,x,y,z,w,h,d,r=.002)=>mesh(detail?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),color,x,y,z)
 const tone=(color,m)=>new T.Color(color).multiplyScalar(m)
 const white=0xefece2,shoe=[0xe5e1d9,0x36393c,0xd8c9b3,0x37445a,0xede9dd,0x754238][(i*7+Math.floor(i/6))%6]
 const width=female?.166:.175,slim=female?.935:1
 ring(pants,[[-.1,.118,.088],[-.065,width,.113],[-.008,width,.116],[.036,width-.019,.11]])
 root=parts[1];root.add(wardrobe(T,i,shirt,bag,female,detail))
 ring(skin,[[.483,.073,.069],[.546,.059,.061],[.582,.055,.058,prop==='phone'?.013:.004],[.615,.049,.053,prop==='phone'?.034:.011],[.648,.038,.042,prop==='phone'?.046:.016]])
 root=parts[2];root.add(head(T,i,skin,hair,female,detail))
 for(const side of [-1,1]){
  const k=side<0?3:8, long=i%2===1, color=i%6===3?0xe8dfca:shirt
  const trim=tone(color,.68),pedge=tone(pants,.68),mult=slim*(long?1.12:1)
  const arm=(c,rows)=>ring(c,rows.map(([y,x,d=x,z=0])=>[y,x*mult,d*mult,z]),detail?14:7,.042)
  root=parts[k]
  if(!long)arm(skin,[[-.343,.023],[-.298,.043],[-.224,.051],[-.135,.058]])
  arm(color,[...(long?[[-.346,.033],[-.313,.054],[-.292,.058],[-.273,.055],[-.244,.061]]:[]),[-.201,.068],[-.18,.069],[-.126,.073],[-.065,.079],[-.011,.077],[.027,.066],[.05,.042],[.06,.009]])
  if(!long&&detail)arm(i%6===2?trim:tone(color,.87),[[-.205,.068],[-.201,.069],[-.194,.07]])
  root=parts[k+1]
  if(long){
   arm(color,[[-.244,.042],[-.205,.058],[-.179,.05],[-.158,.054],[-.121,.053],[-.075,.059],[-.016,.055],[.029,.04]])
   arm(trim,[[-.259,.039],[-.25,.042],[-.212,.044]])
  }else arm(skin,[[-.255,.029,.035],[-.211,.031,.036],[-.151,.036,.04],[-.083,.046,.049],[-.026,.045,.046],[.021,.038]])
  if(side<0&&detail&&i%3!==1){
   ring(0x252429,[[-.243,long?.049:.034,long?.05:.038],[-.219,long?.049:.035,long?.05:.039]])
   box(0x353638,-(long?.049:.034),-.231,0,.013,.038,.035,.006)
   box(0x122333,-(long?.056:.041),-.231,0,.004,.032,.03)
  }
  ring(skin,[[-.347,.018,.033],[-.303,.025,.042],[-.268,.024,.033],[-.234,.027,.029]],detail?12:6)
  const holding=side>0&&prop!=='none'
  if(detail){
   for(let j=0;j<4;j++){
    const l=[.032,.037,.039,.035][j]
    oval(skin,0,-.339-l*.57,(j-1.5)*.018,.011,l,.01).rotation.z=-side*.16
    oval(skin,-side*(holding?.021:.012),-.336-l*1.33,(j-1.5)*.018,.0105,l*.55,.009).rotation.z=-side*(holding?1.18:.52)
   }
   oval(skin,-side*.017,-.321,.039,.013,.037,.015).rotation.z=-side*.28
  }else oval(skin,-side*.007,-.352,0,.016,.033,.034)
  if(holding&&prop==='book'){
   box(0x233547,-.041,-.305,0,.037,.217,.273,.005)
   box(0xe7dfce,-.041,-.305,.006,.031,.206,.269)
   box(0xc3924d,-.067,-.294,0,.015,.185,.26)
   if(detail)box(0xcf9950,-.021,-.312,-.033,.004,.187,.018)
  }else if(holding&&prop==='cup'){
   const parent=root;root=new T.Group();parent.add(root)
   root.position.set(-.048,-.35,.017);root.rotation.x=1.42
   ring(0xe7dfce,[[-.067,.032,.032],[.065,.044,.044]])
   ring(0x936447,[[-.034,.036,.036],[.024,.042,.042]])
   ring(0x252427,[[.065,.046,.046],[.073,.046,.046],[.081,.042,.042]])
  }else if(holding&&prop==='phone'){
   const phone=box(0x27282a,-.049,-.36,-.014,.077,.15,.012,.005)
   phone.rotation.x=-.41
   if(detail)box(0x8eafb2,-.049,-.364,-.021,.069,.134,.002).rotation.x=-.41
  }
  root=parts[k+2]
  const leg=(c,rows)=>ring(c,rows.map(([y,x,d=x,z=0])=>[y,x*slim,d*slim,z]),detail?16:7,c===skin?.008:.044)
  if(shorts)leg(skin,[[-.466,.043],[-.421,.054,.063],[-.367,.058,.064],[-.286,.065,.073],[-.18,.076,.083]])
  leg(pants,[...(shorts?[]:[[-.47,.056],[-.43,.067,.074],[-.392,.071],[-.359,.067]]),[-.312,.078,.084],[-.298,.078,.084],[-.248,.081,.091],[-.13,.084,.102],[-.06,.083,.098],[.005,.079,.093],[.04,.067,.075]])
  if(detail){
   leg(pedge,[[-.313,.0785,.085],[-.306,.079,.086]])
   box(pedge,side*.074*slim,-.089,.021,.004,.106,.008).rotation.x=-.68
  }
  root=parts[k+3]
  if(shorts){
   leg(skin,[[-.41,.033],[-.308,.035,.041,-.008],[-.19,.052,.057,-.017],[-.125,.057,.063,-.019],[-.045,.047,.053],[.023,.047,.053]])
   leg(i%4?white:0x343437,[[-.438,.036],[-.33,.039,.045,-.007],[-.288,.042,.048,-.009]])
   if(detail)leg(shirt,[[-.307,.042,.048,-.009],[-.296,.043,.049,-.009]])
  }else{
   leg(pants,[[-.416,.048],[-.383,.061,.064],[-.367,.062,.067],[-.349,.056],[-.324,.058],[-.31,.054],[-.24,.06,.064,-.009],[-.157,.069,.074,-.012],[-.063,.061,.066],[-.01,.067,.074],[.04,.053]])
   if(detail)leg(pedge,[[-.406,.054],[-.394,.059]])
  }
  root=parts[k+4]
  ring(0x373635,[[-.089,.051,.131,.054],[-.079,.059,.143,.056]])
  ring(white,[[-.081,.058,.142,.056],[-.073,.061,.144,.056],[-.052,.059,.143,.056]])
  ring(shoe,[[-.053,.059,.141,.056],[-.031,.058,.137,.055],[-.013,.055,.116,.037],[.017,.049,.077,.003],[.038,.048,.058,-.011]])
  if(detail){
   for(let l=0;l<5;l++)box(white,0,.012-l*.007,.058+l*.013,.074,.007,.007).rotation.y=l%2?.14:-.14
   for(const t of [-1,1])box(tone(shoe,.53),t*.052,-.024,.02,.009,.018,.079).rotation.x=-.24
   box(tone(shoe,.66),0,.012,-.067,.032,.046,.006)
  }
 }
 return parts.map(combine)
}
