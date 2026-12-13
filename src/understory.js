// Early autumn beds. Local dimensions are in metres, in the same frames as
// the landing on Horton Avenue, the Music Row façade, and Stevenson Science.
export function plant(T,scene,ground,visitors=null){
  const {cos,sin,PI,sqrt}=Math, turn=PI*2, golden=2.399963229728653;
  let seed=2639413;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*rand(), choose=a=>a[(rand()*a.length)|0];
  const verdant=[
    [0x284622,0x476622,0x527530,0x39672c,0x688338],
    [0x29422b,0x3d6242,0x507843,0x315334,0x638244],
    [0x586323,0x66732a,0x7d8631,0x67732d,0x9f993d],
    [0x314a30,0x497140,0x629244,0x405e37,0x658d42]
  ];
  const blossoms=[[0xf3ceb0,0xf1e4c5,0xc37856],[0xecba40,0xf2a224,0xe39a25],[0xe7c3cb,0xb36079,0xdb8ea4]];
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.name='Autumn understory';
  const rgb=new T.Color(), palette=new Map();
  let pos=[],color=[],idx=[];
  function v(x,y,z,tone,l=1){
    let c=palette.get(tone);
    if(!c){c=rgb.setHex(tone).toArray();palette.set(tone,c)}
    const id=pos.length/3;pos.push(x,y,z);
    for(let i=0;i<3;i++)color.push(Math.min(255,Math.round(c[i]*l*255)));
    return id;
  }
  function finish(label){
    if(visitors)return;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Uint8BufferAttribute(color,3,true));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const m=new T.Mesh(geo,mat);
    m.name='Arboretum · '+label;
    m.castShadow=true;m.receiveShadow=true;
    m.matrixAutoUpdate=false;scene.add(m);
    pos=[];idx=[];color=[];
  }
  // Use the same split as the actual terrain mesh across each 5 m square.
  function soil(x,z){
    const p=5*Math.floor(x/5),q=5*Math.floor(z/5),a=(x-p)*.2,b=(z-q)*.2;
    return a+b<=1?ground(p,q)*(1-a-b)+ground(p+5,q)*a+ground(p,q+5)*b
      :ground(p+5,q+5)*(a+b-1)+ground(p,q+5)*(1-a)+ground(p+5,q)*(1-b);
  }
  // Tapering three-sided twig, each node rooted in the preceding segment.
  function twig(a,b,r,s,tint){
    const k=pos.length/3;
    if(r<.008){
      // Use one tapered ribbon for the finest flower stalks.
      const q=(b[2]-a[2])*7+1.65,dx=cos(q),dz=sin(q);
      for(let t of [-1,1]){
        v(a[0]+dx*t*r,a[1],a[2]+dz*t*r,tint,.71);
        v(b[0]+dx*t*s,b[1],b[2]+dz*t*s,tint,1.03);
      }
      idx.push(k,k+1,k+2,k+2,k+1,k+3);
      return;
    }
    for(let j=0;j<3;j++){
      const u=cos(turn*j/3),w=sin(turn*j/3);
      v(a[0]+u*r,a[1],a[2]+w*r,tint,.68);
      v(b[0]+u*s,b[1],b[2]+w*s,tint,1);
      const m=k+2*j,n=k+2*((j+1)%3);
      idx.push(m,m+1,n,n,m+1,n+1);
    }
  }
  // Folded blades with individually tilted midribs and sunlit tips.
  function leaf(x,y,z,a,length,width,rise,tint,light){
    const u=cos(a),w=sin(a),roll=width*range(-.44,.44),
          cx=x+.445*length*u,cy=y+.63*rise+width*.36,cz=z+.445*length*w;
    const b=v(x,y,z,tint,.57*light);
    v(cx-width*w,cy+roll,cz+width*u,tint,.866*light);
    v(cx,cy+width*.375,cz,tint,1.172*light);
    v(cx+width*w,cy-roll,cz-width*u,tint,.943*light);
    v(x+length*u,y+rise,z+length*w,tint,1.18*light);
    idx.push(b,b+1,b+2,b,b+2,b+3,b+1,b+4,b+2,b+2,b+4,b+3);
  }
  function daisy(p,r,hue){
    const [x,y,z]=p,n=7+(rand()*3|0),spin=turn*rand(),tx=range(-.43,.43),tz=range(-.43,.43);
    const k=v(x,y+.225*r,z,0x734224);
    for(let j=0;j<n;j++){
      const a=spin+turn*j/n,cosA=cos(a),sinA=sin(a),rise=tx*cosA+tz*sinA;
      const u=range(.87,1.15)*r,w=.305*r,m=v(x+cosA*r*.245,y+rise*r*.24,z+sinA*r*.245,0xb06c1a);
      v(x+u*cosA*.803-sinA*w,y+u*(rise-.043),z+u*sinA*.803+cosA*w,hue,.82);
      v(x+u*cosA,y+u*(rise-.18),z+u*sinA,hue,1.23);
      v(x+u*cosA*.803+sinA*w,y+u*(rise+.05),z+u*sinA*.803-cosA*w,hue,1.04);
      idx.push(m,m+1,m+2,m,m+2,m+3,k,k+1+4*((j+1)%n),m);
    }
  }
  function bush(x,z,R,H,species,buds,count=17){
    if(visitors)return visitors.bush(x,soil(x,z),z,R,H,species,buds,count);
    const y=soil(x,z),phase=rand()*turn,scale=Math.min(1.05,R*1.91),tones=verdant[species];
    // Slightly scalloped mulch islands darken only the ground under a clump.
    const base=v(x,y+.024,z,0x42311d);
    for(let i=0;i<16;i++){
      const u=i*turn/16+phase,r=R*range(.79,.97);
      const X=x+cos(u)*r,Z=z+sin(u)*r;
      v(X,soil(X,Z)+.018,Z,0x635032,range(.76,1.2));
      idx.push(base,base+1+(i+1)%16,base+1+i);
    }
    for(let i=0;i<count;i++){
      const a=phase+golden*i+range(-.19,.19),radius=sqrt((i+.4)/count),r=radius*R*range(.72,1.075);
      const u=cos(a),w=sin(a),H0=H*range(.785,1.142)*(1-radius*.324+.096*cos(3*a+phase));
      const root=[x+.212*u*r,y-.056,z+.212*w*r];
      const mid=[x+r*.57*u-.115*r*w,y+.322*H0,z+r*.57*w+.115*r*u];
      const tip=[x+u*r,y+H0,z+w*r];
      const tone=choose(tones),s=.0094*scale;
      twig(root,mid,1.24*s,.82*s,0x59442b);
      twig(mid,tip,.83*s,.295*s,0x60703a);
      const pairs=count<10?5:(i%3===0?6:7);
      for(let j=0;j<pairs;j++){
        const t=(j+.14)/pairs,X=mid[0]+(tip[0]-mid[0])*t,Y=mid[1]+(tip[1]-mid[1])*t,Z=mid[2]+(tip[2]-mid[2])*t;
        const ang=a+j*1.768+range(-.385,.385),length=scale*range(.144,.238)*(1-.275*t);
        for(let side of [-1,1]){
          let l=length*range(.815,1.1),h=range(-.255,.465)+.33*t;
          let tint=t>.77&&species===2&&rand()<.31?0xac6637:rand()<.645?tone:choose(tones);
          leaf(X,Y,Z,ang+side*1.329,l,l*range(.198,.357),l*h,tint,(.461+.746*t)*range(.85,1.217));
        }
      }
      if(buds>=0&&i%3===1){
        const b=choose(blossoms[buds]);
        for(let j=-1;j<=1;j++){
          let q=[tip[0]+j*w*.064*scale,tip[1]+range(.061,.165)*scale,tip[2]-j*u*.064*scale];
          twig(tip,q,.0038*scale,.0024*scale,0x697438);
          daisy(q,range(.036,.056)*scale,b)
        }
      }else leaf(...tip,a,scale*.094,scale*.037,scale*.092,choose(tones),1.1);
    }
  }
  // A drift of arching ornamental grasses along the edge of the woodier shrubs.
  function tuft(x,z,s,n=27){
    if(visitors)return visitors.tuft(x,soil(x,z),z,s,n);
    const y=soil(x,z),phase=turn*rand();
    for(let j=0;j<n;j++){
      const a=j*golden+phase,h=s*range(.49,1.17),r=s*range(.264,.987),u=cos(a),w=sin(a),W=s*range(.027,.053);
      const tint=choose([0x89993e,0x72872a,0x5c712e,0x9d9947,0x697f3b]);
      const k=pos.length/3;
      for(let q of [0,.325,.7]){
        const H=h*(q===0?-.042:q===.325?.716:.944);
        for(let m of [-1,1])v(x+r*(q+.06)*u+m*W*w,y+H,z+r*(q+.06)*w-m*W*u,tint,q+.35);
      }
      v(x+r*u,y+h*range(.482,.926),z+r*w,tint,1.29);
      idx.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4,k+4,k+3,k+5,k+4,k+5,k+6);
    }
  }
  function site(ox,oz,a){
    const c=cos(a),s=sin(a);
    const toWorld=(x,z)=>[ox+x*c-z*s,oz+x*s+z*c];
    return {
      row(x,z,dx,dz,n,r,h,kind,flower=-1,count=17){
        for(let i=0;i<n;i++){
          let t=n===1?0:i/(n-1),p=toWorld(x+dx*t+range(-.085,.085)*r,z+dz*t+range(-.235,.235)*r)
          bush(...p,r*range(.927,1.082),h*range(.808,1.148),kind,flower,count)
        }
      },
      tufts(x,z,dx,dz,n,h){
        for(let i=0;i<n;i++){
          let t=i/Math.max(1,n-1)
          tuft(...toWorld(x+dx*t+range(-.1,.1),z+dz*t+range(-.093,.093)),h*range(.71,1.18))
        }
      }
    }
  }
  // The local +Z axis is the north approach. Keep the gate, centre flight,
  // flared landing and the full width of both side flights clear.
  const a=.136;
  const H=site(577.57-cos(a)+3.1*sin(a),474-sin(a)-3.1*cos(a),a+PI);
  for(let s of [-1,1]){
    H.row(7.928*s,1.717,7.55*s,.397,8,.619,.973,1);
    H.row(11.135*s,2.722,3.724*s,.291,5,.443,.575,2,0,13);
    H.tufts(7.681*s,2.75,3.421*s,.245,11,.445);
    H.row(16.639*s,3.451,.089*s,2.194,3,.659,.895,0);
    H.row(5.266*s,10.839,4.469*s,-.775,6,.551,.741,0);
    H.row(4.564*s,11.636,3.238*s,-.507,5,.407,.446,2,1,12);
    H.tufts(8.424*s,10.91,3.219*s,-.454,13,.387);
  }
  for(let s of [-1,1]){
    H.row(4.191*s,1.357,2.709*s,.01,4,.503,.761,3,0,10);
  }
  finish('Horton garden');
  // Existing Music Row masonry planters flank the entrance between 26 and
  // 30 metres south. The extensions stop before the sign and the sidewalk.
  const I=site(774.72,-9.31,.14);
  I.row(39.769,10.602,.18,10.301,11,.689,.886,1);
  I.row(40.833,16.778,-.087,4.772,6,.409,.516,2,0,11);
  I.tufts(40.881,10.317,.069,5.528,15,.51);
  I.row(31.019,31.282,4.048,.227,5,.487,.681,0,1,13);
  I.row(40.134,33.36,.092,7.598,9,.567,.719,3);
  I.tufts(41.136,31.892,-.11,9.04,23,.401);
  I.row(39.877,30.005,1.421,.136,3,.326,.364,2,1,10);
  I.row(36.879,31.608,3.64,-.03,6,.365,.548,1,0,10);
  for(const z of [24.577,30.945]){
    I.row(36.676,z,4.191,.03,10,.492,.813,1,-1,18)
    I.row(36.595,z+.305,4.163,-.031,9,.288,.59,0,0,9)
  }
  finish('Music Row border');
  const S=site(0,0,.098);
  S.row(11.344,21.439,1.056,-.06,3,.375,.517,1,0,13);
  S.tufts(11.13,20.793,1.61,.12,6,.273);
  S.row(9.763,12.316,.02,2.871,7,.198,.365,3,-1,7);
  S.tufts(9.728,11.752,.008,3.74,16,.211);
  S.row(9.771,21.063,0,1.171,4,.168,.196,2,1,7);
  S.tufts(10.937,22.171,1.652,-.081,9,.176);
  finish('Stevenson garden');
}
