// 血・肉片・火花・煙・薬きょう・血痕
import * as THREE from 'three';
import {rand,pick,clamp,canvas,seeded,smooth} from './util.js';
import {lit} from './light.js';
import {rayWorld,solidWall} from './map.js';
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),ZERO=new THREE.Matrix4().makeScale(0,0,0);
export let scene;const pools={};
// 血痕の絵：0=飛び散り 1=血だまり 2=引きずり 3=手形
function decalTex(kind,seed){const R=seeded(seed),[c,g]=canvas(256,256);const blob=(x,y,r,j=.35)=>{g.beginPath();for(let i=0;i<=28;i++){const a=i/28*6.283,q=r*(1-j/2+j*R());g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.fill()};g.fillStyle='#fff';
  if(kind===0){for(let i=0;i<9;i++)blob(128+(R()-.5)*60,128+(R()-.5)*60,10+R()*26,.5);for(let i=0;i<120;i++){const a=R()*6.283,d=30+Math.pow(R(),1.6)*95,r=(1+R()*6)*(1.25-d/125);g.beginPath();g.ellipse(128+Math.cos(a)*d,128+Math.sin(a)*d,r*(1+R()*2.2),r,a,0,7);g.fill()}for(let i=0;i<4;i++){const x=100+R()*56;g.fillRect(x,130,2+R()*3,30+R()*80);blob(x+2,150+R()*60,4)}}
  if(kind===1){for(let i=0;i<14;i++)blob(128+(R()-.5)*70,128+(R()-.5)*70,28+R()*32,.12)}
  if(kind===2){g.globalAlpha=.8;for(let i=0;i<46;i++){const y=70+R()*116;g.globalAlpha=.25+R()*.6;g.fillRect(R()*40,y,150+R()*70,1+R()*9)}}
  if(kind===3){g.save();g.translate(128,140);blob(0,20,34,.15);for(let i=0;i<4;i++){g.save();g.rotate((i-1.5)*.2);g.beginPath();g.ellipse(0,-50+Math.abs(i-1.3)*7,8,34,0,0,7);g.fill();g.restore()}g.save();g.rotate(1.05);g.beginPath();g.ellipse(4,-42,9,26,0,0,7);g.fill();g.restore();g.restore();for(let i=0;i<5;i++)g.fillRect(100+R()*60,150,3,50+R()*50)}
  const d=g.getImageData(0,0,256,256),o=new Uint8Array(256*256*4),n=new Uint8Array(256*256*4),al=new Float32Array(65536);for(let i=0;i<65536;i++)al[i]=d.data[i*4+3]/255;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=y*256+x,j=(255-y)*256+x;const e=(X,Y)=>al[clamp(Y,0,255)*256+clamp(X,0,255)];let dx=0,dy=0;for(const r of[1,3]){dx+=e(x+r,y)-e(x-r,y);dy+=e(x,y+r)-e(x,y-r)}
    let sm=0;for(let a=-4;a<=4;a+=4)for(let b=-4;b<=4;b+=4)sm+=e(x+a,y+b)/9;const dry=1-sm;o[j*4]=96*(1-dry*.35)+0;o[j*4+1]=5;o[j*4+2]=4;o[j*4+3]=al[i]*255*(kind===2?.8:.96);n[j*4]=128-dx*42;n[j*4+1]=128+dy*42;n[j*4+2]=235;n[j*4+3]=255}
  const mk=(a,s)=>{const t=new THREE.DataTexture(a,256,256);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};return{map:mk(o,true),normalMap:mk(n)}}
class Pool{constructor(geo,mat,n){this.m=new THREE.InstancedMesh(geo,mat,n);this.n=n;this.i=0;this.a=[];for(let k=0;k<n;k++){this.m.setMatrixAt(k,ZERO);this.a.push({on:false,p:new THREE.Vector3(),v:new THREE.Vector3(),r:new THREE.Euler(),w:new THREE.Vector3(),t:0,s:1})}this.m.frustumCulled=false;this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(this.m);this.live=0}
  get(){const k=this.i++%this.n;const o=this.a[k];o.on=true;o.rest=false;o.t=0;o.k=k;return o}
  set(o,q,s){M.compose(o.p,q,s);this.m.setMatrixAt(o.k,M);this.m.instanceMatrix.needsUpdate=true}
  clear(){for(const o of this.a){o.on=false}for(let k=0;k<this.n;k++)this.m.setMatrixAt(k,ZERO);this.m.instanceMatrix.needsUpdate=true}}
