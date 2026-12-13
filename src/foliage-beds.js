import {plant} from './understory.js'
const turn=2*Math.PI,golden=2.39996323,{cos,sin,sqrt}=Math
const greens=[
 [0x435627,0x75853a,0x869348,0x485f26,0x526f34],
 [0x294432,0x3e6643,0x617c48,0x4c7039,0x688f50],
 [0x899042,0x93983c,0x657338,0x898b42,0x697433],
 [0x445c34,0x538145,0x445a2b,0x597445,0x7b904e]
]
const petals=[[0xfff3dd,0xfff9ed,0xfce4be],[0xffc533,0xf0a01a,0xf7870a],[0xa35166,0xab344f,0xdd7257]]
const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)

// Geometry is shared by site and species. All organs originate at branch nodes,
// with a separate midrib, arch and torsion for every leaf or flower petal.
export function nursery(T,seed,interactive=false){
 const rand=random(seed),range=(a,b)=>a+(b-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)]
 const pos=[],idx=[],color=[],uv=[],cache=new Map()
 function v(x,y,z,tone,l,s=-1,t=-1){
   if(!cache.has(tone))cache.set(tone,new T.Color(tone).toArray())
   const c=cache.get(tone)
   const k=pos.length/3
   pos.push(x,y,z)
   uv.push(s,t)
   color.push(l*c[0],l*c[1],l*c[2])
   return k
 }
 function leaf(x,y,z,a,len,w,h,bend,col,lum,n=3,roll=range(-.72,.72),shape=0){
   const maturity=interactive&&n>=3&&shape!==3?.5+.5*sin(x*17.4+y*24.1+z*12.7+a*2.7):.5
   if(interactive&&n>=3&&shape!==3){
     len*=.68+.36*maturity
     w*=.56+.43*maturity
     h*=.76+.26*maturity
     roll+=.27*cos(a*6.1+z)
     bend*=.73+.85*maturity
     lum*=.66+.6*maturity
   }
   const dx=cos(a),dz=sin(a),swing=range(-.42,.42)*w
   const k=v(x,y,z,col,.53*lum,0,0)
   for(let i=1;i<n;i++){
     const t=i/n,m=sin(t*Math.PI)
     // Rounded evergreen leaves, narrow blades, and widening ray florets.
     const profile=shape===1?sqrt(m)*(.786+.281*t):shape===2?m*(1.401-.883*t):
       shape===3?sqrt(m)*(.36+1.158*t):m*(1.25-.37*t)
     const r=w*profile*(n>5?1+(interactive?.09:.036)*sin(17*t+a):1)
     const X=x+len*dx*t+swing*m*dz,Z=z+len*dz*t-swing*m*dx,Y=y+h*t+bend*m+(interactive&&n>5?.33*w*sin(3.15*t)*sin(a+4.25*t):0)
     const b=v(X-r*dz,Y+roll*r+.18*r,Z+r*dx,col,lum*(.65+.49*t),-m,t)
     v(X,Y,Z,col,lum*(.91+.42*t),0,t)
     v(X+r*dz,Y-roll*r+.16*r,Z-r*dx,col,lum*(.73+.41*t),m,t)
     if(i===1)idx.push(k,b,b+1,k,b+1,b+2)
     else idx.push(b-3,b,b+1,b-3,b+1,b-2,b-2,b+1,b+2,b-2,b+2,b-1)
   }
   const end=v(x+len*dx,y+h,z+len*dz,col,lum*1.18,0,1)
   idx.push(end-3,end,end-2,end-2,end,end-1)
 }
 function stem(from,to,w,tone){
   const k=pos.length/3
   for(let i=0;i<3;i++){
     const a=turn*i/3
     v(from[0]+w*cos(a),from[1],from[2]+w*sin(a),tone,.49)
     v(to[0]+.39*w*cos(a),to[1],to[2]+.39*w*sin(a),tone,.91)
     const b=k+2*i,d=k+2*((i+1)%3)
     idx.push(b,b+1,d,d,b+1,d+1)
   }
 }
 // Colored pairs of tubular flowers emerge in whorls along a tilted spike.
 function spike(x,y,z,r,rich){
   const phase=rand()*turn,dx=.491*r*cos(phase),dz=.491*r*sin(phase),stops=rich?6:4
   const pole=[x+dx,y+2.813*r,z+dz]
   stem([x,y,z],pole,.083*r,0x7e553b)
   for(let j=0;j<stops;j++){
     const f=(j+.54)/stops,l=r*(.99-.731*f),a=phase+j*golden
     const X=x+dx*f,Y=y+2.813*r*f,Z=z+dz*f,tone=pick(petals[2])
     for(let s=0;s<2;s++){
       const b=a+Math.PI*s,length=l*range(.87,1.27),h=r*(.311+.176*f)
       leaf(X,Y,Z,b,length,.31*l,h,.168*l,tone,1.12,rich?3:2,.027,3)
       if(rich)leaf(X,Y,Z,b+.11,length*.738,.206*l,h+.172*l,.095*l,0xea977e,1.13,2,-.28)
     }
   }
   leaf(...pole,phase,r*.126,r*.137,r*.278,r*.067,0x943049,1.2,2)
 }
 // The ray petals have a broad, slightly notched outer lip. Keep their
 // characteristic shape even at garden viewing distance.
 function ray(x,y,z,a,r,w,slope,h,tint,lum){
   const u=cos(a),b=sin(a),tilt=range(-.47,.47),curve=range(-.35,.35)
   function point(t,s,light){
     const cross=w*(s+curve*t*t)
     return v(x+r*t*u-b*cross,y+r*(slope*t+.141*sin(t*Math.PI)+h*t*t)+w*s*tilt,z+r*t*b+u*cross,tint,lum*light)
   }
   const k=point(.03,0,.64)
   point(.425,.683,.91);point(.425,-.683,.784)
   point(.818,.924,1.16);point(.818,-.924,.968)
   point(1,.478,1.204);point(1,-.478,1.052)
   point(.947,0,1.12)
   idx.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+7,k+3,k+7,k+4,k+4,k+7,k+6)
 }
 function bloom([x,y,z],radius,species,rich,detailed){
   if(species===2){spike(x,y,z,radius,rich);return}
   const cone=species===1
   const dx=range(-.54,.54),dz=range(-.54,.54),j0=turn*rand()
   const tint=pick(petals[species]),disk=cone?0x562811:0xd87808
   const k=v(x,y+(cone?.365:.279)*radius,z,disk,1.113)
   const n=detailed?(cone?11:14):rich?10:7
   for(let j=0;j<n;j++){
     const a=j0+turn*j/n,u=cos(a),w=sin(a),slope=dx*u+dz*w
     v(x+radius*.297*u,y+radius*(.116+.297*slope),z+radius*.297*w,cone?0x844110:0xffbf08,range(.72,1.28))
     idx.push(k,k+1+(j+1)%n,k+1+j)
   }
   for(let j=0;j<n;j++){
     const a=j0+turn*j/n,r=radius*range(.876,1.173),slope=dx*cos(a)+dz*sin(a)
     const h=cone?range(-.421,-.215):range(-.267,.146)
     ray(x,y,z,a,r,r*(rich?(cone?.237:.182):.316),slope,h,tint,range(.831,1.293))
     if(detailed){
       const s=.226*radius
       leaf(x+s*cos(a),y+s*(slope+.56),z+s*sin(a),a,.059*r,.046*r,.114*r,.011*r,cone?0xe99209:0xffcf35,1.26,2)
     }
   }
 }
 function bush(species,flowers,rich,compact=false,short=false,macro=false){
   const palette=greens[species],count=short?(rich?13:6):rich?(compact?47:32):12,phase=rand()*turn
   const arch=flowers===1,lance=flowers===2,rounded=species===0&&flowers<0
   const leafProfile=lance||arch?2:rounded?1:0
   const width=lance?.682:arch?.793:rounded?1.143:1
   if(!compact&&!short){
     // Loose bark nestles between stems. Leave the underlying grass visible
     // between chips even when seen obliquely from the street.
     for(let i=0;i<18;i++){
       const a=i*golden,r=range(.018,.48),x=r*cos(a),z=r*sin(a)
       const w=range(.014,.041),h=range(.004,.018)
       const tone=i%3===0?0x675038:0x493324
       const u=cos(a*4.73)*w,b=sin(a*4.73)*w
       const k=v(x-u*1.74,h,z-b*1.74,tone,.62)
       v(x-b,.004,z+u,tone,.43)
       v(x+u*1.26,h,z+b*1.26,tone,.92)
       v(x+b,h+.016,z-u,tone,.83)
       idx.push(k,k+1,k+2,k,k+2,k+3)
     }
   }
   for(let j=0;j<count;j++){
     const a=golden*j+phase+range(-.17,.17),t=sqrt((j+.46)/count)
     const r=t*range(.74,.99)*(lance?.87:1),h=Math.max(.254,(1.04-(rounded?.319:.486)*t*t+.081*cos(3*a+phase))*range(.75,1.11))
     const dx=cos(a),dz=sin(a),X=r*dx,Z=r*dz,Y=h*(compact?.92:arch?.922:lance?.939:rounded?.804:.944)
     const root=[X*.225,-.011,Z*.225],mid=[.597*X+.08*Z,.32*Y,.591*Z-.08*X],tip=[X,Y,Z]
     const tone=pick(palette)
     stem(root,mid,.018,0x695237)
     stem(mid,tip,.012,0x698140)
     const pairs=short?4:rich?7:4
     for(let i=0;i<pairs;i++){
       const p=(i+.45)/pairs,x=mid[0]*(1-p)+X*p,y=mid[1]*(1-p)+Y*p,z=mid[2]*(1-p)+Z*p
       const angle=a+golden*i+range(-.48,.48)
       for(let sign of [-1,1]){
         const len=range(.218,.381)*(rich?1:1.43)*(compact?.82:short?1.17:rounded?.831:1)*(1-.22*p)
         const tilt=range(-.43,.2)+p*(arch?.731:lance?.623:rounded?.331:.52)
         const color=species===2&&p>.68&&rand()<.148?0xad6337:rand()<.47?pick(palette):tone
         leaf(x,y,z,angle+1.27*sign,len,len*range(.198,.334)*width,len*tilt,len*range(.056,.259),color,(.268+1.079*y)*range(.78,1.21),macro?8:rich?3:2,range(-.77,.77),leafProfile)
       }
     }
     // A taller shoot above the low foliage, offset rather than arranged in a ring.
     if(flowers>=0&&(j%3===1||(compact||short)&&j%3===0)){
       const head=[X+dx*.062,Y+range(.111,arch?.42:lance?.279:.292),Z+dz*.062]
       stem(tip,head,.008,0x5c772f)
       bloom(head,range(.076,.145)*(short?1.29:1),flowers,rich,rich&&(!short||macro))
     }else leaf(X,Y,Z,a,.138,.046,.13,.031,pick(palette),1.18,macro?8:rich?3:2)
   }
 }
 function sedge(rich,plume){
   const n=rich?(plume?65:77):25,phase=rand()*turn
   for(let j=0;j<n;j++){
     const p=sqrt((j+.35)/n),a=phase+golden*j+range(-.145,.145),dx=cos(a),dz=sin(a)
     const r=(.17+.79*p)*range(.77,1.05),h=range(.71,1.28)*(1-.38*p)*(plume?.94:1)
     const tone=pick([0x94a451,0x747c35,0x63742d,0x87933b,0x6b8038,0x4d6728,0x798f42,0x50652a])
     const w=range(.008,.023)*(rich?1:1.56),k=pos.length/3,roll=range(-.9,.9),sway=range(-.189,.189)
     const seg=rich?7:4
     for(let i=0;i<=seg;i++){
       const u=i/seg,rad=.16*p+r*u**1.3
       const y=-.031+u*h*(2.2-u*(1.04+1.04*p*p))
       for(let side of [-1,1]){
         const W=w*(1.003-u*u)*side
         const offset=W+sway*u*u
         v(rad*dx+dz*offset,y+W*(roll+u*.68),rad*dz-dx*offset,tone,.307+1.061*u)
       }
       if(i){
         const b=k+i*2
         idx.push(b-2,b-1,b,b,b-1,b+1)
       }
     }
   }
   if(rich&&plume)for(let j=0;j<5;j++){
     const a=phase+j*golden,r=range(.208,.772),x=r*cos(a),z=r*sin(a),y=range(.881,1.316)
     const knot=[x*.472,y*.758,z*.472],tip=[x,y,z]
     stem([x*.055,-.021,z*.055],knot,.009,0x9e9446)
     stem(knot,tip,.007,0xaa9344)
     for(let i=0;i<17;i++){
       const t=(i+.133)/17,h=1-.391*t,s=.6+.4*t
       leaf(x*s,y*(.818+.182*t),z*s,a+i*golden,.061*h,.019*h,.075*h,.009,
          pick([0xe5c982,0xccb362,0xffebbe,0xf5c89c]),range(.79,1.33),2)
     }
   }
 }
 function finish(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(color,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
   return g
 }
 return {finish,bush,sedge}
}

