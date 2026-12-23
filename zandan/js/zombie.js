// 感染者：モデル・腐敗の見た目・動き・当たり判定・部位破壊
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSk} from 'three/addons/utils/SkeletonUtils.js';
import {rand,pick,clamp,lerp,damp,wrapA,smooth} from './util.js';
import {lit,U} from './light.js';
import * as FX from './fx.js';
import {S} from './audio.js';
import * as MAP from './map.js';
const V3=THREE.Vector3,QT=THREE.Quaternion;
export const MODELS={},INFO={};const NAMES=['g1','m1','m2','m3','f1','f2','f3'];
const BONES=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r'];
export async function load(names,onp){const L=new GLTFLoader();let done=0;const out={};
  await Promise.all([...NAMES,...names].map(async n=>{const g=await L.loadAsync('models/'+n+'.glb');const sc=g.scene;sc.updateMatrixWorld(true);out[n]=sc;done++;onp(done/(NAMES.length+names.length));if(!NAMES.includes(n))return;
    const I={rest:{},par:{},pos:{},inv:{}};sc.traverse(o=>{if(o.isBone){I.rest[o.name]=o.getWorldQuaternion(new QT());I.pos[o.name]=o.getWorldPosition(new V3());I.inv[o.name]=o.matrixWorld.clone().invert();I.par[o.name]=o.parent&&o.parent.isBone?o.parent.name:null}
      if(o.isMesh&&/teeth/.test(o.name+o.material.name)){o.geometry.computeBoundingBox();I.mouth=o.geometry.boundingBox.getCenter(new V3())}});
    if(n!=='g1')sc.traverse(o=>{if(o.isMesh&&/^(top|pants|skirt)$/.test(o.material.name))loosen(o.geometry,o.material.name)});I.mouth.z+=.05;if(n==='g1'){I.mouth.y+=.03}MODELS[n]=sc;INFO[n]=I}));return out;}
// 体に張りついた服をゆったりさせる：でこぼこをならしてから少しふくらませ、すそのギザギザも整える
function loosen(g,kind){const P=g.attributes.position,N=P.count,key=new Map(),id=new Int32Array(N);let n=0;for(let i=0;i<N;i++){const k=Math.round(P.getX(i)*2e4)+','+Math.round(P.getY(i)*2e4)+','+Math.round(P.getZ(i)*2e4);let v=key.get(k);if(v===undefined){v=n++;key.set(k,v)}id[i]=v}
  let p=new Float32Array(n*3);for(let i=0;i<N;i++){p[id[i]*3]=P.getX(i);p[id[i]*3+1]=P.getY(i);p[id[i]*3+2]=P.getZ(i)}
  const ix=g.index.array,ed=new Map();for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){const a=id[ix[i+k]],b=id[ix[i+(k+1)%3]];if(a===b)continue;const e=a<b?a*N+b:b*N+a;ed.set(e,(ed.get(e)||0)+1)}
  const nb=Array.from({length:n},()=>[]),bd=Array.from({length:n},()=>[]);for(const[e,c]of ed){const a=Math.floor(e/N),b=e%N;nb[a].push(b);nb[b].push(a);if(c===1){bd[a].push(b);bd[b].push(a)}}
  const torso=v=>kind==='top'?Math.abs(p[v*3])<.21:true;
  for(let it=0;it<34;it++){const q=p.slice();for(let v=0;v<n;v++){const L=bd[v].length?bd[v]:nb[v];if(!L.length||(it>8&&!torso(v)&&!bd[v].length))continue;let x=0,y=0,z=0;for(const u of L){x+=p[u*3];y+=p[u*3+1];z+=p[u*3+2]}const k=.6;q[v*3]+=(x/L.length-p[v*3])*k;q[v*3+1]+=(y/L.length-p[v*3+1])*k;q[v*3+2]+=(z/L.length-p[v*3+2])*k}p=q}
  const nr=new Float32Array(n*3);for(let i=0;i<ix.length;i+=3){const a=id[ix[i]]*3,b=id[ix[i+1]]*3,c=id[ix[i+2]]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const j of[a,b,c]){nr[j]+=nx;nr[j+1]+=ny;nr[j+2]+=nz}}
  for(let i=0;i<N;i++){const v=id[i]*3,l=Math.hypot(nr[v],nr[v+1],nr[v+2])||1,sw=1+.35*Math.sin(p[v]*41+p[v+1]*23)*Math.sin(p[v+1]*37),o=(kind==='pants'?.012:kind==='skirt'?.014:.022)*sw;P.setXYZ(i,p[v]+nr[v]/l*o,p[v+1]+nr[v+1]/l*o,p[v+2]+nr[v+2]/l*o)}g.computeVertexNormals();
  const M=g.attributes.normal,s=new Float32Array(n*3);for(let i=0;i<N;i++){s[id[i]*3]+=M.getX(i);s[id[i]*3+1]+=M.getY(i);s[id[i]*3+2]+=M.getZ(i)}for(let i=0;i<N;i++){const v=id[i]*3,l=Math.hypot(s[v],s[v+1],s[v+2])||1;M.setXYZ(i,s[v]/l,s[v+1]/l,s[v+2]/l)}}
