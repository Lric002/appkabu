// 銃の音は本物の録音（sounds/）、それ以外はその場で合成（方向・距離・廊下の響きつき）
import {rand,clamp} from './util.js';
let c,master,rev,nb,amb,calm,tense,heartG,wantCalm=0,wantTense=0;export let muted=false;
export const ear={x:0,z:0,yaw:0,los:()=>true};
// ---------- 録音した音 ----------
const FILES=['pistol1','pistol2','pistol3','pistol4','pistol5','shotgun1','shotgun2','shotgun3','shotgun4','pump','shell_in1','shell_in2','shell_in3','shell_in4','mag_out','mag_in','slide','empty_pistol','empty_shotgun'];
const raw={},buf={},lastN={};for(const n of FILES)raw[n]=fetch('sounds/'+n+'.wav').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>null);
function decodeAll(){for(const n of FILES)raw[n].then(a=>a&&c.decodeAudioData(a,b=>{buf[n]=b},()=>{}))}
// direct は圧縮を通さず、銃声の勢いをそのまま出す。name1, name2… から前回と違う1つを鳴らす。まだ読めていなければ false（合成音にする）
function play(name,g,wet,vary=.03,direct){const l=FILES.filter(n=>buf[n]&&(n===name||n.replace(/\d$/,'')===name));if(!l.length)return false;let n;do n=l[Math.floor(Math.random()*l.length)];while(l.length>1&&n===lastN[name]);lastN[name]=n;const s=c.createBufferSource();s.buffer=buf[n];s.playbackRate.value=rand(1-vary,1+vary);if(direct){const a=c.createGain(),w=c.createGain();a.gain.value=g;w.gain.value=wet;s.connect(a).connect(master);a.connect(w).connect(rev)}else s.connect(out(null,g,wet));s.start();return true}
export const loaded=()=>Object.keys(buf);
export function start(){if(c){c.resume();return}const K=window.AudioContext||window.webkitAudioContext;if(!K)return;c=new K();decodeAll();
  const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;master=c.createGain();master.gain.value=muted?0:.9;comp.connect(master).connect(c.destination);master.inp=comp;
  nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ir=c.createBuffer(2,c.sampleRate*1.9,c.sampleRate);for(let k=0;k<2;k++){const a=ir.getChannelData(k);let lp=0;for(let i=0;i<a.length;i++){const t=i/a.length;lp+=((Math.random()*2-1)-lp)*(.55-.42*t);a[i]=lp*Math.pow(1-t,3.2)*(i<900?.3:1)}}
  rev=c.createConvolver();rev.buffer=ir;const rg=c.createGain();rg.gain.value=.55;rev.connect(rg).connect(comp);
  amb=c.createGain();amb.gain.value=.5;amb.connect(comp);calm=c.createGain();calm.gain.value=0;calm.connect(comp);calm.connect(rev);tense=c.createGain();tense.gain.value=0;tense.connect(comp);
  const loop=(type,f,q,g,to)=>{const s=c.createBufferSource();s.buffer=nb;s.loop=true;s.playbackRate.value=rand(.7,1);const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const a=c.createGain();a.gain.value=g;s.connect(b).connect(a).connect(to);s.start(0,Math.random());const l=c.createOscillator(),lg=c.createGain();l.frequency.value=rand(.05,.13);lg.gain.value=g*.5;l.connect(lg).connect(a.gain);l.start()};
  loop('lowpass',130,1,.45,amb);loop('bandpass',420,4,.05,amb);loop('bandpass',2600,9,.006,amb);
  const osc=(t,f,g,to,det)=>{const o=c.createOscillator(),a=c.createGain();o.type=t;o.frequency.value=f;a.gain.value=g;o.connect(a).connect(to);if(det){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=rand(.1,.3);lg.gain.value=det;l.connect(lg).connect(o.frequency);l.start()}o.start()};
  osc('sine',43,.12,amb,1);osc('sine',43.7,.12,amb,1);osc('triangle',100,.012,amb);
  for(const f of[58,61.5,87])osc('sawtooth',f,.05,tense,1.5);for(const f of[932,988,1480])osc('sine',f,.012,tense,14);const tf=c.createOscillator(),tg=c.createGain();tf.frequency.value=2.1;tg.gain.value=.3;tf.connect(tg).connect(tense.gain);tg.gain.value=0;tf.start();
  setInterval(music,250)}
