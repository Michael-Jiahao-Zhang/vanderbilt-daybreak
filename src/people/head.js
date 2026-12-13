// Head coordinates in millimetres. Neck pivot at y = 0; gaze along +Z.
// All shading is geometry and vertex colour, shared by Cycles and Three.
export function head(T, i, skin, hair, female, detail) {
  const {sin,cos,sqrt,abs,exp,pow,PI:p,max,min}=Math, tau=2*p
  const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t
  const tint=(a,k)=>a.map(x=>x*k), blend=(a,b,k)=>a.map((x,j)=>mix(x,b[j],k))
  const pigment=h=>new T.Color(h).toArray()
  const S=pigment(skin), H=pigment(hair), K=pigment(0x1b1216)
  const W=pigment(0xe7dfd2), pink=[S[0]*.93,S[1]*.54,S[2]*.57]
  const brim=[8,9,18].includes(i), curl=[4,5,11,16,17].includes(i)
  const short=[0,13,21].includes(i), bob=[1,5,10,16,23].includes(i)
  const pony=[2,9,12,19].includes(i), bun=[6,15,20].includes(i)
  const specs=[1,7,12,13,15,17,20,22].includes(i)
  const v=n=>.5+.5*sin(41*i+n*8.315)
  const width=(female?.965:1.006)*(.96+.079*v(1)), jaw=(female?.9:1)*(.905+.174*v(2))
  const chin=mix(-3,3.7,v(3)), eyeGap=mix(29.8,34.5,v(4))*width
  const eyeY=125+3*v(5), eyeStretch=(female?1:.93)*(.93+.13*v(8))
  const tip=mix(15,21.7,v(6))*(female?.89:1),noseWidth=mix(.91,1.21,v(7))
  const lipWidth=mix(21.3,27,v(9)), smile=mix(.5,5.9,v(10))
  const pos=[],col=[],idx=[]
  function vert(x,y,z,c) {
    pos.push(x*.001,y*.001,z*.001)
    col.push(c[0],c[1],c[2])
  }
  // Parametric patches have continuous normals across closed seams.
  function patch(n,m,point,wrap=false,reverse=false){
    const a=pos.length/3,r=n+(wrap?0:1)
    for(let j=0;j<=m;j++)for(let k=0;k<r;k++)point(k/n,j/m,k,j)
    for(let j=0;j<m;j++)for(let k=0;k<n;k++){
      let x=a+j*r+k,y=a+j*r+(k+1)%r
      if(reverse)idx.push(x,x+r,y,y,x+r,y+r)
      else idx.push(x,y,x+r,y,y+r,x+r)
    }
  }
  function oval(x,y,z,w,h,d,c,n=8,m=5,tilt=0) {
    patch(n,m,(u,b)=>{
      const a=tau*u,t=p*(b-.5)*.995,tY=h*sin(t)
      vert(x+cos(t)*sin(a)*w,y+tY,z+cos(t)*cos(a)*d+tY*tilt,c)
    },true)
  }
  function tube(points,r,c,n=5) {
    const P=points.map(a=>new T.Vector3(...a))
    let side
    const N=P.map((q,j)=>{
      let D=P[min(j+1,P.length-1)].clone().sub(P[max(0,j-1)]).normalize()
      side=side?side.addScaledVector(D,-side.dot(D)).normalize():new T.Vector3().crossVectors(abs(D.z)<.97?new T.Vector3(0,0,1):new T.Vector3(1,0,0),D).normalize()
      return [side.clone(),D.clone().cross(side)]
    })
    patch(n,P.length-1,(u,b,k,j)=>{
      let R=typeof r==='number'?r:r[j]
      const x=P[j].clone().addScaledVector(N[j][0],cos(tau*u)*R).addScaledVector(N[j][1],sin(tau*u)*R)
      vert(x.x,x.y,x.z,c)
    },true)
  }
  // Skull cross-sections: height, half-width, facial plane, occiput, centre.
  const rings=[
    [17,6,74,64,69],[19,15,81,52,65],[24,26,86,32,54],[30,36,88,12,41],
    [38,46,88,0,28],[46,54,88,-14,18],[55,60,90,-28,11],
    [67,64,91,-49,6],[80,67,91,-65,3],[93,70,92,-77,1],
    [108,73,94,-82,0],[123,74,93,-87,0],[136,74,95,-90,0],
    [148,74,97,-91,0],[158,75,96,-92,0],[173,76,95,-91,0],
    [187,76,92,-87,1],[198,74,87,-84,1],[210,69,77,-78,1],
    [222,60,65,-68,1],[232,48,51,-56,0],[239,34,37,-40,0],[243,20,22,-25,0],[245,1.2,1.2,-2,0]
  ]
  function section(y){
    let j=1;while(j<rings.length-1 && rings[j][0]<y)j++
    const a=rings[j-1],b=rings[j],t=clamp((y-a[0])/(b[0]-a[0]))
    let w=mix(a[1],b[1],t)*width*mix(jaw,1,clamp((y-33)/78))
    let z=mix(a[2],b[2],t)+chin*clamp((68-y)/35)
    return [w,z,mix(a[3],b[3],t),mix(a[4],b[4],t)]
  }
  function bell(x,y,w,h){const v=x*x/(w*w)+y*y/(h*h);return v>6?0:exp(-v)}
  function browY(x){return eyeY+15+3.3*v(11)+(3+3*v(12))*sin(p*clamp((x-eyeGap+21)/39))+(female?2:0)}
  function relief(x,y){
    x=abs(x)
    const nas=x/noseWidth, cheek=x-eyeGap
    return -6.3*bell(cheek,y-eyeY,19,11)
      +3.3*bell(cheek,y-browY(x),25,7)
      +4.9*bell(cheek-8,y-106,20,14)
      -1.5*bell(x-52,y-78,13,22)
      +5.1*bell(x,y-63,29,18)+2.3*bell(x,y-31,18,8)-1.4*bell(x,y-45,17,5)
      +11.5*bell(nas,y-106,8.4,31)
      +tip*bell(nas,y-88,10,y<88?6:11)
      +9.7*bell(nas-11,y-84,5.9,5)
      -1.7*bell(nas,y-72,3,6)
  }
  function face(x,y){
    let [w,z,back,center]=section(y)
    return center+(z-center)*pow(max(0,1-x*x/(w*w)),.38)+relief(x,y)
  }
  function complexion(x,y){
    x=abs(x)
    let dx=x-eyeGap
    let shade=1-.25*bell(dx,y-eyeY-3,25,10)-.12*bell(dx,y-eyeY+8,16,4)
      -.19*bell(x-14*noseWidth,y-84,5,6)-.26*bell(x,y-80,15,2.8)
      -.14*bell(x,y-47,19,4)-.18*clamp((27-y)/9)
      -.14*bell(x-61,y-147,12,40)-.09*clamp((y-166)/25)
    let blush=.27*bell(dx-9,y-99,20,14)+.13*bell(x,y-87,11,8)
    if(!female && [0,4,7,14,17,21].includes(i))shade*=1-.16*clamp((78-y)/26)*clamp((x+45-y*.6)/38)
    return tint(blend(S,pink,blush),shade)
  }
  const levels=detail?[17,19,22,25,30,35,40,45,48,51,54,57,60,63,66,69,73,76,78,80,82,84,86,88,91,95,100,105,110,114,118,121,124,127,130,133,136,139,143,147,151,156,163,172,185,198,210,222,232,239,243,245]
    :[17,26,45,64,83,104,127,149,175,202,225,240]
  const frontN=detail?40:10,backN=detail?14:4
  patch(frontN+backN,levels.length-1,(u,b,j,l)=>{
    const y=levels[l],[w,z,back,center]=section(y)
    const f=j/(frontN/2)-1
    const a=j<=frontN?Math.sign(f)*pow(abs(f),1.23)*p/2:p/2+(j-frontN)*p/backN
    const x=w*sin(a)
    vert(x,y,j<frontN?face(x,y):center+(center-back)*cos(a),j<frontN?complexion(x,y):tint(S,.78))
  },true)
  // Lid margins, sclera, limbus and lashes share one curved eye surface.
  for(let s of [-1,1]){
    const ex=eyeGap, half=13.6*eyeStretch, eye=blend(pigment(0xf6ede3),S,.15)
    const corner=t=>eyeY+(female?1.48:.83)*t
    const upper=t=>corner(t)+5.25*eyeStretch*(1-t*t)*(1-.13*t)
    const lower=t=>corner(t)-3.86*eyeStretch*(1-t*t)
    const ez=(t,y)=>face(ex+half*t,y)+(detail?1.25:2.4)+3.7*(1-t*t)-.04*(y-corner(t))**2
    const iris=tint([pigment(0x483229),pigment(0x59442c),pigment(0x415057),pigment(0x312521)][i%4],.85)
    const lid=tint(pink,.85),brow=tint(blend(H,K,.42),.83),lash=tint(blend(H,K,.87),.68)
    patch(detail?14:4,detail?3:1,(u,b)=>{
      const t=2*u-1,y=mix(lower(t),upper(t),b)
      vert(s*(ex+t*half),y,ez(t,y),tint(eye,.95-.31*t*t-.23*b))
    },false,s<0)
    patch(detail?12:3,detail?8:1,(u,b)=>{
      const a=u*2-1,x=5.72*a,t=x/half,g=sqrt(max(0,1-a*a))*5.76
      const y=mix(max(lower(t),eyeY+.55-g),min(upper(t),eyeY+.55+g),b)
      const d=(x*x+(y-eyeY-.55)**2)/32.7
      vert(s*(ex+x),y,ez(t,y)+.28,d>.73?tint(K,.54):d<=.25||!detail?tint(K,.31):iris)
    },false,s<0)
    if(detail){
      oval(s*ex-1.6,eyeY+2.05,ez(-s*1.6/half,eyeY+2.05)+.4,.82,.8,.53,W,5,3)
      patch(16,6,(u,b,j,k)=>{
        const t=u*2-1,o=1-t*t,x=ex+t*half,up=upper(t),lo=lower(t)
        const y=[lo-4.2*o,lo-1.1*o,lo,up,up+1.31*o+.19,up+4.3*o,up+7.3*o][k]
        const z=[face(x,y)-.6,ez(t,lo)+.33,ez(t,lo)+.31,ez(t,up)+.43,ez(t,up)+.75,face(x,y)+1.63,face(x,y)-.4][k]
        const c=[S,tint(S,.98),lid,lash,lash,tint(S,.73),tint(S,.97)][k]
        vert(s*x,y,z,c)
      },false,s<0)
      // Remove faces spanning across the eye between upper and lower rims.
      let begin=idx.length-4*16*6;idx.splice(begin,16*6)
      patch(10,1,(u,b)=>{
        const x=ex-14+u*29,t=(x-ex)/half,y=upper(t)+3.6+(b-.5)*.96*(.2+sin(p*u))
        vert(s*x,y,face(x,y)+1.9,tint(lid,.74))
      },false,s<0)
      patch(10,2,(u,b)=>{
        const a=tau*u,x=(8.3+3.9*cos(a)*b)*noseWidth,y=82.35+1.6*sin(a)*b+.16*(x-8)
        vert(s*x,y,face(x,y)+.87,b>.9?tint(pink,.59):blend(K,pink,.13))
      },true,s>0)
    }
    patch(detail?15:4,detail?3:1,(u,b)=>{
      const x=ex-20+43*u,y=browY(x)-3.9*u**4+(b-.5)*(female?4.8:6.8)*(.15+.83*sqrt(1-u)+.1*sin(6*u))*(.78+.4*v(15))
      vert(s*x,y,face(x,y)+(detail?1.1:3.8),tint(brow,.81+.29*b+.12*cos(57*u)))
    },false,s<0)
    const earX=72*width
    oval(s*earX,110,-.6,10,27,14,tint(blend(S,pink,.24),.91),detail?12:5,detail?9:4,-.15)
    if(detail){
      oval(s*(earX+7),111,1.1,4.3,18,9.4,tint(pink,.7),9,6,-.12)
      tube([[s*(earX+8),103,4],[s*(earX+11),111,6],[s*(earX+11),121,1],[s*(earX+8),125,-3]],2.1,tint(S,.89))
      if([3,6,9,10,11,13,16,18,21,23].includes(i)){
        oval(s*(earX+10),106,7,5.9,7,7,W)
        tube([[s*(earX+12),107,9],[s*(earX+14),101,12],[s*(earX+13),86,16]],[3.3,2.65,2.1],tint(W,.87))
      }else if(female)oval(s*(earX+6),90,8,3.2,3.2,3.2,pigment(0xe3b870))
    }
  }
  patch(detail?22:6,detail?6:2,(u,b,k,j)=>{
    let a=2*u-1,t=abs(a),x=a*lipWidth,h=1-t*t,y0=58+smile*t*t-.65*cos(3*p*t)*h
    const upper=4.9+1.31*exp(-((t-.26)**2)/.023),bottom=(female?6.4:5.8)
    let q=detail?j:j*3
    const y=y0+h*[-bottom,-bottom*.61,-.82,.21,1.1,upper*.7,upper][q]
    const z=face(x,y)+.94+h*[.37,2.69,2.91,2.53,2.4,1.89,.56][q]
    vert(x,y,z,tint(female?pink:blend(pink,S,.18),[.76,1.02,.71,.24,.41,.66,.77][q]))
  })
  const ink=pigment(0x292529),metal=pigment(0x987855)
  if(specs){
    const frame=[12,15,17].includes(i)?metal:ink
    const r=[12,15,17].includes(i)?1.36:2.05
    const eyeglass=(x,y)=>[x,y,109-.0048*x*x]
    const spow=(n,e)=>Math.sign(n)*pow(abs(n),e)
    for(let s of [-1,1]){
      const points=[],steps=detail?23:9
      for(let j=0;j<=steps;j++){
        const a=tau*j/steps,x=eyeGap+24*spow(cos(a),i%2?.74:.91)
        points.push(eyeglass(s*x,eyeY+16.9*spow(sin(a),i%2?.7:.91)))
      }
      if(detail){
        tube(points,r,frame,5)
        tube([eyeglass(s*(eyeGap+23.9),eyeY+4),[s*66,eyeY+5,86],[s*75,eyeY+6,51],[s*width*77,eyeY+7,-5],[s*width*76,eyeY-2,-23]],1.83,frame)
      }else patch(steps,1,(u,b,k)=>{
        let [x,y,z]=points[k]
        vert(x+(b-.5)*cos(tau*u)*4,y+(b-.5)*sin(tau*u)*4,z,frame)
      },false,s>0)
    }
    if(detail)tube([eyeglass(-eyeGap+23,eyeY+4),[0,eyeY+6,110],eyeglass(eyeGap-23,eyeY+4)],r,frame)
  }

  const hairTone=blend(H,K,.055),fringe=[3,7,14,22].includes(i)
  const height=brim?4:short?4:curl?(i===11?32:19):fringe?17:12
  const mass=brim?3:short?2:curl?22:bob?14:7
  const turn=i%2?1:-1
  function hairline(a){
    let t=abs(a)
    return 190-7*clamp(1-t/.37)-11*clamp(t/.85)**2-41*clamp((t-.8)/.35)
      -24*exp(-(((t-1.24)/.09)**2))+7*exp(-(((t-1.62)/.18)**2))
      -59*clamp((t-1.77)/.72)+4*sin(4*a+i)+(female?-3:0)
  }
  function crown(a,t){
    const angle=a+turn*t*.08*sin(a*2)
    const l=hairline(angle),drop=t**1.78
    const y=mix(244.96,l,drop)
    const [w,z,back,center]=section(y)
    let h=sin(25*a+3*sin(t*4)+i)*.45+.24*sin(46*a+11*t)
    if(curl)h+=1.7*sin(14*a+3*cos(t*8))*sin(16*t+i)
    let shell=mass*min(t*4,1)*clamp((1-t)*6)+h*min(1,t*3)*(short?.28:1.6)
    let ca=cos(angle),front=max(ca,0)
    if(fringe)shell+=front*9*sin(t*p)
    let r=(t===1?(detail?-1.8:1.9):shell)+.27
    const x=(w+r)*sin(angle)+turn*(fringe?14:bob?4:1)*(1-t)**2
    const q=center+(ca<0?(center-back+r)*ca:(z-center+r)*ca**.76)
    return [x,y+(height+h*(curl?2.4:.8))*(1-drop),q]
  }
  patch(detail?56:13,detail?14:5,(u,b,j,k)=>{
    const a=u*tau-p,t=1-b
    const shade=.94+.18*sin(31*a+3*sin(t*4)+i)+.14*cos(a*9+9*t)+.08*cos(12*t-4*a)
    const color=short?blend(hairTone,S,.13*clamp((abs(a)-.6)*2.8)*t*t):hairTone
    vert(...crown(a,t),tint(color,shade))
  },true)
  if(bob){
    const length=[-32,-55,-6,-66,-77][[1,5,10,16,23].indexOf(i)]
    patch(detail?48:13,detail?12:3,(u,b,j,k)=>{
      const t=1-b,a=mix(.84-.35*t,tau-.84+.35*t,u)
      let strand=sin(109*u+2.6*t+2*sin(t*4+i))
      let curlOffset=curl?6*sin(17*t+14*u+i)+4*cos(19*t-93*u):0
      let r=13+mass+7*sin(t*6)-35*exp(-((t/.15)**2))+strand*2.2+curlOffset
      let y=mix(210,length+11*sin(9*u+i)+6*strand+29*abs(2*u-1)**5,t)
      let x=(73*width+r)*sin(a)+turn*8*sin(8*t+i)
      let z=(87+r)*cos(a)-10*sin(t*3)+t*10
      vert(x,y,z,tint(H,.83+.17*strand+.16*cos(43*u+i)+.08*sin(13*t)))
    })
  }
  if((curl||fringe||bob)&&detail&&!brim){
    const locks=curl?19:12
    for(let j=0;j<locks;j++){
      const t=j/(locks-1),a=(t-.5)*(curl?3.7:2.27),r=v(19+j)
      if(curl){
        const [x,y,z]=crown(a,.87+.09*sin(j*3))
        oval(x,y+4,z,11+r*5,13+r*11,13+r*4,tint(H,.86+.38*v(j*3)),7,5,.15)
      }else{
        const direction=bob?Math.sign(a):turn
        const path=[]
        for(let k=0;k<=6;k++){
          const b=k/6,angle=a+direction*.26*b*b
          const [x,y,z]=crown(angle,.37+.59*b)
          path.push([x+4*sin(angle),y+1-(fringe?15+12*r:6)*b**4,z+cos(angle)*(b*5+1)])
        }
        tube(path,[3,4,5,6,6,4.6,.25],tint(H,.92+.38*r),5)
      }
    }
  }
  if(pony||bun){
    const y=i===6||i===15?211:i===2||i===19?179:124
    const scrunch=pigment(i%2?0x32343a:0x9a6a44)
    oval(0,y,-90,26,26,30,scrunch,detail?11:6,detail?7:3)
    if(bun){
      oval(0,y+3,-114,44,43,40,hairTone,detail?17:7,detail?11:4)
      if(detail)for(let j=0;j<5;j++)oval(26*sin(j*1.26),y+4+23*cos(j*1.26),-125,17,20,23,tint(H,.9+v(j)*.21))
    }else{
      let end=i===12?-33:-71
      const strand=(phase,w)=>[[0,y,-102],[phase*9,y+6,-123],[phase*12,y-23,-144],[-turn*5+phase*11,y-74,-147],[-turn*18+9*phase,mix(y,end,.71),-141],[-turn*21+14*phase,end+31+phase*5,-132],[-turn*28+phase*12,end+abs(phase)*6,-140]].slice(0,w)
      tube(strand(0,7),[17,22,27,25,20,12,1],hairTone,detail?12:5)
      if(detail)for(let j=-2;j<=2;j++)tube(strand(j,7),[8,11,11,9,8,6,.3],tint(H,.84+v(23+j)*.3),6)
    }
  }
  if(brim){
    const twill=pigment(i===8?0x282833:i===9?0xe4d6bf:0x47543a)
    patch(detail?32:11,detail?9:3,(u,b)=>{
      const a=tau*u,t=b*1.562,g=.97+.045*cos(6*a)
      vert(width*90*cos(t)*sin(a),169+99*sin(t)-6*cos(a),109*cos(t)*cos(a),tint(twill,g))
    },true)
    function bill(a,b,offset=0){
      const r=sqrt(max(0,1-a*a)),ca=sqrt(max(0,1-(.94*a)**2))
      const y=mix(165-16*a*a,169-6*ca,b)+offset
      return [84.6*width*a,y,mix(47+121*r,105*ca,b)]
    }
    patch(detail?24:7,detail?5:1,(u,b)=>vert(...bill(2*u-1,b),twill))
    patch(detail?32:11,1,(u,b)=>{
      const a=tau*u
      vert(width*(71+19*b)*sin(a),169-6*cos(a),cos(a)*(90+19*b),tint(twill,.78))
    },true)
    if(detail){
      patch(24,1,(u,b)=>vert(...bill(2*u-1,0,-b*2.5),tint(twill,.67)))
      for(const q of [.046,.113])patch(24,1,(u,b)=>vert(...bill(2*u-1,q+b*.009,.27),tint(twill,1.38)))
    }
    if(detail){
      oval(0,268,0,7,4,7,twill)
      const lettering=pigment(i===9?0x27212a:0xf3ce7a)
      for(let s of [-1,1])patch(3,6,(u,b)=>{
        const x=s*(b*11+(u-.5)*4.7),y=181+24*b
        vert(x,y,1.4+109*sqrt(1-((y-163)/99)**2-(x/90)**2),lettering)
      },false,s<0)
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geom.setIndex(idx);geom.computeVertexNormals()
  const g=new T.Group()
  const mesh=new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,roughness:.64,side:T.DoubleSide}))
  mesh.name='Student portrait '+i
  g.add(mesh);return g
}