// 腐敗：素の姿勢の座標でノイズを引き、肌には斑点・血管・裂け目、服には汚れと血をのせる
const Z_EXTRA=(kind,u)=>({uniforms:u,vdecl:'varying vec3 vR;\n',vbody:'vR=position;\n',
  fdecl:'varying vec3 vR;uniform sampler2D tN;uniform vec3 uMouth;uniform float uSeed,uRot,uStr,uBrow;uniform vec4 uW[10];float gH=0.,gWet=0.;\nvec3 tn_(vec3 p){return texture2D(tN,p.xy+p.z*.37).rgb*.6+texture2D(tN,p.zy+p.x*.31+.4).rgb*.4;}\n',
  color:`{vec3 p_=vR+uSeed;vec3 a_=tn_(p_*1.1),b_=tn_(p_*3.7+.3),c_=tn_(p_*11.);vec3 k_=diffuseColor.rgb;
  float md=length((vR-uMouth)*vec3(1.,.75,1.));float below=smoothstep(.03,-.02,vR.y-uMouth.y)*smoothstep(.0,.05,vR.z-uMouth.z+.13);
  float drip=below*smoothstep(.13+.10*b_.r,.0,abs(vR.x-uMouth.x)*(1.+2.*max(0.,.1-(uMouth.y-vR.y))))*smoothstep(.75,.05,uMouth.y-vR.y+b_.g*.5);
  float bl=smoothstep(.09,.03,md+(c_.r-.5)*.05+(b_.g-.5)*.06)+drip*smoothstep(.36,.52,b_.r*.6+c_.g*.4+drip*.12);
  ${kind==='skin'?`float lum=dot(k_,vec3(.35,.5,.15));k_=mix(k_,vec3(.42,.29,.21),uBrow*.62*smoothstep(.17,.04,lum));lum=dot(k_,vec3(.35,.5,.15));k_=mix(k_,lum*vec3(.70,.74,.58),.66*uRot);
  k_*=mix(vec3(1.),vec3(.62,.58,.68),smoothstep(.5,.68,a_.r)*.8*uRot);k_*=mix(vec3(1.),vec3(.80,.86,.52),smoothstep(.52,.7,b_.g)*.7*uRot);
  float ve=1.-abs(b_.r*.55+c_.g*.45-.5)*2.;ve=smoothstep(.955,.995,ve);k_=mix(k_,vec3(.13,.08,.14)*(.5+lum),ve*.28*uRot);
  k_*=.82+.36*c_.b;float wd=a_.g*.62+b_.b*.38;float wo=smoothstep(.575,.60,wd)*uRot;float rim=smoothstep(.525,.575,wd)*(1.-wo)*uRot;
  k_=mix(k_,vec3(.17,.035,.03),rim*.75);k_=mix(k_,mix(vec3(.20,.012,.01),vec3(.42,.10,.07),c_.g*c_.g*1.6),wo);gH=c_.b*.35-wo*(1.2-c_.r)-ve*.0+b_.r*.3;gWet=wo*.8;`
  :`float gr=smoothstep(.45,.72,a_.r)*.55+smoothstep(.55,.75,b_.g)*.35;k_*=mix(vec3(1.),vec3(.42,.36,.27),gr);float fo_=sin(vR.y*38.+a_.r*16.+vR.x*9.)*.5+.5;fo_=pow(fo_,2.)*smoothstep(.35,.6,b_.r);k_*=.72+.34*c_.b+.22*fo_;k_*=1.-.35*uStr*smoothstep(.35,.45,abs(fract(vR.x*22.)-.5));bl+=smoothstep(.60,.66,a_.b*.55+b_.r*.45)*.85;gH=c_.b*.5+b_.r*1.6+fo_*2.2;`}
  for(int i=0;i<10;i++){if(uW[i].w<=0.)continue;float d=length(vR-uW[i].xyz)+(c_.r-.5)*.03+(b_.g-.5)*.02;float r=uW[i].w;float h=smoothstep(r*.42,r*.3,d);bl=max(bl,smoothstep(r*2.4,r*.6,d+max(0.,(vR.y-uW[i].y))*.7));k_=mix(k_,vec3(.05,.004,.004),h);gH-=h*2.;gWet=max(gWet,h);}
  bl=clamp(bl,0.,1.);k_=mix(k_,vec3(.085,.006,.005)*(.6+c_.g*.8),bl*.93);gWet=max(gWet,bl*(.45+.4*b_.r));diffuseColor.rgb=k_;}`,
  rough:'roughnessFactor=mix(max(roughnessFactor,.45),.16,clamp(gWet,0.,1.));',
  normal:'{vec3 sx_=dFdx(-vViewPosition),sy_=dFdy(-vViewPosition);vec2 dh_=vec2(dFdx(gH),dFdy(gH))*.0016;vec3 r1_=cross(sy_,normal),r2_=cross(normal,sx_);float dt_=dot(sx_,r1_)*faceDirection;vec3 g_=sign(dt_)*(dh_.x*r1_+dh_.y*r2_);normal=normalize(abs(dt_)*normal-g_+1e-9);}'});