let mist,mistA=[],mistI=0;const DEC=[];
export function init(sc,hq){scene=sc;
  const wet=lit(new THREE.MeshStandardMaterial({color:0x5c0403,roughness:.12,metalness:.05}));
  pools.drop=new Pool(new THREE.IcosahedronGeometry(1,1),wet,hq?420:240);
  // 肉片
  const g=new THREE.IcosahedronGeometry(1,3),P=g.attributes.position,R=seeded(5);const f=[...Array(5)].map(()=>[R()*6-3,R()*6-3,R()*6-3,R()*6]);const c=[];for(let i=0;i<P.count;i++){V.fromBufferAttribute(P,i);let n=0;f.forEach((q,k)=>n+=Math.sin(V.x*q[0]*(1+k*.6)+V.y*q[1]*(1+k*.6)+V.z*q[2]*(1+k*.6)+q[3])/(k+1.5));V.multiplyScalar(.75+n*.22);V.y*=.7;P.setXYZ(i,V.x,V.y,V.z);const t=smooth(-.4,.9,n);c.push(.30+t*.25,.015+t*.09,.015+t*.06)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();
  gibMat=lit(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.2}));gibGeo=g;pools.gib=new Pool(g,gibMat,70);pools.gib.m.castShadow=true;
  const bg=new THREE.TetrahedronGeometry(1,1);bg.scale(1,.35,.8);pools.bone=new Pool(bg,lit(new THREE.MeshStandardMaterial({color:0x9c8470,roughness:.45})),24);
  const cg=new THREE.CylinderGeometry(.0048,.0048,.019,10);pools.shell=new Pool(cg,lit(new THREE.MeshStandardMaterial({color:0xb98a34,metalness:.9,roughness:.3})),24);
  const sg=new THREE.CylinderGeometry(.0095,.0095,.065,12);pools.sshell=new Pool(sg,lit(new THREE.MeshStandardMaterial({color:0x8f1712,roughness:.4})),12);
  pools.spark=new Pool(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:new THREE.Color(6,3.4,1.2),fog:false}),70);
  // 煙と血けむり
  const N=140,mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3).fill(-99),3));mg.setAttribute('aC',new THREE.BufferAttribute(new Float32Array(N*4),4));mg.setAttribute('aS',new THREE.BufferAttribute(new Float32Array(N),1));
  mist=new THREE.Points(mg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:600}},vertexShader:'attribute vec4 aC;attribute float aS;varying vec4 vC;uniform float h;void main(){vC=aC;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(aS*h/-m.z,h);}',fragmentShader:'varying vec4 vC;float H(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float n=N(p*7.+vC.a*9.)*.6+N(p*17.)*.4;float a=smoothstep(1.,.1,d+n*.7-.25)*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);}'}));
  mist.frustumCulled=false;mist.renderOrder=5;scene.add(mist);for(let i=0;i<N;i++)mistA.push({t:9,l:1,p:new THREE.Vector3(),v:new THREE.Vector3(),c:[0,0,0],a:0,s:1,g:1});
  const pg=new THREE.PlaneGeometry(1,1);for(const[k,sd,n]of[[0,3,70],[0,9,70],[1,4,40],[2,5,24],[3,6,12]]){const m=lit(new THREE.MeshStandardMaterial({...decalTex(k,sd),transparent:true,depthWrite:false,roughness:.13,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,normalScale:new THREE.Vector2(1.4,1.4)}));const p=new Pool(pg,m,n);p.m.renderOrder=1;p.m.receiveShadow=true;p.fix=0;DEC.push(p)}
  // 弾痕
  const[hc,hg]=canvas(64,64);const gr=hg.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(4,4,4,1)');gr.addColorStop(.22,'rgba(8,8,8,1)');gr.addColorStop(.3,'rgba(150,145,130,.95)');gr.addColorStop(.6,'rgba(110,105,96,.6)');gr.addColorStop(1,'rgba(80,80,70,0)');hg.fillStyle=gr;hg.fillRect(0,0,64,64);const ht=new THREE.CanvasTexture(hc);ht.colorSpace=THREE.SRGBColorSpace;const hp=new Pool(pg,lit(new THREE.MeshStandardMaterial({map:ht,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})),50);hp.m.renderOrder=1;hp.fix=0;DEC.push(hp);}
