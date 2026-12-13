import * as T from 'three'
// The centres are measured from the actual lantern meshes at export. The glass
// stays lit down the entire walk, while only nearby lamps illuminate the path.
export function walkwayLighting(scene,model,materials,low,ground){
 const shades=[...materials].find(m=>m.name==='lantern')
 if(!shades)return ()=>{}
 const sources=(model.userData.lanterns||[]).map(([x,y,z])=>({p:new T.Vector3(x,y,z),weight:0}))
 // Small pools of bounced porch light, placed outside the door line
 // to avoid lighting sign panels head-on. Group closely spaced luminaires.
 for(const [x,z,h] of [[-82.12,56.27,2.83],[7.79,25.69,2.79],[25.36,23.71,3.15],[403.86,349.72,3.21],[410.83,334.53,2.84]]){
   sources.push({p:new T.Vector3(x,ground(x,z)+h,z),weight:0,porch:true})
 }
 // Offset small pools of light below the suspended bulbs. These sources
 // serve the shaded porch in both lighting modes, without filling the street.
 for(const [u,v,h] of [[.95,26,2.57],[1.88,30.1,2.6],[.1,34.3,2.6],[1.38,38.5,2.67],[.3,42.9,2.67],[1.68,46.73,2.65],[5.3,52.61,2.6]]){
   sources.push({p:new T.Vector3(456.56+.8660254*u+.5*v,-14.32+h,-754.08-.5*u+.8660254*v),weight:0,cafe:true})
 }
 // Interior sources compete in the same four-light budget as street lamps.
 for(const [u,v,y,energy] of [[1.62,12.86,-12.38,7.1],[2.73,10.27,-12.63,4.3],[2.63,11.71,-8.95,3.85],
  [5.09,43.3,-11.44,7.5],[5.09,38.18,-11.44,7.5],[5.09,30.4,-11.44,7.5],[4.98,52.94,-11.56,6.9],[4.98,46.8,-11.56,5.5]]){
   sources.push({p:new T.Vector3(456.56+.866025404*u+.5*v,y,-754.08-.5*u+.866025404*v),weight:0,cafe:true,energy})
 }
 const lights=Array.from({length:low?0:4},()=>{
   const lamp=new T.PointLight(0xffc783,0,9.1,2)
   lamp.name='Walkway lamp';lamp.visible=false;scene.add(lamp)
   return lamp
 })
 const last=new T.Vector3(1e8,1e8,1e8)
 let previous
 return (eye,evening)=>{
   if(evening===previous&&eye.distanceToSquared(last)<.82)return
   previous=evening;last.copy(eye)
   shades.emissive.setHex(evening?0xffc387:0xffefd7)
   shades.emissiveIntensity=evening?2.46:.044
   if(!lights.length)return
   for(const light of lights)light.visible=false
   const near=[]
   for(const point of sources){
     if(!evening&&!point.cafe)continue
     const d=point.p.distanceToSquared(eye)
     if(d<(point.porch?46*46:34*34)){
       point.weight=d*(point.energy?.46:point.cafe?.69:point.porch?.41:1)
       near.push(point)
     }
   }
   near.sort((a,b)=>a.weight-b.weight)
   const grouped=[]
   for(const source of near){
     if(!grouped.some(other=>source.p.distanceToSquared(other.p)<6.25))grouped.push(source)
     if(grouped.length>lights.length)break
   }
   for(let j=0;j<lights.length;j++){
     const light=lights[j],point=grouped[j]
     light.intensity=0
     if(!point)continue
     const fade=1-T.MathUtils.smoothstep(point.weight,17*17,33*33)
     const edge=grouped[4]?T.MathUtils.smoothstep(grouped[4].weight-point.weight,0,42):1
     light.visible=true
     light.position.copy(point.p)
     light.position.y-=.30
     light.color.setHex(point.porch?0xffc48b:0xffc781)
     light.distance=point.energy?4.2:point.cafe?5.4:point.porch?6.1:9.1
     light.intensity=fade*edge*(point.energy?point.energy*(evening?1.24:1):point.cafe?(evening?9.4:5.4):point.porch?7.6:14.2)
   }
 }
}
