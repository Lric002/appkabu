// 残弾：進行・操作・画面
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {rand,pick,clamp,lerp,damp,wrapA,smooth,textTex} from './util.js';
import {U,lit} from './light.js';
import * as M from './map.js';import * as FX from './fx.js';import * as A from './audio.js';import * as Z from './zombie.js';import {View,HB} from './gun.js';
import {DOCS,ITEMS,KEYNAME,FOES} from './story.js';
const S=A.S,V=THREE.Vector3,$=i=>document.getElementById(i),qs=s=>document.querySelector(s);
// スマホかPCかを自動で判別。途中で別の操作（指／マウス・キー）が来たらその場で切り替える
const mobile=(()=>{const n=navigator,u=n.userAgent;if(n.userAgentData?.mobile||/iPhone|iPod|iPad|Android/.test(u)||(/Macintosh/.test(u)&&n.maxTouchPoints>1))return true;return matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches})();
let touch=null;
function setInput(t){if(t===touch)return;const first=touch===null;touch=t;document.body.classList.toggle('t',t);
  $('keys').textContent=t?'【スマホ操作】左をなぞって移動（大きく倒すと走る）。右をなぞって見回す。撃つボタンは押したままなぞって狙える。「ジャイロ」を ON にすると、スマホを動かした方を見る。':'【PC操作】W A S D 移動　Shift 走る　マウス 見回す　左クリック 撃つ　右クリック 構える　R 装てん　E 調べる　F ナイフ　Q・1・2 持ち替え　H 治療　Tab 地図　G 操作表示の出し入れ';
  for(const i of['gyro','gyro2'])$(i).hidden=!t;if(first)return;
  Object.assign(inp,{f:0,s:0,run:false,fire:false,aim:false,aimT:false});for(const k in keys)keys[k]=false;tm.mv=tm.lk=null;$('stick').style.display='none';$('prompt').dataset.t='';
  if(act.grab)$('grab').firstElementChild.textContent=mashText();const pl=mode==='play';$('touch').style.display=t&&pl?'block':'none';btn(pl);
  if(t){if(document.pointerLockElement)document.exitPointerLock();if(gy.want)gyroStart()}else{$('tip').className='';if(gy.on)gyroOff()}}
