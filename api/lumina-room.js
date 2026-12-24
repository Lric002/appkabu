import {db} from '../lib/db.js';
import {send,body,sameOrigin} from '../lib/http.js';
import {room} from '../lib/lumina-room.js';
export default async function handler(req,res){
  if(req.method!=='POST')return send(res,405,{error:'POST only'});
  if(!sameOrigin(req))return send(res,403,{error:'別のサイトからは使えません'});
  try{const r=await room(db(),await body(req));send(res,r.code,r.body)}
  catch(e){console.error('lumina-room',e);send(res,500,{error:'サーバーで問題が起きました'})}
}
