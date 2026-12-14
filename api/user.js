import {createUser} from '../lib/market.js';
import {send,sameOrigin} from '../lib/http.js';
const hits=new Map();
export default async function handler(req,res){
  try{
    if(req.method!=='POST')return send(res,405,{error:'POST only'});
    if(!sameOrigin(req))return send(res,403,{error:'forbidden'});
    const ip=(req.headers['x-forwarded-for']||'').split(',')[0].trim()||'x';const now=Date.now();const h=(hits.get(ip)||[]).filter(t=>now-t<3600000);
    if(h.length>=20)return send(res,429,{error:'しばらく待ってからお試しください'});h.push(now);hits.set(ip,h);
    send(res,200,await createUser());
  }catch(e){console.error(e);send(res,500,{error:'サーバーで問題が起きました'})}
}