let nx=0,mi=0;const SEQ=[[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7],[164.8,196,246.9]];
function music(){if(!c||c.state!=='running')return;const t=c.currentTime;calm.gain.setTargetAtTime(wantCalm*.5,t,1.2);amb.gain.setTargetAtTime(wantCalm?.15:.5,t,1);tense.gain.setTargetAtTime(wantTense*.55,t,.8);
  if(nx<t)nx=t+.05;while(nx<t+.6){const ch=SEQ[(mi>>3)%4],n=ch[[0,1,2,1,2,1,0,1][mi%8]]*(mi%8===4?2:1);const o=c.createOscillator(),a=c.createGain(),o2=c.createOscillator();o.type='triangle';o2.type='sine';o.frequency.value=n;o2.frequency.value=n*2.003;a.gain.setValueAtTime(0,nx);a.gain.linearRampToValueAtTime(.13,nx+.02);a.gain.exponentialRampToValueAtTime(.001,nx+2.2);o.connect(a);o2.connect(a);a.connect(calm);o.start(nx);o2.start(nx);o.stop(nx+2.3);o2.stop(nx+2.3);nx+=.46;mi++}}
export const mood=(ca,te)=>{wantCalm=ca;wantTense=te};
export function mute(){muted=!muted;if(master)master.gain.value=muted?0:.9;return muted}
// 位置つきの出口。pos がなければ自分の音
function out(pos,g=1,wet=.35){const a=c.createGain();if(!pos){a.gain.value=g;a.connect(master.inp);if(wet){const w=c.createGain();w.gain.value=wet;a.connect(w).connect(rev)}return a}
  const dx=pos.x-ear.x,dz=pos.z-ear.z,d=Math.hypot(dx,dz);const clear=ear.los(ear.x,ear.z,pos.x,pos.z);a.gain.value=g/(1+d*.28);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=clear?clamp(14000-d*700,2500,14000):520;const p=c.createStereoPanner?c.createStereoPanner():null;a.connect(f);
  const rx=Math.cos(ear.yaw),rz=-Math.sin(ear.yaw);if(p){p.pan.value=clamp((dx*rx+dz*rz)/Math.max(d,1),-.9,.9);f.connect(p).connect(master.inp)}else f.connect(master.inp);const w=c.createGain();w.gain.value=wet+Math.min(.6,d*.05);f.connect(w).connect(rev);return a}
function burst(o,t,len,f0,f1,q,g,type='bandpass'){const s=c.createBufferSource();s.buffer=nb;s.loop=true;const f=c.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+len);const a=c.createGain();a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.002);a.gain.exponentialRampToValueAtTime(.0006,t+len);s.connect(f).connect(a).connect(o);s.start(t,Math.random()*1.5);s.stop(t+len+.03)}
function tone(o,t,len,f0,f1,g,type='sine'){const s=c.createOscillator(),a=c.createGain();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(f1,t+len);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0006,t+len);s.connect(a).connect(o);s.start(t);s.stop(t+len+.03)}
function voice(o,len,f0,f1,g,rough,forms){const t=c.currentTime,a=c.createGain(),m=c.createGain(),n=c.createBufferSource(),ng=c.createGain(),sh=c.createWaveShaper(),cv=new Float32Array(256);for(let i=0;i<256;i++)cv[i]=Math.tanh((i/128-1)*(1+rough*4));sh.curve=cv;
  for(const det of[0,13,-1190]){const s=c.createOscillator();s.type='sawtooth';s.detune.value=det;s.frequency.setValueAtTime(f0*.8,t);s.frequency.exponentialRampToValueAtTime(f0,t+len*.2);s.frequency.exponentialRampToValueAtTime(f1,t+len);const v=c.createOscillator(),vg=c.createGain();v.frequency.value=rand(22,34);vg.gain.value=f0*.13*rough;v.connect(vg).connect(s.frequency);s.connect(m);s.start(t);v.start(t);s.stop(t+len+.05);v.stop(t+len+.05)}
  n.buffer=nb;n.loop=true;ng.gain.value=.5+rough*.6;n.connect(ng).connect(m);n.start(t);n.stop(t+len+.05);m.connect(sh);m.gain.value=.4;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+len*.12);a.gain.setValueAtTime(g*.9,t+len*.55);a.gain.exponentialRampToValueAtTime(.0008,t+len);
  for(const[f,q,k]of forms){const b=c.createBiquadFilter(),bg=c.createGain();b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f*rand(.9,1.1),t);b.frequency.linearRampToValueAtTime(f*rand(.75,1),t+len);bg.gain.value=k;sh.connect(b).connect(bg).connect(a)}a.connect(o)}
