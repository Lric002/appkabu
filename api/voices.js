// 株主の声を読む（だれでも）。市場の行はロックしない
import {auth} from '../lib/market.js';
import {db,migrate} from '../lib/db.js';
import {voicesOf,noticeList,unread,reported} from '../lib/voices.js';
import {send,isAdmin} from '../lib/http.js';
const id=v=>/^\d{1,9}$/.test(String(v??''))?Number(v):null;
export default async function handler(req,res){
  try{
    if(req.method!=='GET')return send(res,405,{error:'GET only'});
    const Q=req.query||{},q=db();await migrate(q);
    if(Q.reported==='1'){if(!isAdmin(req))return send(res,403,{error:'運営だけの操作です'});return send(res,200,{voices:await reported(q)})}
    const uid=await auth(req);
    if(Q.notices==='1'){if(!uid)return send(res,401,{error:'ログインし直してください'});return send(res,200,{notices:await noticeList(q,uid),nt:await unread(q,uid)})}
    const app=id(Q.app);if(app==null)return send(res,400,{error:'銘柄が見つかりません'});
    send(res,200,await voicesOf(q,app,{uid,before:id(Q.before),focus:id(Q.focus)}));
  }catch(e){console.error(e);send(res,500,{error:'サーバーで問題が起きました'})}
}
