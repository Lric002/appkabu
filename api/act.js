import crypto from 'crypto';
import {withMarket,auth,publicMarket,publicUser} from '../lib/market.js';
import {OPS,ADMIN_OPS,Err} from '../lib/actions.js';
import {send,body,sameOrigin} from '../lib/http.js';
function isAdmin(req){const k=String(req.headers['x-admin-key']||'');const want=process.env.ADMIN_HASH||'';if(!k||!want)return false;
  const h=crypto.createHash('sha256').update('appkabu-admin|'+k).digest('hex');return h.length===want.length&&crypto.timingSafeEqual(Buffer.from(h),Buffer.from(want))}
export default async function handler(req,res){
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
      const r=await f({...ctx,b});return{...r,result:{...r,marketChanged:undefined},market:publicMarket(ctx.S),user:publicUser({...U,me:ctx.S.me,myApp:ctx.S.myApp,myRv:ctx.S.myRv})}},{userId:uid});
    delete out.marketChanged;send(res,200,out);
  }catch(e){if(e instanceof Err)return send(res,e.code,{error:e.message});console.error(e);send(res,500,{error:'サーバーで問題が起きました'})}
}
