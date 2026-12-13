// Stream the unioned survey roads around the walker. The cached geometry
// follows the same two DEM facets per cell as the terrain exported to glTF.
import road from './roadbed.json' with {type:'json'}
export function roadbed(T,scene,materials,alt){
 // Remove only the web copy of the old stop-radius markings. The old
 // crosswalk and two lane stripe colours are unique to the paths mesh.
 scene.traverse(o=>{
   if(!o.isMesh||!/Campus.paths/i.test(o.name+' '+o.parent?.name))return
   // The original near-stop patches above the new asphalt used a baked
   // exposure boost. Match their albedo and world UV projection exactly.
   if(o.material.name==='asphalt'){
     const {position,color,uv}=o.geometry.attributes
     const tar=new T.Color(0x8b8882)
     for(let j=0;j<position.count;j++){
       color.setXYZ(j,tar.r,tar.g,tar.b)
       uv.setXY(j,position.getX(j)/4,position.getZ(j)/4)
     }
     return
   }
   if(o.material.name!=='plain')return
   const g=o.geometry,c=g.attributes.color.array,ix=g.index.array,next=[]
   for(let k=0;k<ix.length;k+=3){
     const a=4*ix[k],rgb=(c[a]<<16)+(c[a+1]<<8)+c[a+2]
     if(rgb===0xfff6d4||rgb===0xdcab47||rgb===0xe7dac0)continue
     next.push(ix[k],ix[k+1],ix[k+2])
   }
   g.setIndex(next)
 })
 const [sections,pits]=road, step=86, tiles=new Map(),active=new Map()
 function elevation(x,z){
   const u=(x-alt.x)/5,v=(z-alt.z)/5,i=Math.floor(u),j=Math.floor(v)
   const a=u-i,b=v-j,n=alt.w/5,k=i+n*j,y=alt.y
   return a+b<1?y[k]*(1-a-b)+y[k+1]*a+y[k+n]*b:y[k+n+1]*(a+b-1)+y[k+n]*(1-a)+y[k+1]*(1-b)
 }
 function cell(x,z){
   const id=Math.floor(x/step)+100*Math.floor(z/step)
   if(!tiles.has(id))tiles.set(id,{parts:sections.map(()=>[]),trees:[]})
   return tiles.get(id)
 }
 sections.forEach(([,col,h,xy,idx],m)=>{
   for(let k=0;k<idx.length;k+=3){
     const a=2*idx[k],b=2*idx[k+1],c=2*idx[k+2]
     cell((xy[a]+xy[b]+xy[c])/3000,(xy[a+1]+xy[b+1]+xy[c+1])/3000).parts[m].push(k)
   }
 })
 for(const p of pits)cell(p[0],p[1]).trees.push(p)
 const mats=new Map([...materials].map(m=>[m.name,m]))
 const build=tile=>{
   const batched=new Map()
   function batch(m){
     if(!batched.has(m))batched.set(m,{xyz:[],uv:[],rgb:[]})
     return batched.get(m)
   }
   function vertex(buf,x,z,h,co,scale=2.36,light=1){
     buf.xyz.push(x,elevation(x,z)+h,z)
     buf.rgb.push(co.r*light,co.g*light,co.b*light)
     buf.uv.push(x/scale,z/scale)
   }
   tile.parts.forEach((faces,m)=>{
     if(!faces.length)return
     const [name,col,h,xy,idx]=sections[m],buf=batch(name),color=new T.Color(col)
     const scale=name==='asphalt'?4:2.36
     const read=k=>[xy[2*idx[k]]*.001,xy[2*idx[k]+1]*.001]
     function split(a,b,c,k=0){
       // Split at each x, z, then x+z grid boundary, so every resulting
       // triangle lies entirely on one plane, including all painted stripes.
       for(let j=0;j<3;j++){
         const d=p=>j===2?p[0]+p[1]:p[j]
         const x=d(a),y=d(b),z=d(c),lo=Math.min(x,y,z),hi=Math.max(x,y,z)
         if(Math.floor((lo+.00002)/5)===Math.floor((hi-.00002)/5)||hi-lo<.00005)continue
         const cut=5*Math.floor((lo+hi)*.1+.5)
         const plane=cut<=lo+.00002?cut+5:cut>=hi-.00002?cut-5:cut
         if(plane<=lo+.00002||plane>=hi-.00002)continue
         const clip=(q,r,s)=>{
           const meet=p=>{
             const t=(plane-d(q))/(d(p)-d(q))
             return [q[0]+t*(p[0]-q[0]),q[1]+t*(p[1]-q[1])]
           }
           const v=meet(r),w=meet(s)
           split(q,v,w,k+1);split(r,s,w,k+1);split(r,w,v,k+1)
         }
         if(k>25)break
         const A=x<plane,B=y<plane,C=z<plane
         if(A===B)clip(c,a,b)
         else if(A===C)clip(b,c,a)
         else clip(a,b,c)
         return
       }
       if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))<.00000025)return
       for(const [x,z] of [a,b,c])vertex(buf,x,z,h,color,scale)
     }
     for(const j of faces){
       const a=read(j),b=read(j+1),c=read(j+2)
       if((b[0]-a[0])*(c[1]-a[1])>(c[0]-a[0])*(b[1]-a[1]))split(a,c,b)
       else split(a,b,c)
     }
   })
   for(const [x,z,r] of tile.trees){
     const buf=batch('plain'),n=34
     const soil=new T.Color(0x66503b),ring=new T.Color(0x645b4c),edge=new T.Color(0x998d78)
     function strip(a,b,h1,h2,tone,v1,v2){
       const pt=(i,u,h,light)=>{
          const phi=i*2*Math.PI/n
          vertex(buf,x+Math.cos(phi)*r*u,z+Math.sin(phi)*r*u,h,tone,1,light*(.92+.12*Math.sin(i*34.53+z)))
       }
       for(let i=0;i<n;i++){
         pt(i,a,h1,v1);pt(i+1,b,h2,v2);pt(i,b,h2,v2)
         if(a>0){pt(i,a,h1,v1);pt(i+1,a,h1,v1);pt(i+1,b,h2,v2)}
       }
     }
     strip(0,.65,.093,.086,soil,.13,1)
     strip(.65,.936,.086,.086,soil,1,.58)
     strip(.936,.95,.086,.111,ring,.68,.9)
     strip(.95,.992,.111,.111,edge,.97,1)
     strip(.992,1,.111,.101,ring,1,.98)
     strip(1,1.013,.101,-.02,ring,.97,.5)
   }
   const pieces=[]
   for(const [name,{xyz,uv,rgb}] of batched){
     if(!xyz.length)continue
     const g=new T.BufferGeometry()
     for(const [k,data,size] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(k,new T.Float32BufferAttribute(data,size))
     g.setIndex(Array.from({length:xyz.length/3},(_,i)=>i))
     g.computeVertexNormals();g.computeBoundingBox()
     const mesh=new T.Mesh(g,mats.get(name))
     mesh.receiveShadow=true;mesh.name='Street detail · '+name
     scene.add(mesh);pieces.push(mesh)
   }
   return pieces
 }
 let previous=null
 scene.userData.streetCover=project=>{
   for(const parts of active.values())for(const m of parts)if(m.material.name!=='plain')project(m.geometry,false,m.material.name==='paver')
 }
 return p=>{
   const id=p.y>125?null:Math.floor(p.x/step)+100*Math.floor(p.z/step)
   if(previous===id)return
   previous=id
   const keys=new Set()
   if(id!==null)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)keys.add(id+a+100*b)
   for(const [k,parts] of active)if(!keys.has(k)){
     for(const m of parts){scene.remove(m);m.geometry.dispose()}
     active.delete(k)
   }
   for(const k of keys)if(!active.has(k)&&tiles.has(k))active.set(k,build(tiles.get(k)))
 }
}