function colorCode(attr,i){
 return (Math.round(attr.getX(i)*255)<<16)+(Math.round(attr.getY(i)*255)<<8)+Math.round(attr.getZ(i)*255)
}
const key=(r,g,b)=>(r<<16)+(g<<8)+b
const pots=[[12.156,15.03],[11.84,21.755],[25.57,16.04],[25.57,23.97]].map(([x,z])=>
 [x*cos(.098)-z*sin(.098),6.99+.878,x*sin(.098)+z*cos(.098)])
const scienceColors=new Set([key(13,30,4),key(33,63,10),key(21,45,5),key(51,80,12),key(166,101,13),key(239,206,146)])

// Filter exclusively the six proxy colors and only where the four named pots
// are. Other details, including the original vessel, rim and soil, stay intact.
function replacePots(geo){
 const {position:p,color:c}=geo.attributes,a=geo.index.array
 const next=[]
 for(let i=0;i<a.length;i+=3){
   const k=a[i]
   if(scienceColors.has(colorCode(c,k))&&pots.some(([x,y,z])=>
     Math.abs(p.getX(k)-x)<.9&&Math.abs(p.getY(k)-y)<.91&&Math.abs(p.getZ(k)-z)<.9))continue
   next.push(a[i],a[i+1],a[i+2])
 }
 if(a.length-next.length!==4*54*80*3)return false
 geo.setIndex(next)
 return true
}

