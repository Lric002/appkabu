// 小道具（乱数・補間・テクスチャ作成）
import * as THREE from 'three';
export const rand=(a,b)=>a+Math.random()*(b-a);
export const pick=a=>a[Math.floor(Math.random()*a.length)];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(dt,k)=>1-Math.exp(-dt*k);
export const wrapA=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a};
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
// 毎回同じ見た目にするための固定乱数
export function seeded(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 端がつながるノイズ（0〜1）
export function fbm(N,cells,oct,seed){
  const out=new Float32Array(N*N);let amp=1,tot=0;const R=seeded(seed);
  for(let o=0;o<oct;o++){const c=cells<<o;if(c>N/2)break;const g=new Float32Array(c*c);for(let i=0;i<g.length;i++)g[i]=R();
    for(let y=0;y<N;y++){const fy=y/N*c,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),a=(y0%c)*c,b=((y0+1)%c)*c;
      for(let x=0;x<N;x++){const fx=x/N*c,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%c;
        const p=g[a+x0]+(g[a+x1]-g[a+x0])*sx,q=g[b+x0]+(g[b+x1]-g[b+x0])*sx;out[y*N+x]+=(p+(q-p)*sy)*amp;}}
    tot+=amp;amp*=.5;}
  for(let i=0;i<out.length;i++)out[i]/=tot;return out;}
export function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]}
// 画素ごとの関数 f(x,y,i)->[r,g,b,高さ,粗さ] から 色・凹凸・粗さ の3枚を作る
export function texSet(N,f,bump=2,opt={}){
  const col=new Uint8Array(N*N*4),nr=new Uint8Array(N*N*4),ro=new Uint8Array(N*N*4),H=new Float32Array(N*N);
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const r=f(x,y,i);col[i*4]=clamp(r[0],0,255);col[i*4+1]=clamp(r[1],0,255);col[i*4+2]=clamp(r[2],0,255);col[i*4+3]=255;H[i]=r[3];ro[i*4+1]=clamp(r[4]*255,0,255);ro[i*4+2]=255;ro[i*4+3]=255;}
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const dx=(H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N])*bump,dy=(H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x])*bump,l=1/Math.hypot(dx,dy,1);
    nr[i*4]=(-dx*l*.5+.5)*255;nr[i*4+1]=(-dy*l*.5+.5)*255;nr[i*4+2]=(l*.5+.5)*255;nr[i*4+3]=255;}
  const mk=(d,srgb)=>{const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=opt.aniso||8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
  return{map:mk(col,true),normalMap:mk(nr),roughnessMap:mk(ro)};}
export function textTex(w,h,draw){const[c,g]=canvas(w,h);draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
