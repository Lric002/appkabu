// 病院の地図・壁・家具・明かり
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rand,pick,clamp,lerp,smooth,seeded,fbm,texSet,textTex} from './util.js';
import {U,lit} from './light.js';

export const C=.5,X0=-1,Z0=-5,W=80,H=72,HT=2.8,DH=2.12;
export const wall=new Uint8Array(W*H).fill(1);   // 1=壁
export const prop=new Uint8Array(W*H);           // 1=家具（通れない・弾は通る）
export const doorAt=new Int8Array(W*H).fill(-1); // 扉の番号
export const ci=(x,z)=>{const a=Math.floor((x-X0)/C),b=Math.floor((z-Z0)/C);return a<0||b<0||a>=W||b>=H?-1:b*W+a};
export const ROOMS={
  main:{n:'本館廊下',r:[0,12,36,15],t:[1,1,1]},
  guard:{n:'警備室',r:[0,6.5,5,11.5],t:[1.05,1,.9]},
  exam:{n:'診察室',r:[5.5,5.5,12,11.5],t:[.95,1.02,1.03]},
  wc:{n:'洗面所',r:[12.5,6,16.5,11.5],t:[.9,1,1.02]},
  nurse:{n:'ナースステーション',r:[17,6.5,24.5,11.5],t:[1.02,1,.97]},
  vcor:{n:'北廊下',r:[25,2,27.5,12],t:[.95,.97,.95]},
  dir:{n:'院長室',r:[17,-4,27.5,1.5],t:[.86,.72,.55]},
  mach:{n:'機械室',r:[28,4,36,11.5],t:[.72,.72,.72]},
  ward:{n:'第三病棟',r:[0,15.5,12,26],t:[1,1.02,1]},
  op:{n:'手術室',r:[12.5,15.5,20,24],t:[.86,1.05,1.0]},
  drug:{n:'薬品庫',r:[20.5,15.5,25,20.5],t:[1,1,1.05]},
  dock:{n:'搬送ホール',r:[25.5,15.5,37,29],t:[.75,.74,.7]},
};
export const roomAt=(x,z)=>{for(const k in ROOMS){const r=ROOMS[k].r;if(x>=r[0]&&x<r[2]&&z>=r[1]&&z<r[3])return k}return null};
export const DOORS=[
  {id:'guard',x:2.5,z:11.75,d:'h'},{id:'exam',x:9,z:11.75,d:'h'},{id:'wc',x:14.5,z:11.75,d:'h'},{id:'nurse',x:20.5,z:11.75,d:'h'},
  {id:'mach',x:32,z:11.75,d:'h'},{id:'ward',x:6,z:15.25,d:'h',lock:'ward'},{id:'op',x:16.5,z:15.25,d:'h',lock:'code'},{id:'drug',x:22.5,z:15.25,d:'h',lock:'power'},
  {id:'dock',x:31,z:15.25,d:'h',lock:'card'},{id:'dir',x:26,z:1.75,d:'h',lock:'dir'},{id:'examwc',x:12.25,z:9,d:'v'},{id:'nursev',x:24.75,z:9,d:'v'},
];
for(const k in ROOMS){const r=ROOMS[k].r;for(let z=r[1]+.25;z<r[3];z+=C)for(let x=r[0]+.25;x<r[2];x+=C)wall[ci(x,z)]=0}
DOORS.forEach((d,i)=>{d.i=i;d.open=0;d.target=0;d.cells=[];for(const o of[-.25,.25]){const c=d.d==='h'?ci(d.x+o,d.z):ci(d.x,d.z+o);wall[c]=0;doorAt[c]=i;d.cells.push(c)}});
export const solidWall=(x,z)=>{const c=ci(x,z);return c<0||wall[c]===1||(doorAt[c]>=0&&DOORS[doorAt[c]].open<.5)};
export const solid=(x,z)=>{const c=ci(x,z);return solidWall(x,z)||prop[c]===1};
export function collide(p,r){ // 円と格子の押し出し
  for(let it=0;it<2;it++){const a0=Math.floor((p.x-r-X0)/C),a1=Math.floor((p.x+r-X0)/C),b0=Math.floor((p.z-r-Z0)/C),b1=Math.floor((p.z+r-Z0)/C);
    for(let b=b0;b<=b1;b++)for(let a=a0;a<=a1;a++){const x=X0+a*C,z=Z0+b*C;if(!solid(x+.25,z+.25))continue;
      const nx=clamp(p.x,x,x+C),nz=clamp(p.z,z,z+C);let dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);
      if(d<r&&d>1e-5){p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}else if(d<=1e-5){const l=p.x-x,ri=x+C-p.x,t=p.z-z,bo=z+C-p.z,m=Math.min(l,ri,t,bo);if(m===l)p.x=x-r;else if(m===ri)p.x=x+C+r;else if(m===t)p.z=z-r;else p.z=z+C+r;}}}}
export function los(x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/.16);for(let i=1;i<n;i++)if(solidWall(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n))return false;return true}
// 3Dの光線が壁・床・天井に当たる所
export function rayWorld(o,d,max){let px=o.x,pz=o.z;const st=.05;for(let t=st;t<max;t+=st){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;
    if(y<=0||y>=HT){const t2=y<=0?-o.y/d.y:(HT-o.y)/d.y;return{t:t2,x:o.x+d.x*t2,y:y<=0?0:HT,z:o.z+d.z*t2,nx:0,ny:y<=0?1:-1,nz:0}}
    if(solidWall(x,z)||(doorAt[ci(x,z)]>=0&&y>DH)){const bx=solidWall(x,pz)||(doorAt[ci(x,pz)]>=0&&y>DH);const c=bx?0:1;let nx=0,nz=0,hx=x,hz=z;
      if(c===0){nx=-Math.sign(d.x);hx=X0+Math.round((x-X0)/C)*C}else{nz=-Math.sign(d.z);hz=Z0+Math.round((z-Z0)/C)*C}
      if(doorAt[ci(x,z)]>=0){hx=x;hz=z}
      return{t,x:hx+nx*.004,y,z:hz+nz*.004,nx,ny:0,nz,door:doorAt[ci(x,z)]}}
    px=x;pz=z}return null}
// 主人公への道順（全マスの距離）
export const flow=new Float32Array(W*H);const qbuf=new Int32Array(W*H*4);
export function buildFlow(x,z){flow.fill(1e9);const s=ci(x,z);if(s<0)return;let h=0,t=0;flow[s]=0;qbuf[t++]=s;
  while(h<t){const c=qbuf[h++],f=flow[c];for(const n of[c-1,c+1,c-W,c+W]){if(n<0||n>=W*H||wall[n]||prop[n])continue;const di=doorAt[n];if(di>=0&&DOORS[di].lock)continue;const nf=f+1+(di>=0&&DOORS[di].open<.5?5:0);if(nf<flow[n]-.01&&t<qbuf.length){flow[n]=nf;qbuf[t++]=n}}}}
export function flowDir(x,z,out){const c=ci(x,z);let best=flow[c]??1e9,bx=0,bz=0;if(best>1e8)best=1e8;
  for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){if(!a&&!b)continue;const n=c+b*W+a;if(a&&b&&(solid(x+a*C,z)||solid(x,z+b*C)))continue;const f=flow[n]+(a&&b?.4:0);if(f<best){best=f;bx=a;bz=b}}
  const cx=X0+(Math.floor((x-X0)/C)+.5+bx)*C-x,cz=Z0+(Math.floor((z-Z0)/C)+.5+bz)*C-z,l=Math.hypot(cx,cz)||1;out.x=cx/l;out.z=cz/l;return best<1e8&&(bx||bz)}

