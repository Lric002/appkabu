// 手に持つ物：拳銃・散弾銃・ナイフ と 両手
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {clone as cloneSk} from 'three/addons/utils/SkeletonUtils.js';
import {rand,clamp,lerp,damp,smooth,fbm,texSet,seeded} from './util.js';
import {lit} from './light.js';
const V=THREE.Vector3,Q=THREE.Quaternion;
let MT;
function mats(env){const n=fbm(256,8,5,31),f=fbm(256,64,2,32),R=seeded(3);const sc=new Float32Array(65536);for(let k=0;k<70;k++){let x=R()*256,y=R()*256;const a=R()*.5-.25+(R()<.2?1.5:0),l=10+R()*70;for(let i=0;i<l;i++){x+=Math.cos(a);y+=Math.sin(a);sc[((y|0)&255)*256+((x|0)&255)]=.5+R()*.5}}
  const steel=texSet(256,(x,y,i)=>{const v=200+(f[i]-.5)*24+sc[i]*50;return[v,v,v*1.02,f[i]*.12-sc[i]*.15,clamp(.36+(n[i]-.5)*.5+(f[i]-.5)*.12-sc[i]*.12,.1,1)]},1);
  const poly=texSet(256,(x,y,i)=>{const s=(Math.sin(x*.78)*Math.sin(y*.78)>.1?1:0),v=205+s*30+(f[i]-.5)*20;return[v,v,v,s*.8+f[i]*.2,.62+(n[i]-.5)*.3]},1.6);
  const wood=texSet(256,(x,y,i)=>{const g=Math.sin(y*.55+n[i]*6)*.5+.5,v=.55+g*.35+(f[i]-.5)*.2;return[128*v+20,72*v+8,38*v+4,g*.3+f[i]*.2,.38+g*.2+(n[i]-.5)*.2]},1);
  const mk=(t,c,m,o={})=>lit(new THREE.MeshStandardMaterial({...t,color:c,metalness:m,envMap:env,envMapIntensity:.5,...o}));
  return{slide:mk(steel,0x33353a,.92),bright:mk(steel,0xa9acb0,1),frame:mk(poly,0x1b1c1e,.05,{envMapIntensity:.3}),black:mk(steel,0x0c0d0e,.3,{envMapIntensity:.25}),wood:mk(wood,0xffffff,0,{envMapIntensity:.3}),
    dot:new THREE.MeshBasicMaterial({color:new THREE.Color(.25,1.5,.5)}),lens:new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.6,3.8)}),hole:new THREE.MeshBasicMaterial({color:0x020202}),brass:mk(steel,0xc29038,1),red:mk(poly,0x7e1712,.05)}}