const mashText=()=>touch?'画面を連打してふりほどけ':'E を連打してふりほどけ';
setInput(mobile);
addEventListener('pointerdown',e=>setInput(e.pointerType!=='mouse'),true);addEventListener('keydown',e=>{if(!mobile||e.code.startsWith('Key'))setInput(false)},true);
// 画面に出す操作ガイド（G で出し入れ、その時使えない操作はうすく表示）
const GUIDE=[['move','WASD','移動'],['run','Shift','走る'],['fire','左クリック','撃つ'],['aim','右クリック','構える'],['reload','R','装てん'],['use','E','調べる・開ける'],['knife','F','ナイフ'],['swap','Q','銃の持ち替え'],['heal','H','止血'],['map','Tab','地図']];
$('guide').innerHTML=GUIDE.map(([id,k,t])=>`<div data-g="${id}"><kbd>${k}</kbd>${t}</div>`).join('')+'<div class="off"><kbd>G</kbd>この表示を消す</div>';
let guideOn=true;try{guideOn=localStorage.getItem('zandan-guide')!=='0'}catch(e){}
function drawGuide(){$('guide').classList.toggle('min',!guideOn);$('guide').lastElementChild.innerHTML='<kbd>G</kbd>'+(guideOn?'この表示を消す':'操作を表示')}
function toggleGuide(){guideOn=!guideOn;try{localStorage.setItem('zandan-guide',guideOn?'1':'0')}catch(e){}drawGuide()}
function markGuide(){const sg=G.wep==='shotgun',o={reload:sg?G.smag<6&&G.shell>0:G.mag<12&&G.ammo>0,swap:!!G.gun,heal:G.heal>0&&G.hp<100,use:!!act.interact},hot={reload:o.reload&&(sg?G.smag<=1:G.mag<=3),heal:o.heal&&G.hp<45,use:o.use};for(const e of $('guide').children){const g=e.dataset.g;if(!g)continue;e.classList.toggle('dim',g in o&&!o[g]);e.classList.toggle('hot',!!hot[g])}}
drawGuide();
// ---------- 描画 ----------
const canvas=$('c'),R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});let pr=Math.min(devicePixelRatio,mobile?1.35:1.5);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NoToneMapping;R.info.autoReset=false;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x010202);scene.fog=new THREE.FogExp2(0x030505,.038);
const cam=new THREE.PerspectiveCamera(68,1,.025,60);cam.rotation.order='YXZ';scene.add(cam);
const spot=new THREE.SpotLight(0xfff0d8,40,30,.66,.6,1.35);spot.castShadow=true;spot.shadow.mapSize.setScalar(mobile?1024:2048);spot.shadow.camera.near=.25;spot.shadow.bias=-.0005;spot.shadow.normalBias=.012;spot.shadow.radius=3;scene.add(spot,spot.target);
{const t=textTex(256,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);const r=g.createRadialGradient(128,128,0,128,128,126);r.addColorStop(0,'#fff');r.addColorStop(.26,'#efe9dd');r.addColorStop(.40,'#a29c92');r.addColorStop(.72,'#6e6a62');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,w,h);g.strokeStyle='#fff2';for(const q of[52,58,90]){g.lineWidth=3;g.beginPath();g.arc(128,128,q,0,7);g.stroke()}});spot.map=t}
const bounce=new THREE.PointLight(0xffefd8,.3,4.5,1.4),flash=new THREE.PointLight(0xffb060,0,14,1.5);cam.add(bounce);bounce.position.set(0,.15,.05);scene.add(flash);
const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:mobile?2:4});const comp=new EffectComposer(R,rt);comp.addPass(new RenderPass(scene,cam));const bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.26,.45,1.1);comp.addPass(bloom);
const fin=new ShaderPass({uniforms:{tDiffuse:{value:null},t:{value:0},hurt:{value:0},low:{value:0},asp:{value:1},ex:{value:1.55}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float t,hurt,low,asp,ex;float H(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 F(vec3 x){x*=ex;vec3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;vec3 b=a*(a+.0245786)-.000090537,c=a*(.983729*a+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(b/c),0.,1.);}
void main(){vec2 p=u-.5;float r=dot(p,p);vec2 d=p*r*(.010+.05*hurt);vec3 c=vec3(texture2D(tDiffuse,u-d).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u+d).b);
c*=1.-smoothstep(.12,.62,r)*(.75+low*.3);c=F(c);float l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(l),.10+low*.55);c=mix(c,c*vec3(.93,1.02,.98)+vec3(0.,.004,.004),1.-l);c=mix(c,vec3(.35,0.,0.),hurt*.4*smoothstep(.02,.45,r));
c=pow(c,vec3(1./2.2));float g=H(gl_FragCoord.xy+floor(t*24.)*vec2(17.,31.))-.5;c+=g*.055*(1.-l*.6);gl_FragColor=vec4(c,1.);}`});comp.addPass(fin);
let W=1,H=1,narrow=0;function resize(){W=innerWidth;H=innerHeight;R.setPixelRatio(pr);R.setSize(W,H,false);comp.setPixelRatio(pr);comp.setSize(W,H);bloom.setSize(W*pr/2,H*pr/2);cam.aspect=W/H;narrow=smooth(1.3,.6,W/H);fin.uniforms.asp.value=W/H;const s=$('splat');s.width=W/2;s.height=H/2;layoutButtons()}
const baseFov=()=>W<H?78:66;
// ---------- 状態 ----------
let world,view,mode='load',hard=false,G=null,code='0347',time=0,slow=1,hurtV=0,shakeV=0,kick=0,kickY=0,flashT=0,fps=60,bobT=0;
const P={x:2.5,z:9.6,yaw:Math.PI,pitch:0,vx:0,vz:0,t:0,noisy:false,grabCd:0,onGrab(z){grab(z)},onHit(d,z,push){if(P.t<P.inv)return;P.inv=P.t+.5;hurt(d,z);const l=Math.hypot(P.x-z.x,P.z-z.z)||1;P.vx+=(P.x-z.x)/l*push;P.vz+=(P.z-z.z)/l*push},shake(k){shakeV=Math.max(shakeV,k)},inv:0};
const fresh=()=>({hp:100,mag:12,ammo:12,smag:0,shell:0,heal:1,gun:false,wep:'pistol',keys:{},docs:{},taken:{},dead:{},on:{0:1},open:{},flags:{},seen:{guard:1},x:2.5,z:9.6,yaw:Math.PI,time:0,shots:0,hits:0,kills:0,heads:0,deaths:0});
const KEY='zandan-save-v1';let saved=null;
function save(quiet){G.x=P.x;G.z=P.z;G.yaw=P.yaw;for(const d of M.DOORS)G.open[d.id]=d.lock||'';saved=JSON.stringify({G,hard,code});try{localStorage.setItem(KEY,saved)}catch(e){}if(!quiet)got('ここまでを記録した')}
let act={reload:null,swing:9,fireCd:0,grab:null,interact:null,healT:0};
const inp={f:0,s:0,run:false,fire:false,aim:false,aimT:false};const keys={};
// ---------- 文字の表示 ----------
let subT=0;const say=(t,d=3.4)=>{$('sub').textContent=t;$('sub').style.opacity=1;subT=d};const got=t=>{const e=document.createElement('div');e.textContent=t;$('got').append(e);setTimeout(()=>e.remove(),3000)};
let nameT=0;const place=t=>{$('name').textContent=t;$('name').style.opacity=.9;nameT=2.4};
const goalText=()=>{const f=G.flags;if(f.bossDead)return['エレベーターに乗れ','搬送ホールの奥'];if(f.boss)return['院長を倒せ','赤く光る袋がもろい'];if(G.keys.card||f.used_card)return['搬送ホールへ行け','廊下の東、カードで開く'];if(G.keys.dir||f.used_dir)return['院長室を調べろ','北廊下のつきあたり'];if(f.power)return[f.codeOpen?'手術室を調べろ':'手術室の番号を探せ',G.gun?'番号は四けた':'薬品庫の電気錠も開いた'];if(G.keys.fuse)return['機械室に電気を戻せ','廊下の東、北側の扉'];if(G.keys.ward||f.used_ward)return['第三病棟でヒューズを探せ','廊下の西、南側の扉'];return['診察室で病棟の鍵を探せ','警備室を出て左、となりの扉']};
function hud(){const sg=G.wep==='shotgun';$('ammo').firstElementChild.textContent=sg?'散弾銃':'拳銃';qs('#ammo b').textContent=sg?G.smag:G.mag;qs('#ammo span').textContent=sg?G.shell:G.ammo;$('ammo').classList.toggle('low',(sg?G.smag:G.mag)<=(sg?1:3));$('heal').innerHTML='止血<br><b>'+G.heal+'</b>';const g=goalText();$('goal').textContent=g[0];const s=document.createElement('small');s.textContent=g[1];$('goal').append(s)}
const ex=$('ecg').getContext('2d');let ecgT=0;function ecg(dt){ecgT+=dt;const h=G.hp/100,c=h>.6?'#7fd19a':h>.3?'#e2b04a':'#e8402c',w=264,sp=h>.6?1:h>.3?1.5:2.2;ex.clearRect(0,0,w,92);ex.strokeStyle=c;ex.lineWidth=4;ex.lineJoin='round';ex.beginPath();const hd=(ecgT*.55*sp%1.15)*w;for(let x=0;x<w;x+=2){const b=((x/w*2.0)%1);let y=0;if(b>.40&&b<.44)y=-(b-.40)/.04*.25;else if(b>.46&&b<.49)y=(b-.46)/.03;else if(b>=.49&&b<.53)y=1-(b-.49)/.04*1.5;else if(b>=.53&&b<.56)y=-.5+(b-.53)/.03*.5;else if(b>.68&&b<.78)y=Math.sin((b-.68)/.1*3.14)*.22;const Y=50-y*38*(.45+h*.55);if(x>hd){break}ex[x?'lineTo':'moveTo'](x,Y)}ex.stroke()}
function splat(n){const c=$('splat'),g=c.getContext('2d'),k=Math.min(c.width,c.height)/450;for(let i=0;i<n;i++){const a=rand(0,6.28),r0=rand(.8,1.12),x=c.width*(.5+Math.cos(a)*.5*r0),y=c.height*(.5+Math.sin(a)*.5*r0),r=rand(3,16)*k*(Math.random()<.15?2:1);for(let q=0;q<9;q++){const e=r*rand(.25,.75),b=rand(0,6.28),d=r*rand(0,.7),X=x+Math.cos(b)*d,Y=y+Math.sin(b)*d;const gr=g.createRadialGradient(X-e*.2,Y-e*.2,0,X,Y,e);gr.addColorStop(0,'rgba(96,6,4,.85)');gr.addColorStop(.85,'rgba(56,2,2,.9)');gr.addColorStop(1,'rgba(40,0,0,0)');g.fillStyle=gr;g.beginPath();g.ellipse(X,Y,e,e*rand(.6,1),b,0,7);g.fill()}g.fillStyle='rgba(66,3,2,.9)';for(let q=0;q<7;q++){const b=rand(0,6.28),d=r*rand(1.1,2.4);g.beginPath();g.arc(x+Math.cos(b)*d,y+Math.sin(b)*d,rand(.6,3)*k,0,7);g.fill()}if(Math.random()<.4)g.fillRect(x-k,y,rand(1.5,3.5)*k,rand(20,90)*k)}splatA=.92}
let splatA=0;
// ---------- 敵の出現 ----------
let boss=null;function spawn(k){const f=FOES[k];if(G.dead[k])return;if(f.model==='g1'&&Z.list.filter(z=>z.name==='g1'&&!z.dead).length>4)f.model='f1';const o={...f};delete o.g;if(o.type==='boss')o.hp=hard?2100:1500;if(!o.type)o.type='walker';const z=new Z.Zombie(o);z.key=k;if(o.state==='chase')z.aware=true;if(hard&&!z.boss){z.sp*=1.18;z.hp*=1.15}z.sp0=z.sp;if(z.boss){boss=z;z.onRage=()=>{group('rage');say('扉の向こうから、ほかの感染者が入ってきた。')};z.onStep=()=>{shakeV=Math.max(shakeV,.12)}}return z}
function group(g){if(G.on[g])return;G.on[g]=1;for(const k in FOES)if(FOES[k].g===g)spawn(k)}
// ---------- 置いてある物 ----------
const items=[];const itemMat={};
function itemMesh(t,n){const g=new THREE.Group(),m=(c,o={})=>lit(new THREE.MeshStandardMaterial({color:c,roughness:.45,...o})),ad=(ge,mt,x=0,y=0,z=0)=>{const q=new THREE.Mesh(ge,mt);q.position.set(x,y,z);q.castShadow=true;g.add(q);return q};const label=(w,h,t1,bg,fg)=>lit(new THREE.MeshStandardMaterial({roughness:.6,map:textTex(256,Math.round(256*h/w),(c,a,b)=>{c.fillStyle=bg;c.fillRect(0,0,a,b);c.fillStyle=fg;c.font=`800 ${b*.42}px sans-serif`;c.textAlign='center';c.fillText(t1,a/2,b*.64,a*.9)})}));
  if(t==='ammo'){const a=m(0x5d5a3c),l=label(.13,.05,'9mm','#5d5a3c','#e8e2c0');const q=ad(new THREE.BoxGeometry(.13,.06,.09),[a,a,a,a,l,l],0,.03);for(let i=0;i<5;i++){const b=ad(new THREE.CylinderGeometry(.0048,.0048,.028,10),m(0xb98a34,{metalness:.9,roughness:.3}),.09+rand(0,.05),.006,rand(-.05,.05));b.rotation.set(Math.PI/2,0,rand(0,3))}}
  if(t==='shell'){const a=m(0x6d1a14),l=label(.14,.07,'散弾','#7a1c15','#f0e6cc');ad(new THREE.BoxGeometry(.14,.07,.10),[a,a,a,a,l,l],0,.035);for(let i=0;i<3;i++){const b=ad(new THREE.CylinderGeometry(.0095,.0095,.06,12),m(0x9a1d16),.11+i*.028,.0095,rand(-.02,.02));b.rotation.x=Math.PI/2}}
  if(t==='heal'){ad(new THREE.CylinderGeometry(.03,.03,.15,18),m(0xd8d8cf),0,.075);ad(new THREE.CylinderGeometry(.031,.031,.055,18),m(0x1f7a55,{emissive:0x0a3a26,emissiveIntensity:.5}),0,.08);ad(new THREE.CylinderGeometry(.014,.03,.02,16),m(0xaaaaaa,{metalness:.8}),0,.16);ad(new THREE.CylinderGeometry(.01,.01,.02,10),m(0xf0f0ea),0,.178)}
  if(t==='doc'){const q=ad(new THREE.PlaneGeometry(.21,.29),lit(new THREE.MeshStandardMaterial({roughness:.8,side:2,map:textTex(256,350,(c,a,b)=>{c.fillStyle='#d9d2ba';c.fillRect(0,0,a,b);c.fillStyle='#3a352a';for(let i=0;i<13;i++)c.fillRect(24,40+i*22,(i%4===3?.4:.8)*a*rand(.85,1),5);c.fillStyle='rgba(100,20,10,.5)';c.beginPath();c.arc(a*.8,b*.8,26,0,7);c.fill()})})),0,.006);q.rotation.x=-Math.PI/2;q.rotation.z=.2}
  if(t==='shotgun'){const s=view.W.shotgun.g.clone(true);s.visible=true;s.rotation.set(0,.9,Math.PI/2);s.position.set(0,.03,0);g.add(s)}
  if(t==='key'){if(n==='card'){ad(new THREE.BoxGeometry(.086,.003,.054),label(.086,.054,'院長','#8c1712','#fff'),0,.003)}else if(n==='fuse'){const b=ad(new THREE.CylinderGeometry(.022,.022,.09,16),m(0xe0d8c0),0,.024);b.rotation.z=Math.PI/2;for(const s of[-1,1]){const c=ad(new THREE.CylinderGeometry(.024,.024,.026,16),m(0xc09040,{metalness:.9,roughness:.3}),s*.05,.024);c.rotation.z=Math.PI/2}}else{const k=m(0xc8b070,{metalness:.9,roughness:.3});const r=ad(new THREE.TorusGeometry(.018,.004,8,20),k,0,.005);r.rotation.x=Math.PI/2;ad(new THREE.BoxGeometry(.008,.004,.06),k,0,.005,.046);ad(new THREE.BoxGeometry(.016,.004,.006),k,.007,.005,.066);ad(new THREE.BoxGeometry(.014,.004,.006),k,.006,.005,.054);ad(new THREE.BoxGeometry(.05,.004,.03),m(0x2d5a50),0,.004,-.04)}}
  return g}
let glint;function makeItems(){for(const it of items)scene.remove(it.g);items.length=0;if(!glint)glint=textTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.12,'#fff9');r.addColorStop(1,'#0000');g.fillStyle=r;g.fillRect(0,0,64,64);g.fillStyle='#fffb';g.fillRect(31,4,2,56);g.fillRect(4,31,56,2)});
  for(const[id,t,n,x,y,z]of ITEMS){if(G.taken[id])continue;const g=itemMesh(t,n);g.position.set(x,y,z);if(t!=='shotgun')g.rotation.y=(x*7+z*3)%.8-.4;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glint,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.position.y=.12;g.add(s);scene.add(g);items.push({id,t,n,x,y,z,g,s})}}
function take(it){G.taken[it.id]=1;scene.remove(it.g);items.splice(items.indexOf(it),1);const n=hard&&(it.t==='ammo'||it.t==='shell')?Math.ceil(it.n*.75):it.n;
  if(it.t==='ammo'){G.ammo+=n;S.pickup();got('拳銃の弾 +'+n)}if(it.t==='shell'){G.shell+=n;S.pickup();got('散弾 +'+n)}if(it.t==='heal'){G.heal+=1;S.pickup();got('止血スプレー +1')}
  if(it.t==='doc'){G.docs[it.n]=1;read(it.n)}
  if(it.t==='shotgun'){G.gun=true;G.smag=4;G.shell+=n;S.key();got('散弾銃を手に入れた');equip('shotgun');later(1.6,()=>{group('gun');S.bang({x:22.5,z:15.2});say('扉の向こうに、集まってきている。')});save()}
  if(it.t==='key'){G.keys[it.n]=1;S.key();got(KEYNAME[it.n]+'を手に入れた');
    if(it.n==='ward'){later(1.3,()=>{group('key');S.bang({x:9,z:11.7});M.DOORS[1].shake=1;if(M.DOORS[1].target)M.DOORS[1].target=0;say('……扉をたたく音がする。')})}
    if(it.n==='fuse'){later(.7,()=>{S.sting();for(const z of Z.list)if(z.key==='p1'||z.key==='p2'){z.scripted=0;z.wake()}say('寝台の患者が、起き上がった。')})}
    if(it.n==='card'){later(1.2,()=>{group('card');S.shriek({x:26,z:6});say('廊下から叫び声。')})}save()}hud()}
const timers=[];const later=(t,f)=>timers.push([time+t,f]);
// ---------- 調べられる場所 ----------
const SPOTS=[{x:30.4,y:1.2,z:4.5,r:1.9,on:()=>!G.flags.power,t:'配電盤を調べる',f(){if(!G.keys.fuse){S.locked();say('ヒューズが焼き切れている。替えがいる。');return}delete G.keys.fuse;G.flags.usedFuse=1;power(true);later(.2,()=>save())}},
  {x:16.2,y:1.05,z:19.9,r:1.7,on:()=>!G.flags.op,t:'手術台の患者を調べる',f(){G.flags.op=1;G.keys.dir=1;S.stab({x:16.2,z:20});S.key();got('院長室の鍵を手に入れた');say('腹の中に、鍵が縫いこまれていた。');HB.value=Math.min(1,HB.value+.5);const z=Z.list.find(z=>z.key==='o1');later(1.1,()=>{if(z&&!z.dead){S.sting();S.shriek(z);z.scripted=0;z.wake()}});hud();later(.3,()=>save(true))}},
  {x:.1,y:1.6,z:20.6,r:2.4,on:()=>true,t:'入院記録を読む',f(){G.flags.board=1;say(`三〇三号室、小夜。運ばれてきたのは ${code.slice(0,2)}時${code.slice(2)}分。`,5)}},
  {x:31.25,y:1.1,z:28.8,r:2.2,on:()=>!G.flags.bossDead,t:'エレベーターを調べる',f(){S.locked();say('扉が開かない。何かが、軸に触手を食いこませている。')}}];
const LOCKMSG={ward:'鍵がかかっている。「第三病棟」と書いてある。',power:'電気錠だ。電気が来ていないと開かない。',code:'暗証番号の錠だ。',dir:'鍵がかかっている。院長室だ。',card:'カードを読ませる錠だ。',sealed:'開かない！'};
function useDoor(d){if(d.open>.5){d.target=0;S.door(d);return}if(d.lock){const k=d.lock;if((k==='ward'||k==='dir'||k==='card')&&G.keys[k]){d.lock=null;delete G.keys[k];G.flags['used_'+k]=1;S.unlock();setLed(d);got('錠を開けた');hud();if(k==='card'){save()}}else if(k==='code'){if(!G.flags.power){S.locked();say('番号を押しても反応がない。電気が来ていない。');return}openPad();return}else{S.locked();d.shake=.5;say(LOCKMSG[k]);return}}
  d.target=d.d==='h'?(P.z>d.z?1:-1):(P.x>d.x?-1:1);d.fast=false;S.door(d)}
const setLed=d=>{if(d.led)d.led.material.color.set(d.lock?0xff2010:0x20ff60)};
function power(live){G.flags.power=1;for(const d of M.DOORS)if(d.lock==='power'){d.lock=null;setLed(d)}if(live){S.power();lightK=-.6;later(1.6,()=>{S.alarm();say('電気が戻った。……警報だ。音に引き寄せられてくる。');group('power')});for(const z of Z.list)if(!z.scripted&&z.key!=='v1')z.wake();hud()}else lightK=1}
let lightK=0;
// ---------- 番号入力・書類・地図 ----------
let padV='';function openPad(){padV='';qs('#pad output').textContent='----';show('pad')}
{const g=qs('#pad .g');for(const k of['1','2','3','4','5','6','7','8','9','やめる','0','消す']){const b=document.createElement('button');b.textContent=k;if(k.length>1)b.style.fontSize='15px';b.onclick=()=>{if(k==='やめる')return hide();if(k==='消す')padV='';else{if(padV.length>=4)return;padV+=k;S.beep(900+k*40)}qs('#pad output').textContent=padV.padEnd(4,'-');if(padV.length===4)setTimeout(()=>{if(padV===code){S.unlock();S.beep(1500,.3);const d=M.DOORS.find(d=>d.id==='op');d.lock=null;setLed(d);G.flags.codeOpen=1;hide();got('手術室の錠が開いた');hud();save()}else{S.beep(220,.35);padV='';qs('#pad output').textContent='ちがう'}},250)};g.append(b)}}
function read(id){S.paper();qs('#paper h2').textContent=DOCS[id].t;qs('#paper p').textContent=DOCS[id].b;show('paper')}
qs('#paper button').onclick=()=>hide();
let back=null;function show(id){back=mode==='menu'&&id==='paper'?'menu':null;for(const e of document.querySelectorAll('.scr'))e.classList.remove('on');$(id).classList.add('on');mode=id==='menu'?'menu':id==='paper'||id==='pad'?'pop':mode;inp.fire=false;for(const k in keys)keys[k]=false;if(document.pointerLockElement)document.exitPointerLock()}
function hide(){if(back==='menu'){back=null;openMenu();return}for(const e of document.querySelectorAll('.scr'))e.classList.remove('on');mode='play';lock()}
function openMenu(){show('menu');mode='menu';drawMap();const u=qs('#menu ul');u.replaceChildren();const L=[`拳銃の弾 ${G.mag}＋${G.ammo}`,G.gun&&`散弾 ${G.smag}＋${G.shell}`,`止血スプレー ${G.heal}`,...Object.keys(G.keys).map(k=>KEYNAME[k])].filter(Boolean);for(const t of L){const l=document.createElement('li');l.textContent=t;u.append(l)}const f=$('files');f.replaceChildren();for(const k in G.docs){const b=document.createElement('button');b.textContent=DOCS[k].t;b.onclick=()=>read(k);f.append(b)}}
$('res').onclick=()=>{back=null;hide()};
function drawMap(){const c=$('map'),g=c.getContext('2d'),s=37,ox=40,oy=145;g.clearRect(0,0,1500,1000);const X=x=>ox+x*s,Y=z=>oy+z*s*.76;g.textAlign='center';for(const k in M.ROOMS){const r=M.ROOMS[k],q=r.r,sn=G.seen[k];g.fillStyle=sn?(items.some(i=>M.roomAt(i.x,i.z)===k)?'#3a3a30':'#24413a'):'#151918';g.fillRect(X(q[0]),Y(q[1]),(q[2]-q[0])*s,(q[3]-q[1])*s*.76);g.strokeStyle=sn?'#9fb0a4':'#3a423e';g.lineWidth=2;g.strokeRect(X(q[0]),Y(q[1]),(q[2]-q[0])*s,(q[3]-q[1])*s*.76);g.fillStyle=sn?'#e4e2d6':'#6b7069';g.font=(touch?'700 36px':'600 24px')+'  "Zen Kaku Gothic New",sans-serif';const cx=X((q[0]+q[2])/2),cy=Y((q[1]+q[3])/2)+8;if(k==='vcor'){g.save();g.translate(cx,cy);g.rotate(Math.PI/2);g.fillText(r.n,0,8);g.restore()}else g.fillText(r.n,cx,cy,(q[2]-q[0])*s-8)}
  for(const d of M.DOORS){g.fillStyle=d.lock?'#e0432f':'#8fe0a8';const h=d.d==='h';g.fillRect(X(d.x)-(h?18:5),Y(d.z)-(h?5:15),h?36:10,h?10:30)}g.save();g.translate(X(P.x),Y(P.z));g.rotate(-P.yaw);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-20);g.lineTo(13,14);g.lineTo(0,6);g.lineTo(-13,14);g.fill();g.restore();}
// ---------- 武器 ----------
function equip(k){if(k==='shotgun'&&!G.gun)return;if(act.grab)return;G.wep=k;act.reload=null;view.show(k);act.fireCd=.35;hud()}
function reload(){if(act.reload||act.grab||act.swing<.62)return;const sg=G.wep==='shotgun';if(sg?G.smag>=6||!G.shell:G.mag>=12||!G.ammo){if(!(sg?G.smag:G.mag))say('弾がない。',1.2);return}
  if(sg){const n=Math.min(6-G.smag,G.shell);act.reload={t:0,d:.62*n,n,done:0,k:0}}else act.reload={t:0,d:G.mag===0?1.75:1.5,n:1,k:0,st:0}}
function updReload(dt){const r=act.reload;if(!r)return;r.t+=dt;r.k=Math.min(1,r.t/r.d);if(G.wep==='shotgun'){const c=Math.floor(r.k*r.n+.45);while(r.done<Math.min(c,r.n)){r.done++;G.smag++;G.shell--;S.shellIn();hud()}if(r.k>=1){act.reload=null;S.pump();view.fireT=0}else if(inp.fire&&r.done>0&&!r.held){act.reload=null}}
  else{if(r.st===0&&r.k>.12){r.st=1;S.magOut()}if(r.st===1&&r.k>.6){r.st=2;S.magIn();const n=Math.min(12-G.mag,G.ammo);G.mag+=n;G.ammo-=n;hud()}if(r.st===2&&r.k>.84){r.st=3;S.slide()}if(r.k>=1)act.reload=null}}
const o3=new V(),d3=new V(),t3=new V(),r3=new V(),u3=new V();let spread=0;
function shoot(){if(act.fireCd>0||act.swing<.55||act.healT>0)return;const sg=G.wep==='shotgun';if(act.reload){if(!sg||!act.reload.done)return;act.reload=null}if(!(sg?G.smag:G.mag)){S.empty(sg);act.fireCd=.3;reload();return}
  if(sg)G.smag--;else G.mag--;G.shots++;act.fireCd=sg?.92:.19;(sg?S.shotgun:S.pistol)();view.fire(sg);kick+=sg?.075:.024;kickY+=rand(-1,1)*(sg?.02:.007);shakeV=Math.max(shakeV,sg?.32:.09);flashT=.055;flash.intensity=sg?34:19;P.noisyT=2.2;
  const mz=view.world('muzzle');flash.position.copy(mz).addScaledVector(cam.getWorldDirection(t3),.25);for(let i=0;i<(sg?4:2);i++)FX.puff(mz,[.32,.31,.29],.28,.05,t3.clone().multiplyScalar(rand(.8,2.2)).add(u3.set(rand(-.3,.3),rand(.1,.5),rand(-.3,.3))),.7,5);
  const ej=()=>{const e=view.world('eject');r3.set(1,0,0).applyQuaternion(cam.quaternion);FX.shell(e,r3.multiplyScalar(rand(1.4,2.2)).add(u3.set(0,rand(1.2,2),0)),sg)};if(sg){later(.27,()=>{S.pump();if(view.cur==='shotgun')ej()})}else ej();
  // 当たり判定
  cam.getWorldPosition(o3);cam.getWorldDirection(d3);r3.set(1,0,0).applyQuaternion(cam.quaternion);u3.set(0,1,0).applyQuaternion(cam.quaternion);const sp=sg?.052:(view.ads>.7?.002:.010+spread*.03+Math.hypot(P.vx,P.vz)*.006);const sum=new Map();let any=false;
  for(let i=0;i<(sg?9:1);i++){const a=rand(0,6.28),q=sg&&!i?0:sp*Math.sqrt(Math.random());const d=d3.clone().addScaledVector(r3,Math.cos(a)*q).addScaledVector(u3,Math.sin(a)*q).normalize();const w=M.rayWorld(o3,d,40);let best=w?w.t:40,h=null,tk=null;for(const z of Z.list){if(z.dead&&z.st>25)continue;const c=z.ray(o3,d);if(c&&c.t<best&&c.t>.05){best=c.t;h=c}}
    for(const k of M.TANKS){if(!k.alive)continue;const t=((k.x-o3.x)*d.x+(k.z-o3.z)*d.z)/(d.x*d.x+d.z*d.z);if(t>0&&t<best&&Math.hypot(o3.x+d.x*t-k.x,o3.z+d.z*t-k.z)<.15){const y=o3.y+d.y*t;if(y>0&&y<1.3){best=t;h=null;tk=k}}}
    if(tk){boom(tk);any=true;continue}
    if(h){h.p=o3.clone().addScaledVector(d,h.t);const k=h.z.id+h.part;const e=sum.get(k)||{h,n:0,d};e.n++;sum.set(k,e);any=true}else if(w){t3.set(w.x,w.y,w.z);FX.hole(w);FX.sparks(t3,sg?2:5,u3.clone().set(w.nx,w.ny,w.nz).multiplyScalar(1.2));FX.puff(t3,[.24,.23,.2],.4,.09,new V(w.nx,w.ny+.2,w.nz),.9,4);if(!i)S.ric(t3)}}
  let kill=false,crit=false;for(const{h,n,d}of sum.values()){if(h.z.dead&&!h.z.lost){}const fall=sg?clamp(1.25-h.t*.075,.3,1.1):1;const was=h.z.dead;const r=h.z.damage(h,(sg?15:26)*n*fall*(hard?.92:1),d,sg?Math.min(1,n/7*fall):.12);if(!was){if(r.kill){kill=true;onKill(h.z,r)}if(r.crit)crit=true}
    if(h.t<1.7){splat(n>3?3:1);HB.value=Math.min(1,HB.value+.12)}}
  if(any){G.hits++;hitMark(kill,crit)}for(const z of Z.list)if(!z.dead&&!z.aware&&!z.scripted&&Math.hypot(z.x-P.x,z.z-P.z)<9&&M.flow[M.ci(z.x,z.z)]<34)z.wake();hud()}
let hitT=0;function hitMark(k,c){const e=$('hit');e.setAttribute('class',k?'k':'');hitT=k?.35:.16;e.style.opacity=k||c?1:.6;e.style.transform=`scale(${k?1.35:c?1.1:.8})`}
function onKill(z,r){G.kills++;if(r.head)G.heads++;G.dead[z.key]=1;if(z.boss){bossDown();return}if(r.head&&Math.random()<.55)slowT=.16;
  if(Math.random()<(hard?.22:.34)){const t=G.gun&&Math.random()<.35?'shell':'ammo',n=t==='ammo'?pick([3,4,5,6]):2,id='x'+z.key,x=z.x+rand(-.3,.3),zz=z.z+rand(-.3,.3);later(1.2,()=>{const g=itemMesh(t,n);g.position.set(x,0,zz);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glint,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.position.y=.12;g.add(s);scene.add(g);items.push({id,t,n,x,y:0,z:zz,g,s})})}}
let slowT=0;
function boom(k){k.alive=false;k.g.visible=false;const p=new V(k.x,.7,k.z);S.boom(p);shakeV=1.2;flashT=.18;flash.position.copy(p);flash.intensity=130;for(let i=0;i<16;i++)FX.puff(p,i%2?[1.6,.55,.12]:[.12,.11,.1],.95,rand(.5,1.1),new V(rand(-3,3),rand(0,3),rand(-3,3)),i%2?.4:1.6,2.4);FX.sparks(p,60,new V(0,1,0),2.4);FX.decal(0,k.x,.004,k.z,0,1,0,.01,0);
  for(const z of[...Z.list]){const d=Math.hypot(z.x-k.x,z.z-k.z);if(d>3.6||z.dead||!M.los(k.x,k.z,z.x,z.z))continue;const dir=new V(z.x-k.x,.5,z.z-k.z).normalize();const c=z.bp('spine_03').clone();if(z.boss){z.damage({part:'body',bone:'spine_03',p:c,z},620*(1-d/6),dir,1);if(!z.dead){z.stagT=2;z.did=false;z.go('stagger')}else onKill(z,{})}else{z.wake();if(d<2.6){for(const l of['arm_l','leg_r'])z.loseLimb(l,dir);if(Math.random()<.6)z.loseHead(dir)}z.hp-=200*(1-d/5);FX.gibs(c,dir,12,5,1.3);if(z.hp<=0||z.lost.head){z.die(dir,2);onKill(z,{})}else z.drop(dir,2)}}
  for(const o of M.TANKS)if(o.alive&&Math.hypot(o.x-k.x,o.z-k.z)<2.6)later(.25,()=>o.alive&&boom(o));const d=Math.hypot(P.x-k.x,P.z-k.z);if(d<3.4&&M.los(k.x,k.z,P.x,P.z))hurt(48*(1-d/4),{x:k.x,z:k.z})}
function stab(){if(act.swing<.62||act.grab||act.reload)return;act.prev=G.wep;act.swing=0;act.hit=false;view.show('knife');view.eq=.7;S.swing()}
function updKnife(dt){if(act.swing>.7)return;const p=act.swing;act.swing+=dt;if(p<.2&&act.swing>=.2){cam.getWorldPosition(o3);cam.getWorldDirection(d3);let b=null;for(const z of Z.list){if(z.dead&&z.st>2)continue;for(const a of[0,-.14,.14,-.28,.28]){const d=d3.clone().applyAxisAngle(u3.set(0,1,0),a);const h=z.ray(o3,d);if(h&&h.t<1.55&&(!b||h.t<b.t)){b=h;b.p=o3.clone().addScaledVector(d,h.t);b.d=d}}}if(b){S.stab(b.z);const was=b.z.dead,r=b.z.damage(b,b.z.boss?30:26,b.d,.22);HB.value=Math.min(1,HB.value+.15);splat(1);if(!was){hitMark(r.kill,r.crit);if(r.kill)onKill(b.z,r)}}}if(act.swing>=.62){act.swing=9;view.show(act.prev||G.wep)}}
function heal(){if(!G.heal||G.hp>=100||act.healT>0||act.grab){if(!G.heal)say('止血スプレーがない。',1.2);return}G.heal--;act.healT=.8;S.heal();G.hp=Math.min(100,G.hp+55);fadeSplat=1;hud()}
let fadeSplat=0;
// ---------- 受けた傷・つかまれた時 ----------
function hurt(d,from){if(mode!=='play'||G.hp<=0)return;G.hp-=d*(hard?1.35:1);hurtV=1;shakeV=Math.max(shakeV,.5);S.hurt();splat(2+d/14);if(from){const a=Math.atan2(from.x-P.x,from.z-P.z)-P.yaw-Math.PI;$('dir').style.transform=`rotate(${-a}rad)`;$('dir').style.opacity=.9;dirT=.8}hud();if(G.hp<=0)die(from)}
let dirT=0;
function grab(z){if(act.grab||P.t<P.grabCd||mode!=='play')return;act.grab={z,m:0,t:0,b:.75};act.reload=null;if(act.swing<1){act.swing=9;view.show(G.wep)}z.go('grab');S.growl(z);S.sting();const e=$('grab');e.style.display='block';e.firstElementChild.textContent=mashText()}
function mash(){const g=act.grab;if(!g)return;g.m+=touch?.10:.115;shakeV=Math.max(shakeV,.15)}
function updGrab(dt){const g=act.grab;if(!g)return;const z=g.z;g.t+=dt;g.m=Math.max(0,g.m-dt*.16);qs('#grab i').style.width=Math.min(100,g.m*100)+'%';const a=Math.atan2(P.x-z.x,P.z-z.z);z.yaw=a;const want=Math.atan2(-(z.x-P.x),-(z.z-P.z));P.yaw+=wrapA(want-P.yaw)*damp(dt,12);P.pitch=lerp(P.pitch,z.crawl?-.9:.02,damp(dt,10));const D=z.crawl?.6:.60;const tx=P.x+Math.sin(a+Math.PI)*D,tz=P.z+Math.cos(a+Math.PI)*D;z.x=lerp(z.x,tx,damp(dt,12));z.z=lerp(z.z,tz,damp(dt,12));
  g.b-=dt;if(g.b<0){g.b=.85;S.bite();hurt(z.type==='runner'?13:11,z);if(mode!=='play')return}
  if(g.m>=1||z.dead){endGrab();if(!z.dead){const d=new V(z.x-P.x,0,z.z-P.z).normalize();S.stab(z);z.hp-=14;z.drop(d,2.6);z.fall=-1;z.fallV=2.6;z.downT=rand(1.8,2.4)}P.grabCd=P.t+1.4}}
function endGrab(){act.grab=null;$('grab').style.display='none'}
function die(z){mode='dying';dieT=0;endGrab();if(z&&z.go&&!z.dead){dieZ=z}else dieZ=null;G.deaths++;for(let i=0;i<3;i++)splat(8);S.bite();if(document.pointerLockElement)document.exitPointerLock()}
let dieT=0,dieZ=null;
function bossDown(){G.flags.bossDead=1;slowT=1.1;S.roar(boss);$('boss').style.display='none';for(const z of Z.list)if(!z.dead&&!z.boss){z.die(new V(0,0,1),.2);G.dead[z.key]=1}later(2.5,()=>{S.lift();liftOpen=true;say('エレベーターが動きだした。',4);hud()});hud()}
let liftOpen=false,liftK=0;
function finish(){mode='end';S.lift();if(document.pointerLockElement)document.exitPointerLock();$('fade').style.transition='opacity 2.4s';$('fade').style.background='#fff';$('fade').style.opacity=1;try{localStorage.removeItem(KEY)}catch(e){}setTimeout(()=>{const acc=G.shots?Math.min(100,Math.round(G.hits/G.shots*100)):0,m=Math.floor(G.time/60),s=Math.floor(G.time%60);const pt=(G.time<900?2:G.time<1500?1:0)+(acc>=75?2:acc>=55?1:0)+(G.deaths===0?2:G.deaths<3?1:0)+(hard?1:0);$('rank').textContent=pt>=6?'S':pt>=4?'A':pt>=2?'B':'C';const T=qs('#end table');T.replaceChildren();for(const[a,b]of[['時間',`${m}分${String(s).padStart(2,'0')}秒`],['倒した数',G.kills],['頭を撃ち抜いた数',G.heads],['命中率',acc+'%'],['死んだ回数',G.deaths],['難しさ',hard?'むずかしい':'ふつう']]){const r=T.insertRow();r.insertCell().textContent=a;r.insertCell().textContent=b}$('hud').style.display='none';for(const e of document.querySelectorAll('.scr'))e.classList.remove('on');$('end').classList.add('on');$('fade').style.transition='opacity 1s';$('fade').style.opacity=0;$('fade').style.background='#000';$('touch').style.display='none';btn(false)},2700)}
// ---------- 開始・やり直し ----------
function begin(st){for(const e of document.querySelectorAll('.scr'))e.classList.remove('on');A.start();if(st){const o=JSON.parse(st);G=o.G;hard=o.hard;setCode(o.code)}else{G=fresh();setCode(String(Math.floor(rand(0,6))).padStart(2,'0')+String(Math.floor(rand(1,59))).padStart(2,'0'))}
  Z.clearAll();FX.clear();decor();boss=null;timers.length=0;act={reload:null,swing:9,fireCd:.4,grab:null,healT:0};liftOpen=false;liftK=0;HB.value=0;splatA=0;$('splat').getContext('2d').clearRect(0,0,9999,9999);hurtV=0;$('grab').style.display='none';$('boss').style.display='none';$('got').replaceChildren();
  const base={ward:'ward',op:'code',drug:'power',dock:'card',dir:'dir'};for(const d of M.DOORS){d.open=d.target=0;d.lock=st&&G.open[d.id]!==undefined?(G.open[d.id]||null):base[d.id]||null;if(d.id==='dock'&&G.flags.used_card)d.lock=null;setLed(d);d.piv.rotation.y=0}for(const t of M.TANKS){t.alive=true;t.g.visible=true}
  P.x=G.x;P.z=G.z;P.yaw=G.yaw;P.pitch=0;P.vx=P.vz=0;P.t=0;P.inv=0;P.grabCd=2;G.flags.boss=0;delete G.on.dock;delete G.on.rage;if(G.flags.power)power(false);else lightK=0;
  for(const k in FOES)if(G.on[FOES[k].g]&&!G.dead[k]){const f=FOES[k];const z=spawn(k);if(k==='o1'&&G.flags.op){z.scripted=0;z.wake()}if((k==='p1'||k==='p2')&&(G.keys.fuse||G.flags.power)){z.scripted=0;z.wake()}if(st&&z&&!z.dead&&Math.hypot(z.x-P.x,z.z-P.z)<3&&f.state!=='lie'){z.x+=3;M.collide(z,.3)}}
  makeItems();view.show(G.wep);G.hp=Math.max(G.hp,45);room=null;mode='play';$('hud').style.display='block';$('fade').style.transition='none';$('fade').style.opacity=1;requestAnimationFrame(()=>{$('fade').style.transition='opacity 1.6s';$('fade').style.opacity=0});hud();btn(true);$('touch').style.display=touch?'block':'none';if(touch&&!tipDone){tipDone=true;$('tip').className='on';setTimeout(()=>{$('tip').className=''},7000)}lock();
  if(!st){saved=null;save(true);later(1.2,()=>say('……頭が痛い。ここは、病院の警備室か。',4));later(6,()=>say(touch?'机の上の物に近づいて「調べる」。':'机の上の物に近づいて E で調べる。',4))}}
function setCode(c){code=c;M.setBoard(c)}
// 最初から残っている血
function decor(){const O=Math.random;let s=9;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};for(let i=0;i<5;i++)FX.decal(3,9.5+i*1.0,.003,13.3+Math.sin(i)*.12,0,1,0,.95,Math.sin(i)*.15,1.3);FX.decal(2,14.8,.004,13.5,0,1,0,1.5,.3);for(const[x,y,z,a,b]of[[8.2,1.25,12,0,1],[8.45,1.15,12,0,1],[16.95,1.3,12,0,1],[23.2,1.3,15,0,-1],[27.5,1.35,9.2,-1,0],[5.2,1.2,15.5,0,1]])FX.decal(4,x,y,z,a,0,b,.26,rand(-.3,.3));for(const[x,y,z,a,b,k]of[[12.6,1.4,15,0,-1,1.1],[15.3,1.2,12,0,1,1.3],[30,1.5,12,0,1,1],[0,1.3,23,1,0,1.2],[20,1.4,21,-1,0,1.2],[25.5,1.4,24,1,0,1.4],[37,1.3,22,-1,0,1.5]])FX.decal(0,x,y,z,a,0,b,k,rand(-.4,.4));for(const[x,z,k]of[[19.6,9.4,1.2],[7.6,18.4,1.3],[16.2,20.9,1.1],[30,24,1.9],[33,20,1.4],[26,7,.9],[9.6,8.3,.7]])FX.decal(k>1?2:1,x,.003,z,0,1,0,k,rand(0,6));FX.decal(3,29.3,.003,14,0,1,0,1,1.4,1.3);FX.decal(3,30.6,.003,16.6,0,1,0,1.1,1.5,1.4);Math.random=O;FX.freezeStatic()}
// ---------- 操作 ----------
function lock(){if(touch||!canvas.requestPointerLock)return;try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
const look=(dx,dy,k)=>{if(mode!=='play'||act.grab)return;const a=view.ads>.5?.55:1;P.yaw-=dx*k*a;P.pitch=clamp(P.pitch-dy*k*a,-1.3,1.25);lookX+=dx*k;lookY+=dy*k};let lookX=0,lookY=0;
addEventListener('keydown',e=>{if(e.code==='Tab'||e.code==='Space')e.preventDefault();if(e.repeat)return;if(mode==='menu'&&(e.code==='Tab'||e.code==='KeyM'||e.code==='Escape')){back=null;hide();return}if(mode==='pop'){if(['KeyE','Escape'].includes(e.code)){hide()}else if($('pad').classList.contains('on')&&/^(Digit|Numpad)\d$/.test(e.code)){[...document.querySelectorAll('#pad .g button')].find(b=>b.textContent===e.code.slice(-1)).click()}return}if(mode!=='play')return;keys[e.code]=true;if(act.grab){if(['KeyE','Space','KeyF'].includes(e.code))mash();return}
  switch(e.code){case'KeyE':interact();break;case'KeyR':reload();break;case'KeyF':stab();break;case'KeyH':heal();break;case'KeyQ':equip(G.wep==='pistol'?'shotgun':'pistol');break;case'Digit1':equip('pistol');break;case'Digit2':equip('shotgun');break;case'Tab':case'KeyM':openMenu();break;case'KeyG':toggleGuide();break}});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false;inp.fire=false});
canvas.addEventListener('mousedown',e=>{if(mode!=='play'||touch)return;if(!document.pointerLockElement)lock();if(act.grab){mash();return}if(e.button===0){inp.fire=true;shoot()}if(e.button===2)inp.aim=true});addEventListener('mouseup',e=>{if(e.button===0)inp.fire=false;if(e.button===2)inp.aim=false});addEventListener('contextmenu',e=>e.preventDefault());addEventListener('mousemove',e=>{if(!touch)look(e.movementX||0,e.movementY||0,.0021)});addEventListener('wheel',e=>{if(mode==='play')equip(G.wep==='pistol'?'shotgun':'pistol')},{passive:true});
// 指での操作
// ---------- ジャイロ（スマホを動かした分だけ視点を動かす。指の操作と同時に使える） ----------
const gy={on:false,sens:1,seen:0,t:0,ang:null,q:new THREE.Quaternion(),busy:false},GS=[['弱め',1],['標準',1.7],['強め',2.6]],gE=new THREE.Euler(),gQ=new THREE.Quaternion(),gA=new THREE.Quaternion(),gX=new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),gZ=new V(0,0,1),gU=new V();
let perms=null;try{gy.want=localStorage.getItem('zandan-gyro')==='1';gy.sens=clamp(+(localStorage.getItem('zandan-gyro-s')??1)||0,0,2)}catch(e){}
if(window.claude?.use)window.claude.use('permissions').then(p=>{perms=p}).catch(()=>{});
function onOrient(e){if(e.alpha==null||e.beta==null)return;gy.seen++;const d=Math.PI/180,ang=(screen.orientation?.angle??window.orientation??0),now=e.timeStamp;
  gE.set(e.beta*d,e.alpha*d,-(e.gamma||0)*d,'YXZ');gQ.setFromEuler(gE).multiply(gX).multiply(gA.setFromAxisAngle(gZ,-ang*d));
  const dt=(now-gy.t)/1000,ok=gy.ang===ang&&dt<.25&&mode==='play'&&!act.grab;gy.t=now;gy.ang=ang;
  gA.copy(gy.q).invert().multiply(gQ);gy.q.copy(gQ);if(!ok)return;const k=gA.w<0?-2:2,x=gA.x*k,y=gA.y*k,z=gA.z*k;
  gU.set(0,1,0).applyQuaternion(gQ.invert());const w=y*gU.y+z*gU.z,yaw=Math.sign(w)*Math.min(Math.abs(w)*1.41,Math.hypot(y,z));
  const sp=Math.hypot(x,yaw)/Math.max(dt,.004),g=GS[gy.sens][1]*(view.ads>.5?.6:1)*clamp(sp/.03,0,1);if(sp>25)return;
  P.yaw+=yaw*g;P.pitch=clamp(P.pitch+x*g,-1.3,1.25);lookX-=yaw*g;lookY-=x*g}
function drawGyro(msg){for(const b of[$('gyro'),$('gyro2')])b.textContent='ジャイロ '+(gy.on?'ON':'OFF');$('gyroS').textContent='感度 '+GS[gy.sens][0];$('gyroS').hidden=!gy.on;$('bCen').classList.toggle('on',gy.on&&mode==='play');for(const n of[$('gyroN'),$('gyroN2')])n.textContent=msg??''}
function gyroOff(msg){gy.on=false;removeEventListener('deviceorientation',onOrient);drawGyro(msg)}
const framed=(()=>{try{return self!==top}catch(e){return true}})();
async function gyroStart(){if(gy.on||gy.busy)return;gy.busy=true;const NG=framed?'このページではジャイロを使えません。Claudeアプリの中や、一部のiPhoneでは動きません。指の操作はそのまま使えます。':'この端末ではジャイロを使えません。指の操作はそのまま使えます。';
  try{if(perms){try{await perms.request(['motion'])}catch(e){}}
    const D=window.DeviceOrientationEvent,MO=window.DeviceMotionEvent;if(!D){gyroOff(NG);return}
    for(const C of[D,MO])if(C&&C.requestPermission){let r;try{r=await C.requestPermission()}catch(e){r=e?.name==='NotAllowedError'?'retry':'ng'}if(r==='denied'){gyroOff(framed?'このページでは、iPhoneがジャイロの利用を断りました。設定では直せないことがあります。指の操作はそのまま使えます。':'ジャイロが許可されませんでした。Safariを一度完全に閉じて開き直し、ジャイロを ON にして「許可」を押してください。');return}if(r==='retry'){gyroOff('もう一度ジャイロのボタンを押してください。');return}}
    gy.seen=0;gy.ang=null;gy.on=true;addEventListener('deviceorientation',onOrient);drawGyro();
    await new Promise(r=>setTimeout(r,2500));if(gy.on&&!gy.seen){gyroOff(NG);if(mode==='play')say('ジャイロが使えないので、指だけで操作する。',2.5)}
  }finally{gy.busy=false}}
function gyroToggle(){gy.want=!gy.on;try{localStorage.setItem('zandan-gyro',gy.want?'1':'0')}catch(e){}if(gy.want)gyroStart();else gyroOff()}
{$('gyro').onclick=$('gyro2').onclick=gyroToggle;$('gyroS').onclick=()=>{gy.sens=(gy.sens+1)%3;try{localStorage.setItem('zandan-gyro-s',gy.sens)}catch(e){}drawGyro()};drawGyro();
  $('bCen').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(mode==='play'&&!act.grab)gy.level=.25})}
let tipDone=false;const tm={mv:null,lk:null};const T=$('touch');T.addEventListener('pointerdown',e=>{if(mode!=='play')return;if(act.grab){mash();return}T.setPointerCapture(e.pointerId);if(e.clientX<W*.42&&!tm.mv){tm.mv={id:e.pointerId,x:e.clientX,y:e.clientY};const s=$('stick');s.style.display='block';s.style.left=e.clientX+'px';s.style.top=e.clientY+'px'}else if(!tm.lk)tm.lk={id:e.pointerId,x:e.clientX,y:e.clientY}});
T.addEventListener('pointermove',e=>{if(tm.mv&&tm.mv.id===e.pointerId){let dx=(e.clientX-tm.mv.x)/52,dy=(e.clientY-tm.mv.y)/52;const l=Math.hypot(dx,dy);inp.run=l>1.25&&dy<-.6;if(l>1){dx/=l;dy/=l}inp.s=dx;inp.f=-dy;$('stick').firstElementChild.style.transform=`translate(${dx*42}px,${dy*42}px)`}if(tm.lk&&tm.lk.id===e.pointerId){look(e.clientX-tm.lk.x,e.clientY-tm.lk.y,.0052);tm.lk.x=e.clientX;tm.lk.y=e.clientY}});
const up=e=>{if(tm.mv&&tm.mv.id===e.pointerId){tm.mv=null;inp.f=inp.s=0;inp.run=false;$('stick').style.display='none';$('stick').firstElementChild.style.transform=''}if(tm.lk&&tm.lk.id===e.pointerId)tm.lk=null};T.addEventListener('pointerup',up);T.addEventListener('pointercancel',up);
const BT={bFire:[()=>{inp.fire=true;shoot()},84,20,96],bAim:[()=>{inp.aimT=!inp.aimT},70,112,60],bRel:[reload,60,24,196],bKnife:[stab,60,92,142],bUse:[()=>interact(),72,20,268],bHeal:[heal,54,160,138],bWep:[()=>equip(G.wep==='pistol'?'shotgun':'pistol'),54,100,214],bMenu:[()=>openMenu(),50,0,0]};
for(const k in BT){const b=$(k);let l=null;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(mode!=='play')return;if(act.grab){mash();return}b.setPointerCapture(e.pointerId);l={x:e.clientX,y:e.clientY};BT[k][0]()});b.addEventListener('pointermove',e=>{if(l&&(k==='bFire'||k==='bAim')){look(e.clientX-l.x,e.clientY-l.y,.0052);l={x:e.clientX,y:e.clientY}}});for(const n of['pointerup','pointercancel'])b.addEventListener(n,()=>{l=null;if(k==='bFire')inp.fire=false})}
function layoutButtons(){for(const k in BT){const[,s,r,b]=BT[k],e=$(k).style;e.width=e.height=s+'px';if(k==='bMenu'){e.right='max(14px,env(safe-area-inset-right))';e.top='max(14px,env(safe-area-inset-top))'}else{e.right=`calc(max(8px,env(safe-area-inset-right)) + ${r}px)`;e.bottom=`calc(max(8px,env(safe-area-inset-bottom)) + ${b-50}px)`}}}
const btn=on=>{for(const k in BT)$(k).classList.toggle('on',on&&k!=='bUse');$('bCen').classList.toggle('on',on&&gy.on)};
function interact(){const i=act.interact;if(!i||act.grab)return;if(i.item)take(i.item);else if(i.door)useDoor(i.door);else i.spot.f()}
function findInteract(){let b=null,bs=1e9;const fx=-Math.sin(P.yaw)*Math.cos(P.pitch),fy=Math.sin(P.pitch),fz=-Math.cos(P.yaw)*Math.cos(P.pitch);const tst=(x,y,z,r,o,w=1)=>{const dx=x-P.x,dy=y-1.6,dz=z-P.z,h=Math.hypot(dx,dz);if(h>r)return;const l=Math.hypot(dx,dy,dz),c=(dx*fx+dy*fy+dz*fz)/l;if(c<(h<.8?.25:.62))return;const s=(1-c)*3*w+h*.35;if(s<bs&&M.los(P.x,P.z,lerp(P.x,x,.8),lerp(P.z,z,.8))){bs=s;b=o}};
  for(const it of items)tst(it.x,it.y+.05,it.z,1.9,{item:it,t:({ammo:'拳銃の弾を拾う',shell:'散弾を拾う',heal:'止血スプレーを拾う',doc:'読む',shotgun:'散弾銃を取る',key:'拾う'})[it.t]},.8);for(const d of M.DOORS)tst(d.x,1.3,d.z,1.7,{door:d,t:d.open>.5?'閉める':d.lock==='code'?'番号を押す':'開ける'},1.4);for(const s of SPOTS)if(s.on())tst(s.x,s.y,s.z,s.r,{spot:s,t:s.t});act.interact=b;const e=$('prompt');if(b&&mode==='play'&&!act.grab){if(e.dataset.t!==b.t){e.dataset.t=b.t;e.replaceChildren();if(!touch){const k=document.createElement('kbd');k.textContent='E';e.append(k)}e.append(b.t)}e.style.opacity=1}else e.style.opacity=0;if(touch)$('bUse').classList.toggle('on',!!b&&mode==='play');else if(guideOn)markGuide()}
// ---------- 毎フレーム ----------
let room=null,flowT=0,heartT=0,ambT=5,stepD=0;
function update(dt){time+=dt;P.t+=dt;G.time+=dt;if(gy.level>0){gy.level-=dt;P.pitch=lerp(P.pitch,0,damp(dt,18))}
  for(let i=timers.length-1;i>=0;i--)if(timers[i][0]<=time){const f=timers.splice(i,1)[0][1];f()}
  if(!touch){inp.f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);inp.s=(keys.KeyD?1:0)-(keys.KeyA?1:0);inp.run=keys.ShiftLeft||keys.ShiftRight}if(keys.ArrowLeft)P.yaw+=dt*2;if(keys.ArrowRight)P.yaw-=dt*2;
  const aim=(inp.aim||inp.aimT)&&!act.reload;const run=inp.run&&inp.f>.3&&!aim&&!act.reload;let sp=run?4.1:aim?1.35:2.45;if(G.hp<30)sp*=.88;if(act.grab)sp=0;const l=Math.max(1,Math.hypot(inp.f,inp.s)),f=inp.f/l,s=inp.s/l,sn=Math.sin(P.yaw),cs=Math.cos(P.yaw),k=damp(dt,10);P.vx=lerp(P.vx,(-sn*f+cs*s)*sp*(inp.f<0?.8:1),k);P.vz=lerp(P.vz,(-cs*f-sn*s)*sp*(inp.f<0?.8:1),k);
  const n=Math.ceil(Math.hypot(P.vx,P.vz)*dt/.12)||1;for(let i=0;i<n;i++){P.x+=P.vx*dt/n;P.z+=P.vz*dt/n;M.collide(P,.27)}const v=Math.hypot(P.vx,P.vz);bobT+=v*dt*2.35;stepD+=v*dt;if(stepD>(run?1.25:.85)){stepD=0;S.step(run)}P.noisyT=(P.noisyT||0)-dt;P.noisy=run||P.noisyT>0;
  // 指操作の時は、構えると敵へ少し吸いつく
  if(touch&&aim){let b=null,bd=.13;cam.getWorldPosition(o3);for(const z of Z.list){if(z.dead||!z.root.visible||z.dist>12)continue;const h=z.lost.head?z.bp('spine_03',t3):z.headC(t3);const a=wrapA(Math.atan2(-(h.x-o3.x),-(h.z-o3.z))-P.yaw),pt=Math.atan2(h.y-o3.y,Math.hypot(h.x-o3.x,h.z-o3.z))-P.pitch,d=Math.hypot(a,pt);if(d<bd){bd=d;b=[a,pt]}}if(b){P.yaw+=b[0]*damp(dt,3.4);P.pitch+=b[1]*damp(dt,3.4)}}
  act.fireCd-=dt;act.healT-=dt;updReload(dt);updKnife(dt);updGrab(dt);spread=lerp(spread,v>.4?.8:0,damp(dt,6));
  flowT-=dt;if(flowT<0){flowT=.22;M.buildFlow(P.x,P.z)}
  for(const z of[...Z.list]){const d=Math.hypot(z.x-P.x,z.z-P.z);z.near=d<3||M.los(P.x,P.z,z.x,z.z)||M.los(P.x,P.z,z.x+.5,z.z+.3)||M.los(P.x,P.z,z.x-.5,z.z-.3);z.update(dt,P);z.after(dt)}
  // 扉
  for(const d of M.DOORS){const was=d.open;d.open=lerp(d.open,Math.abs(d.target),damp(dt,d.fast?14:5));if(d.target)d.sgn=d.target;d.shake=(d.shake||0)*(1-dt*7);d.piv.rotation.y=(d.sgn||1)*d.open*1.72*(d.d==='h'?1:-1)*-1+Math.sin(time*60)*d.shake*.02;if(!d.target&&was>.05&&d.open<=.05)S.locked(d)}
  // 部屋
  const r=M.roomAt(P.x,P.z);if(r&&r!==room){room=r;place(M.ROOMS[r].n);G.seen[r]=1;if(r==='guard'&&P.t>3&&!Z.list.some(z=>z.active&&z.dist<8))save();if(r==='dock'&&!G.flags.bossDead&&!G.flags.boss)later(.8,bossStart)}
  const danger=Z.list.some(z=>z.active&&z.aware&&z.dist<9);P.safe=false;A.mood(room==='guard'&&!danger?1:0,G.flags.boss&&!G.flags.bossDead?1:danger?.75:0);
  heartT-=dt;if(G.hp<40&&heartT<0){heartT=.55+G.hp/90;S.heart(.75*(1-G.hp/55))}ambT-=dt;if(ambT<0){ambT=rand(3,9);const a=rand(0,6.3),p={x:P.x+Math.cos(a)*rand(4,12),z:P.z+Math.sin(a)*rand(4,12)};Math.random()<.6?S.drip(p):Math.random()<.5?S.moan(p):S.thud(p,.4)}
  if(boss&&!boss.dead)qs('#boss i').style.width=clamp(boss.hp/boss.max*100,0,100)+'%';
  if(liftOpen&&P.z>27.75&&Math.abs(P.x-31.25)<1)finish();
  findInteract()}
function bossStart(){if(G.flags.boss)return;const d=M.DOORS.find(d=>d.id==='dock');const go=()=>{G.flags.boss=1;group('dock');d.target=0;d.lock='sealed';setLed(d);S.thud(d,1.6);later(1.2,()=>{S.roar(boss);shakeV=.7;boss.scripted=0;boss.aware=true;boss.go('chase');$('boss').style.display='block'});hud()};if(P.z>16.6)go();else later(.3,bossStart)}
function render(dt){fps=lerp(fps,1/Math.max(dt,.001),.05);shakeV=Math.max(0,shakeV-dt*2.4);kick=lerp(kick,0,damp(dt,8));kickY=lerp(kickY,0,damp(dt,8));hurtV=Math.max(0,hurtV-dt*1.6);const v=Math.hypot(P.vx,P.vz),m=Math.min(1,v/2.4),ads=view.ads;
  const sh=shakeV*shakeV*.05;let cy=1.6+Math.abs(Math.cos(bobT))*.028*m*(1-ads*.6),roll=Math.sin(bobT)*.004*m;let px=P.x,pz=P.z;
  if(act.grab){roll+=Math.sin(time*13)*.035;cy-=.04}
  if(mode==='dying'){dieT+=dt;const q=smooth(0,1.1,dieT);cy=lerp(cy,.24,q*q);roll+=q*1.15;P.pitch=lerp(P.pitch,.25,damp(dt,3));if(dieT>1.1)$('fade').style.cssText='transition:opacity 1.6s;opacity:.92';if(dieT>2.9){mode='over';qs('#over p').textContent=pick(['胴を撃っても、起き上がってくる。頭を狙え。','走ると音で気づかれる。','酸素ボンベは、撃つと爆発する。','足を撃てば、はうことしかできなくなる。','つかまれたら、すぐ連打してふりほどけ。']);for(const e of document.querySelectorAll('.scr'))e.classList.remove('on');$('over').classList.add('on');$('hud').style.display='none';btn(false);$('touch').style.display='none'}}
  cam.position.set(px+rand(-sh,sh),cy+rand(-sh,sh),pz+rand(-sh,sh));cam.rotation.set(P.pitch+kick+rand(-sh,sh)*.4,P.yaw+kickY,roll+rand(-sh,sh)*.4);const fv=baseFov()-ads*(G.wep==='shotgun'?9:15)+(inp.run?3*m:0);if(Math.abs(cam.fov-fv)>.05){cam.fov=lerp(cam.fov,fv,damp(dt,10));cam.updateProjectionMatrix()}cam.updateMatrixWorld();
  cam.getWorldDirection(d3);const hw=M.rayWorld(o3.copy(cam.position),d3,1.2);view.update(dt,{aim:(inp.aim||inp.aimT)&&mode==='play'&&!act.grab,reload:act.reload,wall:hw?smooth(.75,.3,hw.t):0,lx:lookX,ly:lookY,bob:bobT,move:m,narrow,swing:act.swing/.62,run:inp.run&&v>3.2,empty:G&&G.mag===0});lookX=lookY=0;view.root.visible=mode!=='title'&&mode!=='dying'&&act.healT<=0||false;if(act.healT>0){view.root.visible=true;view.g.position.y-=.12*Math.sin(act.healT/.8*3.14)}view.g.visible=!(act.grab&&act.grab.t>.1);view.root.updateMatrixWorld(true);
  // 懐中電灯：銃の下のライトの位置から
  const lk=view.W[view.cur].light?view.world('light',t3):null;if(lk)spot.position.copy(lk).addScaledVector(d3,-.02);else spot.position.copy(cam.position).addScaledVector(d3,.2);spot.target.position.copy(cam.position).addScaledVector(d3,7).add(u3.set(view.sway.x*3,-view.sway.y*3+view.rec*.6,0));let nd=9;const wr=M.rayWorld(cam.position,d3,9);if(wr)nd=wr.t;for(const z of Z.list){if(z.dead||!z.root.visible||z.dist>6)continue;const a=wrapA(Math.atan2(-(z.x-P.x),-(z.z-P.z))-P.yaw);if(Math.abs(a)<.35)nd=Math.min(nd,z.dist)}adapt=lerp(adapt,clamp(.035+nd*nd/30,.045,1),damp(dt,4));spot.intensity=98*adapt*(G.flags.dim&&0||1)*(Math.sin(time*31)>.985?.75:1);bounce.intensity=.30+.30*(1-adapt);
  flashT-=dt;if(flashT<0)flash.intensity=0;
  // 建物の明かり
  if(G.flags.power&&lightK<1)lightK=Math.min(1,lightK+dt*.7);const lit1=lightK>0?(lightK<.8?(Math.sin(time*47)+Math.sin(time*31)>.1?lightK:.08):1):0;const nf=Math.sin(time*2.3)+Math.sin(time*5.1)+Math.sin(time*23)*.6;const fl=lit1*(nf>1.1?.12:nf>.7?.5:1);const br=.8+.2*Math.sin(time*1.7)*Math.sin(time*7.1);U.cR.value.setRGB(.52*br,.76*br,.62*br);U.cG.value.setRGB(.60,.78,.70).multiplyScalar(lit1*.85);U.cB.value.setRGB(.55,.72,.66).multiplyScalar(fl*.85);const bossR=G.flags.boss&&!G.flags.bossDead?.5+.5*Math.sin(time*5):0;if(bossR>0&&P.z>15.3){U.cG.value.lerp(new THREE.Color(.75,.10,.05),.55*bossR);}
  for(const c in world.lampM)world.lampM[c].color.setRGB(1.5,1.9,1.7).multiplyScalar(c==='0'?.9*br:c==='1'?Math.max(.012,lit1):Math.max(.012,fl));
  liftK=lerp(liftK,liftOpen?1:0,damp(dt,1.6));for(const d of world.lift)d.position.x=31.25+d.userData.s*(.54+liftK*.98);world.liftLight.intensity=liftK*26;world.glow.material.color.setRGB(3,2.8,2.4).multiplyScalar(liftK);
  for(const it of items){const d=Math.hypot(it.x-P.x,it.z-P.z);it.g.visible=d<14;const p=Math.pow(Math.max(0,Math.sin(time*1.8+it.x)),12);it.s.material.opacity=(.10+.8*p)*(d<9?1:0);it.s.scale.setScalar(.10+.16*p)}
  FX.update(dt,H*pr/(2*Math.tan(cam.fov*Math.PI/360)));
  A.ear.x=P.x;A.ear.z=P.z;A.ear.yaw=P.yaw;
  // 画面の文字など
  subT-=dt;if(subT<0)$('sub').style.opacity=0;nameT-=dt;if(nameT<0)$('name').style.opacity=0;hitT-=dt;if(hitT<0)$('hit').style.opacity=0;dirT-=dt;$('dir').style.opacity=Math.max(0,Math.min(.9,dirT));if(splatA>0&&mode==='play'){splatA=Math.max(0,splatA-dt*(fadeSplat?1.2:.26));if(splatA===0){fadeSplat=0;$('splat').getContext('2d').clearRect(0,0,9999,9999)}}$('splat').style.opacity=splatA;
  const cg=8+spread*16+view.rec*60,cr=$('cross');cr.style.opacity=ads>.5||act.grab||act.reload||mode!=='play'?0:.75;[...cr.children].forEach((e,i)=>{e.style.cssText=i<2?`width:9px;height:2px;top:-1px;left:${i?cg:-cg-9}px`:`width:2px;height:9px;left:-1px;top:${i===2?cg:-cg-9}px`});
  const F=fin.uniforms;F.t.value=time%100;F.hurt.value=hurtV;F.low.value=G.hp<40?(1-G.hp/40)*(.8+.2*Math.sin(time*5)):0;R.info.reset();if(!window.__t.skip)comp.render(dt)}
let adapt=1;
let last=0,acc=0,frames=0,manual=false;
function loop(t){requestAnimationFrame(loop);if(manual)return;const dt0=Math.min(.1,(t-last)/1000);last=t;tick(Math.min(dt0,.05));frames++;acc+=dt0;if(acc>3){const a=acc/frames;if(a>1/38&&pr>.65&&mode==='play'){pr*=.85;resize()}acc=frames=0}}
function tick(dt){if(mode==='load')return;let d=dt;if(slowT>0){slowT-=dt;d=dt*.28}if(mode==='title'){time+=dt;titleCam(dt);return}if(mode==='play'){update(d);if(mode==='play')ecg(dt)}else if(mode==='dying'){time+=d;P.t+=d;for(const z of Z.list){z.scr=lerp(z.scr,1,.1);z.finish(d)}}else if(mode==='over'||mode==='menu'||mode==='pop'){if(!still)return;still=0}render(d)}let still=1;
function titleCam(dt){P.x=2.2+Math.sin(time*.12)*.6;P.z=13.4+Math.sin(time*.17)*.15;P.yaw=-Math.PI/2+Math.sin(time*.1)*.05;P.pitch=.01;P.vx=P.vz=0;for(const z of Z.list){z.near=true;z.dist=6;z.speed=0;z.finish(dt);z.t+=dt}lightK=.3+.7*(Math.sin(time*.9)+Math.sin(time*2.3)>-.4?1:0);render(dt)}
function toTitle(){mode='title';G=fresh();G.flags.power=1;Z.clearAll();FX.clear();decor();for(const it of items)scene.remove(it.g);items.length=0;for(const d of M.DOORS){d.open=d.target=0;d.piv.rotation.y=0}$('boss').style.display='none';boss=null;splatA=0;liftOpen=false;const mk=(m,x,z,y,ty)=>{const q=new Z.Zombie({model:m,x,z,yaw:y,type:ty||'walker'});q.aware=true;q.state='chase';q.dist=5;q.sp=0;for(let i=0;i<20;i++)q.pose(.05)};mk('g1',5.6,13.0,-Math.PI/2);mk('m2',7.4,14.2,-Math.PI/2);mk('f1',9.5,12.8,-Math.PI/2);mk('m1',12,13.8,-Math.PI/2);
  for(const e of document.querySelectorAll('.scr'))e.classList.remove('on');$('title').classList.add('on');$('hud').style.display='none';$('touch').style.display='none';btn(false);$('fade').style.cssText='opacity:0';let sv=null;try{sv=localStorage.getItem(KEY)}catch(e){}$('cont').hidden=!sv;$('cont').onclick=()=>{saved=sv;begin(sv);if(touch&&gy.want)gyroStart()};A.mood(0,0)}
const gw=()=>{if(touch&&gy.want)gyroStart()};$('go').onclick=()=>{hard=false;begin();gw()};$('goHard').onclick=()=>{hard=true;begin();gw()};$('retry').onclick=()=>{const d=G.deaths,t=G.time;begin(saved);G.deaths=d;G.time=t};$('toT').onclick=$('again').onclick=toTitle;const snd=()=>{const m=A.mute();$('snd').textContent=$('snd2').textContent=m?'音 OFF':'音 ON'};$('snd').onclick=$('snd2').onclick=snd;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')openMenu()});
FX.setOnShell((p,n)=>S.casing(p,n==='sshell'));
// ---------- 読みこみ ----------
(async()=>{try{
  const bar=qs('#load i');const nx=()=>new Promise(r=>setTimeout(r,20));M.makeMaterials(!touch);await nx();
  // 白板の番号は毎回変わるので、板だけ後で書き直す
  world=M.buildWorld(scene,'0347',!touch);await nx();const gl=new THREE.Mesh(new THREE.PlaneGeometry(2.1,2.15),new THREE.MeshBasicMaterial({color:0}));gl.position.set(31.25,1.09,28.91);gl.rotation.y=Math.PI;scene.add(gl);world.glow=gl;
  FX.init(scene,!touch);Z.setScene(scene);const m=await Z.load(['arm'],p=>bar.style.width=p*90+'%');const pm=new THREE.PMREMGenerator(R);const env=pm.fromScene(new RoomEnvironment(),.04).texture;view=new View(cam,m.arm,env);
  addEventListener('resize',resize);resize();toTitle();render(.016);bar.style.width='100%';$('load').style.visibility='hidden';for(const b of['go','goHard'])$(b).disabled=false;$('go').textContent='はじめる';requestAnimationFrame(loop);
  }catch(e){console.error(e);$('go').textContent='読みこめませんでした。再読み込みしてください'}})();
// 自動テスト用
window.__t={get G(){return G},P,M,Z,FX,act:()=>act,inp,keys,get mode(){return mode},set manual(v){manual=v},tick,begin,take,items,power,group,useDoor,shoot,reload,equip,hide,openMenu,interact,later,view:()=>view,cam,get code(){return code},get boss(){return boss},R,stab,heal,render,get fps(){return fps},SPOTS};