const eT=new THREE.Euler(0,0,0,'YXZ'),ID=new QT(),v1=new V3(),v2=new V3(),v3=new V3(),q1=new QT(),M4=new THREE.Matrix4();
const qe=(x,y,z)=>{eT.set(x,y,z,'YXZ');return new QT().setFromEuler(eT)};
let scene;export const setScene=s=>scene=s;
export const list=[];
const TINT={g1:0xffffff};
// 当たり判定の円柱 [骨A,骨B,太さ,部位]
const HIT=[['head','head',.118,'head'],['neck_01','head',.07,'neck'],['pelvis','spine_03',.165,'body'],['spine_03','neck_01',.17,'body'],['upperarm_l','lowerarm_l',.062,'arm_l'],['lowerarm_l','hand_l',.055,'arm_l'],['upperarm_r','lowerarm_r',.062,'arm_r'],['lowerarm_r','hand_r',.055,'arm_r'],['thigh_l','calf_l',.095,'leg_l'],['calf_l','foot_l',.07,'leg_l'],['thigh_r','calf_r',.095,'leg_r'],['calf_r','foot_r',.07,'leg_r']];
let uid=0;
export class Zombie{
  constructor(o){Object.assign(this,{type:'walker',state:'idle',yaw:rand(-3,3),scale:rand(.97,1.06),room:null},o);this.id=uid++;
    this.name=o.model||pick(NAMES);const I=this.I=INFO[this.name];this.boss=this.type==='boss';if(this.name!=='g1')this.scale*=1.08;
    this.root=new THREE.Group();this.body=new THREE.Group();this.root.add(this.body);const m=this.model=cloneSk(MODELS[this.name]);this.body.add(m);this.body.scale.setScalar(this.scale);
    this.u={uMouth:{value:I.mouth},uSeed:{value:rand(0,40)},uRot:{value:1},uBrow:{value:this.name==='g1'?0:1},uStr:{value:Math.random()<.4?1:0},uW:{value:[...Array(10)].map(()=>new THREE.Vector4(0,0,0,0))}};this.wi=0;
    this.bones={};this.morph=[];this.headMeshes=[];this.caps=[];const eyeN=[];const cache={};const CL=[[.60,.35,.42],[.58,.10,.62],[.33,.16,.55],[.45,.22,.6],[.52,.06,.85],[.62,.28,.7],[.30,.10,.4]];const tc=()=>new THREE.Color().setHSL(...pick(CL)),tints={};
    m.traverse(k=>{if(k.isBone)this.bones[k.name]=k;if(!k.isMesh)return;k.frustumCulled=false;const n=k.material.name;k.receiveShadow=true;k.castShadow=!/hair|lash|brow|cap/.test(k.name+n);
      if(k.morphTargetDictionary){this.morph.push(k);k.morphTargetInfluences.fill(0)}if(/^eye_/.test(k.name)||/^eye_/.test(k.parent.name))eyeN.push(/^eye_/.test(k.name)?k:k.parent);
      if(n==='gore'){k.visible=false;if(k.name==='cap_body')this.caps.push(k);k.material=FX.gibMat;return}
      if(cache[n]){k.material=cache[n]}else{const mt=k.material.clone();mt.name=n;const eye=/eye$|high-poly/.test(n),hair=/hair|hcap|lash|brow/.test(n),skin=/skin/.test(n),mouth=/teeth|tongue/.test(n);
        if(eye){mt.color.setRGB(1.3,1.25,1.05);mt.roughness=.18;if(this.name!=='g1'){mt.emissive.set(0x1c1a14)}lit(mt)}
        else if(hair){if(/^hair$/.test(n)){mt.alphaTest=.45;mt.transparent=false;mt.side=THREE.DoubleSide}mt.roughness=.6;mt.color.multiplyScalar(.75);lit(mt)}
        else if(mouth){mt.color.setRGB(.62,.42,.28);mt.roughness=.25;lit(mt)}
        else{if(!skin&&this.name!=='g1'){const cl=tc();mt.map=null;mt.vertexColors=false;mt.color.copy(/shoes/.test(n)?new THREE.Color(.05,.045,.04):/tights/.test(n)?new THREE.Color(.03,.03,.035):cl).multiplyScalar(/pants/.test(n)?.10:/skirt/.test(n)?.22:.42)}if(!skin&&this.name==='g1')mt.color.setHSL(rand(.3,.6),rand(0,.25),rand(.6,1));if(mt.normalScale&&skin)mt.normalScale.setScalar(1);mt.roughness=skin?.55:.9;lit(mt,skin?'zs':'zc',Z_EXTRA(skin?'skin':'cloth',this.u))}
        cache[n]=mt;k.material=mt}
      if(/head|hair|hcap|eye|brow|lash|teeth|tongue/i.test(k.name+n)&&n!=='skin')this.headMeshes.push(k)});
    for(const e of new Set(eyeN))if(!e.isSkinnedMesh&&!(e.parent.isBone))(this.root.updateMatrixWorld(true),this.bones.head.attach(e));this.lost={};this.stumps=[];
    this.hipY=I.pos.pelvis.y;this.cur={};for(const b of BONES)this.cur[b]=new QT();
    const base={walker:{hp:100,head:70,sp:rand(.75,1.15)},runner:{hp:95,head:60,sp:rand(2.7,3.1)},boss:{hp:o.hp||1500,head:1e9,sp:1.35}}[this.type];Object.assign(this,base);this.max=this.hp;this.leg={l:46,r:46};this.arm={l:40,r:40};
    this.t=0;this.st=0;this.ph=rand(0,6);this.gait=0;this.ax=0;this.hy=this.hipY;this.taxx=0;this.thy=this.hipY;this.limp=rand(.2,.8);this.tilt=rand(-.35,.35);this.armUp=[rand(0,1),rand(0,1)];this.scr=0;this.flinch=new V3();this.voiceT=rand(1,6);this.bangT=0;this.side=Math.random()<.5?-1:1;this.aware=false;this.speed=0;
    this.root.position.set(this.x,0,this.z);scene.add(this.root);list.push(this);
    if(this.boss)this.makeBoss();
    if(this.state==='lie'){this.ax=this.taxx=-Math.PI/2;this.hy=this.thy=this.bedY||.72}
    if(this.state==='eat'){this.hy=this.thy=.42}
    if(this.state==='corpse'){this.dead=true;this.ax=this.taxx=(this.side>0?-1:1)*Math.PI/2;this.hy=this.thy=.12;this.state='dead';this.st=99}
    this.update(0,{x:0,z:0},true);for(let i=0;i<30;i++)this.pose(.1);this.root.updateMatrixWorld(true)}
  makeBoss(){this.cysts=[];const b=this.bones;b.upperarm_r.scale.setScalar(1.75);b.hand_r.scale.setScalar(1.35);b.clavicle_r.scale.setScalar(1.15);b.head.scale.setScalar(.95);
    const lump=(bn,wp,r,cyst)=>{const g=new THREE.Mesh(FX.gibGeo,cyst?lit(new THREE.MeshStandardMaterial({color:0x6a2208,emissive:0xc83404,emissiveIntensity:.5,roughness:.12})):FX.gibMat);const p=wp.clone().applyMatrix4(this.I.inv[bn]);b[bn].add(g);g.position.copy(p);g.scale.setScalar(r);g.rotation.set(rand(0,6),rand(0,6),rand(0,6));g.castShadow=true;if(cyst){g.userData={hp:150,r:r*1.15,bn};this.cysts.push(g)}return g};
    const s=this.I.pos;const sh=s.upperarm_r,el=s.lowerarm_r,c=s.spine_03;for(let i=0;i<8;i++)lump('upperarm_r',sh.clone().lerp(el,rand(-.1,.7)).add(new V3(rand(-.04,.04),rand(-.02,.06),rand(-.05,.05))),rand(.035,.06));
    for(let i=0;i<9;i++)lump('spine_03',c.clone().add(new V3(rand(-.17,.05),rand(-.02,.17),rand(-.1,.1))),rand(.05,.09));
    lump('spine_03',c.clone().add(new V3(-.10,.10,.15)),.075,true);lump('spine_02',s.spine_02.clone().add(new V3(.06,.02,.13)),.07,true);lump('spine_03',c.clone().add(new V3(-.02,.06,-.14)),.085,true);lump('upperarm_r',sh.clone().add(new V3(-.02,.08,.02)),.07,true);
    for(let i=0;i<3;i++){const g=new THREE.Mesh(new THREE.ConeGeometry(.017,.24,7),lit(new THREE.MeshStandardMaterial({color:0x8a7a62,roughness:.35})));const h=this.I.pos.hand_r.clone().add(new V3((i-1)*.028-.03,-.05,.10));g.position.copy(h.applyMatrix4(this.I.inv.hand_r));const f=new V3(-.25,-.55,.8).normalize().transformDirection(this.I.inv.hand_r);g.quaternion.setFromUnitVectors(new V3(0,1,0),f);b.hand_r.add(g)}}
  setMorph(k,v){for(const m of this.morph){const i=m.morphTargetDictionary[k];if(i!==undefined)m.morphTargetInfluences[i]=v}}
  bp(n,out=new V3()){return out.setFromMatrixPosition(this.bones[n].matrixWorld)}
  headC(out=new V3()){const b=this.bones.head;return out.set(0,.09,.02).applyQuaternion(q1.copy(this.I.rest.head).invert()).applyMatrix4(b.matrixWorld)}
  get active(){return !this.dead&&['chase','bang','grab','lunge','stagger','down','rise','swing','charge','slam'].includes(this.state)}
  // ---- 考える ----
  wake(d=0){if(this.dead||this.aware)return;this.aware=true;this.wakeD=d;if(this.state==='lie'||this.state==='down'||this.state==='sit')this.go('rise');else if(this.state==='eat')this.go('notice');else this.go('notice')}
  go(s){this.state=s;this.st=0}
  update(dt,P,init){this.t+=dt;this.st+=dt;if(init)return;const dx=P.x-this.x,dz=P.z-this.z,d=Math.hypot(dx,dz);this.dist=d;const face=Math.atan2(dx,dz);let want=0,turn=2.6,mvx=0,mvz=0;
    if(this.dead){this.speed=0;return this.finish(dt)}
    this.voiceT-=dt;if(this.voiceT<0&&this.state!=='lie'){this.voiceT=rand(3,8);if(d<16)(this.aware&&Math.random()<.45?S.growl:S.moan)(this)}
    // 気づく
    if(!this.aware&&!this.scripted&&d<(P.noisy?9:6.5)&&MAP.los(this.x,this.z,P.x,P.z)){const front=Math.abs(wrapA(face-this.yaw))<1.4;if(d<2.2||front||P.noisy)this.wake()}
    switch(this.state){
      case'idle':this.taxx=0;this.thy=this.hipY;break;
      case'eat':case'lie':break;
      case'notice':turn=3;this.turnTo(face,dt,3);this.taxx=0;this.thy=this.hipY;if(this.st>(this.type==='runner'?.9:1.1)){this.go('chase');if(this.type==='runner')S.shriek(this)}break;
      case'rise':{const k=smooth(0,1.5,this.st);this.taxx=lerp(this.taxx,0,damp(dt,3));this.thy=lerp(this.thy,this.hipY,damp(dt,3.2));if(this.bedOut&&k<1){this.x+=this.bedOut[0]*dt/1.6;this.z+=this.bedOut[1]*dt/1.6}if(this.st>1.7){this.bedOut=null;MAP.collide(this,.25);this.aware=true;this.go('chase')}break}
      case'chase':{const reach=this.boss?2.3:1.25;this.taxx=this.crawl?1.25:0;this.thy=this.crawl?.24:this.hipY;const see=d<9&&MAP.los(this.x,this.z,P.x,P.z);let ox=dx/d,oz=dz/d,ok=true;
        if(!see||this.blocked>0||d>5){ok=MAP.flowDir(this.x,this.z,v1);if(ok){ox=v1.x;oz=v1.z}else{want=0}}
        this.blocked=(this.blocked||0)-dt;const fy=Math.atan2(ox,oz);this.turnTo(fy,dt,this.type==='runner'?7:3.2);
        if(ok){want=this.crawl?.42:this.sp*(this.boss&&this.rage?1.35:1);const al=Math.max(0,Math.cos(wrapA(fy-this.yaw)));want*=al;
          // 扉が閉まっていたら たたいてこじ開ける
          const c=MAP.doorAt[MAP.ci(this.x+ox*.55,this.z+oz*.55)];if(c>=0&&MAP.DOORS[c].open<.5&&!MAP.DOORS[c].lock){this.door=MAP.DOORS[c];this.go('bang');break}}
        if(d<reach&&see&&!P.safe&&P.t>(P.grabCd||0)){if(this.boss)this.go('swing');else this.go('lunge')}
        else if(this.boss&&see&&d>4&&d<11&&this.t>(this.chT||4)){this.chT=this.t+rand(6,9)*(this.rage?.7:1);this.go(d<7&&Math.random()<.4?'slam':'charge');S.roar(this)}
        break}
      case'bang':this.turnTo(this.door.d==='h'?(this.z<this.door.z?0:Math.PI):(this.x<this.door.x?Math.PI/2:-Math.PI/2),dt,5);if(this.door.open>.5||this.door.target){this.go('chase');break}this.bangT-=dt;if(this.bangT<0){this.bangT=rand(.65,.95);this.bangN=(this.bangN||0)+1;S.bang(this.door);this.lungeK=1;this.door.shake=1;if(this.bangN>=(this.boss?1:4)){this.bangN=0;this.door.target=this.door.d==='h'?(this.z<this.door.z?-1:1):(this.x<this.door.x?1:-1);this.door.fast=true;S.boom&&S.thud(this.door,1.6);this.go('chase')}}break;
      case'lunge':this.turnTo(face,dt,5);want=this.st<.28?.2:(this.type==='runner'?3:2.2);if(this.crawl)want*=.5;if(this.st>.28&&d<(this.crawl?.95:.88)&&Math.abs(wrapA(face-this.yaw))<.7){P.onGrab(this);break}if(this.st>.95)this.go('chase');break;
      case'grab':break;
      case'stagger':want=-.5*Math.max(0,1-this.st*2.4);if(this.st>(this.stagT||.6))this.go('chase');break;
      case'down':this.taxx=this.fall*Math.PI/2;this.thy=.13;this.turnTo(this.yaw,dt,0);want=-this.fallV*Math.exp(-this.st*4);if(this.st>.34&&!this.hitG){this.hitG=true;S.thud(this,.9)}if(this.st>(this.downT||2.2)){this.hitG=false;if(this.legless){this.crawl=true;this.go('chase')}else this.go('rise')}break;
      // ---- ボスの攻撃 ----
      case'swing':this.turnTo(face,dt,this.st<.55?3.5:.4);want=this.st<.55?.3:1.1*(this.st<.95?1:0);if(this.st>.62&&!this.did){this.did=true;S.swing();if(d<2.7&&Math.abs(wrapA(face-this.yaw))<1.1)P.onHit(28,this,4)}if(this.st>(this.rage?1.3:1.65)){this.did=false;this.go('chase')}break;
      case'charge':if(this.st<.8){this.turnTo(face,dt,4)}else{this.turnTo(face,dt,.7);want=6.2;if(d<1.6&&!this.did){this.did=true;P.onHit(34,this,8)}v1.set(Math.sin(this.yaw),0,Math.cos(this.yaw));if(MAP.solid(this.x+v1.x*.75,this.z+v1.z*.75)){S.thud(this,2);P.shake(.5);this.did=false;this.stagT=1.9;FX.puff(v2.set(this.x+v1.x*.6,1.2,this.z+v1.z*.6),[.3,.29,.26],.6,.9,null,1.2,1.5);this.hitStop=true;this.go('stagger');break}}if(this.st>3){this.did=false;this.go('chase')}break;
      case'slam':this.turnTo(face,dt,this.st<.8?3:0);if(this.st>.95&&!this.did){this.did=true;S.boom(this);P.shake(1);for(let i=0;i<9;i++){const a=i/9*6.28;FX.puff(v2.set(this.x+Math.cos(a)*1.4,.2,this.z+Math.sin(a)*1.4),[.26,.25,.22],.6,.8,v3.set(Math.cos(a)*2,.5,Math.sin(a)*2),1.1,1.6)}if(d<4.2)P.onHit(d<2.4?30:16,this,6)}if(this.st>1.9){this.did=false;this.go('chase')}break;
    }
    // 進む
    this.speed=lerp(this.speed,want,damp(dt,this.state==='charge'?4:6));if(Math.abs(this.speed)>.01&&this.state!=='grab'){const ox=this.x,oz=this.z,gx=this.boss||this.type==='runner'?1:(.72+.45*Math.max(0,Math.sin(this.ph*2+1)));this.x+=Math.sin(this.yaw)*this.speed*gx*dt;this.z+=Math.cos(this.yaw)*this.speed*gx*dt;if(this.state!=='rise')MAP.collide(this,this.boss?.42:.26);if(this.state==='chase'&&want>.3&&Math.hypot(this.x-ox,this.z-oz)<want*dt*.2)this.blocked=1.2;
      for(const o of list){if(o===this||o.dead||o.state==='lie')continue;const ex=this.x-o.x,ez=this.z-o.z,e=Math.hypot(ex,ez);if(e<.62&&e>.001){const k=(.62-e)*.5;this.x+=ex/e*k;this.z+=ez/e*k}}
      const md=this.boss?1.15:.62;if(d<md&&this.state!=='down'){this.x-=dx/d*(md-d);this.z-=dz/d*(md-d)}}
    this.finish(dt)}
  turnTo(a,dt,k){this.yaw+=clamp(wrapA(a-this.yaw),-k*dt,k*dt)}
  finish(dt){const fr=this.dead||this.state==='down';this.ax=lerp(this.ax,this.taxx,damp(dt,fr?(this.st<.25?4:9):4.5));this.hy=lerp(this.hy,this.thy,damp(dt,fr?(this.st<.22?3:10):4.5));
    this.root.position.set(this.x,0,this.z);this.root.rotation.y=this.yaw;
    const vis=this.dist===undefined||this.dist<22;this.root.visible=vis&&(this.near!==false);if(!this.root.visible)return;
    if(this.dead&&this.st>4){if(!this.froze){this.froze=true;this.pose(1)}return}
    this.pose(dt)}
  // ---- 体の形 ----
  pose(dt){const sp=this.speed,run=this.type==='runner'||this.state==='charge';if(Math.abs(sp)>.05){const op=this.ph;this.ph+=dt*Math.abs(sp)/((run?1.9:1.02)*this.scale)*Math.PI*2*(this.crawl?2:1);if(Math.floor(op/Math.PI)!==Math.floor(this.ph/Math.PI)&&this.dist<14&&!this.dead){this.boss?S.thud(this,.7):this.crawl?S.drag(this):S.step(run,this,.9);if(this.boss&&this.dist<8&&this.onStep)this.onStep()}}
    this.gait+=((Math.abs(sp)>.05?Math.min(1.15,.55+Math.abs(sp)/2):0)-this.gait)*damp(dt,6);const A=this.gait,ph=this.ph,t=this.t,R={},st=this.state,L=this.limp;const tw=Math.sin(t*1.3+this.id)*.05+Math.sin(t*7.3+this.id*3)*.018;let k=9,arms=null,hp=.1,hr=0;
    const mul=(a,b)=>a.clone().multiply(b);const legs=(p,f)=>{['l','r'].forEach((s,i)=>{const[th,kn,ft,ou=0]=f(s,i);R['thigh_'+s]=mul(p,qe(th,0,(i?-1:1)*ou));R['calf_'+s]=mul(R['thigh_'+s],qe(kn,0,0));R['foot_'+s]=mul(R['calf_'+s],qe(ft,0,0))})};
    const armf=(b,f)=>{['l','r'].forEach((s,i)=>{const sg=i?1:-1,[sh,el,dn,yw=0]=f(s,i,sg);R['upperarm_'+s]=mul(b,qe(sh,-yw*sg,sg*dn));R['lowerarm_'+s]=mul(R['upperarm_'+s],qe(el,0,0));R['hand_'+s]=mul(R['lowerarm_'+s],qe(.15,0,0))})};
    if(this.dead||st==='down'){const b=this.taxx<0,s=this.id%2?1:-1;k=7;const p=R.pelvis=ID.clone();legs(p,(q,i)=>i===(this.id%2)?[-.55,1.0,.3,.3]:[b?-.1:.1,.15,.5,.2]);R.spine_01=qe(b?-.05:.05,.06*s,.08*s);R.spine_02=R.spine_01;R.spine_03=qe(b?-.1:-.05,.1*s,.12*s);R.neck_01=qe(b?-.1:-.2,.4*s,.1);R.head=qe(b?-.15:-.25,.8*s,.15);armf(R.spine_03,(q,i,sg)=>[i?.2:-.5,i?-.5:-.25,.15+.35*i,.2]);
      if(st==='down'&&this.st>.8)armf(R.spine_03,(q,i,sg)=>[-.7+Math.sin(t*5+i)*.3,-.8,.4,0])}
    else if(st==='lie'){const p=ID;legs(p,(s,i)=>[0,.05,.35,.02]);armf(ID,(s,i,sg)=>[.28,-.1,.8])}
    else if(st==='eat'){const p=R.pelvis=qe(.55,0,0);R.thigh_l=qe(-1.35,0,.25);R.thigh_r=qe(-1.25,0,-.25);R.calf_l=qe(.95,0,.1);R.calf_r=qe(1.0,0,-.1);R.foot_l=R.foot_r=qe(1.3,0,0);const c=Math.sin(t*5)*.06;R.spine_02=qe(.85,0,0);R.spine_03=qe(1.05+c,Math.sin(t*2.1)*.1,0);R.neck_01=qe(1.1+c,0,0);R.head=qe(1.0+c*2.5,Math.sin(t*3)*.25,.1);armf(R.spine_03,(s,i)=>[-1.2+Math.sin(t*5+i*2)*.2,-.7+Math.sin(t*4.4+i)*.15,.75,-.2])}
    else if(this.crawl){const p=R.pelvis=qe(0,0,Math.sin(ph)*.12);legs(p,(s,i)=>[.05,.1+.1*i,.7,.12]);R.spine_01=qe(-.15,0,0);R.spine_02=qe(-.35,Math.sin(ph)*.12,0);R.spine_03=qe(-.5,Math.sin(ph)*.2,0);R.neck_01=qe(-.8,0,0);R.head=qe(-1.15+tw,Math.sin(t*1.7)*.2,this.tilt);armf(R.spine_03,(s,i)=>{const q=Math.sin(ph+i*Math.PI);return[-2.2+q*.5,-.55-q*.4,.55]});k=10}
    else{const lean=run?.32:.14+.1*L,pel=R.pelvis=qe(lean*.4,Math.sin(ph)*(run?.14:.1)*A,Math.sin(ph)*.05*A);
      legs(pel,(s,i)=>{const q=ph+i*Math.PI,bad=!run&&!this.boss&&(i===(this.id%2)),am=(run?.75:.36)*(bad?.55:1);const th=-Math.sin(q)*am*A-lean*.3,sw=Math.max(0,Math.cos(q)),kn=((run?1.35:.75)*sw*sw*(bad?.4:1))*A+.1;return[th,kn,-(th+kn)*.7+(bad?.25*A:0),.03+(bad?.08:0)]});
      R.spine_01=qe(lean*.7,0,0);const tws=-Math.sin(ph)*(run?.22:.14)*A;R.spine_02=qe(lean*.9+tw,tws*.5,Math.sin(ph)*-.05*A*L);R.spine_03=qe(lean*1.15+tw,tws,Math.sin(ph+.5)*-.08*A*L);hr=this.tilt;
      const chase=this.aware&&!['notice'].includes(st);
      R.neck_01=qe(lean*.6,0,hr*.4);R.head=qe(run?-.05:.02+tw*2,tws*.3+Math.sin(t*.9+this.id)*.12*(chase?.3:1),hr+Math.sin(t*11+this.id)*.02);
      const rch=st==='lunge'||st==='bang'||st==='grab'?1:chase?(run?.35:clamp(1.3-this.dist*.16,.15,.8)):0;
      armf(R.spine_03,(s,i,sg)=>{const q=ph+i*Math.PI,up=clamp(rch*(st==='chase'?.5+this.armUp[i]*.7:1),0,1);const sh0=run?Math.sin(q)*.9*A-.3:Math.sin(q)*.2*A-.08,el0=run?-1.2:-.25-.25*this.armUp[i];return[lerp(sh0,-1.5-lean*.4+Math.sin(t*3+i*2)*.08,up),lerp(el0,-.3-.25*Math.sin(t*2.3+i),up),lerp(.86,.42,up),lerp(0,-.1,up)]});
      if(this.boss){const T=this.st;let a=[-.25+Math.sin(ph)*.15,-.35,.55,0];if(st==='swing')a=T<.55?[-1.9*smooth(0,.5,T),-1.1,.0,-.7]:[-1.2,-.15,.45,lerp(-.7,1.5,smooth(.55,.8,T))];if(st==='slam')a=T<.85?[-2.9*smooth(0,.7,T),-.5,.4,0]:[-.7,-.1,.6,0];if(st==='charge')a=[-.9,-1.3,.5,.2];const b=R.spine_03;if(st==='slam'&&T>.85)for(const n of['spine_02','spine_03'])R[n]=qe(.95,0,0);R.upperarm_r=mul(R.spine_03,qe(a[0],-a[3],a[2]));R.lowerarm_r=mul(R.upperarm_r,qe(a[1],0,0));R.hand_r=mul(R.lowerarm_r,qe(.2,0,0));k=st==='swing'||st==='slam'?16:9}
      if(st==='stagger'){const q=Math.exp(-this.st*3);const f=this.flinch;for(const n of['spine_02','spine_03','neck_01','head'])R[n]=R[n]||ID.clone();const e=qe(-.7*q*f.z,.8*q*f.x,.3*q*f.x);R.spine_02=mul(e,R.spine_02);R.spine_03=mul(e,R.spine_03);R.neck_01=mul(e,R.neck_01);R.head=mul(qe(-.5*q*(f.y>0?1:0),0,0),mul(e,R.head));armf(R.spine_03,(s,i)=>[-.4-q*.5,-.6*q-.2,.5]);k=16}
      if(st==='grab'){R.head=qe(.15+Math.sin(t*9)*.12,Math.sin(t*6)*.18,.25);R.spine_03=qe(.35,0,0);R.spine_02=qe(.25,0,0);armf(R.spine_03,(s,i)=>[-1.75+Math.sin(t*8+i)*.1,-.45,.5,.25]);k=14}}
    // 骨へ入れる（なめらかに追いかける）
    const kk=dt===0?1:damp(dt,k),rest=this.I.rest,par=this.I.par,Aq={},W={};for(const n of BONES){const b=this.bones[n];if(!b)continue;const pn=par[n];const tgt=R[n]||(pn&&Aq[pn]&&R[pn]?null:null);const want=tgt||(pn&&Aq[pn])||ID;if(R[n]||n==='pelvis')this.cur[n].slerp(want,kk);else this.cur[n].copy(want);Aq[n]=this.cur[n];W[n]=Aq[n].clone().multiply(rest[n]);const Wp=pn?(W[pn]||rest[pn]):ID;b.quaternion.copy(q1.copy(Wp).invert().multiply(W[n]))}
    const s=this.scale,lying=this.dead||st==='down'||st==='lie'||this.crawl;const bob=lying?0:(Math.cos(2*ph)*.022-.02)*this.gait*(run?1.6:1);
    const hipL=this.hipY*s,hh=this.thy===this.hipY||this.hy>this.hipY*.95?this.hy*s:this.hy;q1.setFromEuler(eT.set(this.ax,0,0));v1.set(0,hipL,0).applyQuaternion(q1);this.body.quaternion.copy(q1);this.body.position.set(-v1.x,(this.hy/this.hipY>=.99?hipL:lerp(this.hy,hipL,smooth(.9,1,this.hy/this.hipY)))-v1.y+bob,-v1.z);
    // 口
    const op=st==='lunge'||st==='grab'||st==='charge'||st==='slam'?1:this.dead?.35:this.aware?.35+.25*Math.sin(t*2.1+this.id):.2;this.scr=lerp(this.scr,op,damp(dt,8));if(this.name==='g1'){this.setMorph('scream',this.scr*.9);this.setMorph('rage',this.dead?0:.5);this.setMorph('dead',this.dead?.6:0)}else{this.setMorph('scream',this.scr);this.setMorph('stare',this.dead?0:.6)}
    if(this.boss)for(const c of this.cysts){if(c.visible){c.material.emissiveIntensity=.35+Math.pow(Math.sin(t*4+c.id)*.5+.5,3)*.9}}}
  // ---- 撃たれる ----
  ray(o,d){let best=null;if(this.boss)for(const c of this.cysts){if(!c.visible)continue;c.getWorldPosition(v1);const t=v2.copy(v1).sub(o).dot(d);if(t<0)continue;const m=v3.copy(o).addScaledVector(d,t).distanceTo(v1);if(m<c.userData.r*this.scale&&(!best||t-.2<best.t))best={t:t-.1,part:'cyst',cyst:c,bone:c.userData.bn,z:this}}if(best)return best;
    for(const[a,b,r0,part]of HIT){if(this.lost[part])continue;const r=r0*this.scale*(this.boss&&part==='arm_r'?1.6:1);if(part==='head'){this.headC(v1);v2.copy(v1)}else{this.bp(a,v1);this.bp(b,v2)}
      // 線分と光線の最短距離
      const ux=v2.x-v1.x,uy=v2.y-v1.y,uz=v2.z-v1.z,wx=v1.x-o.x,wy=v1.y-o.y,wz=v1.z-o.z,A=ux*ux+uy*uy+uz*uz,Bq=ux*d.x+uy*d.y+uz*d.z,D=ux*wx+uy*wy+uz*wz,E=d.x*wx+d.y*wy+d.z*wz,den=A-Bq*Bq;let s=den>1e-6?clamp((Bq*E-D)/den,0,1):0;const t=E+Bq*s;if(t<0)continue;const px=v1.x+ux*s-(o.x+d.x*t),py=v1.y+uy*s-(o.y+d.y*t),pz=v1.z+uz*s-(o.z+d.z*t),q=Math.hypot(px,py,pz);if(q<r){const tt=t-Math.sqrt(r*r-q*q)*.8;if(!best||tt<best.t-(part==='head'?.12:0))best={t:tt,part,bone:s>.5&&part!=='head'?(part==='body'?a:a):a,z:this}}}
    return best}
  wound(p,bn,r){const b=this.bones[bn];if(!b)return;v1.copy(p);b.worldToLocal(v1);M4.copy(this.I.inv[bn]).invert();v1.applyMatrix4(M4);const w=this.u.uW.value[this.wi++%10];w.set(v1.x,v1.y,v1.z,r)}
  stump(bn,wp,r){const m=new THREE.Mesh(FX.gibGeo,FX.gibMat);const p=wp.clone().applyMatrix4(this.I.inv[bn]);this.bones[bn].add(m);m.position.copy(p);m.scale.set(r,r*.8,r);m.castShadow=true;const c=new THREE.Mesh(new THREE.CylinderGeometry(r*.28,r*.34,r*1.6,8),lit(new THREE.MeshStandardMaterial({color:0xb09a80,roughness:.4})));m.add(c);c.scale.setScalar(1/r*1);c.scale.setScalar(1);c.position.y=.6;c.geometry=new THREE.CylinderGeometry(.26,.3,1.3,8);this.stumps.push(m)}
  loseHead(dir){if(this.lost.head)return;this.lost.head=true;const h=this.headC(new V3());for(const m of this.headMeshes)m.visible=false;if(this.name==='g1'){for(const c of this.caps)c.visible=true}else{this.bones.head.scale.setScalar(.001);this.stump('neck_01',this.I.pos.head.clone().add(new V3(0,-.012,-.01)),.052)}
    S.burst(this);FX.spurt(h,dir,46,4.2,1.1,1.5);FX.gibs(h,dir,16,3.4,1);FX.puff(h,[.16,.005,.005],.9,.55,dir.clone().multiplyScalar(1.2),.7,2);FX.wallSpray(h,dir,1.7);for(let i=0;i<3;i++)FX.wallSpray(h,dir.clone().add(new V3(rand(-.5,.5),rand(-.4,.4),rand(-.5,.5))).normalize(),1);this.neckT=2.6}
  loseLimb(kind,dir){if(this.lost[kind])return;this.lost[kind]=true;const s=kind.slice(-1),arm=kind[0]==='a',bn=arm?'lowerarm_'+s:'calf_'+s,pb=arm?'upperarm_'+s:'thigh_'+s;const p=this.bp(bn);this.bones[bn].scale.setScalar(.001);this.stump(pb,this.I.pos[bn],arm?.042:.062);S.burst(this);S.crack(this);FX.spurt(p,dir,24,3,1.1,1.2);FX.gibs(p,dir,9,2.6,arm?.9:1.25);FX.blood(p.x,.002,p.z,0,1,0,.8)}
  damage(h,dmg,dir,power){ // power: 吹き飛ぶ強さ 0〜1
    const p=h.p;this.flinch.set(rand(-1,1),h.part==='head'?1:0,Math.cos(wrapA(Math.atan2(-dir.x,-dir.z)-this.yaw))>0?1:-1);S.flesh(p);FX.spurt(p,v3.copy(dir).multiplyScalar(-1),6,1.6,.9);FX.spurt(p,dir.clone(),9+power*8,3.6,.4,1+power*.4);FX.wallSpray(p,dir,.7+power*.6);this.wound(p,h.bone,.026+power*.02);
    if(this.dead){if(h.part==='head'&&!this.lost.head&&Math.random()<.5+power){this.loseHead(dir)}return{}}
    this.wake();if(['notice','idle','eat'].includes(this.state)){this.go('chase')}
    if(this.boss){let k=.6,cy=false;if(h.part==='cyst'){k=1.6;const c=h.cyst;c.userData.hp-=dmg;cy=true;if(c.userData.hp<=0){c.visible=false;S.burst(this);const w=c.getWorldPosition(new V3());FX.spurt(w,v3.copy(dir).multiplyScalar(-1),50,4,1.1,1.6);FX.gibs(w,v3,12,3,1.2,false);this.hp-=130;this.stagT=2.2;this.hitStop=false;this.did=false;this.go('stagger');S.roar(this)}}else if(h.part==='head')k=.75;this.hp-=dmg*k;if(this.hp<this.max*.45&&!this.rage){this.rage=true;S.roar(this);this.onRage&&this.onRage()}if(this.hp<=0){this.die(dir,1);return{kill:true}}return{crit:cy}}
    const r={};
    if(h.part==='head'||h.part==='neck'){this.head-=dmg*(h.part==='head'?1.6:.9);this.hp-=dmg*.6;r.crit=true;if(this.head<=0||(h.part==='head'&&Math.random()<.10+power*.35)){this.loseHead(dir);this.die(dir,.6+power);r.kill=true;r.head=true;return r}}
    else if(h.part.startsWith('leg')){const s=h.part.slice(-1);this.leg[s]-=dmg*1.15;this.hp-=dmg*.45;if(this.leg[s]<=0&&!this.lost[h.part]){this.loseLimb(h.part,dir);this.legless=true;this.drop(dir,1.4);if(this.hp<=0){this.die(dir,.3);r.kill=true}return r}if(Math.random()<.35+power*.4&&!this.crawl){this.drop(dir,.8);return r}}
    else if(h.part.startsWith('arm')){const s=h.part.slice(-1);this.arm[s]-=dmg;this.hp-=dmg*.55;if(this.arm[s]<=0)this.loseLimb(h.part,dir)}
    else this.hp-=dmg*.95;
    if(this.hp<=0){this.die(dir,power);r.kill=true;return r}
    if(!this.crawl&&this.state!=='down'){if(power>.5&&Math.random()<power*.85)this.drop(dir,power*2.6);else if(this.state!=='rise'&&(this.state!=='lunge'||power>.3||r.crit||Math.random()<.5)){this.stagT=.5+power*.5+(r.crit?.35:0);this.go('stagger')}}
    return r}
  drop(dir,v){const f=Math.cos(wrapA(Math.atan2(-dir.x,-dir.z)-this.yaw));this.fall=f>0?-1:1;this.fallV=v*(f>0?1:-1);this.downT=rand(1.6,2.6);this.hitG=false;this.go('down')}
  die(dir,v){this.drop(dir,1+v*1.8);this.dead=true;this.state='dead';this.taxx=this.fall*Math.PI/2;this.thy=this.boss?.2:.125;if(!this.lost.head)S.die(this);this.poolT=1.1;this.deadAt=this.t;const vx=Math.sin(this.yaw)*-this.fallV,vz=Math.cos(this.yaw)*-this.fallV;this.slide=[vx,vz]}
  after(dt){ // 倒れたあとの血
    if(!this.dead)return;if(this.slide){const k=Math.exp(-this.st*4);this.x+=this.slide[0]*k*dt*1.5;this.z+=this.slide[1]*k*dt*1.5;MAP.collide(this,.3);if(this.st>1.5)this.slide=null}
    if(this.neckT>0){this.neckT-=dt;if(Math.random()<dt*26){this.bp('neck_01',v1);v2.setFromMatrixPosition(this.bones.spine_03.matrixWorld);v2.subVectors(v1,v2).normalize();FX.spurt(v1.addScaledVector(v2,.1),v2,3,(1.2+Math.sin(this.t*9)*.8)*Math.max(.3,this.neckT*.6),.3,1.2)}}
    if(this.poolT>0){this.poolT-=dt;if(this.poolT<=.45&&!this.th){this.th=true;S.thud(this,1)}if(this.poolT<=0){const p=this.bp(this.lost.head?'neck_01':'spine_03');FX.pool(p.x,p.z,rand(1,1.5)*(this.boss?1.8:1))}}}
  remove(){scene.remove(this.root);const i=list.indexOf(this);if(i>=0)list.splice(i,1)}
}
export function clearAll(){while(list.length)list[0].remove()}
