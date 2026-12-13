import * as T from 'three'
import routes from './routes.json'
import {model} from './student.js'
import {prepare,joints,matrices} from './motion.js'
import {gear,extra} from '../feature/web/gear.js'
import {distribute,rolling,ride,stride,walking} from '../feature/web/ride.js'
import lanes from '../feature/web/lanes.json'
// One skinned draw per visible student. Joint-local coordinates are already
// inverse-bound, so all archetypes can share the same simple skeleton.
export function classroom(scene,camera,low){
 const paths=prepare(routes),group=new T.Group(),library=new Map()
 distribute(paths,lanes)
 group.name='Between classes';scene.add(group)
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,side:T.DoubleSide})
 // Soft diffuse bounce on vertical surfaces under the tree canopy.
 cloth.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    float skyWrap=clamp(dot(normal,normalize(vec3(-.45,.62,.63)))*.5+.5,0.,1.);
    reflectedLight.indirectDiffuse += diffuseColor.rgb * (.044+.106*skyWrap) * vec3(1.,.943,.87);`)
 }
 const identity=new T.Matrix4(),frustum=new T.Frustum(),vp=new T.Matrix4(),sph=new T.Sphere(new T.Vector3(),1.35)
 const focus=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),normal=new T.Vector3()
 const limit=low?105:205
 let stamp=0,time=0,next=0,visible=0,mode='live'
 function geometry(id,detail,type=0){
  const key=id+24*Number(detail)+48*type
  if(library.has(key))return library.get(key)
  const g=new T.BufferGeometry(),parts=model(id,detail)
  if(type)gear(parts,id,type===1,detail)
  const total=parts.reduce((s,p)=>s+p.v.length/3,0)
  for(const [name,tag] of [['position','v'],['normal','n'],['color','c']]){
   const a=new Float32Array(total*3)
   let off=0
   for(const o of parts){a.set(o[tag],off);off+=o[tag].length}
   g.setAttribute(name,new T.BufferAttribute(a,3))
  }
  const bones=new Uint8Array(total*4),weights=new Float32Array(total*4),indices=[]
  let off=0
  parts.forEach((o,k)=>{
   for(const n of o.f)indices.push(off+n)
   for(let j=0;j<o.v.length;j+=3){bones[off*4]=k;weights[off*4]=1;off++}
  })
  g.setIndex(indices);g.setAttribute('skinIndex',new T.BufferAttribute(bones,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  library.set(key,g)
  return g
 }
 function actor(g,type){
  const o=new T.SkinnedMesh(g,cloth)
  const jointsWorld=matrices(),bind=matrices(),names=type?joints.concat(extra):joints
  if(type)for(const n of extra){jointsWorld.push(new T.Matrix4());bind.push(new T.Matrix4())}
  o.name=type===1?'Cyclist':type===2?'Scooter rider':'Student'
  const skeleton=new T.Skeleton(names.map((name,k)=>{
   const bone=new T.Bone();bone.name=name;bone.matrixWorld=jointsWorld[k];return bone
  }),bind)
  o.bindMode=T.DetachedBindMode;o.bind(skeleton,identity)
  o.frustumCulled=false;o.receiveShadow=true
  o.userData.rig=jointsWorld;group.add(o)
  return o
 }
 // The large sun cascade is cached by the campus renderer. Soft projected
 // contact shadows follow the slope and move without invalidating that cache.
 const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
  new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){float r=dot(p,p);gl_FragColor=vec4(.024,.015,.012,.48*pow(max(0.,1.-r),2.));}'}),routes.length*6)
 shadow.frustumCulled=false;group.add(shadow)
 const scale=new T.Vector3(),temp=new T.Matrix4(),angle=new T.Quaternion(),sun=new T.Vector3()
 function shade(x,y,z,w,l,dir){
  focus.set(x,y+.014,z);scale.set(w,1,l)
  angle.setFromAxisAngle(up,dir)
  temp.compose(focus,angle.premultiply(q),scale);shadow.setMatrixAt(shadow.count++,temp)
 }
 for(const r of paths){
  r.center=new T.Vector3(...r.path[r.path.length>>1]);r.range=limit+r.length
 }
 function update(evening){
  stamp=performance.now();visible=0;shadow.count=0;group.visible=mode!=='off'
  if(!group.visible)return
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const p=camera.position
  for(const r of paths){
   if(p.distanceToSquared(r.center)>r.range*r.range){
    for(const s of r.group)if(s.mesh)s.mesh.visible=false
    continue
   }
   for(const s of r.group){
    const state=s.type?rolling(s,time):walking(r,s,time)
    const {x,y,z,heading,dir,grade}=state
    sph.center.set(x,y+.88,z)
    const d=p.distanceTo(sph.center)
    if(d>limit||!frustum.intersectsSphere(sph)||(p.y<y+2.12&&Math.hypot(p.x-x,p.z-z)<(s.type?.82:.43))){
     if(s.mesh)s.mesh.visible=false
     continue
    }
    const g=geometry(s.id,d<(low?13:29),s.type)
    const o=s.mesh??=actor(g,s.type)
    visible++;o.geometry=g;o.visible=true;o.position.set(x,y,z);o.scale.setScalar(s.scale)
    if(s.type){
     o.rotation.set(-Math.atan(grade),heading,state.bank,'YXZ')
     ride(o.userData.rig,s,state)
    }else{
     o.rotation.y=heading
     stride(o.userData.rig,s,state)
    }
    const gx=Math.sin(dir)*grade,gz=Math.cos(dir)*grade
    q.setFromUnitVectors(up,normal.set(-gx,1,-gz).normalize())
    if(d<70){
     for(const k of s.type?[14,15]:[7,12]){
      const b=o.userData.rig[k].elements
      const xx=(b[12]*Math.cos(heading)+(b[14]+(s.type?0:.035))*Math.sin(heading))*s.scale
      const zz=(-b[12]*Math.sin(heading)+(b[14]+(s.type?0:.035))*Math.cos(heading))*s.scale
      shade(x+xx,y+gx*xx+gz*zz,z+zz,s.type?.27:.45,s.type?.83:.72,heading)
     }
    }
    sun.set(evening?.95:-.94,0,evening?.38:.33)
    const length=evening?1.36:.86
    shade(x+sun.x*length,y+(gx*sun.x+gz*sun.z)*length,z+sun.z*length,.99,length*2.95,Math.atan2(sun.x,sun.z))
   }
  }
  shadow.instanceMatrix.needsUpdate=true
 }
 return {update,set(value,reset){mode=value;if(reset)time=0;next=0},
  tick(dt,now){
   if(mode!=='live'||document.hidden)return false
   time+=dt
   if(visible===0&&now<next)return false
   if(now-stamp<(low?48:31))return false
   next=now+420
   return camera.position.y<limit+40
  }}
}
