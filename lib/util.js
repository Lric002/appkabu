// どの操作でも使う小さな部品
export const str=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n);
export const int=(v,a,b)=>{v=Math.floor(Number(v));if(!Number.isFinite(v))return null;return Math.max(a,Math.min(b,v))};
export class Err extends Error{constructor(m,c=400){super(m);this.code=c}}