// The Kirkland entry beds were originally assembled from 50 large boxwoods,
// 450 small side lobes, and 110 annuals with three spheres per flower head.
// The Library Lawn bed follows its own slope. Use the actual base height of
// each planted clump there rather than interpolating from a flat center.
function historicBeds(geo,site,add,T){
 const {position:p,color:c}=geo.attributes,idx=geo.index.array
 const encoded=list=>new Set(list.map(hex=>{
   const color=new T.Color(hex)
   return key(...color.toArray().map(f=>Math.round(f*255)))
 }))
 const kirk=site==='kirkland',gate=site==='gate'
 const leaves=encoded(kirk?[0x35532b,0x415e2d,0x567235,0x3a582c,0x63833a,0x597641,0x748942,0x6e873a]:
   gate?[0x496331,0x607a36,0x3b5b2b,0x4b692d,0x708036,0x446432]:[0x54602e])
 const buds=encoded(kirk?[0xc95125,0xe98b1d,0xcc8c25,0xe3ad31,0xf8eece,0x9f391e]:
   gate?[0xf7c253,0xebe3bf,0xaf5241,0xd8a545]:[0xdfac42,0xd68a42,0xf0d485,0x864363])
 const keep=[],plants=[],green=[]
 for(let i=0;i<idx.length;i+=3){
   const code=colorCode(c,idx[i])
   if(buds.has(code))continue
   const target=leaves.has(code)?green:keep
   target.push(idx[i],idx[i+1],idx[i+2])
 }
 // Validate the exact source topology before replacing any original models.
 // glTF writes each plant in source order. Read a full group at a time.
 const count=kirk?50:gate?30:100
 if(green.length!==(kirk?50*(80+9*20)+110*20:gate?30*20:100*40)*3)return
 let i=0
 function bounds(n){
   let lo=Infinity,hi=-Infinity,x=0,z=0
   for(let j=0;j<n;j++){
     const k=green[i++]
     lo=Math.min(lo,p.getY(k));hi=Math.max(hi,p.getY(k));x+=p.getX(k);z+=p.getZ(k)
   }
   return [x/n,(lo+hi)*.5,z/n,hi-lo]
 }
 for(let j=0;j<count;j++){
   const [x,y,z,H]=bounds(kirk?240:gate?60:120)
   if(kirk){
     plants.push([x,2.027,z,.609,H*.94,j%2,-1])
     i+=9*60
     if(j%25<11)for(let k=0;k<5;k++){
       const [u,,v]=bounds(60)
       plants.push([u,2.028,v,.235,.367,2,[1,0,2][(k+j)%3]])
     }
   }else if(gate)plants.push([x,y-.37*H,z,.649,H*.89,j%2,j%3])
   else plants.push([x,y-.079,z,.321,Math.min(.4,H*.78),j%2,j%2?j%3:-1])
 }
 if(i!==green.length)return
 geo.setIndex(keep)
 for(const p of plants)add(...p)
}

