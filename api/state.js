import {withMarket,auth,publicMarket,publicUser} from '../lib/market.js';
import {send} from '../lib/http.js';
export default async function handler(req,res){
  try{
    if(req.method!=='GET')return send(res,405,{error:'GET only'});
    const uid=await auth(req);const lite=req.query&&req.query.lite==='1';
    const out=await withMarket(async({S,U})=>{
      if(lite)return{lite:{day:S.day,bars:Object.fromEntries(S.apps.filter(a=>a.bars.length).map(a=>[a.id,a.bars.slice(-2)])),news:S.news.slice(0,8),n:S.apps.length}};
      return{market:publicMarket(S)}},{userId:uid});
    if(uid)out.user=await userSnap(uid);
    send(res,200,out);
  }catch(e){console.error(e);send(res,500,{error:'サーバーで問題が起きました'})}
}
import {db} from '../lib/db.js';
async function userSnap(id){const r=(await db()`select doc from users where id=${id}`)[0];return r?publicUser({...r.doc,id}):null}
