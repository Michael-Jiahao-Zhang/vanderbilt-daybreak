import {grassExcludes} from './grassExcludes.js'
import sonyWalk from './sonyWalk.json' with {type:'json'}
import classicWalk from './classicWalk.json' with {type:'json'}

// All dimensions in metres. Turf is planted on the same triangles as the GLB,
// including its sloped raised beds. Do not plant on the sports pitches.
export function meadow(T,scene,terrainTexture,ground,localLight,canvasFactory=null){
  const image=terrainTexture?.image
  if(!image)return {update(){}}
  const {sin,cos,PI,floor,imul,max,min,abs,sqrt}=Math, tau=2*PI
  let seed=234
  const rand=()=>((seed=imul(seed,1664525)+1013904223>>>0)/4294967296)
  function hash(i,j,salt){
    let n=imul(i,1597334677)^imul(j,3812015801)^salt
    n=imul(n^(n>>>16),0x7feb352d)
    return imul(n^(n>>>15),0x846ca68b)>>>0
  }
  function shape(draw){
    const p=[],n=[],rgb=[],indices=[],uv=[],anchors=[]
    function point(x,y,z,r,g,b,dx=0,dz=0,edge=0,length=0,rx=0,rz=0){
      p.push(x,y,z)
      uv.push(edge,length);anchors.push(rx,rz)
      const k=1/sqrt(1+dx*dx+dz*dz)
      n.push(dx*k,k,dz*k);rgb.push(r,g,b)
      return p.length/3-1
    }
    draw(point,(...idx)=>indices.push(...idx))
    const geo=new T.BufferGeometry()
    for(const [k,a] of [['position',p],['normal',n],['color',rgb]])geo.setAttribute(k,new T.Float32BufferAttribute(a,3))
    geo.setAttribute('blade',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('anchor',new T.Float32BufferAttribute(anchors,2))
    geo.setIndex(indices)
    return geo
  }
  // Arching ribbons along a tapered quadratic spine. Slight twist on the
  // lit edge, muted straw on a few tips and root occlusion within the thatch.
  function tuft(count,radius,level){
    return shape((P,F)=>{
      const strawIndex=floor(rand()*count)
      for(let k=0;k<count;k++){
        const a=k*2.39996, r=radius*sqrt((k+rand())/count)
        const x=r*sin(a),z=r*cos(a),theta=a+(rand()-.5)*4.6
        const dx=sin(theta),dz=cos(theta)
        const width=(.00115+.00212*((k*7+rand())%count)/count)*(1+level*.55)
        const height=(.042+.075*((k*5+rand())%count)/count)*(level===0?.94:1)
        const lean=height*(.22+rand()*.94),twist=(rand()-.5)*1.62
        const dry=k===strawIndex,light=.84+.30*rand()
        const helix=(rand()-.5)*.023, droop=rand()*.72
        function section(t,side,lum){
          const edge=side*width*(canvasFactory?(1-t*t*.61-t*.39):(1-t)*(.72+.32*t)*(level===0?1:.91)),b=theta+t*twist
          const u=lean*t*(.10+t*.90),h=height*(t+t*(1.-t)*(.39+droop)-droop*t**4*.36)-.008
          const sway=helix*sin(t*3.6)
          const d=lum*light
          return P(x+dx*u+cos(b)*edge+dz*sway,h,z+dz*u-sin(b)*edge-dx*sway,
            d*(dry?1.43:.86+.21*t),d*(dry?.97:1.06),d*(dry?.95:1.-.13*t),
            dx*(t-.51)+side*.19*dz,dz*(t-.51)-side*.19*dx,side,t,x,z)
        }
        const i=section(0,-1,level===0?.22:.43+level*.056)
        section(0,1,level===0?.30:.54+level*.049)
        if(level===0) {
          // Put one extra cross section into the longest, most curved blades.
          const bends=height>.084&&droop>.20
          const span=(last,t,low,high)=>{
            const next=section(t,-1,low);section(t,1,high)
            F(last,last+1,next,next,last+1,next+1)
            return next
          }
          let n=span(i,bends?.26:.39,.53,.67)
          if(bends)n=span(n,.56,.80,.92)
          n=span(n,bends?.82:.754,.96,1.10)
          F(n,n+1,section(1,0,1.24))
        }else if(!canvasFactory&&level===1){
          section(.47,-1,.59);section(.47,1,.75)
          section(.78,-1,.84);section(.78,1,1.02);section(1,0,1.13)
          F(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4,i+4,i+3,i+5,i+4,i+5,i+6)
        }else if(!canvasFactory&&level===2&&k%2===0 || level===1&&k%4===0) {
          section(.56,-1,.70);section(.56,1,.85);section(1,0,1.32)
          F(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4)
        }else{
          section(1,0,1.31)
          F(i,i+1,i+2)
        }
      }
    })
  }
  // Stem and cupped, pale-veined trifoliate rosettes grow in small colonies.
  const clover=Array.from({length:6},(_,variant)=>shape((P,F)=>{
    for(let c=0;c<2+variant%3;c++){
      const a=rand()*tau,r=.11*rand(),x=r*sin(a),z=r*cos(a),h=.054+.039*rand()
      const j=P(x-.011,-.003,z,.39,.43,.29)
      P(x-.008,-.002,z,.54,.61,.43);P(x,h,z,.68,.73,.51)
      F(j,j+1,j+2)
      for(let m=0;m<3;m++){
        const a=tau*m/3+2.23*c+.27*rand(),dx=cos(a),dz=sin(a)
        const size=.64+rand()*.49,breadth=.68+rand()*.61
        const tilt=-.34+rand()*.57,roll=-.24+rand()*.48,tone=.74+rand()*.34
        function leaf(u,v,y,l){
          v*=breadth;l*=tone
          return P(x+size*(dx*u+dz*v),h+size*(y+tilt*u+roll*v),z+size*(dz*u-dx*v),
            .81*l,1.02*l,1.01*l,-dx*(.32+tilt)+dz*(v*21+roll),-dz*(.32+tilt)-dx*(v*21+roll))
        }
        if(!canvasFactory){
          // Two curved lobes meeting in a shallow apical cleft. A narrow
          // crease follows the midrib from the stem to that cleft.
          const bladeWidth=.0124*breadth
          const curl=.0034+.0017*sin(a*3.7+size*1.7)
          function arc(t,side,w){
            const f=Math.abs(side)
            const u=t*(.029+.007*sin(f*2.24)),v=side*w*bladeWidth
            const y=tilt*u+roll*v+.007*sin(t*2.52)+curl*f*t-.0023*t**3
            const light=(.55+.36*t+.105*f)*tone*(.94+.087*sin(a*7.8))
            return P(x+size*(dx*u+dz*v),h+size*y,z+size*(dz*u-dx*v),
              .57*light,1.02*light,1.34*light,
              -dx*(tilt+.54-t*.87)+dz*(roll+side*.46),-dz*(tilt+.54-t*.87)-dx*(roll+side*.46),side,t)
          }
          let last
          for(const [t,w] of [[0,.04],[.19,.42],[.37,.74],[.6,.98],[.78,.91],[.924,.66],[1,.37]]){
            const row=arc(t,-1,w)
            for(const side of [-.48,0,.48,1])arc(t,side,w)
            if(last!==undefined)for(let v=0;v<4;v++)F(last+v,last+v+1,row+v,row+v,row+v+1,last+v+1)
            last=row
          }
          continue
        }
        const i=leaf(.001,0,0,.54)
        leaf(.014,0,.002,1.35);leaf(.022,0,.004,.97)
        leaf(.031,0,.006,.82)
        for(const side of [-1,1]){
          const b=leaf(.012,side*.011,.006,.90)
          leaf(.018,side*.012,.007,1.21)
          leaf(.027,side*.011,.009,.93)
          leaf(.033,side*.005,.009,.88)
          F(i,i+1,b,b,i+1,b+1,b+1,i+1,i+2,b+1,i+2,b+2,b+2,i+2,i+3,b+2,i+3,b+3)
        }
      }
    }
  }))
  const seedhead=shape((P,F)=>{
    // Thin wiry stalks, each carrying paired grains on alternate sides.
    for(let j=0;j<3;j++){
      const a=tau*rand(),x=.063*sin(a),z=.063*cos(a)
      const height=.09+rand()*.11,dx=(rand()-.5)*.126,dz=(rand()-.5)*.126
      const u=cos(a),v=sin(a)
      function point(t,off,y,r,g,b){
        return P(x+t*t*dx+off*u,height*t+y,z+t*t*dz+off*v,r,g,b,dx*t,dz*t)
      }
      for(let i=0;i<=3;i++){
        const t=i/3,w=.0012-.0006*t
        const m=point(t,-w,0,.46+t*.94,.56+t*.46,.52+t*.27)
        point(t,w,0,.74+t*.86,.71+t*.42,.55+t*.42)
        if(i)F(m-2,m,m+1,m-2,m+1,m-1)
      }
      for(let k=0;k<8;k++){
        const t=.72+.034*k,l=k%2===0?1:-1
        const m=point(t,0,0,.91,.87,.53)
        point(t+.026,l*.0045,0,1.59,1.08,.81)
        point(t+.092,l*.0056,0,1.86,1.31,1.01)
        point(t+.024,l*.0007,0,1.15,.92,.71)
        F(m,m+1,m+2,m,m+2,m+3)
      }
    }
  })
  const litter=Array.from({length:6},(_,variant)=>shape((P,F)=>{
    // Dead leaves catch on top of the sward. The midrib, lateral veins and
    // rolled margins share a profile, so the veins follow the curled blade.
    const outline=[
      [[-.030,.002],[-.028,.034],[-.012,.023],[.002,.051],[.011,.032],[.032,.039],[.021,.012],[.064,0]],
      [[-.035,.002],[-.023,.015],[-.011,.024],[.007,.027],[.025,.023],[.042,.015],[.054,.007],[.065,0]],
      [[-.038,.002],[-.026,.02],[-.016,.013],[-.006,.028],[.008,.018],[.018,.033],[.028,.018],[.037,.024],[.056,0]]
    ][variant%3]
    const bend=(rand()-.5)*.22,twist=(rand()-.5)*.33,curl=.16+rand()*.18
    function node(x,z,light,raised=0){
      const slope=twist*x*9
      return P(x,.041+abs(x)*curl+z*(bend+slope)+z*z*2+raised,z,
        light,light*.92,light*.79,-x*12,-bend-slope-4*z)
    }
    let prev,base
    for(let j=0;j<outline.length;j++){
      const [z,w]=outline[j],c=node(0,z,.60+.18*rand())
      if(!j)base=c
      for(const side of [-1,1])node(side*w*(.90+.19*rand()),z+.003*rand(),.76+.39*rand())
      for(const side of [-1,1]){
        const margin=c+(side===-1?1:2)
        if(j){
          const a=prev+(side===-1?1:2)
          F(prev,a,c)
          if(w)F(c,a,margin)
          if(w>.011&&j%2===1){
            const v=node(0,outline[j-1][0],1.02,.00045)
            node(0,outline[j-1][0]+.0016,1.25,.00043)
            node(side*w*.92,z,1.15,.00056)
            F(v,v+1,v+2)
          }
        }
      }
      prev=c
    }
    const stem=node(-.0014,-.068,.49)
    node(.0012,-.068,.81);F(stem,stem+1,base+1,base+1,stem+1,base+2)
    for(let j=0;j<outline.length;j++){
      const [z]=outline[j],w=.001*(1.-.95*j/outline.length)
      const v=node(-w,z,1.30,.00059)
      node(w,z,1.13,.00059)
      if(j)F(v-2,v-1,v,v,v-1,v+1)
    }
  }))
  const mulch=[0xc68926,0x9a5526,0xcc8834,0x926332,0x834523,0xb49239,0xb75b29,0xc6a650].map(x=>new T.Color(x))
  // Local turf sampling tile. The low-resolution campus map supplies colour
  // and lawn extent. Actual pavement triangles refine its edge at 7.8 cm.
  const side=1280,scale=side/100
  const canvas=canvasFactory?canvasFactory():document.createElement('canvas');canvas.width=canvas.height=side
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const heights=new Float32Array(21*21),surface=new Int16Array(side*side)
  const covers=[],plates=[]
  const roots=canvasFactory?null:new Uint8Array(side*side)
  scene.traverse(o=>{
    const g=o.geometry,m=o.material?.name
    if(!o.isMesh||!g?.index||!['paver','asphalt','plaza','grass','stone','limestone','concrete','brick'].includes(m))return
    if(!g.boundingBox)g.computeBoundingBox()
    // The compiled campus meshes have their transforms baked into POSITION.
    const parent=o.parent?.name||''
    const lawn=m==='grass'&&!/stadium|hawkins/i.test(o.name+' '+parent)
    covers.push({g,lawn,path:m==='paver'||m==='plaza'||m==='limestone'})
  })
  let pixels,x0,z0
  function project(g,lawn,path){
    const {position,color}=g.attributes, p=position.array,ix=g.index.array
    const box=g.boundingBox
    if(box.min.x>x0+100||box.min.z>z0+100||box.max.x<x0||box.max.z<z0)return
    for(let j=0;j<ix.length;j+=3){
      const i=3*ix[j],b=3*ix[j+1],c=3*ix[j+2]
      const x=p[i],z=p[i+2],bx=p[b],bz=p[b+2],cx=p[c],cz=p[c+2]
      if(min(x,bx,cx)>x0+100||max(x,bx,cx)<x0||min(z,bz,cz)>z0+100||max(z,bz,cz)<z0)continue
      const u=bx-x,v=bz-z,s=cx-x,t=cz-z,D=u*t-s*v
      if(abs(D)<.0005)continue
      const y=p[i+1],dy=p[b+1]-y,ey=p[c+1]-y
      if(!lawn&&(min(y,p[b+1],p[c+1])>ground(x,z)+.44||max(y,p[b+1],p[c+1])<ground(x,z)-.26))continue
      // Ignore the undersides of solid raised beds, retaining both windings
      // on the sloping soil strips alongside the Sony entrance.
      if(lawn&&D>0&&abs(dy)+abs(ey)<.0001)continue
      const dx=(dy*t-ey*v)/D,dz=(u*ey-s*dy)/D
      if(lawn&&abs(dx)+abs(dz)>1.35)continue
      let tag=-1
      if(lawn)tag=plates.push({x,y,z,dx,dz,r:color.getX(ix[j]),g:color.getY(ix[j]),b:color.getZ(ix[j])})
      else if(path&&D<0&&abs(dx)+abs(dz)<.28&&plates.length<32000)tag=-1-plates.push({x,y,z,dx,dz})
      const left=max(0,floor((min(x,bx,cx)-x0)*scale)),right=min(side-1,floor((max(x,bx,cx)-x0)*scale))
      const top=max(0,floor((min(z,bz,cz)-z0)*scale)),bottom=min(side-1,floor((max(z,bz,cz)-z0)*scale))
      for(let row=top;row<=bottom;row++){
        const V=z0+(row+.5)/scale-z
        for(let col=left;col<=right;col++){
          const U=x0+(col+.5)/scale-x
          const v1=(U*t-V*s)/D,v2=(V*u-U*v)/D
          if(v1<0||v2<0||v1+v2>1)continue
          const q=row*side+col
          if(lawn||surface[q]===0)surface[q]=tag
        }
      }
    }
  }
  function mask(x,z){
    if(pixels&&x>x0+40&&z>z0+40&&x<x0+60&&z<z0+60)return
    x0=floor(x/5)*5-50;z0=floor(z/5)*5-50
    ctx.clearRect(0,0,side,side)
    ctx.drawImage(image,image.width*(x0+1360)/2560,image.height*(z0+960)/2240,
      image.width*100/2560,image.height*100/2240,0,0,side,side)
    ctx.fillStyle='#77736c'
    for(const poly of grassExcludes){
      ctx.beginPath()
      for(const [a,b] of poly)ctx.lineTo((a-x0)*scale,(b-z0)*scale)
      ctx.closePath();ctx.fill()
    }
    pixels=ctx.getImageData(0,0,side,side).data
    surface.fill(0);plates.length=0
    for(const {g,lawn,path} of covers)project(g,lawn,path)
    scene.userData.streetCover?.(project)
    if(roots){
      roots.fill(0)
      for(const [tx,,tz,,radius] of scene.userData.arboretumRoots||[]){
        const X=(tx-x0)*scale,Z=(tz-z0)*scale,R=min(2.65,.62+radius*.32)*scale
        if(X< -R||X>side+R||Z< -R||Z>side+R)continue
        for(let yr=max(0,floor(Z-R));yr<min(side,Z+R);yr++)for(let xr=max(0,floor(X-R));xr<min(side,X+R);xr++){
          const d=sqrt((xr-X)**2+(yr-Z)**2)/R
          if(d<1)roots[yr*side+xr]=max(roots[yr*side+xr],255*(1.-d*d*(3.-2.*d)))
        }
      }
    }
    // Keep bent blades clear of nosings, including where the planted bank
    // is higher than the base terrain and touches a curved stone landing.
    for(const [a,b,c,d,w] of [...sonyWalk,...classicWalk]){
      const radius=w*.5+.127
      if(max(a,c)+radius<x0||max(b,d)+radius<z0||min(a,c)-radius>x0+100||min(b,d)-radius>z0+100)continue
      const len=Math.hypot(c-a,d-b),ux=(c-a)/len,uz=(d-b)/len
      const left=max(0,floor((min(a,c)-radius-x0)*scale)),right=min(side-1,floor((max(a,c)+radius-x0)*scale))
      const top=max(0,floor((min(b,d)-radius-z0)*scale)),bottom=min(side-1,floor((max(b,d)+radius-z0)*scale))
      for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
        const u=x0+(col+.5)/scale-a,v=z0+(row+.5)/scale-b,along=ux*u+uz*v
        if(along>-.14&&along<len+.14&&abs(ux*v-uz*u)<radius)surface[row*side+col]=-1
      }
    }
    for(let j=0;j<21;j++)for(let i=0;i<21;i++)heights[i+j*21]=ground(x0+i*5,z0+j*5)
  }
  // A compact instance stream replaces per-blade matrices. It carries the
  // local terrain gradient, so every blade in a tuft roots at the right height.
  const linear=Array.from({length:256},(_,v)=>new T.Color().setRGB(v/255,v/255,v/255,T.SRGBColorSpace).r)
  function green(q){
    const i=4*q,r=pixels[i],g=pixels[i+1],b=pixels[i+2]
    return g-r>=8&&g-b>=28&&r-b>=12&&g>=55
  }
  function verge(q){
    for(const d of [4,8,-4,-8,4*side,8*side,-4*side,-8*side]){
      if(surface[q+d]>0||surface[q+d]===0&&green(q+d))return true
    }
    return false
  }
  // Identical, world-locked interpolation in surfaces.js keeps the dry
  // patches on the soil and blades aligned throughout every distance band.
  const tones=Float32Array.from({length:512},(_,v)=>((v*(v+173))&511)/512)
  function field(x,z){
    const i=floor(x),j=floor(z),k=i*145+j*201
    let u=x-i,v=z-j
    u=u*u*(3-2*u);v=v*v*(3-2*v)
    return (tones[k&511]*(1-u)+tones[(k+145)&511]*u)*(1-v)
          +(tones[(k+201)&511]*(1-u)+tones[(k+346)&511]*u)*v
  }
  function fill(mesh,X,Z,size,num,kind){
    const a=mesh.geometry.getAttribute('root').data,arr=a.array
    const cell=size/num
    let n=0,lo=Infinity,hi=-Infinity
    for(let j=0;j<num;j++)for(let i=0;i<num;i++){
      seed=hash(X*num+i,Z*num+j,(kind+1)*14834113)
      const x=X*size+(i+.035+rand()*.93)*cell,z=Z*size+(j+.035+rand()*.93)*cell
      const q=floor((x-x0)*scale)+side*floor((z-z0)*scale),tag=surface[q]
      if(tag===-1||tag===undefined||tag<0&&(kind!==4||!verge(q)))continue
      let y,dx,dz,r,g,b
      if(tag<0){
        const face=plates[-tag-2]
        dx=face.dx;dz=face.dz;y=face.y+(x-face.x)*dx+(z-face.z)*dz
        r=g=b=1
      }else{
        const red=pixels[4*q],green=pixels[4*q+1],blue=pixels[4*q+2]
        const isGreen=green-red>=8&&green-blue>=28&&red-blue>=12&&green>=55
        if(!isGreen&&!tag)continue
        const u=(x-x0)/5,v=(z-z0)/5,k=floor(u)+21*floor(v),du=u%1,dv=v%1
        if(du+dv<1){
          y=heights[k];dx=heights[k+1]-y;dz=heights[k+21]-y
          y+=du*dx+dv*dz
        }else{
          y=heights[k+22];dx=y-heights[k+21];dz=y-heights[k+1]
          y+=(du-1)*dx+(dv-1)*dz
        }
        dx*=.2;dz*=.2
        r=linear[red];g=linear[green];b=linear[blue]
        if(tag>0){
          const face=plates[tag-1]
          const top=face.y+(x-face.x)*face.dx+(z-face.z)*face.dz
          // Sony's curved outer planting bank intersects the hillside. Plant
          // on whichever surface actually wins the depth test at this root.
          if(top>=y){y=top;dx=face.dx;dz=face.dz}
          if(!isGreen){r=face.r;g=face.g;b=face.b}
        }
      }
      const rootShade=roots&&tag>=0?roots[q]/255:0
      if(rootShade>0&&kind!==4&&(hash(i,j,seed)&65535)<rootShade**1.6*61320)continue
      const edge=tag>=0&&(surface[q+1]<0||surface[q-1]<0||surface[q-side]<0||surface[q+side]<0)
      const drift=field(x*.216-z*.113,x*.113+z*.216)
      const patch=field(x*.86+z*.51,z*.86-x*.51)
      const vigor=(patch-.5)*1.38+(drift-.5)*.62
      const parched=max(0,min(1,(.54*drift+.46*patch-.55)*3.7))
      const angle=rand()*tau
      let width=.79+.46*rand(),h=(.70+.56*rand())*(1-vigor*.21)
      const variation=(.81+rand()*.36)*(1+.13*vigor),straw=rand()<.018+.085*parched
      r*=variation*(straw?1.29:.63+.166*parched)
      g*=variation*(straw?.82:.77+.026*parched)
      b*=variation*(straw?.84:.73-.078*parched)
      if(!canvasFactory && (kind<=2||kind>=6)){
        const cluster=field(x*3.21+z*.56,z*3.21-x*.56)-.5
        const leaf=field(x*16.27,z*16.27)-.5
        const moisture=field(x*1.19-z*.74,z*1.19+x*.74)
        h*=(.72+moisture*.37+cluster*.41+leaf*.23)*(1.-.61*rootShade)
        r*=.97-.26*moisture;g*=.96+.12*moisture;b*=1.02+.37*moisture
        const rootTint=1.-.49*rootShade
        r*=rootTint;g*=rootTint;b*=rootTint
        const brightness=.944+cluster*.32+.16*leaf
        r*=brightness*(.865+.28*parched+.19*leaf)
        g*=brightness*(1.-.077*parched)
        b*=brightness*(1.11-.09*parched-.24*leaf)
        // Short, overlapping basal growth closes the negative spaces
        // between mature stems. Keep a few decumbent straw-coloured tips.
        if(kind===7){
          h*=.40+.39*rand()
          width*=.78+.32*rand()
          const old=rand()<.13+.18*parched
          r*=old?1.31:.82
          g*=old?.72:.89
          b*=old?.68:.92
        }
      }
      if(kind===3){
        // Small colonies in damper patches. Separate wind-borne leaves
        // from the growth pattern, with a few more caught at the kerb.
        const colony=field(1.65*x+210,1.65*z+91)-vigor*.25
        if(edge||rand()>.03+max(0,colony-.55)*1.39)continue
        h*=.85+.23*rand()
      }else if(kind===4){
        const fall=field(x*.41+65,z*.41-37)
        if(rand()>(tag<0?.29+.53*fall:.09+.56*fall*fall+(edge?.13:0)+.48*rootShade))continue
        const leaf=mulch[floor(rand()*mulch.length)]
        r=leaf.r;g=leaf.g;b=leaf.b;h=.74+rand()*.61;width=.47+rand()*.81
        if(tag<0){h=.081+rand()*.092;width*=.78}
      }else if(kind===5){
        if(edge||rand()>.027+max(0,patch-.69)*1.18)continue
        width=.53+.58*rand();h=.64+.58*rand()
      }
      if(edge){width*=.53+.35*rand();h*=.69+.57*rand()}
      const o=n++*11
      arr[o]=x;arr[o+1]=y;arr[o+2]=z;arr[o+3]=h
      arr[o+4]=cos(angle)*width;arr[o+5]=sin(angle)*width;arr[o+6]=dx;arr[o+7]=dz
      arr[o+8]=r;arr[o+9]=g;arr[o+10]=b
      lo=min(lo,y);hi=max(hi,y)
    }
    mesh.geometry.instanceCount=n;mesh.visible=n>0
    if(n===0)return
    mesh.userData.lo=lo;mesh.userData.hi=hi
    a.clearUpdateRanges();a.addUpdateRange(0,n*11);a.needsUpdate=true
    const bounds=mesh.geometry.boundingSphere
    bounds.center.set((X+.5)*size,(lo+hi)*.5,(Z+.5)*size)
    bounds.radius=sqrt(.5*size*size+.25*(hi-lo)**2)+.4
  }
  function layer(geo,name,size,res,kind,start){
    const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
    material.name='Lawn · '+name
    const range=new T.Vector4()
    const isBlade=kind<=2||kind>=6
    material.customProgramCacheKey=()=>isBlade?'grass-ribbon':kind===3?'clover-leaf':'grass-companion' 
    material.onBeforeCompile=s=>{
      s.uniforms.meadowFade={value:range}
      s.vertexShader='attribute vec4 root;attribute vec4 lean;attribute vec3 grassTint;attribute vec2 blade;attribute vec2 anchor;varying vec2 lamina;uniform vec4 meadowFade;\n'+s.vertexShader
      s.fragmentShader='varying vec2 lamina;\n'+s.fragmentShader
      // A subpixel blade often covers a single MSAA sample at the very edge
      // of a pixel. Interpolating its root-to-tip gradient at pixel centre
      // extrapolates past the triangle and produces hot white or black dots.
      for(const stage of ['vertex','fragment']){
        const key=stage+'Shader'
        for(const channel of ['color','normal','fog']){
          const chunk=channel+'_pars_'+stage
          s[key]=s[key].replace('#include <'+chunk+'>',T.ShaderChunk[chunk].replaceAll('varying ','centroid varying '))
        }
        s[key]=s[key].replace('varying vec2 lamina;','centroid varying vec2 lamina;')
      }
      s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        mat2 yaw=mat2(lean.x,lean.y,-lean.y,lean.x);
        objectNormal.xz=yaw*objectNormal.xz-lean.zw*objectNormal.y;
        vColor.rgb*=grassTint;`)
      s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 fromEye=root.xyz-cameraPosition;
        float rangeSq=dot(fromEye,fromEye);
        float scatter=fract(lean.x*7.17+lean.y*13.35);
        float fade=(1.-smoothstep(meadowFade.x*(.64+scatter*.59),meadowFade.y*(.69+.31*scatter),rangeSq))
                  *smoothstep(meadowFade.z,meadowFade.w*(.66+.67*scatter),rangeSq);
        lamina=blade;
        vec2 sweep=vec2(.17*lean.y+.14*lean.x,.20*lean.x-.11*lean.y);
        // Fade individual blades around their own base. Scaling whole
        // tufts around the instance origin made them slide over the soil.
        float f=sqrt(fade);
        vec2 offset=yaw*mix(anchor,position.xz,f)+sweep*(position.y*root.w*blade.y*f);
        ${isBlade?`
        // Per-leaf bend and root shade. The anchor is identical on both
        // sides of the blade, so it remains stationary on sloped turf.
        float variety=fract(dot(anchor,vec2(145.32,-217.9))+scatter);
        float arc=blade.y*(1.-blade.y);
        vec2 bend=yaw*vec2(variety-.5,fract(variety*4.37)-.5);
        offset+=bend*(arc*.078*root.w*f);
        vColor.rgb*=mix(vec3(.45,.48,.53),vec3(.98,1.,1.),smoothstep(.0,.79,blade.y));
        vColor.rgb*=mix(vec3(.91,1.,1.14),vec3(1.12,.99,.93),variety);
        `:''}
        transformed.xz=root.xz+offset;
        transformed.y=root.y+position.y*root.w*fade+dot(offset,lean.zw);`)
      localLight?.shelter(s)
      // Both leaf faces transmit some direct sunlight. Broad upper normals
      // remove the black edge-on ribbons of a one-sided diffuse model.
      s.fragmentShader=s.fragmentShader
        .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;',''))
        .replace('#include <lights_lambert_pars_fragment>',T.ShaderChunk.lights_lambert_pars_fragment.replace(
          'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',`
          float nl=dot(geometryNormal,directLight.direction);
          float backlit=pow(max(0.0,-dot(geometryViewDir,directLight.direction)),4.0);
          float dotNL=clamp(nl*.78+.097+.14*max(-nl,0.0)+.14*backlit,0.,1.);`))
        .replace('#include <opaque_fragment>',`
          outgoingLight+=diffuseColor.rgb*vec3(.084,.102,.121);
          // The central vein is only resolved within a few metres.
          float rib=(1.-smoothstep(.036,.14,abs(lamina.x)))*(1.-smoothstep(.13,.48,fwidth(lamina.x)));
          float closeup=(1.-smoothstep(.6,3.0,length(vViewPosition)))*smoothstep(.05,.25,lamina.y);
          outgoingLight*=1.+closeup*(.19*rib-.055*abs(lamina.x));
          ${kind===3?`
          float midClover=1.-smoothstep(.02,.056+fwidth(lamina.x)*.5,abs(lamina.x));
          float lobes=abs(lamina.x);
          float secondary=abs(fract((lamina.y-.27*lobes)*5.)-.5);
          float veins=(1.-smoothstep(.01,.041+fwidth(lamina.y),secondary))*(1.-lobes);
          float crescent=1.-smoothstep(.022,.076,abs(lamina.y-.68+.175*lobes));
          outgoingLight+=vec3(.114,.146,.054)*closeup*(.61*midClover+.31*veins+.44*crescent)*(1.-.54*lamina.y);
          `:''}
          #include <opaque_fragment>`)
    }
    const pool=[]
    function tile(num,index){
      const g=new T.InstancedBufferGeometry()
      // A tile retains its geometry when reused seven grid cells away. The
      // mesh variations are immutable, requiring no VAO changes while walking.
      const form=Array.isArray(geo)?geo[(index%7+floor(index/7)*5)%geo.length]:geo
      g.setIndex(form.index)
      for(const [key,attr] of Object.entries(form.attributes))g.setAttribute(key,attr)
      const stream=new T.InstancedInterleavedBuffer(new Float32Array(num*num*11),11)
      stream.setUsage(T.DynamicDrawUsage)
      g.setAttribute('root',new T.InterleavedBufferAttribute(stream,4,0))
      g.setAttribute('lean',new T.InterleavedBufferAttribute(stream,4,4))
      g.setAttribute('grassTint',new T.InterleavedBufferAttribute(stream,3,8))
      g.boundingSphere=new T.Sphere()
      const m=new T.Mesh(g,material)
      m.name=material.name;m.receiveShadow=true;m.castShadow=false;m.visible=false
      scene.add(m);return m
    }
    let ox=Infinity,oz=Infinity,quality=null
    function hide(){for(const m of pool)if(m)m.visible=false;ox=Infinity}
    function update(x,y,z,low){
      const d=low?size*.71:size,num=low?Math.ceil(res*(kind<=2?.57:.45)):res
      const px=floor(x/d),pz=floor(z/d)
      if(px===ox&&pz===oz&&low===quality){clip(x,y,z,d);return}
      const reset=low!==quality||ox===Infinity
      ox=px;oz=pz;quality=low
      const distance=low?.71:1
      const inner=kind===1?[1.18,2.55]:kind===2?[2.65,5.86]:kind===6?[8.1,15.1]:null
      range.set((d*start)**2,(2.98*d)**2,inner?(inner[0]*distance)**2:-1,inner?(inner[1]*distance)**2:0)
      // A rolling pool of cells retains the uploaded GPU buffers when walking.
      // At a boundary only one new row needs to be reseeded.
      for(let iz=pz-3;iz<=pz+3;iz++)for(let ix=px-3;ix<=px+3;ix++){
        const index=((ix%7+7)%7)+7*((iz%7+7)%7)
        const m=pool[index]??=tile(res,index)
        if(!reset&&m.userData.x===ix&&m.userData.z===iz)continue
        m.userData.x=ix;m.userData.z=iz
        fill(m,ix,iz,d,num,kind)
      }
      clip(x,y,z,d)
    }
    // Do not submit entire corner cells that are beyond the fade radius.
    function clip(x,y,z,d){
      for(const m of pool){
        if(!m.geometry.instanceCount)continue
        const {x:i,z:j,lo,hi}=m.userData
        const ax=max(0,abs(x-(i+.5)*d)-.5*d),az=max(0,abs(z-(j+.5)*d)-.5*d)
        const ay=max(0,lo-y,y-hi)
        const bx=abs(x-(i+.5)*d)+.5*d,bz=abs(z-(j+.5)*d)+.5*d,by=max(abs(lo-y),abs(hi-y))
        m.visible=ax*ax+ay*ay+az*az<range.y&&bx*bx+by*by+bz*bz>range.z
      }
    }
    return {hide,update}
  }
  const grassForms=(count,radius,level)=>Array.from({length:6},()=>tuft(count,radius,level))
  const layers=[
    layer(grassForms(22,.069,0),'Bent fescue',1.39,19,0,1.74),
    layer(grassForms(17,.088,1),'Mown grass',3.26,30,1,1.70),
    layer(grassForms(12,.146,2),'Outer sward',6.94,33,2,1.65),
    layer(clover,'Clover',3.52,12,3,1.82),
    layer(litter,'Autumn leaves',5.52,9,4,2.12),
    layer(seedhead,'Fescue seedheads',2.85,11,5,1.61),
    layer(grassForms(8,.224,3),'Meadow fringe',9.74,32,6,1.86)
  ]
  // Only stream the understorey into the interactive renderer. Its tiny
  // tiles fade before the main sward; no extra geometry in Blender.
  if(!canvasFactory)layers.push(layer(grassForms(21,.052,1),'Basal tillers',.72,22,7,1.74))
  let active=false
  function update(camera,low=false){
    const {x,y,z}=camera.position
    if(y>ground(x,z)+23||x< -1360||x>1200||z< -960||z>1280){
      if(active){for(const l of layers)l.hide();active=false}
      return
    }
    mask(x,z)
    for(const l of layers)l.update(x,y,z,low)
    active=true
  }
  return {update}
}
