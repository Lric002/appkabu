import {where,withMarket,auth,publicMarket,publicUser,liteOf} from '../lib/market.js';
import {unread} from '../lib/voices.js';
import {send} from '../lib/http.js';
export default async function handler(req,res){const t0=Date.now();
  try{
    if(req.method!=='GET')return send(res,405,{error:'GET only'});
    const uid=await auth(req);const lite=req.query&&req.query.lite==='1';
    const out=await withMarket(async({S,U,q})=>{const user=U?{...publicUser({...U,me:S.me,myApp:S.myApp,myApps:S.myApps,myRv:S.myRv}),nt:await unread(q,uid)}:undefined;
      if(lite)return{lite:liteOf(S),user};
      return{market:publicMarket(S),user}},{userId:uid,read:true});
    res.setHeader('Server-Timing',`app;dur=${Date.now()-t0}`);res.setHeader('X-Where',where());
    send(res,200,out);
  }catch(e){console.error(e);send(res,500,{error:'サーバーで問題が起きました'})}
}
