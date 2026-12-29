// 株主の声：株主が感想・要望を送り、開発者が返事をして「実装しました」にする
// 市場データ（market）とは別のテーブルに置く。声の数も実装の数も株価の計算には使わない
import {int,Err} from './util.js';
export const V={BODY:100,REPLY:140,NOTE:40,NICK:12,GAP_SEC:30,APP_DAY:3,ALL_DAY:10,DONE_DAY:5,REPORT_DAY:20,PAGE:30};
export const NONAME='名無しの株主';

// 1行の文章にそろえる。制御文字と、見た目をごまかす文字（文字の向き・ゼロ幅）は落とす。絵文字を途中で切らない
export const line=(v,n)=>Array.from(String(v==null?'':v).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g,' ').replace(/[\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g,'').replace(/\s+/g,' ').trim().toWellFormed()).slice(0,n).join('').trim();
// 連絡先（メール・電話番号）は受け付けない。個人情報を持たないため
export function noContact(t){const s=t.normalize('NFKC');
  if(/[^\s@]+@[^\s@]+\.[A-Za-z]{2,}/.test(s)||(s.match(/(?<!\d)0\d{1,4}[-ー−‐ ]?\d{1,4}[-ー−‐ ]?\d{3,4}(?!\d)/g)||[]).some(x=>x.replace(/\D/g,'').length>=10))throw new Err('メールアドレスや電話番号は書けません');return t}
const text=(v,n,msg)=>{const t=line(v,n);if(!t)throw new Err(msg);return noContact(t)};
export function nickOf(v){const n=noContact(line(v,V.NICK));if(/運営|開発者|公式|オーナー|管理人|admin|official/i.test(n.normalize('NFKC').replace(/\s/g,'')))throw new Err('その表示名は使えません');return n||NONAME}

const app=(S,id)=>{const a=S.apps.find(x=>x.id===int(id,0,1e6));if(!a)throw new Err('銘柄が見つかりません');return a};
// オーナー本人か（画面から来た値は使わず、サーバーの記録だけで決める）
const owns=(E,U,a)=>a.owner?a.owner===U.id:E.isMine(a.id);
async function voice(q,id){const n=int(id,1,2147483647),v=n&&(await q`select * from voices where id=${n} for update`)[0];if(!v)throw new Err('この声は見つかりません');return v}
async function ownVoice({E,S,U,q},id){const v=await voice(q,id),a=app(S,v.app_id);if(!owns(E,U,a))throw new Err('この銘柄の開発者だけができます',403);
  if(v.hidden)throw new Err('この声は見つかりません');if(v.dev_hidden)throw new Err('運営が返事を非表示にしました');return{v,a}}
const tell=(q,uid,v,kind)=>q`insert into notices(user_id,app_id,voice_id,kind) values(${uid},${v.app_id},${v.id},${kind})`;