export let gibMat,gibGeo;
const qz=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),N3=new THREE.Vector3();
export function decal(k,x,y,z,nx,ny,nz,size,rot,sx=1,grow=0){const p=DEC[k];let o;if(p.i>=p.n)p.i=p.fix;o=p.a[p.i];o.k=p.i++;o.on=true;o.p.set(x+nx*.004,y+ny*.004,z+nz*.004);N3.set(nx,ny,nz);Q.setFromUnitVectors(Z,N3);qz.setFromAxisAngle(Z,rot);Q.multiply(qz);if(ny>.5){Q.setFromEuler(new THREE.Euler(-Math.PI/2,0,rot))}o.q=(o.q||new THREE.Quaternion()).copy(Q);o.size=size;o.sx=sx;o.t=0;o.grow=grow;S.set(size*sx*(grow?.15:1),size*(grow?.15:1),1);p.set(o,o.q,S);return o}
export const blood=(x,y,z,nx,ny,nz,s)=>decal(ny>.5?pick([0,1]):pick([0,1]),x,y,z,nx,ny,nz,s,ny>.5?rand(0,6.3):rand(-.4,.4));
export function hole(h){decal(5,h.x,h.y,h.z,h.nx,h.ny,h.nz,.075,rand(0,6))}
export function pool(x,z,s=1){decal(2,x,.002+Math.random()*.002,z,0,1,0,s,rand(0,6),1,6)}
export function puff(p,c,a,s,v,l,g=1){const o=mistA[mistI++%mistA.length];o.p.copy(p);o.v.set(v?v.x:0,v?v.y:0,v?v.z:0);o.c=c;o.a=a;o.s=s;o.t=0;o.l=l;o.g=g}
// 撃たれた所から血が飛ぶ
export function spurt(p,dir,n,sp=3,spread=.6,size=1){for(let i=0;i<n;i++){const o=pools.drop.get();o.p.copy(p);o.v.copy(dir).multiplyScalar(sp*rand(.3,1.2)).add(V.set(rand(-1,1),rand(-.6,1.1),rand(-1,1)).multiplyScalar(sp*spread*Math.random()));o.s=rand(.0035,.011)*size}
  if(n>5)puff(p,[.13,.004,.004],.75,.16*size,V.copy(dir).multiplyScalar(.7),.45,3.5)}