// 横から見た形を厚みつきで押し出す（y=上, z=前が−）
function side(pts,w,b=.0012,holes){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1])));if(holes)for(const h of holes)s.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(-p[0],p[1]))));const g=new THREE.ExtrudeGeometry(s,{depth:w-b*2,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:8});g.translate(0,0,-(w-b*2)/2);g.rotateY(Math.PI/2);const p=g.attributes.position,u=g.attributes.uv,N=g.attributes.normal;for(let i=0;i<p.count;i++){const top=Math.abs(N.getY(i))>.7;u.setXY(i,p.getZ(i)*9,(top?p.getX(i):p.getY(i))*9)}return g}
const bx=(w,h,d,r=.001)=>new RoundedBoxGeometry(w,h,d,2,r);const uvw=g=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getZ(i)*9,(p.getY(i)+p.getX(i))*9);return g};
class Part{constructor(){this.b={}}add(m,g,x=0,y=0,z=0,rx=0,ry=0,rz=0){g=g.index?g.toNonIndexed():g;g.applyMatrix4(new THREE.Matrix4().compose(new V(x,y,z),new Q().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(1,1,1)));(this.b[m]||(this.b[m]=[])).push(g);return this}build(){const G=new THREE.Group();for(const k in this.b)G.add(new THREE.Mesh(mergeGeometries(this.b[k]),MT[k]));return G}}
const cy=(a,b,h,s=20)=>new THREE.CylinderGeometry(a,b,h,s),cz=(a,b,h,s)=>{const g=cy(a,b,h,s);g.rotateX(Math.PI/2);return g};
// z は −が銃口。原点は握りの上のあたり
function pistol(){const G=new THREE.Group();
  const fr=new Part();fr.add('frame',side([[-.118,.006],[-.118,-.010],[-.052,-.012],[-.040,-.016],[-.006,-.020],[.004,-.034],[.016,-.098],[.050,-.092],[.040,-.034],[.046,-.010],[.058,-.002],[.058,.006]],.026,.003));
  fr.add('frame',side([[-.046,-.010],[-.050,-.038],[-.044,-.047],[-.008,-.050],[.004,-.036],[-.004,-.032],[-.012,-.042],[-.038,-.040],[-.042,-.034],[-.039,-.010]],.011,.002));
  for(let i=0;i<3;i++)fr.add('black',bx(.027,.0025,.004),0,-.011,-.100+i*.012);
  fr.add('slide',bx(.0285,.006,.024),0,.0,-.012);fr.add('black',bx(.031,.005,.012,.002),0,-.004,.006);fr.add('black',bx(.030,.007,.007,.002),0,-.028,.002);for(let i=0;i<7;i++)for(const s of[-1,1])fr.add('black',bx(.0015,.0022,.026,.0004),s*.0142,-.042-i*.0068,.0215+i*.0012,.17);
  fr.add('black',bx(.029,.008,.042,.002),0,-.098,.033,.17);
  // 下につけたライト
  fr.add('black',bx(.024,.024,.040,.004),0,-.024,-.090);fr.add('black',cz(.0125,.0115,.024),0,-.025,-.118);fr.add('lens',cz(.0095,.0095,.001),0,-.025,-.1305);G.add(fr.build());
  const tr=new Part();tr.add('black',side([[-.028,-.010],[-.031,-.024],[-.027,-.036],[-.023,-.036],[-.025,-.024],[-.019,-.010]],.006,.001));const T=tr.build();G.add(T);
  const sl=new Part();sl.add('slide',side([[-.124,.008],[-.124,.026],[-.120,.031],[.052,.031],[.058,.027],[.058,.008]],.0255,.0022));for(let i=0;i<8;i++)for(const s of[-1,1])sl.add('black',bx(.0008,.017,.0022,.0003),s*.0127,.0195,.022+i*.0042,-.12);for(let i=0;i<4;i++)for(const s of[-1,1])sl.add('black',bx(.0008,.012,.0022,.0003),s*.0127,.018,-.112+i*.0042);
  sl.add('bright',bx(.012,.008,.026),.008,.0268,-.026);sl.add('black',bx(.018,.0072,.009,.001),-.0045+.0045,.0345,.046);sl.add('hole',bx(.0036,.0045,.0094,.0002),0,.0367,.046);for(const s of[-1,1])sl.add('dot',cz(.0011,.0011,.0004,10),s*.0052,.0355,.0507);sl.add('black',bx(.0034,.0068,.006,.0008),0,.0345,-.117);sl.add('dot',cz(.0011,.0011,.0004,10),0,.0362,-.1138);sl.add('hole',cz(.0055,.0055,.0006),0,.018,-.1243);sl.add('bright',new THREE.TorusGeometry(.0062,.0012,8,22),0,.018,-.1245);sl.add('black',bx(.006,.011,.006,.001),0,.015,.058);const SL=sl.build();G.add(SL);
  const mg=new Part();mg.add('black',side([[-.002,-.03],[.010,-.098],[.040,-.093],[.030,-.03]],.018,.001));mg.add('brass',cz(.0045,.0045,.02,12),0,-.024,.012);const MG=mg.build();G.add(MG);MG.visible=false;
  return{g:G,slide:SL,trig:T,mag:MG,muzzle:new V(0,.018,-.13),light:new V(0,-.025,-.13),eject:new V(.014,.027,-.026)}}
