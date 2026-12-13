// Horizontal collision for the modelled approaches in east.js and classic.js.
// Each solid is a capsule in the ground plane. End caps let the walker turn
// naturally around a column or rail. Widths below are physical half-widths.
const sections = [];
const shoulder = 0.181;

function frame(cx, cz, yaw, ox = 0, oz = 0, scale = 1) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const X = cx + c * ox + s * oz, Z = cz - s * ox + c * oz;
  const section = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity, solids: [] };
  sections.push(section);
  return (x, z, u, v, halfWidth) => {
    const ax = X + scale * (c * x + s * z), az = Z + scale * (c * z - s * x);
    const bx = X + scale * (c * u + s * v), bz = Z + scale * (c * v - s * u);
    const dx = bx - ax, dz = bz - az, length2 = dx * dx + dz * dz;
    const r = shoulder + scale * halfWidth;
    const minX = Math.min(ax,bx) - r, minZ = Math.min(az,bz) - r;
    const maxX = Math.max(ax,bx) + r, maxZ = Math.max(az,bz) + r;
    section.minX = Math.min(section.minX, minX);
    section.minZ = Math.min(section.minZ, minZ);
    section.maxX = Math.max(section.maxX, maxX);
    section.maxZ = Math.max(section.maxZ, maxZ);
    section.solids.push({ ax, az, bx, bz, dx, dz, inv: length2 ? 1 / length2 : 0,
      r2: r * r, minX, maxX, minZ, maxZ });
  };
}

function sony() {
  // Entrance coordinates in east.js. Local z increases toward Horton Avenue.
  const wall = frame(577.57,474,Math.PI-.136,1,3.1);
  // Stop just behind the handle, preserving the landing to the door sill.
  wall(-1.84,.231,1.84,.231,.041);
  wall(-1.935,5.5,1.935,5.5,.18);
  wall(-.634,5.713,.634,5.713,.073);
  for (const s of [-1,1]) {
    // Flanking limestone wall, gate posts and folded leaves.
    wall(s*2.097,14.33,s*(s<0?49.342:47.396),14.33,.224);
    wall(s*2.097,14.33,s*2.097,14.33,.448);
    wall(s*1.782,12.51,s*1.782,14.196,.033);
    wall(s*1.709,9.51,s*1.709,12.55,.134);
    wall(s*1.516,9.545,s*1.516,12.739,.034);
    // Leave the landing open around the foot of each lateral flight. Both
    // directions lead past the masonry panel to the common upper landing.
    for (const edge of [-1,1]) {
      const z = 4.626 + edge * .673;
      wall(s*1.975,z,s*5.389,z,.034);
      wall(s*1.94,4.626+edge*.877,s*5.2,4.626+edge*.877,.145);
    }
    // Solid cheeks, brick antae, then the two Tuscan columns at the door.
    wall(s*1.933,1.334,s*1.933,3.894,.223);
    wall(s*2.206,.23,s*2.206,1.14,.37);
    wall(s*1.469,1.048,s*1.469,1.048,.308);
  }
}

function kirkland() {
  const wall = frame(-71.86,-356.72,2.111902);
  const x = .21, z = 18.23;
  wall(x-1.437,z+.333,x+1.437,z+.333,.079);
  for (const s of [-1,1]) {
    // Two side aisles and a wider centre aisle, with all four wrought rails.
    for (const offset of [1.174,2.752])
      wall(x+s*offset,z+3.048,x+s*offset,z+9.256,.037);
    wall(x+s*3.083,z+3.12,x+s*3.083,z+9.16,.163);
    wall(x+s*2.278,z+.52,x+s*2.278,z+2.591,.607);
    for (let j=0;j<3;j++) {
      const u=x+s*(1.67+.322*j),v=z+2.634+.179*j;
      wall(u,v,u,v,.133);
    }
    // Opposing curved stairs. Match the inner and outer radii of the actual
    // tapered tread meshes instead of translating the centreline chords.
    const X=.211+s*11.559, Z=16.912, R=6.71;
    for (const side of [-1,1]) {
      const r=R+side*(2.349/2+.116);
      let u=X+s*(R-r),v=Z;
      wall(u,14.472,u,v,.121);
      for (let i=1;i<=21;i++) {
        const a=i*1.531/21;
        const nx=X+s*(R-r*Math.cos(a)),nz=Z+r*Math.sin(a);
        wall(u,v,nx,nz,.127);
        u=nx;v=nz;
      }
    }
    const door=14.012+(s<0?1.44:0)+.19;
    wall(X-.983,door,X+.983,door,.078);
  }
}

function wyatt() {
  const wall=frame(269.39,556.51,3.027289,.379,26.9,44.45/56);
  // Front shafts taper. Use the radius near pedestrian height and keep
  // the two side doorways clear between the small columns.
  for(let i=0;i<10;i++) {
    const x=(i-4.5)*4;
    wall(x,-.11,x,-.11,.629);
  }
  for(const s of [-1,1]) {
    wall(s*27.726,1.013,s*27.726,5.047,.247);
    for(const t of [-1,1]) {
      const x=s*23.84+t*2.334, pier=s*23.84+t*3.261;
      wall(x,.437,x,.437,.419);
      wall(pier,-3.38,pier,-.045,.901);
    }
    wall(s*23.84-2.31,-2.695,s*23.84+2.31,-2.695,.085);
  }
  wall(-19.79,-4.118,19.79,-4.118,.103);
}

