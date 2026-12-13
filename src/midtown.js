// Runtime streets and context buildings. Coordinates are metres east/south.
// Restrict this layer to the local map. No additions to the survey database.
export function midtown(T,model,alt,dusk,exportMaterials=null){
 const mats=exportMaterials||new Map(),facades=[]
 model.traverse(o=>{
  if(!o.isMesh)return
  mats.set(o.material.name,o.material)
  if(o.material.name==='window5')facades.push(o)
 })
 const buffers=new Map()
 function batch(name){
   if(!buffers.has(name))buffers.set(name,{p:[],uv:[],c:[],ix:[]})
   return buffers.get(name)
 }
 function terrain(x,z){
  const u=(x-alt.x)/5,v=(z-alt.z)/5,i=Math.floor(u),j=Math.floor(v)
  const a=u-i,b=v-j,n=alt.w/5,k=i+n*j,y=alt.y
  return a+b<1?y[k]*(1-a-b)+y[k+1]*a+y[k+n]*b:y[k+n+1]*(a+b-1)+y[k+n]*(1-a)+y[k+1]*(1-b)
 }
 const unit=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,12)
 function block(x,y,z,w,h,d,color,rot=0,name='metal',geo=unit){
   const {p,uv,c,ix}=batch(name),k=p.length/3,co=new T.Color(color)
   const v=geo.attributes.position,si=Math.sin(rot),cs=Math.cos(rot)
   for(let j=0;j<v.count;j++){
     const u=v.getX(j)*w,t=v.getZ(j)*d
     p.push(x+u*cs+t*si,y+h*v.getY(j),z+t*cs-u*si);uv.push(0,0)
     c.push(co.r,co.g,co.b)
   }
   for(const i of geo.index.array)ix.push(k+i)
 }
 // 19th Ave S. Fine tessellation drapes both the asphalt and joints onto
 // the terrain's actual triangle diagonal, including the uphill curb return.
 const axis=Math.atan2(95.6,157.9),si=Math.sin(axis),cs=Math.cos(axis)
 const at=(a,b)=>[445.7+a*cs+b*si,-750.3-a*si+b*cs]
 function patch(name,a,b,u,v,h,color,end=h){
   const {p,uv,c,ix}=batch(name),nx=Math.max(1,Math.ceil(Math.abs(u-a)/.65)),nz=Math.ceil((v-b)/.65)
   const co=new T.Color(color),scale=name==='asphalt'?4:2.36
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
     const s=a+(u-a)*i/nx,t=b+(v-b)*j/nz,[x,z]=at(s,t)
     const k=p.length/3
     p.push(x,terrain(x,z)+h+(end-h)*i/nx,z)
     uv.push(s/scale,-t/scale);c.push(co.r,co.g,co.b)
     if(i&&j)ix.push(k-nx-2,k-1,k-nx-1,k-1,k,k-nx-1)
   }
 }
 patch('asphalt',-4,-5,4,75,.027,0x8e8d89)
 for(const side of [-1,1]){
   const line=(s,t,b,v,h,q)=>patch('plain',side*s,b,side*t,v,h,q)
   patch('paver',side*3.71,1,side*4,61,.032,0xb0a897)
   patch('plain',side*4,1,side*4.008,61,.027,0x716d60,.145)
   patch('paver',side*4.008,1,side*4.205,61,.145,0xe6dfce)
   patch('paver',side*4.205,1,side*6.32,61,.141,0xd6cbb9)
   line(4.203,4.226,1,61,.148,0x867e72)
   for(let r=1;r<61;r+=1.82)line(4.008,6.32,r,r+.017,.15,0x80786b)
   for(const z of [5,14.3,25.5,53]){
     line(3.56,3.991,z,z+.86,.043,0x282827)
     for(let j=0;j<13;j++)line(3.582,3.964,z+.027+j*.064,z+.054+j*.064,.049,0x69665f)
     for(const x of [3.57,3.75,3.968])line(x,x+.021,z,z+.855,.053,0x58544d)
   }
 }
 // Inset utility access plate and raised cast-iron ribs. Position each part
 // independently on the grade rather than using a screen-facing decal.
 for(let t of [12.2,38.8]){
   const [x,z]=at(2.35,t),y=terrain(x,z)
   const plate=new T.CylinderGeometry(.33,.33,.028,36)
   block(x,y+.037,z,1,1,1,0x343433,axis,'metal',plate)
   block(x,y+.045,z,.89,1,.89,0x625e54,axis,'metal',plate)
   for(let j=-6;j<=6;j++){
     const [xx,zz]=at(2.35,t+j*.04)
     block(xx,y+.061,zz,2*Math.sqrt(.28*.28-(j*.04)**2),.008,.013,0x353330,axis)
   }
 }
 function street(x,z,yaw,base,light=true){
   const y=terrain(x,z)+base
   function rod(h,r,t,color){block(x,y+h,z,r,t,r,color,0,'metal',pole)}
   rod(.127,.158,.29,0x383736);rod(.29,.128,.1,0x4e4941)
   rod(.57,.092,.85,0x302f30)
   if(!light){
     rod(.927,.097,.046,0xb5a682);rod(.995,.105,.08,0x393835)
     return
   }
   rod(2.46,.068,4.41,0x393736);rod(4.45,.18,.158,0x252622)
   rod(4.85,.032,.704,0x353430)
   block(x,y+4.86,z,.187,.62,.187,0xffedcb,0,'lantern',pole)
   for(let j=0;j<4;j++){
     const a=yaw+j*Math.PI*.5
     block(x+Math.cos(a)*.196,y+4.86,z+Math.sin(a)*.196,.029,.66,.029,0x262623)
   }
   rod(5.21,.26,.083,0x252624);rod(5.29,.163,.117,0x232326);rod(5.393,.05,.159,0x262626)
   if(model.userData.lanterns)model.userData.lanterns.push([x,y+4.85,z])
 }
 for(let t of [3,24])street(...at(4.55,t),axis,.141)
 for(let t of [7.7,19.5,32])street(...at(4.56,t),axis,.141,false)
 // Keep clear of sidewalks crossing vehicle entrances and the Center sign.
 if(!exportMaterials)for(const [x,z,l] of [[-386,180.12,true],[-372.8,181.6,false],[-367.2,182.35,false],[813.8,31.82,false],[816.9,11.9,true],[810.91,48.4,true]])street(x,z,0,.024,l)
 // Broadway's two-storey street wall is made of individual window3
 // quads, separate from the repeating bays of the towers. Use their
 // measured corners, normals and true opening sizes to place the trim.
 model.traverse(o=>{
   if(!o.isMesh||o.material.name!=='window3')return
   const {position:p,normal:n}=o.geometry.attributes
   for(let i=0;i+3<p.count;i+=4){
     const x=(p.getX(i)+p.getX(i+3))*.5,z=(p.getZ(i)+p.getZ(i+3))*.5
     if(x<451||x>518||z< -715||z> -654)continue
     const top=p.getY(i),bottom=p.getY(i+2)
     const width=Math.hypot(p.getX(i)-p.getX(i+1),p.getZ(i)-p.getZ(i+1))
     const nx=n.getX(i),nz=n.getZ(i),yaw=Math.atan2(nx,nz),height=top-bottom
     if(height<.9||height>4||width<.6||width>4)continue
     function rail(u,y,off,w,h,d,shade){
       block(x+u*nz+off*nx,y,z-u*nx+off*nz,w,h,d,shade,yaw)
     }
     rail(0,bottom+.077,.091,width+.155,.126,.284,0xc4b7a5)
     rail(0,bottom+.018,.092,width+.096,.058,.228,0x685f55)
     rail(0,top-.05,.063,width+.034,.107,.166,0x3e4141)
     for(const sign of [-1,1])rail(sign*(width*.5-.045),bottom+height*.5,.058,.096,height,.153,0x444647)
     rail(0,bottom+height*.5,.038,.054,height-.185,.076,0x292d30)
     rail(0,top-height*.307,.041,width-.127,.063,.065,0x272c2e)
   }
 })
 for(const o of facades){
   const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,ix=g.index.array
   const seed=new Float32Array(p.count)
   for(let j=0;j+5<ix.length;j+=6){
     const a=ix[j],b=ix[j+1],c=ix[j+2]
     let x=0,z=0,lo=Infinity,hi=-Infinity
     for(const i of [a,b,c,ix[j+4]]){
       x+=p.getX(i)*.25;z+=p.getZ(i)*.25
       hi=Math.max(p.getY(i),hi);lo=Math.min(p.getY(i),lo)
     }
     const r=Math.abs(Math.sin(Math.round(hi*100)*4.71+Math.round(lo*100)*7.432)*37291)%1
     for(let k=0;k<6;k++)seed[ix[j+k]]=r
     if(hi-lo<12)continue
     const nx=n.getX(a),nz=n.getZ(a),yaw=Math.atan2(nx,nz)
     const len=Math.max(...[b,c].map(i=>Math.hypot(p.getX(i)-p.getX(a),p.getZ(i)-p.getZ(a))))
     if(len<11)continue
     block(x,hi+.414,z,len+.48,.36,.43,0x918b80,yaw,'plain')
     if(len>19&&r>.21){
       const h=.8+r*2.52
       block(x-nx*3.7,hi+.33+h*.5,z-nz*3.7,len*.35,h,4,0x868681,yaw,'plain')
       block(x-nx*3.7,hi+.38+h,z-nz*3.7,len*.35+.26,.17,4.28,0xb0aea6,yaw,'plain')
     }
   }
   g.setAttribute('district',new T.BufferAttribute(seed,1))
   o.material.onBeforeCompile=s=>{
     s.uniforms.districtDusk=dusk
     s.vertexShader='attribute float district; flat out float contextStyle;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n contextStyle=district;')
     s.fragmentShader='uniform float districtDusk; flat in float contextStyle;\n'+s.fragmentShader.replace('#include <map_fragment>',`
       vec2 bayCoord=vMapUv;
       float districtType=floor(contextStyle*4.);
       if(districtType==1.)bayCoord.x*=2.;
       vec2 localBay=fract(bayCoord);
       vec2 distFrame=min(localBay,1.-localBay);
       vec2 pxFrame=clamp(fwidth(bayCoord),vec2(.003),vec2(.45));
       vec2 borderBand=districtType<1.?vec2(.04,.196):districtType<2.?vec2(.109,.103):districtType<3.?vec2(.09,.231):vec2(.029,.064);
       vec2 clearPane=smoothstep(borderBand-pxFrame*.5,borderBand+pxFrame*.5,distFrame);
       float districtWindow=clearPane.x*clearPane.y;
       float districtBar=1.-smoothstep(.014,.029+pxFrame.x*.5,abs(localBay.x-.5));
       vec3 wallBay=districtType<1.?vec3(.676,.666,.59):districtType<2.?vec3(.487,.403,.356):districtType<3.?vec3(.802,.768,.697):vec3(.304,.339,.354);
       wallBay*=1.-.38*(1.-smoothstep(.007,.027+pxFrame.y,distFrame.y));
       float panelRand=fract(sin(dot(floor(bayCoord),vec2(14.213,79.16))+contextStyle*217.)*9831.6);
       vec3 glassBay=mix(vec3(.061,.091,.106),vec3(.251,.329,.395),panelRand);
       glassBay*=.74+.29*localBay.y;
       float crossBay=max(districtBar,1.-smoothstep(.009,.019+pxFrame.y*.5,abs(localBay.y-.36)));
       vec3 bayEye=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
       vec3 bayN=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
       float bayNear=1.-smoothstep(50.,190.,length(vViewPosition));
       vec2 shiftBay=vec2(dot(bayEye,vec3(bayN.z,0.,-bayN.x)),bayEye.y)/max(.19,dot(bayN,bayEye));
       vec2 rearBay=localBay-vec2(.066,-.051)*shiftBay;
       vec2 cutBay=min(rearBay,1.-rearBay)-borderBand;
       float jambBay=1.-smoothstep(-.003,.007+pxFrame.x*.5,min(cutBay.x,cutBay.y));
       float faceTrim=1.-smoothstep(.002,.018+pxFrame.y,abs(localBay.y-(1.-borderBand.y)));
       float bayBlind=step(.61,panelRand)*(1.-smoothstep(.08,.101,rearBay.y-.39*fract(panelRand*45.)));
       vec3 bayReflect=reflect(-bayEye,bayN);
       vec3 reflectionHue=mix(vec3(.016,.033,.029),vec3(.152,.203,.275),smoothstep(.0,.56,bayReflect.y));
       reflectionHue=mix(reflectionHue,reflectionHue*vec3(1.35,.81,.57),districtDusk);
       glassBay=mix(glassBay,vec3(.29,.255,.215),bayBlind*bayNear);
       glassBay=mix(glassBay,wallBay*.49,jambBay*bayNear);
       diffuseColor.rgb*=mix(wallBay,glassBay*(1.-.37*crossBay),districtWindow);
       diffuseColor.rgb*=1.+.35*faceTrim*bayNear;
       totalEmissiveRadiance+=districtWindow*(1.-jambBay)*(1.-crossBay)*reflectionHue*bayNear*(.26+.38*contextStyle);
       totalEmissiveRadiance+=districtWindow*(1.-crossBay)*districtDusk*step(.787,panelRand)*vec3(.255,.15,.069);
     `)
   }
 }
 for(const [name,{p,c,uv,ix}] of buffers){
   if(!mats.has(name))continue
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(ix);geo.computeVertexNormals()
   const m=new T.Mesh(geo,mats.get(name))
   m.name='Midtown streets '+name;model.add(m)
 }
}