// Each Engineering courtyard planter contains five icosahedra and 234 stylised
// leaves followed by 24 flowers. Preserve the original stone frame and soil.
function scienceBeds(geo,add){
 const {color:c,position:p}=geo.attributes,idx=geo.index.array
 const keep=[],plants=[]
 for(let i=0;i<idx.length;){
   if(colorCode(c,idx[i])!==key(13,29,5)){
     keep.push(idx[i],idx[i+1],idx[i+2]);i+=3;continue
   }
   if(i+1636*3>idx.length||colorCode(c,idx[i+299])!==key(13,29,5))return
   const angle=p.getX(idx[i])< -60?.106:.098
   for(let j=0;j<5;j++){
     let x=0,y=0,z=0
     for(let k=0;k<60;k++){
       const q=idx[i+j*60+k]
       x+=p.getX(q);y+=p.getY(q);z+=p.getZ(q)
     }
     const bed=Math.floor(plants.length/10),petal=[1,0,2,0,1,2,1,0][bed]
     for(const s of [-1,1]){
       const flower=(j===0&&s<0||j===4||j===3&&s>0)?(petal+1)%3:petal
       plants.push([x/60-s*.224*sin(angle),y/60-.089,z/60+s*.224*cos(angle),.336,
         .393+.081*cos(j+z+1.23*s),flower===2?1:j%2,flower])
     }
   }
   i+=1636*3
 }
 if(plants.length!==80)return
 geo.setIndex(keep)
 for(const p of plants)add(...p)
}