// ---------- 素材 ----------
export const MAT={};
export function makeMaterials(q){
  const N=q?1024:512,n1=fbm(N,4,7,1),n2=fbm(N,16,5,2),n3=fbm(N,64,3,3),R=seeded(7);
  // 3つのノイズを1枚に（敵の傷・汚れにも使う）
  {const M=512,a=fbm(M,4,6,11),b=fbm(M,8,5,12),c=fbm(M,32,3,13),d=new Uint8Array(M*M*4);for(let i=0;i<M*M;i++){d[i*4]=a[i]*255;d[i*4+1]=b[i]*255;d[i*4+2]=c[i]*255;d[i*4+3]=255}
    const t=new THREE.DataTexture(d,M,M);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;U.tN.value=t}
  const scr=new Float32Array(N*N);for(let k=0;k<90;k++){let x=R()*N,y=R()*N;const a=R()*6.3,l=20+R()*N*.25,s=.3+R()*.7;for(let i=0;i<l;i++){x+=Math.cos(a);y+=Math.sin(a);scr[((y|0)+N*4)%N*N+((x|0)+N*4)%N]=s}}
  // 床：古いビニールタイル（1枚の絵で2.4m、タイル4x4）
  const tn=[...Array(16)].map(()=>R());
  const floor=texSet(N,(x,y,i)=>{const T=N/4,tx=x%T,ty=y%T,id=((y/T|0)*4+(x/T|0)),g=Math.min(tx,ty,T-tx,T-ty)/N*1024,seam=smooth(0,2.2,g),dirt=smooth(.45,.72,n1[i]),spk=n3[i]>.62?1:0;
    const wear=smooth(.56,.7,n2[i]*.6+n1[i]*.4),chip=n1[i]*.7+n2[i]*.3>.655&&tn[id]>.5?1:0;let v=122+tn[id]*16+(n3[i]-.5)*30-dirt*62+spk*12-scr[i]*16;v=lerp(v,58,chip*.85);const gn=v*lerp(.45,1,seam);
    return[gn*.94,gn*.96,gn*.86,seam*.7-chip*.9+n3[i]*.12-scr[i]*.1+tn[id]*.05,clamp(.30+dirt*.38+(n2[i]-.5)*.35+chip*.4+(1-seam)*.3+scr[i]*.15,.12,1)]},2.2);
  // 壁：下はタイル、上ははがれたペンキ。1枚で2.8m四方
  const wallS=texSet(N,(x,yy,i)=>{const y=yy/N*2.8,T=N/18.66,row=yy/T|0,tx=x%(N/20),ty=yy%T,g=Math.min(tx,ty,N/20-tx,T-ty)/N*1024;let r,gg,b,h,ro;const drip=smooth(.52,.75,fbmCol(n1,N,x,yy));
    if(y<1.2){const seam=smooth(.3,2.4,g),id=(Math.imul(row+3,73856093)^Math.imul((x/(N/20))|0,19349663))>>>0,v0=(id%97)/97,miss=id%53===0?1:0;let v=(150+v0*22+(n3[i]-.5)*12)*lerp(.32,1,seam);const d=smooth(.5,.75,n1[i])+smooth(.5,0,y)*.55;v*=1-.5*clamp(d,0,1);if(miss)v=70+n2[i]*50;
      r=v*.86;gg=v*.97;b=v*.9;h=seam*1.3-miss*2.2+n1[i]*.25;ro=lerp(.7,.16+v0*.1+clamp(d,0,1)*.45,seam)+miss*.4}
    else if(y<1.27){const v=70+n2[i]*30;r=v*.8;gg=v*.9;b=v*.8;h=2.4;ro=.5}
    else{const p=n1[i]*.65+n2[i]*.35,peel=smooth(.565,.575,p),edge=smooth(.545,.565,p)*(1-peel);let v=158+(n3[i]-.5)*14+edge*26;v*=1-.42*drip-.25*smooth(2.3,2.8,y);const cc=88+(n3[i]-.5)*60+(n2[i]-.5)*40;
      r=lerp(v*.93,cc*1.02,peel);gg=lerp(v*.95,cc,peel);b=lerp(v*.82,cc*.92,peel);r+=drip*10;h=1-peel*1.6+edge*.6+n3[i]*lerp(.12,.7,peel);ro=lerp(.62,.95,peel)}
    return[r,gg,b,h,clamp(ro,.1,1)]},2.4);
  const ceil=texSet(512,(x,y)=>{const i=((y*N/512)|0)*N+((x*N/512)|0),T=128,tx=x%T,ty=y%T,g=Math.min(tx,ty,T-tx,T-ty),bar=g<3?1:0,st=smooth(.6,.74,n1[i])*.8,ho=n3[i]>.68?1:0;let v=138-st*55-ho*50+(n2[i]-.5)*20;if(bar)v=110;return[v,v*(.97-st*.07),v*(.9-st*.2),bar?1.5:.6-ho*.6,bar?.4:.95]},2);
  const grunge=texSet(512,(x,y)=>{const i=((y*N/512)|0)*N+((x*N/512)|0),d=smooth(.5,.72,n1[i]),v=235-d*95+(n3[i]-.5)*30-scr[i]*40;return[v,v*(1-d*.06),v*(1-d*.14),n3[i]*.4+n2[i]*.5-scr[i]*.4,clamp(.55+d*.35+(n2[i]-.5)*.4,.1,1)]},1.6);
  const rust=texSet(512,(x,y)=>{const i=((y*N/512)|0)*N+((x*N/512)|0),p=n1[i]*.6+n2[i]*.4,d=smooth(.53,.6,p),v=225+(n3[i]-.5)*20-scr[i]*70;return[lerp(v,118,d),lerp(v,66,d),lerp(v,38,d),(1-d)*.5+n3[i]*lerp(.1,.9,d),clamp(lerp(.38,.95,d)+scr[i]*.15,.1,1)]},1.6);
  const std=(t,o)=>lit(new THREE.MeshStandardMaterial({...t,vertexColors:true,...o}));
  MAT.floor=std(floor,{normalScale:new THREE.Vector2(.7,.7)});MAT.wall=std(wallS,{});MAT.ceil=std(ceil,{});
  MAT.prop=std(grunge,{normalScale:new THREE.Vector2(.5,.5)});MAT.cloth=std(grunge,{side:THREE.DoubleSide,normalScale:new THREE.Vector2(1.2,1.2),roughness:1.3});
  MAT.metal=std(rust,{metalness:.55,normalScale:new THREE.Vector2(.6,.6)});
  MAT.glass=lit(new THREE.MeshStandardMaterial({color:0x8fb0a8,roughness:.08,metalness:.1,transparent:true,opacity:.28,vertexColors:true,depthWrite:false}));
  MAT.dark=lit(new THREE.MeshStandardMaterial({color:0x0a0b0b,roughness:.12,metalness:.3}));
}
function fbmCol(n,N,x,y){return n[((y*.22|0)%N)*N+((x*2.5|0)%N)]} // 縦に流れた汚れ

// ---------- 形をまとめる ----------
const B={};const col=new THREE.Color(),mt=new THREE.Matrix4(),base=new THREE.Matrix4(),eu=new THREE.Euler(),qu=new THREE.Quaternion();
export function add(mat,g,c,x,y,z,rx=0,ry=0,rz=0,uv=0){
  g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
  const n=g.attributes.position.count,P=g.attributes.position,Nn=g.attributes.normal;
  if(uv){if(mat==='wall')uv=2.8;const u=g.attributes.uv;for(let i=0;i<n;i++){const ax=Math.abs(Nn.getX(i)),ay=Math.abs(Nn.getY(i)),az=Math.abs(Nn.getZ(i));u.setXY(i,(ax>ay&&ax>az?P.getZ(i):P.getX(i))/uv+(mat==='wall'?0:x),(ay>ax&&ay>az?P.getZ(i):(mat==='wall'?P.getY(i)+y:P.getY(i)))/uv+(mat==='wall'?0:z))}}
  const a=new Float32Array(n*3);col.set(c);for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));
  mt.compose(new THREE.Vector3(x,y,z),qu.setFromEuler(eu.set(rx,ry,rz,'YXZ')),new THREE.Vector3(1,1,1)).premultiply(base);g.applyMatrix4(mt);(B[mat]||(B[mat]=[])).push(g);}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),rbox=(w,h,d,r=.02)=>new RoundedBoxGeometry(w,h,d,Math.max(w,h,d)>.35&&r>.015?2:1,Math.min(r,w/2.01,h/2.01,d/2.01)),cyl=(a,b,h,s=12,o=false)=>new THREE.CylinderGeometry(a,b,h,s,1,o);