function shotgun(){const G=new THREE.Group(),p=new Part();
  p.add('slide',cz(.0112,.0112,.46,24),0,.022,-.36);p.add('hole',cz(.0088,.0088,.001),0,.022,-.5905);p.add('slide',cz(.0108,.0108,.36,20),0,-.004,-.29);p.add('black',cz(.012,.012,.018),0,-.004,-.478);p.add('slide',bx(.008,.024,.014,.002),0,.010,-.45);p.add('slide',bx(.007,.0025,.42,.0008),0,.0345,-.36);for(let i=0;i<14;i++)p.add('slide',bx(.004,.004,.006,.0005),0,.0325,-.17-i*.029);p.add('dot',new THREE.SphereGeometry(.0026,10,8),0,.038,-.57);
  p.add('slide',side([[-.13,.030],[.055,.030],[.074,.020],[.080,-.004],[.066,-.022],[-.12,-.024],[-.13,-.012]],.032,.0035));p.add('hole',bx(.001,.013,.056,.0004),.0162,.014,-.045);p.add('hole',bx(.018,.001,.06,.0004),0,-.0243,-.06);p.add('black',side([[-.030,-.020],[-.034,-.046],[-.024,-.054],[.018,-.052],[.026,-.022],[.021,-.022],[.014,-.046],[-.022,-.048],[-.028,-.042],[-.024,-.020]],.011,.0015));p.add('black',side([[-.002,-.02],[-.006,-.036],[-.002,-.044],[.003,-.043],[.003,-.02]],.006,.001));
  p.add('wood',side([[.070,.022],[.110,.004],[.160,-.008],[.360,-.012],[.366,-.020],[.360,-.128],[.350,-.132],[.180,-.075],[.130,-.066],[.100,-.070],[.078,-.050],[.064,-.020]],.034,.008));p.add('black',side([[.362,-.012],[.376,-.012],[.370,-.132],[.356,-.132]],.038,.004));G.add(p.build());
  const f=new Part();f.add('wood',cz(.023,.0225,.155,20),0,-.004,-.30);for(let i=0;i<9;i++)f.add('black',new THREE.TorusGeometry(.0231,.0011,6,26),0,-.004,-.24-i*.015);const F=f.build();G.add(F);
  const s=new Part();s.add('red',cz(.0095,.0095,.05,14));s.add('brass',cz(.0098,.0098,.013,14),0,0,.031);const SH=s.build();SH.visible=false;G.add(SH);
  return{g:G,fore:F,shell:SH,muzzle:new V(0,.022,-.60),light:new V(.03,-.004,-.46),eject:new V(.02,.014,-.045)}}
function knife(){const p=new Part();const bl=side([[-.03,.012],[-.15,.012],[-.185,.004],[-.196,-.004],[-.16,-.011],[-.03,-.013]],.0035,.0012);p.add('bright',bl);p.add('black',side([[-.030,.016],[-.022,.017],[.085,.012],[.092,.004],[.088,-.013],[-.022,-.017],[-.030,-.016]],.020,.005));for(let i=0;i<6;i++)p.add('frame',bx(.0215,.024,.005,.002),0,-.001,-.008+i*.015);p.add('slide',bx(.012,.044,.006,.002),0,0,-.030);const g=p.build();return{g}}

