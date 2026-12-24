// ルミナラインの通信対戦: 友だち同士の端末が直接つながるまでの、連絡先の受け渡しだけを行う
// 試合の中身・名前はここを通らない。部屋は10分で期限が切れ、つながったら消す
import {randomBytes,randomInt} from 'node:crypto';
const LIFE=10,MAXROOM=500,MAXSDP=16000;
let ready=false;
async function table(q){if(ready)return;
  await q`create table if not exists lumina_rooms(code text primary key,host_key text not null,guest_key text,offer text,answer text,created_at timestamptz not null default now(),expires_at timestamptz not null)`;
  try{await q`alter table lumina_rooms enable row level security`}catch(e){}
  ready=true}
const key=()=>randomBytes(12).toString('hex');
const isCode=c=>typeof c==='string'&&/^\d{6}$/.test(c),isKey=k=>typeof k==='string'&&/^[0-9a-f]{24}$/.test(k),isSdp=s=>typeof s==='string'&&s.length<MAXSDP&&s.startsWith('v=0');
const NG=(code,error)=>({code,body:{error}});
export async function room(q,b){await table(q);
  const op=b&&b.op;
  if(op==='open'){
    await q`delete from lumina_rooms where expires_at<now()`;
    if((await q`select count(*)::int as n from lumina_rooms`)[0].n>=MAXROOM)return NG(503,'ただいま混み合っています。少し待ってから作り直してください');
    for(let i=0;i<8;i++){const code=String(randomInt(0,1000000)).padStart(6,'0'),k=key();
      const r=await q`insert into lumina_rooms(code,host_key,expires_at) values(${code},${k},now()+make_interval(mins=>${LIFE})) on conflict(code) do nothing returning code`;
      if(r.length)return{code:200,body:{room:code,key:k,life:LIFE*60}}}
    return NG(503,'部屋を作れませんでした。もう一度お試しください')}
  if(!isCode(b&&b.room))return NG(400,'部屋番号は6けたの数字です');
  // 参加する側: 自分の連絡先を置く。先に入った人がいたら断る
  if(op==='join'){if(!isSdp(b.sdp))return NG(400,'接続の情報が正しくありません');const k=key();
    const r=await q`update lumina_rooms set guest_key=${k},offer=${b.sdp},answer=null where code=${b.room} and expires_at>now() and guest_key is null returning code`;
    if(r.length)return{code:200,body:{key:k}};
    const e=await q`select 1 from lumina_rooms where code=${b.room} and expires_at>now()`;
    return e.length?NG(409,'この部屋にはもう相手がいます'):NG(404,'その番号の部屋が見つかりません')}
  if(!isKey(b.key))return NG(400,'部屋の鍵が正しくありません');
  if(op==='host'){const r=await q`select offer,answer is not null as done from lumina_rooms where code=${b.room} and host_key=${b.key} and expires_at>now()`;
    return r.length?{code:200,body:{offer:r[0].done?null:r[0].offer}}:NG(404,'部屋の期限が切れました')}
  if(op==='answer'){if(!isSdp(b.sdp))return NG(400,'接続の情報が正しくありません');
    const r=await q`update lumina_rooms set answer=${b.sdp} where code=${b.room} and host_key=${b.key} and offer is not null and expires_at>now() returning code`;
    return r.length?{code:200,body:{ok:true}}:NG(404,'部屋の期限が切れました')}
  if(op==='guest'){const r=await q`select answer from lumina_rooms where code=${b.room} and guest_key=${b.key} and expires_at>now()`;
    return r.length?{code:200,body:{answer:r[0].answer}}:NG(404,'部屋の期限が切れました')}
  // つながらなかった時に、同じ番号でもう一度入れるように空ける
  if(op==='reset'){await q`update lumina_rooms set guest_key=null,offer=null,answer=null where code=${b.room} and (host_key=${b.key} or guest_key=${b.key})`;return{code:200,body:{ok:true}}}
  if(op==='close'){await q`delete from lumina_rooms where code=${b.room} and host_key=${b.key}`;return{code:200,body:{ok:true}}}
  return NG(400,'不明な操作です')}