const bx=(m,w,h,d,c,x,y,z,ry=0,r=.012)=>add(m,rbox(w,h,d,r),c,x,y,z,0,ry,0,.8);
const tube=(pts,r,c,m='metal')=>add(m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'catmullrom',.1),pts.length*5,r,7),c,0,0,0);
export function at(x,z,ry,f,y=0){base.compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(1,1,1));f();base.identity()}
const block=(x0,z0,x1,z1)=>{for(let z=z0+.25;z<z1;z+=C)for(let x=x0+.25;x<x1;x+=C)prop[ci(x,z)]=1};
const PRB=[];// 影用の家具の位置
function shadowBox(x,z,w,d,ry=0,k=.75){PRB.push([x,z,w,d,ry,k])}

const P={
  bed(x,z,ry,o={}){at(x,z,ry,()=>{const m='metal',c=0xb9bdb6;for(const s of[-1,1]){tube([[s*.44,.05,-1],[s*.44,.42,-1],[s*.44,.95,-1.0]],.018,c);tube([[s*.44,.05,1],[s*.44,.75,1]],.018,c);add(m,cyl(.06,.06,.035,12),0x222222,s*.44,.06,1,0,0,Math.PI/2);add(m,cyl(.06,.06,.035,12),0x222222,s*.44,.06,-1,0,0,Math.PI/2);bx(m,.03,.05,2,c,s*.44,.42,0)}
      for(const y of[.95,.75,.58])bx(m,.88,.03,.03,c,0,y,-1);for(const y of[.75,.58])bx(m,.88,.03,.03,c,0,y,1);
      bx('cloth',.86,.16,1.94,o.c||0xb5b6a4,0,.52,0,0,.05);if(!o.bare){bx('cloth',.5,.11,.32,0xc7c8bb,.03,.645,-.75,.1,.05);const g=new THREE.PlaneGeometry(.98,1.15,16,16);const p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i);p.setZ(i,.03*Math.sin(X*19+Y*7)+.02*Math.sin(Y*31-X*9)-(Math.abs(X)>.43?.13:0))}g.computeVertexNormals();add('cloth',g,o.b||0x8f9b94,.03,.64,.36,-Math.PI/2,.05,0)}});shadowBox(x,z,.9,2.05,ry)},
  gurney(x,z,ry){at(x,z,ry,()=>{const c=0x9a9f9c;for(const s of[-1,1])for(const t of[-1,1]){tube([[s*.25,.08,t*.7],[s*.22,.5,t*.5],[s*.26,.78,t*.7]],.015,c);add('metal',cyl(.07,.07,.03,12),0x1c1c1c,s*.25,.075,t*.7,0,0,Math.PI/2)}bx('metal',.6,.04,1.9,c,0,.78,0);bx('cloth',.56,.09,1.84,0x39443f,0,.84,0,0,.04);for(const s of[-1,1])tube([[s*.32,.78,-.5],[s*.33,1.0,-.45],[s*.33,1.0,.45],[s*.32,.78,.5]],.012,c)});shadowBox(x,z,.65,1.9,ry,.6)},
  iv(x,z){at(x,z,rand(0,6),()=>{const c=0xb0b4b2;tube([[0,.1,0],[0,1.85,0]],.011,c);for(let i=0;i<4;i++)tube([[0,.1,0],[Math.cos(i*1.57)*.25,.05,Math.sin(i*1.57)*.25]],.01,c);tube([[-.12,1.8,0],[0,1.86,0],[.12,1.8,0]],.007,c);bx('glass',.1,.17,.03,0xffffff,.12,1.68,0,0,.012);tube([[.12,1.6,0],[.16,1.2,.05],[.08,.9,.1],[.2,.7,.12]],.0035,0xd8d8c8,'prop')})},
  wheelchair(x,z,ry){at(x,z,ry,()=>{const c=0x8c9190;for(const s of[-1,1]){add('metal',new THREE.TorusGeometry(.29,.016,8,28),0x1a1a1a,s*.29,.3,-.1,0,Math.PI/2,0);add('metal',new THREE.TorusGeometry(.25,.007,6,28),c,s*.31,.3,-.1,0,Math.PI/2,0);for(let i=0;i<6;i++)add('metal',cyl(.003,.003,.56,4),c,s*.29,.3,-.1,i*Math.PI/6,0,0);add('metal',cyl(.07,.07,.03,12),0x1a1a1a,s*.24,.07,.36,0,0,Math.PI/2);tube([[s*.25,.95,-.36],[s*.25,.9,-.25],[s*.25,.46,-.22],[s*.25,.46,.28],[s*.24,.14,.42]],.012,c);tube([[s*.25,.72,-.2],[s*.25,.72,.15],[s*.25,.46,.2]],.011,c);bx('prop',.05,.03,.28,0x15171a,s*.25,.74,-.04);bx('prop',.14,.015,.12,0x15171a,s*.13,.12,.46)}bx('cloth',.46,.04,.42,0x23303a,0,.47,.02,0,.02);bx('cloth',.46,.44,.035,0x23303a,0,.72,-.23,0,.02)});shadowBox(x,z,.6,.7,ry,.6)},
  desk(x,z,ry,o={}){const w=o.w||1.5;at(x,z,ry,()=>{bx('prop',w,.035,.7,o.c||0x8d8a7d,0,.72,0);bx('metal',.42,.62,.62,o.m||0x7d8380,-w/2+.25,.37,0);for(let i=0;i<3;i++){bx('metal',.39,.18,.012,0x8b918e,-w/2+.25,.16+i*.2,.315);bx('metal',.12,.015,.02,0x3a3c3c,-w/2+.25,.2+i*.2,.328)}bx('metal',.03,.7,.6,o.m||0x7d8380,w/2-.03,.36,0);bx('metal',w-.5,.4,.015,o.m||0x7d8380,.2,.5,-.3);
      if(o.pc){bx('prop',.4,.33,.34,0xa8a593,.1,.94,-.1,.15,.03);bx('dark',.32,.24,.01,0,.075,.955,.075,.15);bx('prop',.42,.025,.15,0x9d9a89,.12,.752,.2,.1);bx('prop',.055,.03,.09,0x9d9a89,.43,.755,.2)}
      for(let i=0;i<(o.paper??5);i++)bx('prop',.21,.003+.004*i,.29,pick([0xc9c5b0,0xbdb9a6,0xd2cfbe]),rand(-w/2+.2,w/2-.2),.742+i*.002,rand(-.2,.2),rand(-1,1),.0005)});shadowBox(x,z,w,.72,ry)},
  chair(x,z,ry,fall){at(x,z,ry,()=>{const o=fall?1.5:0;const g=[];const A=(w,h,d,c,X,Y,Z,m='cloth')=>{const q=new THREE.Vector3(X,Y,Z).applyAxisAngle(new THREE.Vector3(1,0,0),o);add(m,rbox(w,h,d,.02),c,q.x,q.y+(fall?.24:0),q.z,o,0,0,.8)};A(.44,.06,.42,0x3c4a48,0,.46,0);A(.42,.36,.05,0x3c4a48,0,.78,-.2);for(const s of[-1,1]){A(.025,.46,.025,0x555a58,s*.19,.23,.18,'metal');A(.025,.96,.025,0x555a58,s*.19,.48,-.2,'metal')}});shadowBox(x,z,.45,.45,ry,.5)},
  shelf(x,z,ry,o={}){const w=o.w||1,h=o.h||1.9;at(x,z,ry,()=>{const c=o.c||0x868c89;for(const s of[-1,1])bx('metal',.03,h,.4,c,s*(w/2-.015),h/2,0);bx('metal',w,h,.015,c,0,h/2,-.195);const n=o.n||5;for(let i=0;i<n;i++){const y=.08+i*(h-.1)/(n-1);bx('metal',w-.04,.025,.39,c,0,y,0);if(i<n-1&&!o.empty){let X=-w/2+.1;while(X<w/2-.1){const k=Math.random();if(k<.28){X+=rand(.05,.16);continue}
          if(o.files){const bw=rand(.03,.07);bx('prop',bw,.27,.22,pick([0x34506a,0x6e2b27,0x9a957f,0x3d5a43,0x222222]),X,y+.15,rand(-.03,.03),rand(-.04,.04),.004);X+=bw+.006}
          else if(k<.65){const r=rand(.022,.045),hh=rand(.09,.2);add(Math.random()<.4?'glass':'prop',cyl(r,r,hh,12),pick([0x7a4a1e,0xd6d4c6,0x3f6b5a,0xc7c1a4]),X,y+.013+hh/2,rand(-.08,.1),0,0,0,.4);add('prop',cyl(r*.55,r*.55,.03,10),0xe6e4da,X,y+hh+.026,0);X+=r*2+.03}
          else{const bw=rand(.08,.2),bh=rand(.06,.2);bx('prop',bw,bh,rand(.1,.25),pick([0xb9b19a,0x9fb0b0,0xc9c5b8,0x8c4038]),X+bw/2,y+.013+bh/2,rand(-.05,.05),rand(-.2,.2),.006);X+=bw+.03}}}}
      if(o.glass){for(const s of[-1,1]){bx('glass',w/2-.03,h-.1,.006,0xffffff,s*(w/4),h/2,.2);bx('metal',.02,.12,.02,0x333333,s*.04,h/2,.215)}}});shadowBox(x,z,w,.42,ry)},
  locker(x,z,ry,n=3){at(x,z,ry,()=>{for(let i=0;i<n;i++){const X=(i-(n-1)/2)*.4;bx('metal',.385,1.8,.45,0x66736f,X,.92,0);bx('metal',.35,1.68,.015,0x71807b,X,.92,.23);for(let k=0;k<4;k++)bx('metal',.18,.012,.01,0x22282a,X,1.55+k*.04,.24);bx('metal',.02,.1,.03,0x2a2d2d,X+.12,.95,.245)}});shadowBox(x,z,n*.4,.46,ry)},
  curtain(x0,z0,x1,z1){const L=Math.hypot(x1-x0,z1-z0),ry=-Math.atan2(z1-z0,x1-x0);at((x0+x1)/2,(z0+z1)/2,ry,()=>{tube([[-L/2,2.3,0],[L/2,2.3,0]],.012,0xa0a5a2);const g=new THREE.PlaneGeometry(L,1.85,Math.ceil(L*40),10),p=g.attributes.position,s=rand(0,9);for(let i=0;i<p.count;i++){const X=p.getX(i),y=p.getY(i);p.setZ(i,(.035+.02*(.9-y)*.5)*Math.sin(X*26+s+Math.sin(X*5)*1.5)+.01*Math.sin(X*61))}g.computeVertexNormals();add('cloth',g,pick([0x8da398,0x9aa79b]),0,1.36,0)})},
  bench(x,z,ry){at(x,z,ry,()=>{for(let i=0;i<3;i++){bx('prop',.48,.05,.44,0x56756f,(i-1)*.52,.42,0,0,.025);bx('prop',.48,.4,.04,0x56756f,(i-1)*.52,.68,-.22,0,.02)}bx('metal',1.6,.04,.05,0x3c4040,0,.37,0);for(const s of[-1,1]){bx('metal',.04,.37,.04,0x3c4040,s*.6,.18,0);bx('metal',.04,.03,.5,0x3c4040,s*.6,.015,0)}});shadowBox(x,z,1.6,.5,ry)},
  oxygen(x,z,y=0){at(x,z,0,()=>{add('metal',cyl(.11,.11,1.1,18),0x20242a,0,.56,0,0,0,0,.6);add('metal',new THREE.SphereGeometry(.11,16,8,0,6.3,0,1.57),0x20242a,0,1.11,0);add('metal',cyl(.03,.03,.12,8),0xb08a3a,0,1.26,0)},y)},
  paper(x,z){add('prop',new THREE.PlaneGeometry(.21,.29),pick([0xb9b5a2,0xa9a593,0xc5c2b2]),x,.006+Math.random()*.004,z,-Math.PI/2,0,rand(0,6))},
  crate(x,z,s=.8,y=0){at(x,z,rand(-.1,.1),()=>{bx('prop',s,s,s,0x75603f,0,s/2,0,0,.008);for(const a of[-1,1])for(const f of[-1,1]){bx('prop',s+.02,.09,.03,0x8a734d,0,s/2+a*(s/2-.05),f*s/2);bx('prop',.03,.09,s+.02,0x8a734d,f*s/2,s/2+a*(s/2-.05),0)}},y);if(!y)shadowBox(x,z,s,s)},
};
export const LAMPS=[];// {x,z,ch:0常時/1停電後/2点滅,p}
export const TANKS=[];
export const signs=[];
function lampFix(x,z,ry,ch,p=1,mesh=true){LAMPS.push({x,z,ch,p,ry,mesh})}
const signMat=(t,e)=>lit(new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:e,roughness:.5}));
function sign(g,x,y,z,ry,w,h,draw,e=.02){const t=textTex(Math.round(256*w/Math.max(w,h)*2),Math.round(256*h/Math.max(w,h)*2),draw);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),signMat(t,e));m.position.set(x,y,z);m.rotation.y=ry;g.add(m);signs.push(m);return m}