export function gardenBeds(T,scene,ground,interactive=false){
 const batches=new Map(),rand=random(11764)
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 material.defines={USE_UV:1}
 material.name='Botanical • perennial beds'
 material.onBeforeCompile=s=>{
   if(interactive)s.fragmentShader=s.fragmentShader.replace('#include <lights_lambert_pars_fragment>',T.ShaderChunk.lights_lambert_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',`
      float leafBack=max(0.,-dot(geometryNormal,directLight.direction));
      float leafThrough=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.);
      vec3 irradiance=(vec3(dotNL)+vec3(1.17,1.08,.56)*(.121+.29*leafThrough)*leafBack)*directLight.color;`))
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>' ,`#include <color_fragment>
      vec2 uvMotion = fwidth(vUv);
      float eyeDistance=length(vViewPosition);
      if(vUv.y>=0. && eyeDistance<7.){
        float u=abs(vUv.x), t=vUv.y;
        float frequency = (t-.089*u-.156*u*u)*8.;
        float thin=1.-smoothstep(.012,.03+uvMotion.x*.5,u);
        float vessel=1.-smoothstep(.01,.05+uvMotion.y*3.,abs(fract(frequency)-.5));
        float fade=1.-smoothstep(.45,5.7,eyeDistance);
        float fleck=sin(t*85.+4.*sin(u*18.))*sin(vUv.x*70.+7.*sin(t*29.));
        diffuseColor.rgb*=1.+fade*(.046*fleck+.154*vessel*(1.-u)-.136*u+.063*sin(frequency*6.28));
        diffuseColor.rgb+=vec3(.128,.121,.045)*thin*fade*(1.-t);
      }`).replace('#include <lights_lambert_fragment>',
    'totalEmissiveRadiance+=vec3(.063,.078,.042)*diffuseColor.rgb;\n#include <lights_lambert_fragment>')
 }
 const originals=[],rows=[]
 let hasPots=false
 scene.traverse(m=>{
   if(!m.isMesh||m.material.name!=='plain')return
   const name=(m.userData.name||m.name).replaceAll('_',' ')
   if(/^Shrubs and perennial beds/.test(name))originals.push(m)
   if(/^Arboretum.*(Horton garden|Music Row border|Stevenson garden)/.test(name))rows.push(m)
   if(/^Stevenson Center/.test(name)||/^Stevenson Center/.test(m.parent.name.replaceAll('_',' ')))
     hasPots=replacePots(m.geometry)||hasPots
   const group=(m.parent.name+' '+name).replaceAll('_',' ')
   if(group.includes('Kirkland Hall'))historicBeds(m.geometry,'kirkland',add,T)
   if(group.includes('Tree of Learning'))historicBeds(m.geometry,'library',add,T)
   if(group.includes('University gateways'))historicBeds(m.geometry,'gate',add,T)
   if(group.includes('Engineering courtyards'))scienceBeds(m.geometry,add)
 })
 function add(x,y,z,R,H,kind,flower=-1,pot=false,hedge=false){
   const short=kind>=0&&R<.35
   const id=(kind+1)*10+(flower+1)+(pot?100:hedge?200:short?300:0)
   if(!batches.has(id))batches.set(id,{kind,flower,pot,hedge,short,plants:[]})
   const matrix=new T.Matrix4().makeRotationY(turn*rand())
   matrix.scale(new T.Vector3(R,H,R*(.87+rand()*.22))).setPosition(x,y,z)
   const shade=new T.Color().setRGB(.85+.41*rand(),.82+.32*rand(),.86+.32*rand())
   batches.get(id).plants.push({x,y,z,matrix,shade})
 }
 if(hasPots)pots.forEach(([x,y,z],i)=>add(x,y,z,.54,.535,i%2?1:0,i%3?0:1,true))
 if(rows.length===3&&ground){
   for(const o of rows)o.visible=false
   plant(T,scene,ground,{
     bush(x,y,z,r,h,s,b){
       // Keep the address visible from the 16th Avenue approach. Only the low
       // border in the north brick planter is clipped, in its local frame.
       const u=(x-774.72)*cos(.14)+(z+9.31)*sin(.14)
       const w=-(x-774.72)*sin(.14)+(z+9.31)*cos(.14)
       if(u>37.8&&u<41.2&&w>24.2&&w<25.15)h=Math.min(h,.485+(41.2-u)*.031)
       add(x,y,z,r,h,s,b)
     },
     tuft(x,y,z,h){add(x,y,z,h,h,-1,sin(x*13.4+z*15.21)>.385?0:-1)}
   })
 }
 // The massed campus hedges are kept in the compact original mesh for the
 // distant view. Extract the exact centers of the low-poly lobes, not the
 // whole bounding rectangle, so the new plants follow their original curves.
 const hedgeColors=new Set([key(11,27,6),key(18,36,7),key(41,55,9),key(17,32,8),key(30,50,9),key(15,32,8)])
 for(const m of originals){
   const g=m.geometry,{position:p,color:c}=g.attributes,a=g.index.array
   let n=0
   const ranges=[]
   for(let i=0;i<a.length;){
     const green=hedgeColors.has(colorCode(c,a[i])),size=green?60:24
     if(i+size>a.length)break
     let x=0,z=0,lo=Infinity,hi=-Infinity
     for(let j=0;j<size;j++){
       const k=a[i+j]
       x+=p.getX(k);z+=p.getZ(k);lo=Math.min(lo,p.getY(k));hi=Math.max(hi,p.getY(k))
     }
     x/=size;z/=size
     if(green){
       const H=hi-lo,y=lo+.129*H
       add(x,y,z,H<.744?.664:.786,H*.864,n%2,-1,false,true)
       n++
     }
     ranges.push([x,z,i,size]);i+=size
   }
   m.userData.runtimeBeds={ranges,source:a.slice()}
   g.index.setUsage(T.DynamicDrawUsage)
 }
 for(const [id,b] of batches){
   b.objects=(b.kind<0?[0,1]:[0,1,2]).map(level=>{
     const rich=level!==1
     const kit=nursery(T,570+1943*id,interactive)
     if(b.kind<0)kit.sedge(rich,b.flower===0)
     else kit.bush(b.kind,b.flower,rich,b.pot,b.short,level===2)
     const mesh=new T.InstancedMesh(kit.finish(),material,b.plants.length)
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
     mesh.setColorAt(0,new T.Color());mesh.instanceColor.setUsage(T.DynamicDrawUsage)
     mesh.name='Arboretum • border '+id+' / '+['detail','mid','macro'][level]
     mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
     mesh.count=0;mesh.visible=false;scene.add(mesh)
     return mesh
   })
 }
 const last=new T.Vector3(1e9,1e9,1e9)
 return (camera,low)=>{
   const cp=camera.position
   if(cp.distanceToSquared(last)<2)return
   last.copy(cp)
   const near2=(low?9:19)**2,far2=(low?40:84)**2,limit=(low?75:135)**2
   const flat=cp.y>60
   for(const b of batches.values()){
     const counts=[0,0,0]
     for(const plant of b.plants){
       const d=(cp.x-plant.x)**2+(cp.z-plant.z)**2
       if(flat||d>(b.hedge?far2:limit))continue
       const level=b.kind>=0&&!low&&d<13?2:d<near2*(b.short?.6:1)?0:1,mesh=b.objects[level],i=counts[level]++
       mesh.setMatrixAt(i,plant.matrix)
       mesh.setColorAt(i,plant.shade)
     }
     for(let l=0;l<b.objects.length;l++){
       const o=b.objects[l]
       o.count=counts[l];o.visible=!!o.count
       if(o.visible){
         for(const attr of [o.instanceMatrix,o.instanceColor]){
           attr.clearUpdateRanges();attr.addUpdateRange(0,o.count*attr.itemSize);attr.needsUpdate=true
         }
         o.boundingSphere=null
       }
     }
   }
   for(const m of originals){
     const g=m.geometry,a=g.index.array,{source,ranges}=m.userData.runtimeBeds
     let n=0
     if(flat){if(g.drawRange.count===source.length)continue;a.set(source);n=a.length}
     else for(const [x,z,i,size] of ranges){
       if((x-cp.x)**2+(z-cp.z)**2<far2)continue
       a.set(source.subarray(i,i+size),n);n+=size
     }
     g.index.needsUpdate=true
     g.setDrawRange(0,n)
   }
 }
}
