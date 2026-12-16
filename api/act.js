import crypto from 'crypto';
import {where,withMarket,auth,publicMarket,publicUser,liteOf} from '../lib/market.js';
import {OPS,ADMIN_OPS,Err} from '../lib/actions.js';
import {send,body,sameOrigin} from '../lib/http.js';
function isAdmin(req){const k=String(req.headers['x-admin-key']||'');const want=process.env.ADMIN_HASH||'';if(!k||!want)return false;
  const h=crypto.createHash('sha256').update('appkabu-admin|'+k).digest('hex');return h.length===want.length&&crypto.timingSafeEqual(Buffer.from(h),Buffer.from(want))}
export default async function handler(req,res){const t0=Date.now();
  try{
    if(req.method!=='POST')return send(res,405,{error:'POST only'});
    if(!sameOrigin(req))return send(res,403,{error:'forbidden'});
    const uid=await auth(req);if(!uid)return send(res,401,{error:'ログインし直してください'});
    const b=await body(req);const op=String(b.op||'');const admin=op.startsWith('admin.');
    const f=admin?(isAdmin(req)?ADMIN_OPS[op.slice(6)]:null):OPS[op];
    if(!f||!Object.prototype.hasOwnProperty.call(admin?ADMIN_OPS:OPS,admin?op.slice(6):op))return send(res,admin?403:400,{error:admin?'運営だけの操作です':'不明な操作です'});
    const out=await withMarket(async ctx=>{const U=ctx.U;U.id=uid;
      // 連打の制限（10秒に20回まで）
      const now=Date.now();U.rl=U.rl||{t:0,n:0};if(now-U.rl.t>10000){U.rl={t:now,n:0}}if(++U.rl.n>20)throw new Err('操作が速すぎます。少し待ってください',429);
      const S=ctx.S,n0=S.apps.length,before=S.apps.map(a=>JSON.stringify(a));
      const r=await f({...ctx,b});const user=publicUser({...U,me:S.me,myApp:S.myApp,myApps:S.myApps,myRv:S.myRv});const result={...r,marketChanged:undefined};
      // 銘柄の数が変わる操作・運営の操作は全部送る。それ以外は変わった銘柄＋最新の足だけ（軽い）
      if(admin||S.apps.length!==n0||['list','claim'].includes(op))return{...r,result,market:publicMarket(S),user};
      const apps=S.apps.filter((a,i)=>JSON.stringify(a)!==before[i]);
      return{...r,result,lite:liteOf(S),apps,user}},{userId:uid});
    delete out.marketChanged;res.setHeader('Server-Timing',`app;dur=${Date.now()-t0}`);res.setHeader('X-Where',where());send(res,200,out);
  }catch(e){if(e instanceof Err)return send(res,e.code,{error:e.message});console.error(e);send(res,500,{error:'サーバーで問題が起きました'})}
}
