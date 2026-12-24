import crypto from 'crypto';
const str=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,n);
const int=(v,a,b)=>{v=Math.floor(Number(v));if(!Number.isFinite(v))return null;return Math.max(a,Math.min(b,v))};
const httpsUrl=u=>{u=str(u,300);try{const x=new URL(u);return x.protocol==='https:'?x.href:''}catch(e){return''}};
const dataImg=(v,max)=>{v=String(v||'');return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<=max?v:null};
// 運営への通知（Vercelの環境変数 NOTIFY_WEBHOOK に Discord / Slack / ntfy のURLを入れると届く）
export async function notify(text){const u=process.env.NOTIFY_WEBHOOK;if(!u)return;try{const ntfy=/ntfy/.test(u);
  await fetch(u,{method:'POST',headers:{'Content-Type':ntfy?'text/plain; charset=utf-8':'application/json'},body:ntfy?text:JSON.stringify({content:text,text}),signal:AbortSignal.timeout(3000)})}catch(e){}}
// 製作者のアカウントリンク（https のURLを3つまで。@ハンドルは X のリンクにする）
export function cleanLinks(v){const raw=Array.isArray(v)?v:String(v==null?'':v).split(/[\s,、]+/);const out=[];
  for(let x of raw.slice(0,10)){x=str(x,200);if(!x)continue;if(/^@[A-Za-z0-9_]{1,15}$/.test(x))x='https://x.com/'+x.slice(1);const u=httpsUrl(x);if(u&&u.length<=200&&!out.includes(u))out.push(u);if(out.length>=3)break}return out}
class Err extends Error{constructor(m,c=400){super(m);this.code=c}}
export {Err};

function app(S,id){const a=S.apps.find(x=>x.id===int(id,0,1e6));if(!a)throw new Err('銘柄が見つかりません');return a}
const gs=(S,U)=>{const g=U.ga=U.ga||{freeDay:-1,paidDay:-1,paid:0};if(g.paidDay!==S.day){g.paidDay=S.day;g.paid=0}return g};