function zeppos() {
  const wall=frame(-499.89,-204.33,-2.604089);
  // West End and 25th Avenue meet in the same vaulted space. No continuous
  // barrier across either opening or across the centre of their intersection.
  for(const s of [-1,1]) {
    const x=-34.52+s*4.563;
    wall(x,26.976,x,27.792,.378);
    for(const u of [-40.525,-28.482]) {
      const z=14.226+s*4.563;
      wall(u-.331,z,u+.331,z,.378);
    }
  }
  wall(-39.459,20.416,-39.459,26.694,1.045);
  wall(-28.487,20.045,-28.487,26.188,1.531);
  wall(-40.13,9.041,-28.91,9.041,.468);
}

function musicRow(){
 const wall=frame(774.72,-9.31,-.14)
 for(let z of [25.98,30.238])wall(29.87,z,35.86,z,.27)
 wall(38.05,23.75,38.05,26.63,.10)
 wall(38.88,23.10,38.88,23.10,.285)
 wall(17.2,21.67,21.16,17.34,.094)
 const front=[[25.15,37.8],[25.15,28.9],[19.55,28.9],[19.55,22.7],[16.72,21.7],[20.9,17.1],[19.83,15.55],[23.92,15.55],[23.92,18.79],[30.07,18.79],[30.07,24.2],[38.33,24.2],[38.33,0]]
 for(let i=1;i<front.length;i++)wall(...front[i-1],...front[i],.10)
 for(let z of [26.821,29.18])wall(35.83,z,40.1,z,.058)
}
function fallynEntry(){
  const rail=frame(456.56,-754.08,-Math.PI/3,10.35,0)
  rail(-10.35,.53,10.35,.53,.13)
  for(const u of [-3.83,-.867])rail(u,.88,u,.984,.23)
  for(const u of [-3.93,-.81])rail(u,2.64,u,4.79,.021)
  for(const [x,w] of [[-6.98,5.46],[1.86,4.79],[7.28,5.84]]){
    rail(x-w*.5+.16,3.218,x+w*.5-.16,3.218,.55)
  }
}
function midtownCafe(){
 const wall=frame(456.56,-754.08,Math.PI/6)
 wall(-1.68,23.55,-1.68,45.20,.087)
 wall(-1.68,23.55,9.28,23.55,.08)
 wall(-1.68,45.20,2.07,45.20,.068)
 wall(3.25,23.55,3.25,45.20,.071)
 // Bench pairs on the porch leave a continuous aisle at local X=.91.
 for(let j=0;j<8;j++){
   const v=46.8-2.84-j*21.65/8
   wall(-.34,v-.62,-.34,v+.62,.782)
 }
 for(let j=0;j<5;j++){
   const v=46.8-6.336-j*3.67
   wall(2.127,v-.59,2.127,v+.59,.786)
 }
 wall(1.28,48.425,1.28,48.425,.26)
 wall(3.24,45.20,3.24,54.35,.072)
 wall(3.24,54.35,9.28,54.35,.064)
 wall(9.28,21.2,9.28,54.35,.07)
 wall(1.98,48.12,1.98,54.22,.04)
 wall(1.98,48.12,3.24,48.12,.04)
 wall(-.84,49.34,-.84,49.96,.27)
 wall(2.34,55.39,2.34,55.39,.066)
}
midtownCafe(); fallynEntry(); sony(); kirkland(); wyatt(); zeppos(); musicRow();

function clamp01(x) { return x<=0?0:x>=1?1:x; }
function diskHit(x,z,dx,dz,inv,r2) {
  const t=clamp01((x*dx+z*dz)*inv);
  x-=t*dx; z-=t*dz;
  return x*x+z*z<r2;
}

// Continuous segment/capsule test. This also catches a step that begins and
// ends in free space but crosses a thin rail between the two positions.
export function touches(x,z,tx,tz) {
  const minX=Math.min(x,tx),maxX=Math.max(x,tx),minZ=Math.min(z,tz),maxZ=Math.max(z,tz);
  const dx=tx-x,dz=tz-z,d2=dx*dx+dz*dz,inv=d2?1/d2:0;
  for(const group of sections) {
    if(minX>group.maxX||maxX<group.minX||minZ>group.maxZ||maxZ<group.minZ)continue;
    for(const p of group.solids) {
      if(minX>p.maxX||maxX<p.minX||minZ>p.maxZ||maxZ<p.minZ)continue;
      const u=x-p.ax,v=z-p.az,f=clamp01((u*p.dx+v*p.dz)*p.inv);
      const nx=u-f*p.dx,nz=v-f*p.dz;
      if(nx*nx+nz*nz<p.r2) {
        // When teleported inside, allow motion toward the nearest exit.
        if(!d2||nx*dx+nz*dz< -1e-10)return true;
        continue;
      }
      if(diskHit(tx-p.ax,tz-p.az,p.dx,p.dz,p.inv,p.r2))return true;
      if(diskHit(-u,-v,dx,dz,inv,p.r2))return true;
      if(!p.inv)continue;
      if(diskHit(p.bx-x,p.bz-z,dx,dz,inv,p.r2))return true;
      const det=dx*p.dz-dz*p.dx;
      if(Math.abs(det)>1e-12) {
        const along=(v*p.dx-u*p.dz)/det,cross=(dx*v-dz*u)/det;
        if(along>=0&&along<=1&&cross>=0&&cross<=1)return true;
      }
    }
  }
  return false;
}