export function wallSpray(p,dir,k=1){const h=rayWorld(p,dir,3.6);if(h&&!(h.door>=0)){blood(h.x,h.y,h.z,h.nx,h.ny,h.nz,rand(.5,.95)*k*(1+h.t*.12))}}
export function gibs(p,dir,n,sp=3.5,size=1,bone=true){for(let i=0;i<n;i++){const o=(bone&&i%4===3?pools.bone:pools.gib).get();o.p.copy(p).add(V.set(rand(-.06,.06),rand(-.06,.06),rand(-.06,.06)));o.v.copy(dir).multiplyScalar(sp*rand(.1,.8)).add(V.set(rand(-1,1),rand(.1,1.5),rand(-1,1)).multiplyScalar(sp*.55));o.s=rand(.012,.038)*size;o.w.set(rand(-12,12),rand(-12,12),rand(-12,12));o.r.set(rand(0,6),rand(0,6),rand(0,6));o.t=rand(-10,0)}}
export function sparks(p,n,dir,k=1){for(let i=0;i<n;i++){const o=pools.spark.get();o.p.copy(p);o.v.set(dir.x*2+rand(-2,2),dir.y*2+rand(-1,3),dir.z*2+rand(-2,2)).multiplyScalar(k);o.s=rand(.1,.35)}}
export function shell(p,v,big){const o=(big?pools.sshell:pools.shell).get();o.p.copy(p);o.v.copy(v);o.s=1;o.w.set(rand(-20,20),rand(-20,20),rand(-9,9));o.r.set(rand(0,6),rand(0,6),0)}
export let onShell=null;export const setOnShell=f=>onShell=f;
export function update(dt,h){mist.material.uniforms.h.value=h;
  for(const name of['drop','gib','bone','shell','sshell','spark']){const P=pools[name];for(const o of P.a){if(!o.on)continue;o.t+=dt;if(o.rest){if(name==='drop'||o.t>40){o.on=false;P.m.setMatrixAt(o.k,ZERO);P.m.instanceMatrix.needsUpdate=true}continue}
      o.v.y-=9.8*dt;const ox=o.p.x,oz=o.p.z;o.p.addScaledVector(o.v,dt);
      if(solidWall(o.p.x,o.p.z)){if(name==='drop'){o.on=false;P.m.setMatrixAt(o.k,ZERO);P.m.instanceMatrix.needsUpdate=true;continue}o.p.x=ox;o.p.z=oz;o.v.x*=-.3;o.v.z*=-.3}
      const fl=name==='drop'?.004:o.s*(name==='shell'||name==='sshell'?.006:.5);
      if(o.p.y<fl){o.p.y=fl;if(name==='drop'){if(Math.random()<.16)decal(pick([0,1]),o.p.x,.001,o.p.z,0,1,0,rand(.06,.2)*Math.min(2,o.s/.006),rand(0,6));o.on=false;P.m.setMatrixAt(o.k,ZERO);P.m.instanceMatrix.needsUpdate=true;continue}
        if(o.v.y<-1.2){if(o.s===1&&onShell)onShell(o.p,name);if(name==='gib'&&Math.random()<.5)decal(pick([0,1]),o.p.x,.001,o.p.z,0,1,0,rand(.12,.3),rand(0,6));o.v.y*=-.32;o.v.x*=.5;o.v.z*=.5;o.w.multiplyScalar(.5)}else{o.rest=true;if(name==='shell'||name==='sshell')o.r.set(Math.PI/2,0,o.r.z)}}
      if(name==='spark'&&o.t>o.s){o.on=false;P.m.setMatrixAt(o.k,ZERO);P.m.instanceMatrix.needsUpdate=true;continue}
      if(name==='drop'){const l=o.v.length();V.copy(o.v).divideScalar(l||1);Q.setFromUnitVectors(UP,V);S.set(o.s,o.s*(1+l*.55),o.s)}
      else if(name==='spark'){const l=o.v.length();V.copy(o.v).divideScalar(l||1);Q.setFromUnitVectors(UP,V);S.set(.004,.02+l*.012,.004)}
      else{o.r.x+=o.w.x*dt;o.r.y+=o.w.y*dt;Q.setFromEuler(o.r);S.setScalar(o.s)}
      P.set(o,Q,S)}}
  for(const p of DEC)for(const o of p.a)if(o.grow){o.t+=dt;const k=.15+.85*smooth(0,o.grow,o.t);S.set(o.size*o.sx*k,o.size*k,1);p.set(o,o.q,S);if(o.t>o.grow)o.grow=0}
  const g=mist.geometry.attributes;mistA.forEach((o,i)=>{if(o.t>o.l){g.aS.array[i]=0;g.aC.array[i*4+3]=0;return}o.t+=dt;const k=o.t/o.l;o.p.addScaledVector(o.v,dt);o.v.multiplyScalar(1-dt*2);g.position.setXYZ(i,o.p.x,o.p.y,o.p.z);g.aC.setXYZW(i,o.c[0],o.c[1],o.c[2],o.a*(1-k)*(1-k));g.aS.array[i]=o.s*(1+k*o.g)});g.position.needsUpdate=g.aC.needsUpdate=g.aS.needsUpdate=true}
export function clear(){for(const k in pools)pools[k].clear();for(const p of DEC){p.fix=0;p.i=0;p.clear();for(const o of p.a)o.grow=0}for(const o of mistA)o.t=99}
export function freezeStatic(){for(const p of DEC)p.fix=p.i}