// 自分のアプリ（b.id で選ぶ。なければ最後に上場したもの）
function myApp(E,S,b){const L=E.myIds();if(!L.length)throw new Err('上場アプリがありません');const id=b&&b.id!=null?int(b.id,0,1e6):L[L.length-1];if(!L.includes(id))throw new Err('あなたのアプリではありません');return S.apps[id]}
export const OPS={
  // 売買（買うと上がり、売ると下がる）
  trade({E,S,U,b}){const a=app(S,b.id);if(S.day<a.ipo||a.delisted||a.waiting)throw new Err('この銘柄はいま取引できません');
    const q=int(b.q,-100000,100000);if(!q)throw new Err('株数を入れてください');
    if(E.isMine(a.id)&&q>0)throw new Err('自分のアプリの株は自社株買いからだけ買えます');
    if(E.isMine(a.id)&&q<0){const lk=E.locked(a.id);if((S.me.pos[a.id]?.q||0)-lk<-q)throw new Err('自社株買いや創業者株は7日間売れません')}
    const had=!!S.me.pos[a.id];const e=E.trade(S.me,a,q);if(e)throw new Err(e);
    const has=!!S.me.pos[a.id];if(had!==has)a.hn=Math.max(0,(a.hn||0)+(has?1:-1));
    S.me.trades=(S.me.trades||0)+1;return{marketChanged:true,fill:E.lastFill()}},
  // 自社株買い
  buyback({E,S,b}){const a=myApp(E,S,b);
    if(S.day<a.ipo||a.delisted)throw new Err('まだ取引できません');if(S.me.bbDay===S.day)throw new Err('自社株買いは1日1回です');
    const amt=Math.min(int(b.amt,1,1e7)||0,E.bbLeft(),Math.floor(S.me.cash));let q=Math.floor(amt/E.last(a));
    while(q>0){const Q=E.quote(a,q,.5);if(!Q.err&&Q.tot<=amt)break;q--}if(q<1)throw new Err('コインが足りないか、枠が残っていません');
    const e=E.trade(S.me,a,q,.5);if(e)throw new Err(e);const F=E.lastFill();
    S.me.bbUsed=(S.me.bbUsed||0)+F.tot;S.me.bbDay=S.day;(S.me.lock=S.me.lock||[]).push({d:S.day,q,id:a.id});
    E.news(`【自社株買い】${a.name}（${a.code}）が ${q}株・${Math.round(F.tot)}コインの自社株買いを発表`);return{marketChanged:true,fill:F}},
  // アップデートのお知らせ（1日1回）
  update({E,S,U,b}){const a=myApp(E,S,b);if(a.delisted||S.day<a.ipo)throw new Err('上場中のアプリだけお知らせできます');U.upd=U.upd||{};if(U.upd[a.id]===S.day||(U.updDay===S.day&&U.upd[a.id]==null&&a.id===S.myApp))throw new Err('お知らせは1日1回です');U.upd[a.id]=S.day;a.upd++;a.lastUpd=S.day;a.growth+=.03;a.flow+=.05;E.news(`【好材料】${a.name}（${a.code}）がアップデート。株主${E.holders(a)}人に通知`);return{marketChanged:true}},
  // ガチャ（結果はすべてサーバーで決める）
  gacha({E,S,U,b}){const g=gs(S,U),bi=int(b.bet,0,E.BETS.length-1)||0,BET=E.BETS[bi];
    const open=!BET.lv||E.gLv()>=BET.lv||E.value(S.me)>=BET.v;if(!open)throw new Err('この倍率はまだ使えません');
    const useFree=g.freeDay!==S.day&&BET.m===1,m=useFree?1:BET.m;
    if(!useFree){if(g.paid>=E.gMax())throw new Err('きょうのガチャは上限です');if(S.me.cash<BET.c)throw new Err('コインが足りません');S.me.cash-=BET.c;g.paid++}else g.freeDay=S.day;
    const give=(a,q)=>{const h=S.me.pos[a.id]||{q:0,c:0};if(!S.me.pos[a.id])a.hn=(a.hn||0)+1;h.q+=q;h.c+=q*E.last(a);S.me.pos[a.id]=h;a.vol+=q};
    const r=E.rollR(),a=E.pickStock(r);if(!a)throw new Err('銘柄がありません');const q=E.GR[r].q*m;give(a,q);
    let rush=null;if(r==='UR'||(r==='SR'&&Math.random()<.4)){rush=[];for(let n=1;n<=8;n++){const t=Math.random(),rr=t<.08?'UR':t<.3?'SR':'R',qq=(rr==='UR'?3:rr==='SR'?2:1)*m,aa=E.pickStock(rr);give(aa,qq);rush.push({r:rr,id:aa.id,q:qq});if(!(n<8&&Math.random()<.87))break}
      E.news(`【ガチャ】株RUSHが${rush.length}回つづき、${rush.reduce((t,x)=>t+x.q,0)}株ゲットしました`)}
    if(r==='UR')E.news(`【ガチャ】神レア！ ${a.name} を ${q}株ゲットした人がいます`);
    return{marketChanged:true,gacha:{r,id:a.id,q,m,free:useFree,rush}}},
  // レビュー（1銘柄1回・自分のアプリ不可）
  review({E,S,U,b}){const a=app(S,b.id),n=int(b.n,1,5);if(!n)throw new Err('★1〜5で選んでください');if(E.isMine(a.id))throw new Err('自分のアプリにはレビューできません');
    S.myRv=S.myRv||{};if(S.myRv[a.id])throw new Err('この銘柄にはもうレビューしました');S.myRv[a.id]=n;E.addRv(a,n);return{marketChanged:true}},
  // 「遊ぶ」ボタン：1人1銘柄1日1回だけ数える（自分のアプリは数えない）
  play({E,S,U,b}){const a=app(S,b.id);if(E.isMine(a.id))return{counted:false};U.pl=U.pl||{};for(const x in U.pl)if(U.pl[x]!==S.day)delete U.pl[x];if(U.pl[a.id]===S.day)return{counted:false};U.pl[a.id]=S.day;E.addPlay(a);return{marketChanged:true,counted:true}},
  // シェアリンクから来た人に1株（銘柄ごとに1回）
  gift({E,S,U,b}){const c=str(b.code,8);const a=S.apps.find(x=>x.code===c&&!x.delisted&&S.day>=x.ipo);if(!a||E.isMine(a.id))return{gift:false};
    U.gifts=U.gifts||{};if(U.gifts[c])return{gift:false};U.gifts[c]=1;const h=S.me.pos[a.id]||{q:0,c:0};if(!S.me.pos[a.id])a.hn=(a.hn||0)+1;h.q+=1;h.c+=E.last(a);S.me.pos[a.id]=h;a.views++;return{marketChanged:true,gift:true}},
  // 上場（1人MY_MAXアプリまで・記録の保存が必要）
  async list({E,S,U,b}){if(E.myLive().length>=E.MY_MAX)throw new Err(`上場は1人${E.MY_MAX}社までです`);if(!U.acct)throw new Err('上場するには記録の保存が必要です');
    const fee=b.inv?0:E.feeNow();if(S.me.cash<fee)throw new Err('上場料のコインが足りません');
    const n=str(b.name,20)||'マイアプリ',url=httpsUrl(b.url);if(!url)throw new Err('アプリのURLを https:// から入れてください');
    if(S.apps.some(x=>!x.delisted&&(x.name===n||(x.url&&x.url===url))))throw new Err('同じ名前かURLの銘柄がもう上場しています');
    S.me.cash-=fee;const full=E.listedN()>=E.LIST_MAX;
    const a=E.mkApp([n,str(b.univ,20)||'〇〇大学','#c99a2e',n[0],int(b.sec,0,5)||0,str(b.desc,40)||'（説明なし）',3,0,3,.08,b.plat==='ios'?'ios':'web'],S.apps.length,S.day+1);
    a.url=url;a.verified=true;a.owner=U.id;a.links=cleanLinks(b.links);if(b.inv){a.invited=true;a.founder=true}a.q=3.6;a.rv={s:0,n:0};E.rvCalc(a);
    const img=dataImg(b.img,40000),og=dataImg(b.og,90000);if(img)a.img=img;if(og)a.og=og;
    const who=str(b.who,30),nx=str(b.next,30),pr=str(b.pride,40);
    a.ex=['開発者',1,who||'（入力なし）','無料',[a.desc].concat(pr?['こだわり：'+pr]:[]).concat(nx?['次に出す機能：'+nx]:[]),nx?`次は「${nx}」を出します。`:'上場しました！'];
    // 運営の承認制：申請は「審査中」。運営がOKするとすぐ上場
    a.review=true;a.ipo=1e9;S.apps.push(a);S.myApp=a.id;S.myApps=E.myIds();
    await notify(`【上場申請】${a.name}（${a.univ}）\n${a.url}\n承認: https://appkabu.vercel.app/ のホーム「新規上場・上場予定」`);
    E.news(`【上場申請】${a.name}（${a.univ}）が上場を申請しました（運営が確認中）`);return{marketChanged:true,listed:a.id,review:true,full,fee}},
  // 製作者のアカウントリンク（オーナーは上場後も変えられる）
  links({E,S,b}){const a=myApp(E,S,b);a.links=cleanLinks(b.links);return{marketChanged:true,links:a.links}},
  // アイコン・リンク画像の変更（オーナーだけ）
  image({E,S,b}){const a=myApp(E,S,b);
    if(b.kind==='img'){const v=dataImg(b.data,40000);if(!v)throw new Err('画像が大きすぎるか形式が違います');a.img=v}
    else{const v=dataImg(b.data,90000);if(!v)throw new Err('画像が大きすぎるか形式が違います');a.og=v}return{marketChanged:true}},
  // 記録の保存（いまは匿名IDの保存だけ。パスキーは次の段階）
  save({S,U,b}){if(!U.acct){U.acct={k:str(b.k,20)||'パスキー',at:Date.now()};if(!U.saveBonus){U.saveBonus=5000;S.me.cash+=5000}}return{}},
  // 特典コード（運営が発行。1人1回）
  async redeem({E,S,U,b,q}){const code=str(b.code,24).toUpperCase().replace(/[^A-Z0-9]/g,'');if(!/^GF[A-Z0-9]{8}$/.test(code))throw new Err('特典コードが正しくありません');
    const r=(await q`select * from gift_codes where code=${code} for update`)[0];
    if(!r||new Date(r.expires_at)<new Date())throw new Err('この特典コードは使えません（期限切れか間違い）');
    if(r.uses>=r.max_uses)throw new Err('この特典コードは受け取り上限に達しました');
    const used=(await q`select 1 from gift_uses where code=${code} and user_id=${U.id}`)[0];if(used)throw new Err('この特典はもう受け取っています');
    let a=null;if(r.app_id!=null&&r.shares>0){a=S.apps.find(x=>x.id===r.app_id);if(!a||a.delisted)a=null}
    await q`insert into gift_uses(code,user_id) values(${code},${U.id})`;await q`update gift_codes set uses=uses+1 where code=${code}`;
    if(r.coins>0)S.me.cash+=r.coins;
    if(a){const h=S.me.pos[a.id]||{q:0,c:0};if(!S.me.pos[a.id])a.hn=(a.hn||0)+1;h.q+=r.shares;h.c+=r.shares*E.last(a);S.me.pos[a.id]=h}
    return{marketChanged:true,redeem:{coins:r.coins,app:a?a.id:null,shares:a?r.shares:0,note:r.note||''}}},
  // オーナーコードで本人確認
  async claim({E,S,U,b,q}){if(!U.acct)throw new Err('先に記録の保存をしてください');
    const code=str(b.code,20).toUpperCase().replace(/[^A-Z0-9]/g,'');
    const r=(await q`select app_id,expires_at,used_by from owner_codes where code=${code} for update`)[0];
    if(!r||r.used_by||new Date(r.expires_at)<new Date())throw new Err('このコードは使えません（期限切れ・使用済み・間違い）');
    if(!E.isMine(r.app_id)&&E.myLive().length>=E.MY_MAX)throw new Err(`上場は1人${E.MY_MAX}社までです`);
    const a=S.apps.find(x=>x.id===r.app_id);if(!a||a.delisted)throw new Err('銘柄が見つかりません');
    await q`update owner_codes set used_by=${U.id},used_at=now() where code=${code}`;
    a.verified=true;a.owner=U.id;a.founder=true;a.proxy=false;S.myApp=a.id;S.myApps=E.myIds();
    a.ex=['開発者',1,(a.ex&&a.ex[2]&&!/本人確認/.test(a.ex[2]))?a.ex[2]:'（入力なし）','無料',['オーナーコードで本人確認済み'],'オーナーになりました。よろしくお願いします！'];
    const h=S.me.pos[a.id]||{q:0,c:0};if(!S.me.pos[a.id])a.hn=(a.hn||0)+1;h.q+=E.OWNER_SHARES;S.me.pos[a.id]=h;(S.me.lock=S.me.lock||[]).push({d:S.day,q:E.OWNER_SHARES,id:a.id});
    E.news(`【オーナー登場】${a.name}（${a.code}）の開発者がオーナーコードで本人確認。創業者株${E.OWNER_SHARES}株を受け取りました`);return{marketChanged:true,owner:a.id}},
};
// 運営だけの操作
export const ADMIN_OPS={
  async proxy({E,S,b,q}){const n=str(b.name,20),url=httpsUrl(b.url),x=str(b.devX,30);if(!n||!url)throw new Err('名前とURLを入れてください');if(b.ok!==true)throw new Err('本人のOKが必要です');
    if(S.apps.some(a=>!a.delisted&&(a.name===n||a.url===url)))throw new Err('同じ名前かURLの銘柄がもう上場しています');
    const full=E.listedN()>=E.LIST_MAX;const a=E.mkApp([n,'—','#7c8794',n[0],int(b.sec,0,5)||0,'（本人が確認すると説明が入ります）',4.0,1,2,.04,b.plat==='ios'?'ios':'web'],S.apps.length,S.day+1);
    a.url=url;a.proxy=true;a.verified=false;a.devX=x||'（未入力）';a.links=cleanLinks([].concat(b.links?cleanLinks(b.links):[],x?[x]:[]));a.ex=[a.devX,1,'（本人確認後に入ります）','—',['代行上場（運営が登録）'],'本人確認まだ'];if(full){a.waiting=true;a.ipo=1e9}
    S.apps.push(a);if(!full){goLive(E,S,a)}E.news(full?`【代行上場】${n}が順番待ちに入りました`:`【代行上場】${n}が上場しました（開発者 ${a.devX}）`);
    const code=await newCode(q,a.id);return{marketChanged:true,app:a.id,code}},
  // 運営アカウントの上場：何個でも・すぐ上場・上場料なし。あとで本人にオーナーコードを渡せる（代行上場あつかい）
  async list({E,S,b,q}){const n=str(b.name,20),url=httpsUrl(b.url);if(!n)throw new Err('アプリ名を入れてください');if(!url)throw new Err('アプリのURLを https:// から入れてください');
    if(S.apps.some(x=>!x.delisted&&(x.name===n||(x.url&&x.url===url))))throw new Err('同じ名前かURLの銘柄がもう上場しています');
    const full=E.listedN()>=E.LIST_MAX;
    const a=E.mkApp([n,str(b.univ,20)||'—','#c99a2e',n[0],int(b.sec,0,5)||0,str(b.desc,40)||'（説明なし）',3,0,3,.08,b.plat==='ios'?'ios':'web'],S.apps.length,S.day+1);
    a.url=url;a.proxy=true;a.byAdmin=true;a.verified=true;a.founder=true;a.links=cleanLinks(b.links);a.q=3.6;a.rv={s:0,n:0};E.rvCalc(a);
    const img=dataImg(b.img,40000),og=dataImg(b.og,90000);if(img)a.img=img;if(og)a.og=og;
    const who=str(b.who,30),nx=str(b.next,30),pr=str(b.pride,40);
    a.ex=['開発者',1,who||'（入力なし）','無料',[a.desc].concat(pr?['こだわり：'+pr]:[]).concat(nx?['次に出す機能：'+nx]:[]),nx?`次は「${nx}」を出します。`:'上場しました！'];
    if(full){a.waiting=true;a.ipo=1e9}S.apps.push(a);if(!full)goLive(E,S,a);
    E.news(full?`【上場予定】${n}が順番待ちに入りました`:`【新規上場】${n}（${a.univ}）が本日上場。初値がつきました`);
    const code=await newCode(q,a.id);return{marketChanged:true,app:a.id,code,full}},
  async gift({S,b,q}){return{gift:await giftCode(S,b,q)}},
  // 見本アプリの整理：運営が画面で確認した銘柄（ids）だけを上場廃止に。株主にはいまの株価でコインを返す
  purgeDemo({E,S,b}){const ids=Array.isArray(b.ids)?b.ids.map(x=>int(x,0,1e6)):[];const T=E.demoApps().filter(a=>ids.includes(a.id));
    if(!T.length&&!b.pending)throw new Err('整理する見本アプリがありません');
    for(const a of T){if(S.day>=a.ipo&&a.bars.length)E.delist(a,'見本アプリの整理');else{a.delisted=S.day;a.waiting=false}}
    const stopped=b.pending===true?(S.pending||[]).length:0;if(b.pending===true)S.pending=[];
    return{marketChanged:true,removed:T.map(a=>a.name),stopped}},
  // アカウントリンクのまとめ入れ（運営が画面で照らし合わせて確認したものだけ）。いまのリンクの前に足す
  linksBulk({S,b}){const items=Array.isArray(b.items)?b.items.slice(0,100):[];let n=0;
    for(const it of items){const a=S.apps.find(x=>x.id===int(it&&it.id,0,1e6));if(!a||a.delisted)continue;const add=cleanLinks(it.links);if(!add.length)continue;a.links=cleanLinks(add.concat(a.links||[]));n++}
    if(!n)throw new Err('入れられるリンクがありませんでした');return{marketChanged:true,n}},
  // 製作者のアカウントリンク（運営はどの銘柄でも変えられる）
  links({S,b}){const a=S.apps.find(x=>x.id===int(b.id,0,1e6));if(!a)throw new Err('銘柄が見つかりません');a.links=cleanLinks(b.links);return{marketChanged:true,links:a.links}},
  // 上場申請の承認（すぐ上場）・却下
  approve({E,S,b}){const a=S.apps.find(x=>x.id===int(b.id,0,1e6));if(!a||a.delisted||a.waiting||S.day>=a.ipo)throw new Err('審査中の銘柄ではありません');
    a.review=false;if(E.listedN()>=E.LIST_MAX){a.waiting=true;a.ipo=1e9;E.news(`【上場承認】${a.name}が順番待ちに入りました`);return{marketChanged:true,waiting:true}}
    goLive(E,S,a);E.news(`【新規上場】${a.name}（${a.univ}）が本日上場。初値がつきました`);return{marketChanged:true,live:a.id}},
  reject({E,S,b}){const a=S.apps.find(x=>x.id===int(b.id,0,1e6));if(!a||a.delisted||S.day>=a.ipo)throw new Err('審査中の銘柄ではありません');
    a.review=false;a.rejected=true;a.delisted=S.day;a.waiting=false;a.rejNote=str(b.note,60);return{marketChanged:true}},
  async code({S,U,b,q}){const a=S.apps.find(x=>x.id===int(b.id,0,1e6));if(!a||a.delisted||!(a.proxy||a.owner===U.id))throw new Err('運営が上場した銘柄ではありません');return{code:await newCode(q,a.id)}},
};
export async function giftCode(S,b,q){const coins=int(b.coins,0,50000)||0,shares=int(b.shares,0,100)||0,uses=int(b.uses,1,10000)||1,days=int(b.days,1,90)||14;
  let id=null;if(shares>0){const a=S.apps.find(x=>x.id===int(b.id,0,1e6));if(!a||a.delisted)throw new Err('株を配る銘柄を選んでください');id=a.id}
  if(!coins&&!shares)throw new Err('コインか株数を入れてください');
  const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let c='';const by=crypto.randomBytes(8);for(let i=0;i<8;i++)c+=A[by[i]%A.length];
  await q`insert into gift_codes(code,coins,app_id,shares,max_uses,note,expires_at) values(${'GF'+c},${coins},${id},${shares},${uses},${str(b.note,40)},now()+make_interval(days=>${days}))`;
  return{code:'GF-'+c.slice(0,4)+'-'+c.slice(4),coins,shares,id,uses,days}}
function goLive(E,S,a){a.review=false;a.waiting=false;a.ipo=S.day;a.lastUpd=S.day;if(!a.bars.length)E.makeBar(a,S.day,E.rnd(-.05,.25),E.rnd(300,600))}
async function newCode(q,appId){const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let c='';const by=crypto.randomBytes(8);for(let i=0;i<8;i++)c+=A[by[i]%A.length];
  await q`update owner_codes set expires_at=now() where app_id=${appId} and used_by is null`;
  await q`insert into owner_codes(code,app_id,expires_at) values(${'AK'+c},${appId},now()+interval '14 days')`;
  return 'AK-'+c.slice(0,4)+'-'+c.slice(4)}