// ---------- 手 ----------
const FING=['index','middle','ring','pinky'];
class Hand{ // 指を世界軸の回転で曲げる。骨の素の向きを基準にする
  constructor(src,left){this.g=new THREE.Group();const m=cloneSk(src);this.m=m;this.in=new THREE.Group();this.left=left;this.b={};m.updateMatrixWorld(true);this.rest={};this.pos={};
    m.traverse(o=>{if(o.isBone){this.b[o.name.replace('_r','')]=o;this.rest[o.name.replace('_r','')]=o.getWorldQuaternion(new Q());this.pos[o.name.replace('_r','')]=o.getWorldPosition(new V())}if(o.isMesh){o.frustumCulled=false;o.castShadow=false;const mt=o.material.clone();mt.roughness=.52;mt.metalness=0;mt.color.setRGB(.62,.55,.5);
        o.material=lit(mt,'hand',{uniforms:{uBl:HB},vdecl:'varying vec3 vR;\n',vbody:'vR=position;\n',fdecl:'varying vec3 vR;uniform sampler2D tN;uniform float uBl;\n',color:'{vec3 a_=texture2D(tN,vR.xz*3.+vR.y).rgb,b_=texture2D(tN,vR.zy*14.+vR.x*9.).rgb;diffuseColor.rgb*=.78+.4*b_.b;diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.5,.4),smoothstep(.5,.7,a_.r)*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.007,.006),smoothstep(.72-uBl*.45,.76-uBl*.42,a_.g*.6+b_.r*.4)*.9);}'})}});
    // 手の軸：X=親指側, Y=手の甲, Z=指先
    const P=this.pos,z=P.middle_01.clone().sub(P.hand).normalize(),x0=P.index_01.clone().sub(P.pinky_01),y=new V().crossVectors(z,x0).normalize(),x=new V().crossVectors(y,z).normalize();this.basis=new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));this.axX=x;this.axY=y;this.axZ=z;if(left)this.in.scale.x=-1;this.in.add(m);this.g.add(this.in);}
  // 目標：手首の位置、手の向き(quaternion: X親指側 Y甲 Z指先)、前腕の向き(グループ座標)
  set(pos,dir,fore,curl,thumb,spread=0){let p=pos.clone(),f=fore.clone(),a0=dir[0].clone(),a1=dir[1].clone();if(this.left){p.x*=-1;f.x*=-1;a0.x*=-1;a1.x*=-1}const qq=basisZ(a0,a1);
    const D=qq.multiply(this.basis.clone().invert()); // 素の手→目標の回転
    const W={};const b=this.b,rest=this.rest;
    // 前腕の向き
    const ax=this.pos.lowerarm.clone().sub(this.pos.hand).normalize().applyQuaternion(D);const fq=new Q().setFromUnitVectors(ax,f.normalize());const La=fq.clone().multiply(D);
    const setW=(n,w,pw)=>{b[n].quaternion.copy(pw.clone().invert().multiply(w));W[n]=w};
    const rp=b.lowerarm.parent.getWorldQuaternion?new Q():0;// 親は固定
    this.parentRest=this.parentRest||rest.lowerarm.clone().multiply(b.lowerarm.quaternion.clone().invert());
    setW('lowerarm',La.clone().multiply(rest.lowerarm),this.parentRest);setW('hand',D.clone().multiply(rest.hand),W.lowerarm);
    const X=this.axX.clone().applyQuaternion(D),Y=this.axY.clone().applyQuaternion(D),Z=this.axZ.clone().applyQuaternion(D);
    FING.forEach((n,i)=>{const c=curl[i];let a=0;const sp=new Q().setFromAxisAngle(Y,(1.5-i)*-spread);for(let j=1;j<=3;j++){a+=c[j-1];const r=new Q().setFromAxisAngle(X,a).multiply(sp);const k=n+'_0'+j;setW(k,r.multiply(D).multiply(rest[k]),j===1?W.hand:W[n+'_0'+(j-1)])}});
    let tq=new Q();for(let j=1;j<=3;j++){const t=thumb[j-1];tq=new Q().setFromAxisAngle(Z,t[0]).multiply(new Q().setFromAxisAngle(Y,t[1])).multiply(new Q().setFromAxisAngle(X,t[2]||0)).multiply(tq);const k='thumb_0'+j;setW(k,tq.clone().multiply(D).multiply(rest[k]),j===1?W.hand:W['thumb_0'+(j-1)])}
    // 手首が目標に来るように全体をずらす
    const hp=this.pos.hand.clone().sub(this.pos.lowerarm).applyQuaternion(La).add(this.pos.lowerarm);this.in.position.set((p.x-hp.x)*(this.left?-1:1),p.y-hp.y,p.z-hp.z)}
}
export const HB={value:0};
const quatFrom=(x,y,z)=>new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)); // 右手の軸
const basisZ=(finger,back)=>{const z=finger.clone().normalize(),y=back.clone().addScaledVector(z,-back.dot(z)).normalize(),x=new V().crossVectors(y,z);return quatFrom(x,y,z)};
export class View{
  constructor(cam,armSrc,env){MT=mats(env);this.root=new THREE.Group();cam.add(this.root);this.g=new THREE.Group();this.root.add(this.g);
    this.P=pistol();this.SG=shotgun();this.K=knife();this.W={pistol:this.P,shotgun:this.SG,knife:this.K};for(const k in this.W){this.g.add(this.W[k].g);this.W[k].g.visible=false}
    this.R=new Hand(armSrc,false);this.L=new Hand(armSrc,true);this.g.add(this.R.g,this.L.g);this.cur='pistol';this.show('pistol');
    // 発砲の炎
    const ft=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.translate(64,64);const R=seeded(8);const gr=g.createRadialGradient(0,0,2,0,0,60);gr.addColorStop(0,'rgba(255,250,220,1)');gr.addColorStop(.12,'rgba(255,215,130,.85)');gr.addColorStop(.38,'rgba(255,140,40,.32)');gr.addColorStop(1,'rgba(255,80,10,0)');g.fillStyle=gr;for(let i=0;i<11;i++){const a=i/11*6.283+R()*.3,l=30+R()*32;g.beginPath();g.moveTo(Math.cos(a-.22)*10,Math.sin(a-.22)*10);g.quadraticCurveTo(Math.cos(a)*l,Math.sin(a)*l,Math.cos(a+.22)*10,Math.sin(a+.22)*10);g.fill()}g.beginPath();g.arc(0,0,46,0,7);g.globalAlpha=.55;g.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
    this.flash=new THREE.Sprite(new THREE.SpriteMaterial({map:ft,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false,color:new THREE.Color(1.7,1.4,1)}));this.flash.visible=false;this.g.add(this.flash);
    this.t=0;this.rec=0;this.recV=0;this.fireT=9;this.ads=0;this.sway=new V();this.bob=0;this.rel=null;this.eq=0;this.wallK=0;this.root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.renderOrder=2;o.frustumCulled=false}})}
  show(k){this.cur=k;for(const n in this.W)this.W[n].g.visible=n===k;this.L.g.visible=true;this.eq=0}
  fire(big){this.recV+=big?10:5.4;this.fireT=0;this.flash.visible=true;this.flash.material.rotation=rand(0,6);this.flash.scale.setScalar((big?rand(.34,.44):rand(.17,.24))*(1-this.ads*.35));this.flash.position.copy(this.W[this.cur].muzzle);this.flash.position.z-=big?.08:.03}
  world(k,out=new V()){return out.copy(this.W[this.cur][k]).applyMatrix4(this.g.matrixWorld)}
  update(dt,s){this.t+=dt;this.fireT+=dt;const t=this.t;this.recV+=(-this.rec*260-this.recV*22)*dt;this.rec+=this.recV*dt;if(this.fireT>.045)this.flash.visible=false;this.eq=Math.min(1,this.eq+dt*3.2);
    this.ads=lerp(this.ads,s.aim&&!s.reload&&this.cur!=='knife'?1:0,damp(dt,13));const A=this.ads,sg=this.cur==='shotgun',kn=this.cur==='knife';this.wallK=lerp(this.wallK,s.wall,damp(dt,10));
    this.sway.x=lerp(this.sway.x,clamp(-s.lx*.9,-.05,.05),damp(dt,9));this.sway.y=lerp(this.sway.y,clamp(s.ly*.9,-.04,.04),damp(dt,9));
    const b=s.bob,m=s.move*(1-A*.8),bxx=Math.sin(b)*.011*m,by=-Math.abs(Math.cos(b))*.013*m;const nar=s.narrow; // 縦画面は中央に寄せる
    const hip=sg?new V(lerp(.115,.05,nar),-.150,-.34):kn?new V(lerp(.13,.07,nar),-.12,-.36):new V(lerp(.082,.042,nar),-.118,-.40),ad=sg?new V(0,-.056,-.05):new V(0,-.0385,-.42);const p=hip.lerp(ad,A);
    const br=Math.sin(t*1.5)*.0025*(1-A*.6);this.g.position.set(p.x+bxx+this.sway.x*.4,p.y+by+br+this.sway.y*.3-(1-smooth(0,1,this.eq))*.3-this.wallK*.05,p.z+this.rec*(sg?.10:.06)+this.wallK*.13);
    let rx=this.rec*(sg?.32:.34)*(1-A*.35)+this.sway.y*1.2-(1-smooth(0,1,this.eq))*.9+this.wallK*.7-(s.run?.35*m:0),ry=(kn?.25:sg?.10*(1-A):.05*(1-A))+this.sway.x*1.3+(s.run?.35*m:0),rz=this.sway.x*1.5+bxx*1.5+(sg?0:-.03*(1-A));
    const O=V=>new THREE.Vector3(...V);const U=O([0,1,0]);
    // 右手（拳銃）
    const grip=(q,cu,th,pos,fore)=>this.R.set(O(pos),q,O(fore),cu,th);
    const C=(a,b,c)=>[a,b,c];
    if(!kn){const P=sg?{pos:[.030,-.052,.112],f:[-.16,-.32,-.93],bk:[.96,.10,-.1],fore:[.30,-.42,.86]}:{pos:[.025,-.046,.084],f:[-.13,-.14,-.98],bk:[.97,.06,-.12],fore:[.34,-.55,.76]};
      const tr=smooth(.09,0,this.fireT)*.25;grip([O(P.f),O(P.bk)],[C(.14+tr,.34+tr*2.4,.3+tr),C(1.02,1.35,.75),C(1.08,1.38,.75),C(1.12,1.36,.7)],[[0,-.40,-.65],[0,-.05,-.1],[0,0,.1]],P.pos,P.fore)}
    let L=null;
    if(kn){const k=s.swing;let q=[O([-.75,-.05,-.65]),O([.5,.55,-.65])];this.K.g.position.set(-.005,.004,-.02);this.K.g.rotation.set(1.15,-.35,.25);grip(q,[C(1.1,1.3,.8),C(1.15,1.35,.8),C(1.2,1.35,.8),C(1.2,1.3,.7)],[[-.2,.35,.35],[0,.3,.4],[0,.3,.3]],[.052,-.060,.045],[.45,-.75,.5]);
      if(k<1){const a=smooth(0,.25,k),c=smooth(.22,.5,k),e=smooth(.6,1,k);this.g.position.x+=(.10*a-.34*c)*(1-e);this.g.position.y+=(.12*a-.16*c)*(1-e);this.g.position.z-=.17*c*(1-e);rz+=(-.5*a+1.5*c)*(1-e);ry+=(-.4*a+1.1*c)*(1-e)}this.L.g.visible=false}
    else if(sg){const pk=this.fireT<.75?smooth(.22,.36,this.fireT)-smooth(.46,.6,this.fireT):0;let z=pk*.085;this.SG.fore.position.z=z;if(pk>0){rz-=pk*.10;rx+=pk*.06}
      L={pos:[-.024,-.050,-.235+z],f:[.42,.10,-.90],bk:[-.35,-.93,-.1],fore:[-.42,-.45,.79],cu:[C(.75,.75,.5),C(.8,.8,.5),C(.85,.8,.5),C(.85,.8,.5)],th:[[0,-.55,-.2],[0,-.2,0],[0,-.1,0]]};this.SG.shell.visible=false;
      if(s.reload){const k=s.reload.k;rz+=.38;rx+=.22;this.g.position.y+=.03;const c=(k*s.reload.n)%1,i=smooth(0,.55,c)*(1-smooth(.75,1,c));L={pos:[lerp(-.12,-.02,i),lerp(-.30,-.092,i),lerp(.08,.0,i)],f:[.35,.45,-.82],bk:[-.55,-.80,.1],fore:[-.45,-.75,.5],cu:[C(.35,.5,.3),C(.4,.6,.4),C(.8,.9,.5),C(.9,1,.5)],th:[[-.2,.2,.2],[0,.2,.3],[0,.2,.3]]};this.SG.shell.visible=c<.62;this.SG.shell.position.set(L.pos[0]+.012,L.pos[1]+.052,L.pos[2]-.075)}}
    else{const k=smooth(.05,0,this.fireT);this.P.slide.position.z=(s.empty&&!s.reload?1:k)*.032;this.P.trig.rotation.x=smooth(.09,0,this.fireT)*.25;
      L={pos:[-.034,-.068,.062],f:[.36,-.12,-.92],bk:[-.92,-.28,-.26],fore:[-.50,-.50,.70],cu:[C(.95,1.15,.6),C(.80,1.05,.55),C(.86,1.05,.55),C(.9,1.05,.5)],th:[[0,-.40,-.70],[0,-.05,-.1],[0,0,.1]]};this.P.mag.visible=false;
      if(s.reload){const q=s.reload.k,o=smooth(.05,.2,q)*(1-smooth(.82,1,q));rz+=.45*o;rx+=.30*o;this.g.position.y+=.045*o;this.g.position.x-=.02*o;
        const dn=smooth(.12,.34,q)*(1-smooth(.40,.62,q)),sl=smooth(.72,.78,q)*(1-smooth(.84,.97,q));const D=[lerp(-.034,-.07,dn),lerp(-.068,-.36,dn),lerp(.062,.10,dn)];
        if(q>.10&&q<.70){L={pos:[D[0],D[1]-.062*smooth(.10,.2,q),D[2]-.012],f:[.42,.62,-.66],bk:[-.75,-.45,-.48],fore:[-.38,-.85,.36],cu:[C(.5,.6,.4),C(.6,.7,.4),C(.7,.8,.5),C(.8,.9,.5)],th:[[-.2,.25,.1],[0,.2,.2],[0,.2,.2]]};this.P.mag.visible=true;const my=q<.38?-smooth(.12,.34,q)*.32:-(1-smooth(.40,.66,q))*.32;this.P.mag.position.set(my*.12,my,-my*.12)}
        if(sl>0){L.pos=[lerp(-.034,-.030,sl),lerp(-.068,.040,sl),lerp(.062,.085,sl)+smooth(.80,.84,q)*.02];L.f=[.45,-.2,-.87];L.bk=[-.35,.92,-.1]}this.P.slide.position.z=q<.80?(s.empty?.032:0):lerp(.036,0,smooth(.84,.87,q))}}
    if(L){this.L.g.visible=true;this.L.set(O(L.pos),[O(L.f),O(L.bk)],O(L.fore),L.cu,L.th)}
    this.g.rotation.set(rx,ry,rz,'YXZ')}
}
