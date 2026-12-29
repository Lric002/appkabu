import crypto from 'crypto';
import {makeEngine} from './engine.gen.js';
import {db,migrate} from './db.js';

const MKEYS=['day','apps','pending','bots','news','herd','herdNews','herdDay','mood'];
const TICK_MS=15000,SUB=6,DAY_MS=86400000;
// ゲームの1日は日本時間の朝8時に切り替わる
export const realDay=(t=Date.now())=>Math.floor((t+3600000)/DAY_MS);

export function newUserDoc(){return{me:{cash:10000,pos:{},start:10000,realized:0,bbUsed:0,bbWeek:0,bbDay:-1,lock:[],trades:0},myApp:null,myApps:[],myRv:{},ga:{},saveBonus:0,lastDay:null,rl:{t:0,n:0}}}

function tickMarket(E,S,steps){
  const rnd=(a,b)=>a+Math.random()*(b-a);
  for(let k=0;k<steps;k++){
    for(const a of E.live()){const b=a.bars[a.bars.length-1];if(!b)continue;const pc=a.bars.length>1?a.bars[a.bars.length-2].c:b.o;
      a.tm=(a.tm||0)*.85+rnd(-.004,.004);const n=E.nb(a);let r=rnd(-.007,.007)+a.tm+(E.tgt(a)-b.c)/b.c*.002+n*.0002;
      if(a.pd){const d=a.pd*.012;a.pd-=d;r-=d;if(Math.abs(a.pd)<1e-4)a.pd=0}
      if(Math.random()<.008/SUB){r+=(n||Math.random()<.55?1:-1)*rnd(.03,.07);if(Date.now()-(S.spikeAt||0)>60000){S.spikeAt=Date.now();E.news(r>0?`【速報】${a.name} に買い注文が殺到しています`:`【速報】${a.name} に売りが膨らんでいます`)}}
      let c=+(b.c*(1+r)).toFixed(1);c=Math.max(+(pc*(1-E.DNL)).toFixed(1),Math.min(+(pc*(1+E.UPL)).toFixed(1),c));
      b.c=c;b.h=Math.max(b.h,c);b.l=Math.min(b.l,c);b.v+=Math.round(rnd(0,6)*(1+Math.abs(r)*80)*(1+n*3))}
  }
}
const dummyMe=()=>({cash:0,pos:{},realized:0,lock:[],trades:0});