export const VOICE_OPS={
  // 声を送る（いま1株以上持っている人だけ）
  async voiceSend({E,S,U,b,q}){const a=app(S,b.id);if(a.delisted||a.waiting||S.day<a.ipo)throw new Err('この銘柄にはいま声を送れません');
    if(owns(E,U,a))throw new Err('自分のアプリには送れません');
    if(!((S.me.pos[a.id]||{}).q>=1))throw new Err('株主になると声を送れます',403);
    if(b.kind!=='kansou'&&b.kind!=='youbou')throw new Err('感想か要望を選んでください');
    const body=text(b.body,V.BODY,'文章を入れてください'),nick=nickOf(b.nick);
    const c=(await q`select count(*)::int as n,(count(*) filter(where app_id=${a.id}))::int as an,(count(*) filter(where created_at>now()-make_interval(secs=>${V.GAP_SEC})))::int as gap,(count(*) filter(where app_id=${a.id} and body=${body}))::int as same from voices where user_id=${U.id} and created_at>now()-interval '24 hours'`)[0];
    if(c.gap)throw new Err(`続けて送るときは${V.GAP_SEC}秒あけてください`,429);
    if(c.same)throw new Err('同じ文章はもう送っています');
    if(c.an>=V.APP_DAY)throw new Err(`1つの銘柄に送れるのは1日${V.APP_DAY}件までです`,429);
    if(c.n>=V.ALL_DAY)throw new Err(`声を送れるのは1日${V.ALL_DAY}件までです`,429);
    U.nick=nick===NONAME?'':nick;
    const v=(await q`insert into voices(app_id,user_id,nick,kind,body,day) values(${a.id},${U.id},${nick},${b.kind},${body},${S.day}) returning id,app_id`)[0];
    if(a.owner)await tell(q,a.owner,v,'new');
    return{voice:v.id}},
  // 開発者の返事（あとから書き直せる。知らせるのは最初の1回だけ）
  async voiceReply(ctx){const{v}=await ownVoice(ctx,ctx.b.id),{S,b,q}=ctx,t=text(b.text,V.REPLY,'返事を入れてください');
    await q`update voices set reply=${t},reply_day=${v.reply_day==null?S.day:v.reply_day} where id=${v.id}`;
    if(v.reply==null)await tell(q,v.user_id,v,'reply');return{voice:v.id}},
  // 要望を「実装しました」にする（1つの声に1回）。ニュースに流し、提案した人に知らせる
  async voiceDone(ctx){const{v,a}=await ownVoice(ctx,ctx.b.id),{E,S,b,q}=ctx;
    if(v.kind!=='youbou')throw new Err('「実装しました」にできるのは要望だけです');if(v.done_day!=null)throw new Err('この要望はもう「実装しました」になっています');
    const t=text(b.note,V.NOTE,'変えたところをひとこと入れてください');
    const n=(await q`select count(*)::int as n from voices where app_id=${a.id} and done_day=${S.day}`)[0].n;if(n>=V.DONE_DAY)throw new Err(`「実装しました」は1日${V.DONE_DAY}件までです`,429);
    await q`update voices set done_note=${t},done_day=${S.day} where id=${v.id}`;await tell(q,v.user_id,v,'done');
    E.news(`【株主の声で実装しました】${a.name}：${t}（提案：${v.nick} さん）`);Object.assign(S.news[0],{id:a.id,vid:v.id});
    return{marketChanged:true,voice:v.id}},
  // 通報（1人1つの声に1回）
  async voiceReport({S,U,b,q,after}){const v=await voice(q,b.id);if(v.hidden)throw new Err('この声は見つかりません');if(v.user_id===U.id)throw new Err('自分の声は通報できません');
    const n=(await q`select count(*)::int as n from voice_reports where user_id=${U.id} and created_at>now()-interval '24 hours'`)[0].n;if(n>=V.REPORT_DAY)throw new Err('きょうの通報は上限です',429);
    const r=await q`insert into voice_reports(voice_id,user_id) values(${v.id},${U.id}) on conflict do nothing returning voice_id`;
    if(r.length){await q`update voices set reports=reports+1 where id=${v.id}`;if(!v.reports&&after)after.push(`【通報】${app(S,v.app_id).name} の「株主の声」に通報がありました。運営モードのマイページで確認できます`)}
    return{reported:true}},
  // お知らせを読んだ
  async noticeRead({U,b,q}){await q`update notices set read=true where user_id=${U.id} and not read and id<=${int(b.upto,0,2147483647)||0}`;return{nt:await unread(q,U.id)}},
};
export const VOICE_ADMIN={
  // hide=true で非表示、false で戻す（問題なし）。part='dev' は開発者の返事と実装メモだけ
  async voiceHide({S,b,q}){const v=await voice(q,b.id),h=b.hide===true;
    if(b.part==='dev')await q`update voices set dev_hidden=${h},reports=0 where id=${v.id}`;else await q`update voices set hidden=${h},reports=0 where id=${v.id}`;
    if(h){const n=S.news.length;S.news=S.news.filter(x=>x.vid!==v.id);if(S.news.length!==n)return{marketChanged:true}}
    return{}},
};

// ホームに出す「新しいお知らせ」の数と、いちばん新しい1件
export async function unread(q,uid){const r=(await q`select n.kind,n.app_id,(count(*) over())::int as c from notices n join voices v on v.id=n.voice_id where n.user_id=${uid} and not n.read and not v.hidden and (n.kind='new' or not v.dev_hidden) order by n.id desc limit 1`)[0];return r?{n:r.c,kind:r.kind,app:r.app_id}:{n:0}}
export async function noticeList(q,uid){const L=await q`select n.id,n.kind,n.app_id,n.voice_id,n.read,v.body,v.nick,v.reply,v.done_note from notices n join voices v on v.id=n.voice_id where n.user_id=${uid} and not v.hidden and (n.kind='new' or not v.dev_hidden) order by n.id desc limit 40`;
  return L.map(x=>({id:x.id,kind:x.kind,app:x.app_id,voice:x.voice_id,read:x.read,nick:x.nick,body:x.body,text:x.kind==='reply'?x.reply:x.kind==='done'?x.done_note:''}))}

// 外に出す形。送った人のIDは出さない（自分の声かどうかだけ）
const pub=(v,uid,adm)=>({id:v.id,app:v.app_id,kind:v.kind,nick:v.nick,body:v.body,day:v.day,mine:!!uid&&v.user_id===uid,
  ...(v.dev_hidden&&!adm?{devHidden:true}:{reply:v.reply,replyDay:v.reply_day,note:v.done_note,doneDay:v.done_day}),...(adm?{reports:v.reports,hidden:v.hidden,devHidden:v.dev_hidden}:{})});
export async function voicesOf(q,appId,{uid=null,before=null,focus=null}={}){
  const L=await q`select * from voices where app_id=${appId} and not hidden and id<${before||2147483647} order by id desc limit ${V.PAGE+1}`,more=L.length>V.PAGE,out=L.slice(0,V.PAGE);
  if(before)return{voices:out.map(v=>pub(v,uid)),more};
  if(focus&&!out.some(v=>v.id===focus)){const f=(await q`select * from voices where id=${focus} and app_id=${appId} and not hidden`)[0];if(f)out.unshift(f)}
  const done=await q`select * from voices where app_id=${appId} and not hidden and not dev_hidden and done_day is not null order by done_day desc,id desc limit 200`;
  const total=(await q`select count(*)::int as n from voices where app_id=${appId} and not hidden`)[0].n;
  return{voices:out.map(v=>pub(v,uid)),done:done.map(v=>pub(v,uid)),more,total}}
export async function reported(q){return(await q`select * from voices where reports>0 or hidden or dev_hidden order by (reports>0) desc,id desc limit 100`).map(v=>pub(v,null,true))}