export let setBoard=null;
export function buildWorld(scene,code,q){
  const G=new THREE.Group();scene.add(G);const old=Math.random;const RR=seeded(42);Math.random=RR; // 毎回同じ配置
  // 床・天井・壁
  const quad=(mat,p,n,uv,c)=>{const g=new THREE.BufferGeometry();const P=[p[0],p[1],p[2],p[0],p[2],p[3]],V=[uv[0],uv[1],uv[2],uv[0],uv[2],uv[3]];g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));g.setAttribute('normal',new THREE.Float32BufferAttribute([n,n,n,n,n,n].flat(),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(V.flat(),2));
    const a=[];for(let i=0;i<6;i++)a.push(...c);g.setAttribute('color',new THREE.Float32BufferAttribute(a,3));(B[mat]||(B[mat]=[])).push(g)};
  const fl=(x0,z0,x1,z1,c,h)=>{quad('floor',[[x0,0,z0],[x0,0,z1],[x1,0,z1],[x1,0,z0]],[0,1,0],[[x0/2.4,z0/2.4],[x0/2.4,z1/2.4],[x1/2.4,z1/2.4],[x1/2.4,z0/2.4]],c);quad('ceil',[[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]],[0,-1,0],[[x0/2.4,z0/2.4],[x1/2.4,z0/2.4],[x1/2.4,z1/2.4],[x0/2.4,z1/2.4]],c)};
  for(const k in ROOMS){const R=ROOMS[k];fl(...[R.r[0],R.r[1],R.r[2],R.r[3]],R.t,HT)}
  for(const d of DOORS){const w=d.d==='h'?[d.x-.5,d.z-.25,d.x+.5,d.z+.25]:[d.x-.25,d.z-.5,d.x+.25,d.z+.5];fl(...w,[.8,.8,.8],DH)}
  // 壁の面：格子の境目をつなげて長い板にする
  const isD=c=>c>=0&&doorAt[c]>=0,isO=c=>c>=0&&!wall[c];
  const face=(ax,line,s,e,dir,y0,y1,tint)=>{const n=ax==='z'?[0,0,dir]:[dir,0,0];const p=(a,y)=>ax==='z'?[a,y,line]:[line,y,a];const f=ax==='z'?dir>0:dir<0;const a=f?s:e,b=f?e:s;const u=v=>v/2.8;
    quad('wall',[p(a,y0),p(b,y0),p(b,y1),p(a,y1)],n,[[u(a),y0/2.8],[u(b),y0/2.8],[u(b),y1/2.8],[u(a),y1/2.8]],tint)};
  for(const ax of['z','x']){const A=ax==='z'?H:W,Bn=ax==='z'?W:H;for(const dir of[1,-1])for(let l=1;l<A-1;l++){let run=null;for(let k=0;k<=Bn;k++){let key='',t=null;if(k<Bn){const c=ax==='z'?l*W+k:k*W+l,n=ax==='z'?c-dir*W:c-dir; // n=壁側
            if(isO(c)){const x=X0+((ax==='z'?k:l)+.5)*C,z=Z0+((ax==='z'?l:k)+.5)*C;const rm=roomAt(x,z);t=rm?ROOMS[rm].t:[.8,.8,.8];if(isD(c)){if(!isO(n))key='d'}else if(isD(n))key='t'+rm;else if(!isO(n))key='w'+rm}}
        if(run&&run.key!==key){const s=(ax==='z'?X0:Z0)+run.s*C,e=(ax==='z'?X0:Z0)+k*C,line=(ax==='z'?Z0:X0)+(dir>0?l:l+1)*C;const y=run.key[0]==='w'?[0,HT]:run.key[0]==='d'?[0,DH]:[DH,HT];face(ax,line,s,e,dir,y[0],y[1],run.t);
          if(run.key[0]==='w'){const L=e-s,m=(s+e)/2;ax==='z'?bx('prop',L,.1,.02,0x2f3633,m,.05,line+dir*.01):bx('prop',.02,.1,L,0x2f3633,line+dir*.01,.05,m)}run=null}
        if(!run&&key)run={key,s:k,t}}}}
  // 扉の枠と扉
  for(const d of DOORS){const rot=d.d==='h'?0:Math.PI/2;at(d.x,d.z,rot,()=>{for(const s of[-1,1])bx('metal',.05,DH,.56,0x4c5653,s*.485,DH/2,0);bx('metal',1.02,.05,.56,0x4c5653,0,DH-.025,0)});
    const g=new THREE.Group();g.position.set(d.x,0,d.z);g.rotation.y=rot;const piv=new THREE.Group();piv.position.set(-.455,0,0);g.add(piv);const tmp=B.metal,tg=B.glass,td=B.dark;B.metal=[];B.glass=[];B.dark=[];
    const c={dir:0x4a2f1e,mach:0x5b5148,dock:0x6b5a3a,op:0x7d9490}[d.id]||0x6f8a82;const win=!['dir','mach','dock'].includes(d.id);
    if(win){bx('metal',.9,1.25,.05,c,.455,.65,0);bx('metal',.9,.33,.05,c,.455,1.905,0);bx('metal',.25,.48,.05,c,.125,1.5,0);bx('metal',.25,.48,.05,c,.785,1.5,0);bx('glass',.42,.48,.012,0xffffff,.455,1.5,0)}else{bx('metal',.9,2.05,.05,c,.455,1.04,0);for(const y of[.6,1.5])bx('metal',.7,.7,.062,c,.455,y,0)}
    for(const s of[-1,1]){bx('metal',.12,.02,.02,0xc0c2be,.8,1.0,s*.06);bx('metal',.05,.16,.012,0x9a9c98,.84,1.0,s*.03);bx('metal',.86,.2,.006,0x8f9693,.455,.14,s*.028)}
    for(const k of['metal','glass','dark'])if(B[k].length){const m=new THREE.Mesh(mergeGeometries(B[k]),MAT[k]);m.castShadow=k==='metal';m.receiveShadow=true;piv.add(m)}
    B.metal=tmp;B.glass=tg;B.dark=td;G.add(g);d.piv=piv;d.g=g;
    if(['ward','op','drug','dock','dir'].includes(d.id)){const s=d.id==='dir'?1:-1;const lm=new THREE.Mesh(new THREE.BoxGeometry(.05,.03,.02),new THREE.MeshBasicMaterial({color:0xff2010}));lm.position.set(d.x+.62,1.35,d.z+s*.27);G.add(lm);d.led=lm;at(d.x+.62,d.z+s*.26,0,()=>{bx('prop',.12,.2,.03,0x2a2d2c,0,1.27,0)});if(d.id==='op')sign(G,d.x+.62,1.235,d.z+s*.278,s>0?0:Math.PI,.09,.11,(g,w,h)=>{g.fillStyle='#1a1d1c';g.fillRect(0,0,w,h);g.fillStyle='#b9c2bb';g.font='bold '+h*.2+'px sans-serif';g.textAlign='center';'123456789*0#'.split('').forEach((c,i)=>g.fillText(c,w*(.2+.3*(i%3)),h*(.22+.24*(i/3|0))))},.12)}}
  const plate=(d,txt,s,sub)=>{const D=DOORS.find(q=>q.id===d);const X=D.x-(D.d==='h'?.95:0);sign(G,X,1.75,D.z+s*.262,s>0?0:Math.PI,.52,.2,(g,w,h)=>{g.fillStyle='#c9ccc0';g.fillRect(0,0,w,h);g.fillStyle='#2d5a50';g.fillRect(0,h*.86,w,h*.14);g.fillStyle='#1c2422';g.textAlign='center';g.font=`700 ${h*.38}px "Hiragino Sans","Noto Sans JP",sans-serif`;g.fillText(txt,w/2,h*.5,w*.92);g.font=`500 ${h*.17}px sans-serif`;g.fillText(sub,w/2,h*.75);g.fillStyle='rgba(70,45,20,.25)';for(let i=0;i<14;i++)g.fillRect(rand(0,w),rand(0,h),rand(2,30),rand(1,5))})};
  plate('guard','警備室',1,'SECURITY');plate('exam','診察室',1,'EXAMINATION');plate('wc','洗面所',1,'WASHROOM');plate('nurse','ナースステーション',1,'NURSE STATION');plate('mach','機械室',1,'MACHINE ROOM');plate('ward','第三病棟',-1,'WARD 3');plate('op','手術室',-1,'OPERATING ROOM');plate('drug','薬品庫',-1,'PHARMACY');plate('dock','搬送ホール',-1,'LIFT HALL');plate('dir','院長室',1,'DIRECTOR');

  // ---- 部屋ごとの家具 ----
  // 警備室（安全な部屋）
  P.desk(1.3,7.1,0,{pc:1,w:1.8});block(0,6.5,2.5,7.5);P.chair(1.4,8.1,2.6);P.locker(4.7,8,-Math.PI/2,4);block(4.5,7,5,9);P.shelf(.3,10,Math.PI/2,{w:1.4,files:1});block(0,9.5,.5,11);
  at(3.4,6.75,0,()=>{for(let i=0;i<3;i++)for(let j=0;j<2;j++){bx('prop',.42,.34,.36,0x24282a,(i-1)*.46,1.55+j*.38,0,0,.02);bx('dark',.35,.26,.01,0,(i-1)*.46,1.55+j*.38,.18)}bx('metal',1.5,.04,.4,0x555b58,0,1.34,0)});
  bx('cloth',.85,.3,1.9,0x48403a,4.4,.25,10.4,0,.08);shadowBox(4.4,10.4,.9,1.9);block(4,9.5,5,11.5);
  // 診察室
  P.desk(7,6.1,0,{pc:1});block(6,5.5,8,6.5);P.chair(7.2,7.1,2.9);P.chair(8.6,7.6,1,1);P.bed(11.4,7.6,0,{bare:1,c:0x46524c});block(11,6.5,12,8.5);P.curtain(10.4,6.2,10.4,8.7);P.shelf(5.75,9.6,Math.PI/2,{glass:1,w:1.6});block(5.5,8.5,6,10.5);P.iv(10.7,9.2);at(8.8,5.55,0,()=>{bx('prop',.75,1,.04,0xd9ddd6,0,1.6,0);bx('metal',.8,1.05,.03,0x50585a,0,1.6,-.012)});
  sign(G,8.8,1.6,5.575,0,.7,.95,(g,w,h)=>{g.fillStyle='#dfe8e4';g.fillRect(0,0,w,h);g.fillStyle='#0c1216';g.fillRect(w*.05,h*.04,w*.9,h*.92);const r=(x,y,a,b,al)=>{g.fillStyle=`rgba(190,215,225,${al})`;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()};r(w*.5,h*.22,w*.16,h*.12,.6);r(w*.5,h*.31,w*.09,h*.05,.5);for(let i=0;i<9;i++){g.strokeStyle='rgba(190,215,225,.42)';g.lineWidth=w*.014;for(const s of[-1,1]){g.beginPath();g.moveTo(w*.5,h*(.42+i*.045));g.quadraticCurveTo(w*(.5+s*.4),h*(.4+i*.045),w*(.5+s*.27),h*(.5+i*.05));g.stroke()}r(w*.5,h*(.42+i*.055),w*.035,h*.018,.7)}for(const s of[-1,1]){g.fillStyle='#0c1216';g.beginPath();g.ellipse(w*(.5+s*.065),h*.215,w*.04,h*.025,0,0,7);g.fill()}},.5);
  // 洗面所
  for(let i=0;i<3;i++){const x=13.1+i*.95;at(x,6.3,0,()=>{bx('prop',.55,.14,.42,0xd5d8d2,0,.8,0,0,.06);bx('dark',.4,.01,.28,0,0,.872,.02);tube([[0,.87,-.17],[0,1.02,-.16],[0,1.02,-.04],[0,.98,-.02]],.012,0xb9bdb9);tube([[0,.75,0],[0,.4,0],[0,.4,-.2]],.02,0xa9ada9);bx('metal',.6,.75,.01,0x9aa,0,1.55,-.28);bx('dark',.55,.7,.012,0,0,1.55,-.276)})}block(12.5,6,15.5,6.5);
  for(let i=0;i<2;i++){const z=8.3+i*1.5;at(16,z+.7,0,()=>{bx('prop',.4,.4,.55,0xd8dad4,.15,.2,0,0,.09);bx('prop',.2,.45,.42,0xd8dad4,.38,.62,0,0,.04)});bx('prop',1.35,1.75,.04,0x7f918b,15.85,1.0,z)}bx('prop',1.35,1.75,.04,0x7f918b,15.85,1.0,11.3);block(16,8.5,16.5,11.5);
  // ナースステーション
  at(20.7,7.9,0,()=>{bx('prop',4.6,1.0,.12,0x8c9a90,0,.5,.3);bx('prop',4.7,.05,.5,0xb7ab8e,0,1.03,.2);bx('prop',4.6,.04,.7,0xa9a595,0,.72,-.12)});shadowBox(20.7,7.9,4.6,.9);block(18.5,7.5,23,8.5);
  at(19.6,7.75,0,()=>{bx('prop',.4,.33,.34,0xa8a593,0,.92,0,.3,.03);bx('dark',.32,.24,.01,0,.05,.93,-.17,.3)});P.shelf(18,6.75,0,{files:1,w:1.8});P.shelf(20,6.75,0,{files:1,w:1.8});P.shelf(22.6,6.75,0,{glass:1,w:1.8});block(17,6.5,23.5,7);P.chair(21.5,7.3,.4);P.gurney(18,10.6,1.45);block(17,10,19,11);
  // 廊下
  P.bench(4.6,14.6,Math.PI);block(4,14.5,5.5,15);P.wheelchair(11.3,14.2,2.3);block(11,14,11.5,14.5);P.gurney(19.2,12.55,Math.PI/2+.06);block(18,12,20,13);P.bench(27.2,14.6,Math.PI);block(26.5,14.5,28,15);P.iv(20.5,12.5);P.crate(35.4,12.6);P.crate(35.45,13.5,.7);block(35,12,36,14);P.locker(35.6,14.6,Math.PI,2);block(35,14.5,36,15);P.gurney(26.9,5,.04);block(26.5,4,27.5,6);P.wheelchair(25.5,7.4,1.2);
  // 病棟：ベッド8台
  for(let i=0;i<4;i++){const x=1.5+i*3;P.bed(x,24.9,Math.PI,{bare:i===2});block(x-.5,24,x+.5,26);if(i<3)P.curtain(x+1.5,23.6,x+1.5,25.9);P.iv(x+.75,25.4)}
  for(let i=0;i<4;i++){if(i===1||i===2)continue;const x=1.5+i*3;P.bed(x,16.6,0,{bare:i===3});block(x-.5,15.5,x+.5,17.5);P.curtain(x+(i?-1.4:1.4),15.6,x+(i?-1.4:1.4),18)}
  P.shelf(11.75,21,-Math.PI/2,{w:1.4});block(11.5,20,12,22);P.desk(2,20.6,Math.PI/2,{w:1.4,paper:9});block(1.5,20,2.5,21.5);P.wheelchair(8.6,20.4,.6);block(8.5,20,9,20.5);
  const board=(g,w,h)=>{g.save();g.fillStyle='#d5d9d3';g.fillRect(0,0,w,h);g.strokeStyle='#7d8583';g.lineWidth=8;g.strokeRect(0,0,w,h);g.fillStyle='#22303a';g.font=`700 ${h*.1}px sans-serif`;g.fillText('第三病棟　入院記録',w*.05,h*.15);g.font=`600 ${h*.082}px sans-serif`;const t=['三〇一　久我　　　　21時10分','三〇二　相沢　　　　22時45分','三〇三　小夜　　　　'+`${code.slice(0,2)}時${code.slice(2)}分`,'三〇四　（空き）'];t.forEach((s,i)=>{g.fillStyle=i===2?'#8c1410':'#22303a';g.fillText(s,w*.06,h*(.34+i*.15))});g.strokeStyle='#8c1410';g.lineWidth=5;g.beginPath();g.ellipse(w*.47,h*.61,w*.44,h*.075,-.01,0,7);g.stroke();g.fillStyle='rgba(120,10,8,.7)';for(let i=0;i<40;i++){g.beginPath();g.arc(w*(.8+rand(-.15,.2)),h*(.85+rand(-.12,.1)),rand(1,9),0,7);g.fill()}g.restore()};
  const bs=sign(G,.02,1.65,20.6,Math.PI/2,1.5,.95,board,.10);setBoard=c=>{code=c;const cv=bs.material.map.image;board(cv.getContext('2d'),cv.width,cv.height);bs.material.map.needsUpdate=true};
  // 手術室
  at(16.2,20,0,()=>{bx('metal',.5,.75,.6,0x7c8482,0,.38,0,0,.04);bx('metal',.66,.05,2,0xa3aaa8,0,.8,0);bx('cloth',.62,.09,1.95,0x23423c,0,.86,0,0,.04)});shadowBox(16.2,20,.7,2);block(16,19,16.5,21);
  at(16.2,19.8,.3,()=>{tube([[0,2.8,.6],[0,2.4,.6],[0,2.25,.1]],.03,0xc2c6c2);add('metal',cyl(.12,.42,.16,28),0xc9ccc8,0,2.2,0);for(let i=0;i<6;i++)add('prop',cyl(.07,.07,.02,14),0xf4f1e2,Math.cos(i*1.05)*.24,2.115,Math.sin(i*1.05)*.24)});
  P.shelf(12.8,18,Math.PI/2,{glass:1,w:1.8});block(12.5,17,13,19);P.shelf(12.8,20.4,Math.PI/2,{glass:1,w:1.8});block(12.5,19.5,13,21.5);
  at(17.4,20.6,.3,()=>{bx('metal',.5,.02,.7,0xaab0ae,0,.85,0);for(const s of[-1,1])for(const t of[-1,1])bx('metal',.02,.85,.02,0xaab0ae,s*.23,.42,t*.33);for(let i=0;i<7;i++)bx('metal',.012,.006,.17,0xd5d9d8,-.18+i*.055,.865,rand(-.06,.06),rand(-.15,.15),.002)});P.iv(15.2,19.2);
  at(15,21.2,.6,()=>{bx('prop',.5,1.1,.45,0xb4b8ae,0,.6,0,0,.03);bx('dark',.36,.24,.01,0,0,.95,.23);for(let i=0;i<4;i++)add('metal',cyl(.025,.025,.03,12),0x222222,-.14+i*.09,.72,.235,Math.PI/2)});shadowBox(15,21.2,.5,.5);P.gurney(18.9,23,Math.PI/2);block(18,22.5,20,23.5);
  // 薬品庫
  P.shelf(20.75,17.5,Math.PI/2,{w:1.9});P.shelf(20.75,19.5,Math.PI/2,{w:1.9});P.shelf(24.75,17.3,-Math.PI/2,{w:1.9,glass:1});P.shelf(24.75,19.4,-Math.PI/2,{w:1.9});P.shelf(22.75,18.4,Math.PI/2,{w:1.9});block(20.5,16.5,21,20.5);block(24.5,16,25,20.5);block(22.5,17.5,23,19.5);P.crate(24,20.1,.6);block(23.5,20,24.5,20.5);
  // 機械室
  at(34.6,5,0,()=>{bx('metal',2.2,1.7,1,0x4e5a4a,0,.9,0,0,.04);add('metal',cyl(.42,.42,1.9,24),0x5e6a58,0,1.75,0,0,0,Math.PI/2);for(let i=0;i<4;i++)add('metal',cyl(.05,.05,.02,16),0xd8d8cc,-.6+i*.35,1.2,.51,Math.PI/2)});shadowBox(34.6,5,2.2,1.2);block(33.5,4,36,5.5);
  at(29.6,4.3,0,()=>{for(let i=0;i<3;i++){bx('metal',.75,1.9,.4,0x707773,(i-1)*.78,.95,0,0,.01);bx('metal',.68,1.75,.02,0x7b837f,(i-1)*.78,.97,.2);bx('metal',.03,.14,.04,0x222222,(i-1)*.78+.26,1,.22)}});shadowBox(29.6,4.3,2.4,.45);block(28.5,4,31,4.5);
  for(const[y,r,c]of[[2.55,.09,0x6b5a4a],[2.3,.06,0x5a6a66],[2.62,.05,0x7a4038]])tube([[28,y,6+r*9],[31,y,6+r*9],[34,y,6+r*9],[36,y,6+r*9]],r,c);for(const x of[28.3,35.7])tube([[x,0,8.5],[x,2.8,8.5]],.08,0x5a6a66);P.crate(28.6,10.8,.9);P.crate(28.6,10.8,.55,.9);block(28,10,29,11.5);
  // 廊下の天井の管と、たれたケーブル
  tube([[0,2.66,12.3],[12,2.66,12.3],[24,2.66,12.3],[36,2.66,12.3]],.06,0x6d736c);tube([[0,2.7,12.48],[18,2.7,12.48],[36,2.7,12.48]],.03,0x7a4a38);for(const x of[7.7,17.5,24])tube([[x,2.8,13.3],[x+.1,2.2+Math.random()*.2,13.4],[x+.35,2.0,13.5],[x+.5,2.35,13.45],[x+.75,2.8,13.4]],.01,0x101010,'prop');
  // 院長室
  P.desk(22,-2.4,0,{w:2.2,c:0x3d2515,m:0x3a2416,paper:8});block(21,-3,23,-2);bx('cloth',.7,.6,.6,0x3a1712,22,.4,-3.35,0,.08);bx('cloth',.7,.75,.16,0x3a1712,22,1.0,-3.62,0,.07);for(const x of[18.2,19.9,24.2,25.9])P.shelf(x,-3.75,0,{files:1,w:1.6,h:2.2,c:0x3a2618,n:6});block(17,-4,21,-3.5);block(23.5,-4,27,-3.5);at(18.2,-.6,Math.PI/2,()=>{bx('cloth',2,.42,.85,0x42201a,0,.24,0,0,.1);bx('cloth',2,.5,.22,0x42201a,0,.62,-.34,0,.08);for(const s of[-1,1])bx('cloth',.22,.3,.85,0x42201a,s*.95,.55,0,0,.08)});shadowBox(18.2,-.6,.9,2.1);block(17.5,-1.5,18.5,.5);bx('prop',.6,.4,1.1,0x3d2515,19.6,.2,-.6,0,.02);shadowBox(19.6,-.6,.6,1.1);block(19.5,-1,20,0);
  // 搬送ホール（ボス戦）：柱と木箱
  for(const[x,z]of[[28.5,19],[34,19],[28.5,25],[34,25]]){bx('wall',.7,2.8,.7,0xbfc0b8,x,1.4,z,0,.02);shadowBox(x,z,.75,.75);const X=Math.floor(x*2)/2,Z=Math.floor(z*2)/2;for(const a of[-.25,.25])for(const b of[-.25,.25]){wall[ci(x+a,z+b)]=1}}
  P.crate(26.2,21.6,.9);P.crate(26.2,22.5,.8);block(25.5,21,26.5,23);P.crate(36.4,17,.9);P.crate(36.4,17,.6,.9);block(36,16.5,37,17.5);P.gurney(31.2,22,.5);block(30.5,21.5,31.5,22.5);
  // エレベーター
  at(31.25,28.98,Math.PI,()=>{bx('metal',2.6,2.5,.1,0x4a4f4e,0,1.25,-.02);bx('dark',2.2,2.2,.04,0,0,1.1,.04)});
  const lift=[];for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(1.08,2.2,.05),MAT.metal);const cc=new Float32Array(m.geometry.attributes.position.count*3).fill(.42);m.geometry.setAttribute('color',new THREE.BufferAttribute(cc,3));m.position.set(31.25+s*.54,1.1,28.9);m.userData.s=s;m.receiveShadow=true;G.add(m);lift.push(m)}
  sign(G,31.25,2.38,28.9,Math.PI,.7,.18,(g,w,h)=>{g.fillStyle='#101312';g.fillRect(0,0,w,h);g.fillStyle='#e8a13a';g.textAlign='center';g.font=`700 ${h*.6}px sans-serif`;g.fillText('地上　▲',w/2,h*.72)},.9);
  const lb=new THREE.PointLight(0xfff0d0,0,9,1.6);lb.position.set(31.25,1.9,28.2);G.add(lb);
  // 案内板・ポスター・時計
  const guide=(x,t,ry)=>sign(G,x,2.45,13.5,ry,1.3,.3,(g,w,h)=>{g.fillStyle='#0d2a22';g.fillRect(0,0,w,h);g.fillStyle='#bfe8d2';g.textAlign='center';g.font=`700 ${h*.45}px sans-serif`;g.fillText(t,w/2,h*.65,w*.94)},.22);
  for(const[x,a,b]of[[8,'病棟　手術室　▲','▲　警備室'],[24.8,'機械室　搬送ホール　▲','▲　診察室　病棟']]){guide(x-.02,a,-Math.PI/2);guide(x+.02,b,Math.PI/2);for(const s of[-1,1])bx('metal',.015,.22,.015,0x777777,x,2.7,13.5+s*.5)}
  const poster=(x,y,z,ry,t,s,c)=>sign(G,x,y,z,ry,.5,.7,(g,w,h)=>{g.fillStyle='#c8c4ae';g.fillRect(0,0,w,h);g.fillStyle=c;g.fillRect(0,0,w,h*.3);g.fillStyle='#eee9d5';g.textAlign='center';g.font=`800 ${h*.1}px sans-serif`;g.fillText(t,w/2,h*.19,w*.9);g.fillStyle='#2a2a26';g.font=`600 ${h*.05}px sans-serif`;s.forEach((l,i)=>g.fillText(l,w/2,h*(.75+i*.075),w*.9));g.strokeStyle=c;g.lineWidth=6;g.beginPath();g.arc(w/2,h*.5,h*.12,0,7);g.stroke();g.fillRect(w/2-4,h*.42,8,h*.1);g.fillStyle='rgba(60,40,20,.22)';for(let i=0;i<30;i++){g.beginPath();g.arc(rand(0,w),rand(0,h),rand(2,26),0,7);g.fill()}});
  poster(11.2,1.6,12.01,0,'発熱のある方へ',['受付で声をかけてください','そのまま奥へ進まないでください'],'#7d2a22');poster(24,1.6,12.01,0,'面会禁止',['第三病棟は当分のあいだ','面会をお断りします'],'#5a1c18');poster(13.6,1.6,14.99,Math.PI,'手洗い・消毒',['一回三十秒','爪のあいだも忘れずに'],'#2d5a50');poster(27.49,1.6,8,-Math.PI/2,'夜間は施錠',['院長室に用のある方は','警備室へ'],'#33455a');
  // 散らばった紙
  for(let i=0;i<70;i++){const r=pick(['main','main','exam','nurse','ward','dir','vcor','guard']),q=ROOMS[r].r;P.paper(rand(q[0]+.3,q[2]-.3),rand(q[1]+.3,q[3]-.3))}

  // ---- 明かり ----
  for(let i=0;i<7;i++)lampFix(3+i*5,13.5,Math.PI/2,i===2||i===5?2:1,1);
  LAMPS.push({x:9,z:13.5,ch:0,p:.35},{x:21,z:13.5,ch:0,p:.3},{x:32.5,z:13.5,ch:0,p:.4},{x:26.2,z:7,ch:0,p:.28});
  lampFix(2.5,9,0,0,1.15);lampFix(8.7,8.5,0,1);lampFix(14.4,8.7,0,2);LAMPS.push({x:8.8,z:6.1,ch:0,p:.5},{x:13.8,z:7,ch:0,p:.25});lampFix(19,9.4,Math.PI/2,1);lampFix(22.5,9.4,Math.PI/2,2);LAMPS.push({x:22.5,z:9,ch:0,p:.25});lampFix(26.2,4.5,0,2);lampFix(26.2,9.5,0,1);
  lampFix(20,-1.5,Math.PI/2,1,.8);lampFix(25,-1.5,Math.PI/2,1,.8);LAMPS.push({x:22,z:-2.2,ch:0,p:.6});lampFix(30.5,7.5,0,1);lampFix(34,7.5,0,1);LAMPS.push({x:30,z:5.6,ch:0,p:.55});
  for(const x of[3,9])for(const z of[18.5,23])lampFix(x,z,Math.PI/2,x===9&&z===18.5?2:1,.8);LAMPS.push({x:2,z:20.6,ch:0,p:.6},{x:9,z:24,ch:0,p:.25},{x:6,z:17,ch:0,p:.25});
  LAMPS.push({x:16.2,z:19.8,ch:1,p:1.7});lampFix(14,17,0,1,.5);LAMPS.push({x:18.5,z:22.5,ch:2,p:.6});lampFix(21.8,18,0,1);lampFix(23.8,18,0,1);
  for(const x of[28,31.2,34.6])for(const z of[17.8,22,26.5])lampFix(x,z,Math.PI/2,(x===28&&z===22)||(x>34&&z>26)?2:1,.75);LAMPS.push({x:31.2,z:28,ch:0,p:.5});
  const tubeOn={},lg=new THREE.BoxGeometry(.07,.035,1.15);for(const l of LAMPS)if(l.mesh){at(l.x,l.z,l.ry,()=>{bx('prop',.24,.06,1.25,0xc3c6bf,0,HT-.03,0);});(tubeOn[l.ch]||(tubeOn[l.ch]=[])).push(l)}
  const lampM={};for(const ch in tubeOn){const m=new THREE.MeshBasicMaterial({color:0});const im=new THREE.InstancedMesh(lg,m,tubeOn[ch].length*2);let k=0;const M=new THREE.Matrix4();for(const l of tubeOn[ch])for(const s of[-.06,.06]){M.makeRotationY(l.ry);M.setPosition(l.x+Math.cos(l.ry)*s,HT-.075,l.z-Math.sin(l.ry)*s);im.setMatrixAt(k++,M)}G.add(im);lampM[ch]=m}
  // ---- まとめる ----
  for(const k in B){const by={};for(const g of B[k]){g.computeBoundingBox();const b=g.boundingBox;let r=roomAt((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2)||'x';if(r==='main')r+=Math.floor((b.min.x+b.max.x)/24);(by[r]||(by[r]=[])).push(g)}
    for(const r in by){const m=new THREE.Mesh(mergeGeometries(by[r]),MAT[k]);m.receiveShadow=true;m.castShadow=['prop','metal','cloth'].includes(k);if(k==='glass')m.renderOrder=3;G.add(m)}B[k]=[]}
  // 酸素ボンベ（撃つと爆発）
  for(const[x,z]of[[30.5,16.2],[36.6,21],[25.9,26.5],[33.2,28.4],[34.9,10.9],[26,12.35],[11.4,18.6]]){P.oxygen(0,0);const g=new THREE.Group();const m=new THREE.Mesh(mergeGeometries(B.metal),MAT.metal);B.metal=[];m.castShadow=m.receiveShadow=true;g.add(m);g.position.set(x,0,z);const lb=new THREE.Mesh(new THREE.CylinderGeometry(.112,.112,.22,18,1,true),signMat(textTex(256,64,(g,w,h)=>{g.fillStyle='#b8a020';g.fillRect(0,0,w,h);g.fillStyle='#111';g.font='800 34px sans-serif';g.fillText('酸素 火気厳禁',8,44)}),.05));lb.position.y=.75;g.add(lb);G.add(g);TANKS.push({g,x,z,alive:true})}
  Math.random=old;
  bakeLight();
  return{G,lampM,lift,liftLight:lb};
}
function bakeLight(){
  const S=6,w=W*C*S,h=H*C*S,d=new Uint8Array(w*h*4),L=[new Float32Array(w*h),new Float32Array(w*h),new Float32Array(w*h)];
  const cw=c=>c<0||wall[c]===1||doorAt[c]>=0;
  for(const l of LAMPS){const R=7.5,x0=Math.max(0,((l.x-R-X0)*S)|0),x1=Math.min(w-1,((l.x+R-X0)*S)|0),z0=Math.max(0,((l.z-R-Z0)*S)|0),z1=Math.min(h-1,((l.z+R-Z0)*S)|0);
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const x=X0+(i+.5)/S,z=Z0+(j+.5)/S,dx=x-l.x,dz=z-l.z,D=Math.hypot(dx,dz);if(D>R)continue;if(wall[ci(x,z)]===1)continue;let vis=1;const n=Math.ceil(D/.22);for(let k=1;k<n;k++)if(cw(ci(l.x+dx*k/n,l.z+dz*k/n))){vis=0;break}if(!vis)continue;
      const f=1-D/R;L[l.ch][j*w+i]+=l.p*f*f*2.2/(1+D*D*.35)*1.6}}
  // 壁の中へ少しにじませる（壁ぎわが黒くならないように）
  for(const a of L){for(let it=0;it<3;it++){const b=a.slice();for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const k=j*w+i;if(b[k]>0)a[k]=(b[k]*4+b[k-1]+b[k+1]+b[k-w]+b[k+w])/8;else{const m=Math.max(b[k-1],b[k+1],b[k-w],b[k+w]);a[k]=m*.8}}}}
  // 影（AO）：壁と家具の足もとを暗く
  const A=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const c=((j/(S*C))|0)*W+((i/(S*C))|0);A[j*w+i]=wall[c]?.75:0}
  for(const[x,z,bw,bd,ry,k]of PRB){const c=Math.cos(-ry),s=Math.sin(-ry),R=Math.hypot(bw,bd)/2+.2;for(let j=((z-R-Z0)*S)|0;j<(z+R-Z0)*S;j++)for(let i=((x-R-X0)*S)|0;i<(x+R-X0)*S;i++){if(i<0||j<0||i>=w||j>=h)continue;const dx=X0+(i+.5)/S-x,dz=Z0+(j+.5)/S-z,u=dx*c+dz*s,v=-dx*s+dz*c;if(Math.abs(u)<bw/2&&Math.abs(v)<bd/2)A[j*w+i]=Math.max(A[j*w+i],k)}}
  let a=A;for(let it=0;it<4;it++){const b=new Float32Array(w*h);for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){let s=0;for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++)s+=a[(j+q)*w+i+p];b[j*w+i]=s/9}a=b}
  for(let i=0;i<w*h;i++){for(let c=0;c<3;c++)d[i*4+c]=clamp(L[c][i]*110,0,255);d[i*4+3]=clamp((1-a[i])*255,0,255)}
  const t=new THREE.DataTexture(d,w,h);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;U.tL.value=t;U.uLB.value.set(X0,Z0,1/(W*C),1/(H*C));const g=ROOMS.guard.r;U.uSafe.value.set(g[0]-.3,g[1]-.3,g[2]+.3,g[3]+.3);
}
export {box,rbox,cyl,bx,B};