// 市場の行をロックして読み、時間を進め、fn を実行して書き戻す
export async function withMarket(fn,{userId=null,read=false}={}){
  const sql=db();await migrate(sql);
  return sql.begin(async q=>{
    // 読むだけのときは、ほかの人が書き込み中なら待たずに少し前の状態を返す
    let ro=false,row=read?(await q`select doc,ver,tick_at from market where id=1 for update skip locked`)[0]:(await q`select doc,ver,tick_at from market where id=1 for update`)[0];
    if(read&&!row){row=(await q`select doc,ver,tick_at from market where id=1`)[0];if(row)ro=true}
    const E=makeEngine();let M;
    if(!row){const S=E.fresh();E.setS(S);M={};for(const k of MKEYS)M[k]=S[k];M.day0=S.day;M.real0=realDay();
      await q`insert into market(id,doc,ver,tick_at) values(1,${q.json(M)},1,${Date.now()})`;row={doc:M,ver:1,tick_at:Date.now()}}
    M=row.doc;let changed=false;
    let U=null,U0='';if(userId){U=(await q`select doc from users where id=${userId} for update`)[0]?.doc||null;U0=JSON.stringify(U)}
    // S を組み立てる（市場＋この人）
    // 運営が上場した銘柄をオーナーコードで本人に渡したら、運営側の「自分のアプリ」は外す
    if(U){const L=(U.myApps||[]).slice();if(U.myApp!=null&&!L.includes(U.myApp))L.push(U.myApp);U.myApps=L.filter(id=>{const ma=M.apps[id];return ma&&!(ma.owner&&ma.owner!==userId)});if(U.myApp!=null&&!U.myApps.includes(U.myApp))U.myApp=U.myApps.length?U.myApps[U.myApps.length-1]:null}
    const S={...M,me:U?U.me:dummyMe(),myApp:U?U.myApp:null,myApps:U?U.myApps:[],myRv:U?U.myRv:{}};E.setS(S);
    // 日付を進める
    const target=(M.day0||1)+(realDay()-(M.real0||realDay()));let guard=0;
    if(S.day<target){const keep=S.me;S.me=dummyMe();while(S.day<target&&guard++<30)E.nextDay(false);S.me=keep;changed=true}
    // 場中の値動き
    let now=Date.now(),steps=Math.floor((now-Number(row.tick_at))/TICK_MS);let tickAt=Number(row.tick_at);
    if(steps>0){tickMarket(E,S,Math.min(steps,40)*SUB);tickAt=steps>40?now:tickAt+steps*TICK_MS;changed=true}
    // 上場廃止になった銘柄の持ち株は、最後の株価でコインにして返す
    if(U&&U.me&&U.me.pos){for(const id in U.me.pos){const a=M.apps[id];if(!a||!a.delisted)continue;const h=U.me.pos[id],px=E.last(a)||0;U.me.cash+=h.q*px;if(!(U.myApps||[]).includes(+id))U.me.realized=(U.me.realized||0)+h.q*px-h.c;delete U.me.pos[id]}}
    // この人の毎日の配布（1日500コイン）
    if(U){if(U.lastDay==null)U.lastDay=S.day;if(S.day>U.lastDay){U.me.cash+=500*Math.min(30,S.day-U.lastDay);U.lastDay=S.day}}
    // 承認制の前に申請された銘柄も「審査中」にそろえる
    for(const a of S.apps){if(a.owner&&!a.review&&!a.proxy&&!a.waiting&&!a.delisted&&a.ipo>S.day&&a.ipo<1e8){a.review=true;a.ipo=1e9}}
    const res=await fn({E,S,U,q});
    if(res&&res.marketChanged)changed=true;
    if(changed&&!ro){for(const k of MKEYS)M[k]=S[k];M.spikeAt=S.spikeAt;if(S.news&&S.news.length>80)S.news.length=80;M.news=S.news;
      await q`update market set doc=${q.json(M)},ver=ver+1,tick_at=${tickAt},updated_at=now() where id=1`}
    if(U){U.me=S.me;U.myApp=S.myApp;U.myApps=S.myApps;U.myRv=S.myRv;const now2=JSON.stringify(U);if(now2!==U0)await q`update users set doc=${q.json(U)},updated_at=now() where id=${userId}`}
    return {...(res||{}),ver:Number(row.ver)+(changed?1:0)};
  });
}

export const hashTok=t=>crypto.createHash('sha256').update('appkabu|'+t).digest('hex');
export async function auth(req){
  const h=req.headers['authorization']||'';const m=h.match(/^Bearer ([a-zA-Z0-9]{16,40})\.([a-zA-Z0-9]{24,64})$/);
  if(!m)return null;const sql=db();await migrate(sql);
  const r=(await sql`select tok from users where id=${m[1]}`)[0];
  if(!r)return null;
  const a=Buffer.from(r.tok),b=Buffer.from(hashTok(m[2]));
  return a.length===b.length&&crypto.timingSafeEqual(a,b)?m[1]:null;
}
export async function createUser(){
  const sql=db();await migrate(sql);
  const id=crypto.randomBytes(12).toString('hex'),secret=crypto.randomBytes(24).toString('hex');
  await sql`insert into users(id,tok,doc) values(${id},${hashTok(secret)},${sql.json(newUserDoc())})`;
  return {id,token:id+'.'+secret};
}
// 画面に送る形（ボットの中身は必要なぶんだけ）
export function publicMarket(S){
  return {day:S.day,apps:S.apps,pending:S.pending,news:S.news.slice(0,60),herd:S.herd,
    bots:S.bots.map(b=>({name:b.name,style:b.style,whale:b.whale,cash:Math.round(b.cash),pos:b.pos}))};
}
export function publicUser(U){return U?{me:U.me,myApp:U.myApp,myApps:U.myApps||(U.myApp!=null?[U.myApp]:[]),myRv:U.myRv,nick:U.nick||'',ga:U.ga,saveBonus:U.saveBonus,acct:U.acct?{k:U.acct.k}:null}:null}

export function liteOf(S){return{day:S.day,bars:Object.fromEntries(S.apps.filter(a=>a.bars.length).map(a=>[a.id,a.bars.slice(-2)])),news:S.news.slice(0,8),n:S.apps.length}}
// どこで動いているか（速さの確認用。秘密は含めない）
export function where(){const u=process.env.POSTGRES_URL||process.env.DATABASE_URL||'';const m=u.match(/\.([a-z]{2}-[a-z]+-\d)\./);return `fn=${process.env.VERCEL_REGION||'?'};db=${m?m[1]:'?'}`}
