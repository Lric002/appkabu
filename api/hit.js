// 回数だけを数える（だれが、は記録しない）。POST で +1、GET で日ごとの合計
import {db} from '../lib/db.js';
import {send,body,sameOrigin} from '../lib/http.js';
const G=['2026'],EV=['new','play','share','market'];
let ready=false;
async function table(q){if(ready)return;
  await q`create table if not exists hits(day date not null,g text not null,e text not null,n bigint not null default 0,primary key(day,g,e))`;
  try{await q`alter table hits enable row level security`}catch(e){}ready=true}
export default async function handler(req,res){
  try{
    if(req.method==='GET'){const q=db();await table(q);
      const r=await q`select to_char(day,'YYYY-MM-DD') as day,g,e,n::int as n from hits where day>(now() at time zone 'Asia/Tokyo')::date-60 order by day desc,g,e`;
      const days={};for(const x of r){const k=x.day+' '+x.g;(days[k]=days[k]||{})[x.e]=x.n}return send(res,200,days)}
    if(req.method!=='POST')return send(res,405,{error:'GET or POST'});
    if(!sameOrigin(req))return send(res,403,{error:'forbidden'});
    const b=await body(req);if(!G.includes(b.g)||!EV.includes(b.e))return send(res,400,{error:'bad event'});
    const q=db();await table(q);
    await q`insert into hits(day,g,e,n) values((now() at time zone 'Asia/Tokyo')::date,${b.g},${b.e},1) on conflict(day,g,e) do update set n=hits.n+1`;
    res.statusCode=204;res.end();
  }catch(e){console.error(e);send(res,500,{error:'サーバーで問題が起きました'})}
}