const T=()=>c.currentTime,on=f=>(...a)=>{if(c&&c.state==='running')try{f(...a)}catch(e){}};
export const S={
  pistol:on(()=>{if(play('pistol',.85,.3,.03,true))return;const o=out(null,1,.8),t=T();burst(o,t,.05,5200,1800,.4,1.6);burst(o,t,.16,1500,180,.5,1.5);tone(o,t,.14,170,42,1.5);burst(o,t+.03,.5,700,120,.5,.35);burst(o,t+.07,.04,4200,2500,3,.25)}),
  shotgun:on(()=>{if(play('shotgun',1.05,.3,.03,true))return;const o=out(null,1.1,1.1),t=T();burst(o,t,.08,3800,900,.3,2);burst(o,t,.34,1100,90,.4,2);tone(o,t,.3,120,28,2);burst(o,t+.05,.9,500,80,.5,.6)}),
  pump:on(()=>{if(play('pump',.75,.25))return;const o=out(null,.7,.2),t=T();burst(o,t,.07,1800,700,2,.8);tone(o,t,.05,240,110,.3,'square');burst(o,t+.17,.08,2400,900,2,1);tone(o,t+.17,.05,320,130,.3,'square')}),
  empty:on(sg=>{if(play(sg?'empty_shotgun':'empty_pistol',.6,.2))return;const o=out(null,.6,.1);burst(o,T(),.03,3600,2200,4,.9)}),
  magOut:on(()=>{if(play('mag_out',.6,.2))return;const o=out(null,.7,.15),t=T();burst(o,t,.05,2600,1200,3,.7);burst(o,t+.09,.12,1200,500,2,.4)}),magIn:on(()=>{if(play('mag_in',.7,.2))return;const o=out(null,.8,.15),t=T();burst(o,t,.05,1500,600,2,.9);tone(o,t,.05,210,90,.4)}),slide:on(()=>{if(play('slide',.75,.25))return;const o=out(null,.8,.2),t=T();burst(o,t,.05,3000,1500,3,.7);burst(o,t+.09,.05,2300,900,2,1)}),shellIn:on(()=>{if(play('shell_in',.65,.2))return;const o=out(null,.7,.1),t=T();burst(o,t,.04,1700,800,3,.8);burst(o,t+.06,.03,2800,1500,3,.5)}),
  casing:on((p,big)=>{const o=out(p,.35,.3),t=T();for(let i=0;i<3;i++)tone(o,t+i*rand(.05,.09),.09,(big?1500:4300)*rand(.9,1.1),(big?1200:4000),.3/(i+1),'triangle')}),
  ric:on(p=>{const o=out(p,.8,.4),t=T();burst(o,t,.07,2600,900,1,1);burst(o,t+.02,.25,900,300,1,.3)}),
  flesh:on(p=>{const o=out(p,1.1,.2),t=T();burst(o,t,.09,1300,250,.9,1.1);tone(o,t,.09,150,55,.8);burst(o,t+.02,.16,3200,900,1,.35)}),
  burst:on(p=>{const o=out(p,1.4,.4),t=T();burst(o,t,.05,3400,900,.7,1.6);burst(o,t,.3,1100,160,.6,1.6);tone(o,t,.2,120,36,1.3);for(let i=0;i<9;i++)burst(o,t+.1+i*rand(.03,.07),rand(.03,.09),rand(500,2200),rand(150,500),1.5,rand(.2,.5))}),
  crack:on(p=>{const o=out(p,1,.3),t=T();for(let i=0;i<4;i++)burst(o,t+i*.03,.04,rand(1800,3200),900,2,.9)}),
  stab:on(p=>{const o=out(p,1,.2),t=T();burst(o,t,.12,2400,500,1.2,.9);tone(o,t,.08,130,60,.6)}),swing:on(()=>{const o=out(null,.5,.1);burst(o,T(),.22,500,2400,1.3,.6)}),
  step:on((run,p,g=1)=>{const o=out(p,(run?.34:.2)*g,.35),t=T();burst(o,t,.05,rand(900,1300),400,1.2,.9);tone(o,t,.06,120,58,.8);if(Math.random()<.2)burst(o,t+.03,.05,3500,2500,2,.25)}),
  drag:on(p=>{const o=out(p,.4,.3);burst(o,T(),.32,700,1200,1.6,.5)}),
  moan:on(p=>{voice(out(p,.9,.35),rand(1.1,2.1),rand(88,125),rand(62,85),.5,.45,[[rand(380,520),5,1],[rand(850,1100),7,.6],[2300,8,.15]])}),
  growl:on(p=>{voice(out(p,1.2,.35),rand(.6,1),rand(120,160),rand(80,100),.7,.9,[[600,4,1],[1250,6,.7],[2600,6,.3]])}),
  shriek:on(p=>{voice(out(p,1.5,.6),1.5,rand(620,760),rand(330,420),.75,.8,[[900,4,1],[1700,5,1],[3100,6,.7]])}),
  die:on(p=>{voice(out(p,1,.35),1.3,140,48,.6,.7,[[480,4,1],[1000,6,.5]])}),
  roar:on(p=>{voice(out(p,2,.8),2.2,78,38,1.1,1,[[260,3,1.2],[620,4,1],[1400,4,.5]]);tone(out(p,1.4,.5),T(),1.8,52,28,.9)}),
  bite:on(()=>{const o=out(null,1,.1),t=T();for(let i=0;i<5;i++)burst(o,t+i*.07,.1,rand(900,2000),250,1.2,1);tone(o,t,.15,140,50,.7)}),
  hurt:on(()=>{const t=T();voice(out(null,.7,.2),.38,185,120,.5,.35,[[620,4,1],[1200,6,.5]])}),
  thud:on((p,g=1)=>{const o=out(p,g,.4),t=T();tone(o,t,.25,88,34,1.2);burst(o,t,.16,420,110,.8,.8)}),
  boom:on(p=>{const o=out(p,2.4,1.2),t=T();burst(o,t,.12,3000,500,.4,1.8);burst(o,t,1.4,700,50,.4,2);tone(o,t,.9,75,22,2)}),
  door:on(p=>{const o=out(p,.8,.5),t=T();burst(o,t,.05,1500,600,2,.8);voiceCreak(o,t+.06)}),locked:on(p=>{const o=out(p,.8,.3),t=T();for(const k of[0,.13])burst(o,t+k,.05,1300,600,3,.9)}),
  bang:on(p=>{const o=out(p,1.7,.7),t=T();tone(o,t,.3,105,45,1.4);burst(o,t,.2,900,200,.8,1);burst(o,t+.03,.3,2400,1500,5,.25)}),
  unlock:on(()=>{const o=out(null,.8,.3),t=T();burst(o,t,.04,2500,1300,3,.9);tone(o,t+.1,.06,260,150,.5,'square');burst(o,t+.1,.06,1700,700,2,.9)}),
  beep:on((f=1200,l=.09)=>{const o=out(null,.22,.1);tone(o,T(),l,f,f,.7,'square')}),
  pickup:on(()=>{const o=out(null,.4,.2),t=T();burst(o,t,.08,2500,1400,1.5,.7);tone(o,t+.02,.22,660,660,.16,'triangle');tone(o,t+.09,.3,990,990,.14,'triangle')}),key:on(()=>{const o=out(null,.45,.5),t=T();[523,784,1046].forEach((f,i)=>tone(o,t+i*.1,.7,f,f,.2,'triangle'));for(let i=0;i<4;i++)tone(o,t+i*.05,.1,rand(3800,5200),4000,.06,'triangle')}),
  heal:on(()=>{const o=out(null,.5,.1),t=T();burst(o,t,.55,5200,3800,.8,.5,'highpass')}),paper:on(()=>{const o=out(null,.5,.1),t=T();burst(o,t,.18,3000,5200,.8,.4);burst(o,t+.12,.12,4200,2400,.8,.3)}),
  power:on(()=>{const o=out(null,1,.8),t=T();burst(o,t,.1,1600,300,1,1.4);tone(o,t,.6,60,55,1,'square');tone(o,t+.5,2.4,38,100,.5,'sawtooth')}),blackout:on(()=>{const o=out(null,1,.9),t=T();burst(o,t,.12,2400,300,1,1.2);tone(o,t,1.8,120,30,.7,'sawtooth')}),
  alarm:on(()=>{const o=out(null,.16,.9),t=T();for(let i=0;i<5;i++){tone(o,t+i*.9,.45,620,620,.5,'square');tone(o,t+i*.9+.45,.45,470,470,.5,'square')}}),
  sting:on(()=>{const o=out(null,.6,.7),t=T();for(const f of[1180,1250,1660,1760,220,233])tone(o,t,1.4,f,f*.97,.13,'sawtooth')}),
  heart:on(g=>{const o=out(null,g,0),t=T();tone(o,t,.13,66,40,1);tone(o,t+.18,.15,58,36,.8)}),
  buzz:on(p=>{const o=out(p,.22,.2),t=T();for(let i=0;i<3;i++)burst(o,t+i*.06,.05,3200,2600,4,.5)}),lift:on(()=>{const o=out(null,.7,.6),t=T();tone(o,t,.6,880,880,.25,'triangle');tone(o,t+.25,.9,660,660,.25,'triangle');burst(o,t+.7,1.4,300,500,1,.5)}),
  drip:on(p=>{tone(out(p,.35,.9),T(),.07,rand(900,1500),rand(1700,2400),.5)}),
};
function voiceCreak(o,t){const s=c.createOscillator(),a=c.createGain(),f=c.createBiquadFilter();s.type='sawtooth';s.frequency.setValueAtTime(rand(55,80),t);s.frequency.linearRampToValueAtTime(rand(95,140),t+.35);s.frequency.linearRampToValueAtTime(60,t+.6);f.type='bandpass';f.frequency.value=1300;f.Q.value=6;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(.5,t+.08);a.gain.exponentialRampToValueAtTime(.001,t+.6);s.connect(f).connect(a).connect(o);s.start(t);s.stop(t+.65)}
