// 自動生成：scripts/build-engine.mjs（手で直さない）
export function makeEngine(){
const $=()=>null,toast=()=>{},renderAll=()=>{},renderAcct=()=>{},save=()=>{},show=()=>{},closeSheet=()=>{},openSheet=()=>{},setChart=()=>{},liveChart=()=>{},animateBar=()=>{},nudge=()=>{};
const window={};
const SEED=[
['単語ドラゴン','東京工科大','#0e5a45','竜',2,'英単語を覚えるほど、あなたのドラゴンが育つ',4.7,12,6,.12],
['授業メモ','早稲田大','#3b82f6','授',2,'黒板を撮るとノートに整理',4.3,40,3,.05,'web'],
['わりかんメモ','慶應大','#14b8a6','割',4,'旅行のわりかんをその場で計算',4.4,120,2,.02],
['ゆる散歩','筑波大','#22c55e','歩',3,'今日の散歩道をランダムに提案',4.6,25,4,.08],
['推し時計','明治大','#f472b6','推',0,'推しの声で起きられる目覚まし',4.5,300,1,0],
['課題しめきり','東北大','#dc2626','〆',2,'課題を締め切り順に並べる',4.6,60,5,.1,'web'],
['シフト交換所','法政大','#64748b','交',4,'バイトのシフト交換を友だち内で',3.8,15,1,-.03],
['ほめ日記','立命館大','#fb7185','褒',1,'友だちと1日1回ほめ合う',4.8,8,3,.2],
['おかんメシ','大阪大','#f59e0b','飯',5,'冷蔵庫の残りから今夜のごはん',4.0,90,2,.01],
['方言クイズ','九州大','#ea580c','方',0,'全国の方言を当てるクイズ',4.2,45,2,.04,'web'],
['集中タイマー','東京大','#475569','集',4,'25分集中で木が育つ',4.4,500,1,-.01],
['ルームメイト掃除','名古屋大','#06b6d4','掃',5,'掃除当番を公平にくじ引き',4.1,20,2,.03],
['アンタ','慶應大','#2f7d6b','ア',5,'家族・友人とのお金の貸し借りを、双方の承認で記録',4.6,30,4,.12,'web']];
const PENDING=[
['服えらび','青山学院大','#e11d48','服',5,'手持ちの服から今日のコーデ',4.4,0,4,.15],
['ゆびハープ','武蔵野美大','#d946ef','♪',0,'なぞると音が鳴るゆるい楽器',4.2,0,3,.1,'web'],
['水のみ','北海道大','#38bdf8','水',3,'飲んだらタップ。量が見える',4.0,0,2,.06],
['近所の掲示板','神戸大','#65a30d','掲',1,'半径1kmだけの掲示板',3.7,0,1,.02,'web']];
const EXTRA={
'アンタ':['開発者本人',1,'家族・友人とお金の貸し借りをする人','無料ではじめられる（利息なしの貸し借りのみ）',['金額・返済日・用途を入れて、相手に招待リンクを送る','2人とも承認すると記録が確定（確定後は変更できない）','返済の登録と受け取り確認、契約内容と返済実績のPDF発行'],'キャッチコピーは「お金で 友情を壊さない」。家族や友だちとの貸し借りは口約束になりがちで、言い出しにくい。2人で同じ記録を承認しておけば、気まずくならずに返せる・返してもらえる。そのためのWebアプリです。'],
'単語ドラゴン':['@ryo_dev（情報学部3年）',1,'英単語を覚えたい大学生・高校生（TOEIC 600〜800点）','無料（広告なし）',['1日10語の小テストで経験値','忘れる直前に自動で復習','友だちとドラゴンの強さ比べ'],'高校のとき単語帳が3日で終わった自分のために作りました。続けられた人がちゃんと点数を上げられるアプリにしたいです。次は音声で覚えるモードを出します。'],
'授業メモ':['@mii_note（文学部2年）',2,'板書が追いつかない大学生','無料',['黒板を撮るとノートに整理','科目ごとに自動で分ける','友だちとノートを共有'],'試験前に「ノート見せて」が要らなくなるのが目標'],
'わりかんメモ':['@kei_pay（経済学部4年）',1,'旅行・飲み会の幹事','無料',['人数と金額で即計算','立て替えの貸し借りを記録','LINEに結果を送る'],'幹事の負担をゼロにしたい'],
'ゆる散歩':['@aru_walk（体育専門学群2年）',1,'運動不足の一人暮らし','無料',['気分で選べる散歩コース','歩いた道が地図に残る','季節の寄り道スポット'],'家から出るきっかけを作るアプリです'],
'推し時計':['@oshi_lab（芸術学部3年）',3,'推しがいる人','基本無料・ボイス追加は有料',['推しボイスで起床','起きた時間で推しの反応が変わる','ボイスは毎月追加'],'声優さんとのコラボを準備中'],
'課題しめきり':['@shime_kiri（工学部2年）',2,'課題が多い理系大学生','無料',['授業の課題を締め切り順に表示','前日と当日に通知','提出したらチェック'],'自分が課題を落としたので作りました'],
'シフト交換所':['@shift_ex（法学部3年）',1,'飲食・コンビニのバイト','無料',['出られない日を友だちに募集','交換が決まったら店長に共有','月の勤務時間を集計'],'バイト先3店舗で試験運用中'],
'ほめ日記':['@home_home（人間科学部1年）',2,'自己肯定感を上げたい人','無料',['1日1回、友だちをほめる','ほめられた言葉が日記に残る','週に1回ふりかえり'],'まだ小さいけど、使った人の継続率は高いです'],
'おかんメシ':['@okan_cook（農学部3年）',1,'自炊する一人暮らし','無料',['冷蔵庫の残りを入力','15分でできる献立を提案','買い物リストを自動作成'],'食材を捨てない生活を広めたい'],
'方言クイズ':['@hogen_q（教育学部2年）',1,'言葉遊びが好きな人','無料',['47都道府県の方言クイズ','地元の言葉を投稿できる','全国ランキング'],'地元の友だちと作りました'],
'集中タイマー':['@focus_tree（理学部4年）',1,'集中したい学生','無料・テーマは有料',['25分集中で木が育つ','友だちと同時に集中','1週間の集中時間グラフ'],'ユーザーは多いけど最近は更新が止まりがち'],
'ルームメイト掃除':['@souji_kuji（工学部3年）',2,'シェアハウス・寮生','無料',['掃除当番を公平にくじ引き','終わったら写真で報告','サボり回数の見える化'],'寮のケンカを減らしたい'],
'服えらび':['@fuku_sel（総合文化政策学部2年）',2,'毎朝の服に迷う人','無料',['手持ちの服を写真で登録','天気に合わせて提案','着た日を記録してかぶり防止'],'上場したてです。よろしくお願いします'],
'ゆびハープ':['@harp_yubi（デザイン学科3年）',1,'ちょっと癒やされたい人','無料',['画面をなぞると音が鳴る','音色を5種類から選べる','演奏を録音して共有'],'ブラウザだけで動きます'],
'水のみ':['@mizu_nomi（医学部2年）',1,'水分不足が気になる人','無料',['飲んだらワンタップ','1日の目標と達成率','時間で通知'],'シンプルさが売りです'],
'近所の掲示板':['@kinjo_bb（国際人間科学部4年）',2,'地域のつながりがほしい人','無料',['半径1kmだけの掲示板','落とし物・おすそ分け','学生と地域の交流'],'Webで試験公開中。まず大学周辺から']};
const BRAND={'単語ドラゴン':{c1:'#0e5a45',c2:'#e9b949',c3:'#f6efe0',ink:'#0b2e24',
 tag:'覚えた単語が、育つ力になる。',
 long:['1日10語の小テストに答えるたびに経験値がたまり、あなただけのドラゴンが卵から成竜へ育ちます。','忘れかけた単語は、記憶が薄れる直前のタイミングで自動的に出題（間隔反復）。サボるとドラゴンがしょんぼりするので、毎日開きたくなります。','TOEIC 600〜800点、大学受験の共通テストレベルの約3,000語を収録。'],
 kpi:[['7日後も続けている人','62%'],['1日の平均学習','14語'],['平均の連続日数','11日'],['収録単語','3,000語']],
 voices:[['経済学部2年','毎朝ドラゴンにエサをあげる感覚で続いてる。TOEICが85点上がった。'],['高校3年','友だちとドラゴンのレベルを比べるのが楽しい。']],
 road:[['今月','音声で覚えるモード'],['来月','友だちとドラゴン対戦'],['3か月後','英検・TOEIC別の単語パック']]}};
const URLS={'アンタ':'https://www.anta-ansintatekae.com'};
const LOGN=['小さな不具合を直しました','表示を速くしました','新しい機能を追加しました','デザインを見直しました','通知の設定を増やしました','使い方の説明を追加しました'];
const KEY='as_mobile_v2',T0=Date.UTC(2027,0,1)/1000;
const fmt=(n,d=0)=>Number(n).toLocaleString('ja-JP',{minimumFractionDigits:d,maximumFractionDigits:d});
const rnd=(a,b)=>a+Math.random()*(b-a);
const c01=x=>Math.max(0,Math.min(1,x));
let S,sel=-1,picked=false;
function mkApp(a,id,day){return{id,code:String(1301+id*7),name:a[0],univ:a[1],color:a[2],mark:a[3],sec:a[4],desc:a[5],rating:a[6],reviews:a[7],q:a[6],rv:null,upd:a[8],growth:a[9],ctr:rnd(.08,.2),ipo:day,views:0,opens:0,flow:0,vol:0,mine:false,lastUpd:day,bars:[],plat:a[10]||'ios',url:URLS[a[0]]||'',speed:Math.round(rnd(60,98)),ver:[1,0],log:[],ex:EXTRA[a[0]]||null,br:BRAND[a[0]]||null,founder:id<LIST_MAX,verified:true}}
const last=a=>a.bars.length?a.bars[a.bars.length-1].c:100;
function quality(a){const n=a.reviews,tr=(a.rating*n+3.5*20)/(n+20);return c01((tr-3.3)/1.6)*.35+c01((a.growth+.05)/.3)*.3+c01(a.upd/6)*.2+c01(a.ctr/.3)*.15}
function plays7(a){const P=a.pd7;if(!P)return 0;let n=0;for(const d in P)if(+d>S.day-7)n+=P[d];return n}
function playScore(a){return c01(Math.log10(1+plays7(a))/2.5)}
function addPlay(a){a.plays=(a.plays||0)+1;const P=a.pd7=a.pd7||{};P[S.day]=(P[S.day]||0)+1;for(const d in P)if(+d<=S.day-7)delete P[d]}
const fair=a=>(40+quality(a)*260)*(1+.4*playScore(a));
function news(t){const m=S.apps.find(x=>t.includes(x.name));S.news.unshift({day:S.day,t,id:m?m.id:null});S.news=S.news.slice(0,100)}
function makeBar(a,day,ch,vol){ // 1日の値動きを8つの小さな動きで作る
  const o=last(a),c=+(o*(1+ch)).toFixed(1);const path=[o];
  for(let k=1;k<8;k++){const target=o+(c-o)*k/8;path.push(+(target+o*rnd(-.02,.02)).toFixed(1))}path.push(c);
  const h=+Math.max(...path,o,c).toFixed(1),l=+Math.min(...path,o,c).toFixed(1);
  const bar={t:T0+day*86400,o,h,l,c,v:Math.round(vol)};a.bars.push(bar);if(a.bars.length>200)a.bars.shift();return path}
function addLog(a,day,note){a.ver[1]++;if(a.ver[1]>9){a.ver[0]++;a.ver[1]=0}(a.log=a.log||[]).unshift({day,v:a.ver.join('.'),n:note||LOGN[Math.floor(Math.random()*LOGN.length)]});a.log=a.log.slice(0,8)}
const RV_K=5;
function rvInit(a){if(a.rv)return;const n=a.self||a.mine||a.proxy?0:(a.reviews||0);let s=0;for(let i=0;i<n;i++)s+=Math.max(1,Math.min(5,Math.round((a.q||a.rating||3)+(Math.random()-.5)*1.6)));a.rv={s,n};if(!a.q)a.q=a.rating||3.6;rvCalc(a)}
function rvCalc(a){a.reviews=a.rv.n;a.rating=+((3*RV_K+a.rv.s)/(RV_K+a.rv.n)).toFixed(2)}
function addRv(a,st){rvInit(a);a.rv.s+=st;a.rv.n++;rvCalc(a)}
function botReview(a){rvInit(a);const p=Math.min(.9,.35*(1+Math.max(0,a.growth)*4));if(Math.random()<p)addRv(a,Math.max(1,Math.min(5,Math.round((a.q||3.6)+(Math.random()-.5)*1.8))))}
function stepApp(a,day,quiet){
  a.growth=Math.max(-.1,Math.min(.4,a.growth+rnd(-.025,.025)));
  botReview(a);
  let ev=0;const r=Math.random(),say=t=>{if(!quiet)news(t)};
  if(r<.06){a.upd=Math.min(12,a.upd+1);a.lastUpd=day;ev=.06;addLog(a,day);say(`【好材料】${a.name}（${a.code}）がアップデートを出しました`)}
  else if(r<.09){for(let i=0;i<3;i++)addRv(a,5);ev=.04;say(`【好材料】${a.name} に★5のレビューが続いています（★${a.rating.toFixed(1)}）`)}
  else if(r<.11){a.growth+=.08;ev=.1;say(`【急騰】${a.name} がSNSで話題に。ダウンロード急増`)}
  else if(r<.13){addRv(a,1);addRv(a,2);ev=-.06;say(`【悪材料】${a.name} にバグ報告のレビューが増えています（★${a.rating.toFixed(1)}）`)}
  if(day-a.lastUpd>25&&Math.random()<.1){a.upd=Math.max(0,a.upd-1);ev-=.04;say(`【悪材料】${a.name} は1か月近く更新がありません`)}
  if(ev)a.ev={d:day,v:ev};const p=last(a);const n=nb(a);let ch=.1*(tgt(a)-p)/p+a.flow+rnd(-.055,.055)+ev+n*rnd(0,.02);ch=Math.max(n?-.03:-.2,Math.min(.2,ch));
  if(ch>=.2)say(`【ストップ高】${a.name} が値幅の上限まで上がりました`);if(ch<=-.2)say(`【ストップ安】${a.name} が値幅の下限まで下がりました`);
  const vol=rnd(60,180)*(1+Math.max(0,a.growth)*4)*(1+Math.abs(ev)*8)*(1+n*3)+a.vol;
  const path=makeBar(a,day,ch,vol);a.flow=0;a.vol=0;return path}
function fresh(){
  const st={day:1,apps:[],pending:PENDING.slice(),bots:[],me:{cash:10000,pos:{},start:10000,realized:0,bbUsed:0,bbWeek:0,bbDay:-1,lock:[]},news:[{day:1,t:'市場が開きました。'+SEED.length+'銘柄が取引できます。'}],myApp:null};
  S=st;
  st.apps=SEED.map((a,i)=>mkApp(a,i,-60));
  for(let d=-60;d<=0;d++)st.apps.forEach(a=>{a.lastUpd=d;stepApp(a,d,true)});
  st.apps.filter(a=>a.name!=='アンタ').slice(-2).forEach(a=>{a.proxy=true;a.verified=false;a.devX=a.ex?a.ex[0].split('（')[0]:'@dev'});
  st.bots=mkBots(BOT_N,st);
  if(typeof ensureSelf==='function')ensureSelf(st);return st}
const FEE=.005,KEEP=.5;
let lastFill=null;
function depth(a){return Math.min(200000,60000+400*holders(a))}
const UPL=1,DNL=.5;
function prevC(a){const B=a.bars;return B.length>1?B[B.length-2].c:(B[0]?B[0].o:last(a))}
function quote(a,q,imp=1){const p=last(a),R=depth(a)/imp,Y=R/p,pc=prevC(a);
  if(q>0){const pmax=pc*(1+UPL),maxQ=Math.max(0,Math.floor(Y*(1-Math.sqrt(p/pmax))-1e-9));
    if(q>maxQ)return{err:maxQ>0?`ストップ高（前日比+100%）をこえるため、いま買えるのは最大${maxQ}株です`:'ストップ高です。きょうはこれ以上買えません',maxQ};
    const g=R*q/(Y-q),np=p*Math.pow(Y/(Y-q),2),fee=Math.max(1,Math.ceil(g*FEE));return{g,fee,tot:g+fee,avg:g/q,np,r:np/p-1,maxQ}}
  const n=-q,pmin=pc*(1-DNL),maxQ=Math.max(0,Math.floor(Y*(Math.sqrt(p/pmin)-1)+1e-9));
  if(n>maxQ)return{err:maxQ>0?`ストップ安（前日比−50%）をこえるため、いま売れるのは最大${maxQ}株です`:'ストップ安です。きょうはこれ以上売れません',maxQ};
  const g=R*n/(Y+n),np=p*Math.pow(Y/(Y+n),2),fee=Math.max(1,Math.ceil(g*FEE));return{g,fee,tot:g-fee,avg:g/n,np,r:np/p-1,maxQ}}
function trade(who,a,q,imp=1){
  if(who!==S.me){const px=last(a),cost=px*q;if(q>0&&who.cash<cost)return'コインが足りません';
    const h=who.pos[a.id]||{q:0,c:0};if(q<0&&h.q<-q)return'持っている株数より多くは売れません';
    if(q>0){h.c+=cost;h.q+=q}else{const cp=h.c*(-q)/h.q;h.c-=cp;h.q+=q}
    who.cash-=cost;if(h.q===0)delete who.pos[a.id];else who.pos[a.id]=h;
    a.flow=Math.max(-.12,Math.min(.12,a.flow+imp*Math.max(-.06,Math.min(.06,q*px/10000*.04))));a.vol+=Math.abs(q);return''}
  const h=who.pos[a.id]||{q:0,c:0};if(q<0&&h.q<-q)return'持っている株数より多くは売れません';
  const Q=quote(a,q,imp);if(Q.err)return Q.err;if(q>0&&who.cash<Q.tot)return`コインが足りません（手数料こみで ${fmt(Math.ceil(Q.tot))}コイン必要）`;
  const p0=last(a);
  if(q>0){h.c+=Q.tot;h.q+=q;who.cash-=Q.tot}
  else{const cp=h.c*(-q)/h.q;if(!isMine(a.id))S.me.realized=(S.me.realized||0)+Q.tot-cp;h.c-=cp;h.q+=q;who.cash+=Q.tot}
  if(h.q===0)delete who.pos[a.id];else who.pos[a.id]=h;
  const b=a.bars[a.bars.length-1];if(b){b.c=+Q.np.toFixed(1);b.h=Math.max(b.h,b.c);b.l=Math.min(b.l,b.c);b.v+=Math.abs(q)}
  a.pd=(a.pd||0)+(1-KEEP)*Math.log(Q.np/p0);a.vol+=Math.abs(q);
  lastFill={q,avg:Q.avg,fee:Q.fee,tot:Q.tot,r:Q.np/p0-1,np:Q.np};return''}
function invProfit(){let u=0;for(const id in S.me.pos){if(isMine(id))continue;const h=S.me.pos[id];u+=h.q*last(S.apps[id])-h.c}return (S.me.realized||0)+u}
function bbCap(){return Math.round(300+Math.max(0,invProfit())*.5)}
function bbLeft(){const wk=Math.floor(S.day/7);if(S.me.bbWeek!==wk){S.me.bbWeek=wk;S.me.bbUsed=0}return Math.max(0,bbCap()-(S.me.bbUsed||0))}
function locked(id){return (S.me.lock||[]).filter(x=>S.day<x.d+7&&(id==null||x.id==null||x.id===id)).reduce((t,x)=>t+x.q,0)}
const MY_MAX=3;
function myIds(){const L=(S.myApps||[]).slice();if(S.myApp!=null&&!L.includes(S.myApp))L.push(S.myApp);return L}
function isMine(id){return myIds().includes(+id)}
function myLive(){return myIds().filter(id=>{const a=S.apps[id];return a&&!a.rejected&&!a.delisted})}
const LIST_MAX=100,LIST_FEE=1000,DL_NOUPD=90,DL_LOW=30,DL_LOWDAYS=28;
const live=()=>S.apps.filter(a=>S.day>=a.ipo&&!a.delisted);
const listedN=()=>S.apps.filter(a=>!a.delisted&&!a.waiting).length;
function delist(a,why){a.delisted=S.day;const px=last(a);for(const w of [S.me,...S.bots]){const h=w.pos[a.id];if(!h)continue;w.cash+=h.q*px;if(w===S.me&&!isMine(a.id))S.me.realized=(S.me.realized||0)+h.q*px-h.c;delete w.pos[a.id]}
 news(`【上場廃止】${a.name}（${a.code}）が上場廃止になりました（${why}）。株主には最後の株価 ${fmt(px,1)} でコインを返しました`)}
function demoApps(){const N=new Set(SEED.concat(PENDING).map(x=>x[0]).filter(n=>!URLS[n]));return S.apps.filter(a=>N.has(a.name)&&!a.delisted&&!realUrl(a)&&!a.owner&&!a.byAdmin&&!isMine(a.id))}
function delistCheck(){for(const a of live()){if(S.day===a.ipo)continue;a.lowDays=last(a)<DL_LOW?(a.lowDays||0)+1:0;
  if(S.day-a.lastUpd>=DL_NOUPD)delist(a,`${DL_NOUPD}日間アップデートなし`);else if(a.lowDays>=DL_LOWDAYS)delist(a,`株価${DL_LOW}未満が${DL_LOWDAYS}日続いた`)}
 // 枠が空いたら順番待ちを上場させる（ユーザーのアプリが先）
 for(const a of S.apps.filter(x=>x.waiting)){if(listedN()>=LIST_MAX)break;a.waiting=false;a.ipo=S.day+1;news(`【上場予定】枠が空いたので ${a.name}（${a.univ}）が明日上場します`)}}
function holders_client(a){let n=0;for(const b of S.bots)if(b.pos[a.id])n++;if(S.me.pos[a.id])n++;return n+Math.round(a.reviews/12)}
const BOT_N=100,BIMP=.3;
const NEWD=14;
function nb(a){const g=S.day-a.ipo;return a.bars&&a.bars.length&&g>=0&&g<NEWD?1-g/NEWD:0}
function tgt(a){const f=fair(a);if(!a.bars||!a.bars.length)return f;const g=S.day-a.ipo;if(g<0||g>=NEWD*2)return f;const top=Math.max(f,a.bars[0].o)*(1+.03*Math.min(g,NEWD));if(g<NEWD)return top;const w=(g-NEWD)/NEWD;return top*(1-w)+f*w}
const BTYPE={momo:['流行追い',22],news:['ニュース派',12],value:['割安狙い',12],contra:['逆張り',8],hold:['ガチホ',12],ipo:['新規上場好き',8],fan:['推し活',10],noise:['気まぐれ',16]};
const BNM=['ゆうと','さくら','ケン','ミナ','ハル','リコ','そら','あおい','れん','ひなた','こはる','たくみ','ゆい','かい','めい','しゅん','りん','だいち','もも','そうた','なぎ','いつき','ちひろ','けいた','ゆず','あさひ','みお','りく','ほのか','こうき','つむぎ','はると','しおり','ゆうま','あかり','そうま','かのん','るい','まひろ','とわ'];
const BDS={momo:['波乗り','早耳','バズ追い','トレンド'],news:['速報','情報通','ニュース'],value:['割安','堅実','目利き'],contra:['逆張り','あまのじゃく'],hold:['ガチホ','長期','握力'],ipo:['初値','IPO','新規'],fan:['推し','応援','箱推し'],noise:['気分屋','ふらっと','なんとなく']};
const pickOne=A=>A[Math.floor(Math.random()*A.length)];
function pickW(A,f){if(!A.length)return null;let t=0;const w=A.map(x=>{const v=Math.max(.01,f(x));t+=v;return v});let r=Math.random()*t;for(let i=0;i<A.length;i++){r-=w[i];if(r<=0)return A[i]}return A[A.length-1]}
function mkBot(i,st,used){const ks=Object.keys(BTYPE),style=pickW(ks,k=>BTYPE[k][1]);let name,k=0;
 do{name=pickOne(BDS[style])+(Math.random()<.5?'の':'')+pickOne(BNM)+(k>3?k:'');k++}while(used.has(name));used.add(name);
 const whale=Math.random()<.04,us=[...new Set(st.apps.map(a=>a.univ))],univ=pickOne(us);
 return{name,style,ai:1,cash:whale?rnd(18000,25000)|0:rnd(4000,12000)|0,pos:{},act:rnd(.25,.8),risk:rnd(.06,.22)*(whale?.6:1),tp:rnd(.1,.35),sl:rnd(-.4,-.15),univ,whale,fav:[]}}
function mkBots(n,st){const used=new Set();return Array.from({length:n},(_,i)=>mkBot(i,st,used))}
function upgradeBots(st){if(st.bots.length>=BOT_N&&st.bots[0].act)return;const used=new Set(st.bots.map(b=>b.name)),bonus=(st.day-1)*500;
 st.bots.forEach((b,i)=>{if(b.act)return;const nb=mkBot(i,st,new Set());Object.assign(b,{ai:1,style:b.style==='rand'?'noise':b.style,act:nb.act,risk:nb.risk,tp:nb.tp,sl:nb.sl,univ:nb.univ,fav:[]});b.cash+=bonus});
 while(st.bots.length<BOT_N){const b=mkBot(st.bots.length,st,used);b.cash+=Math.round(bonus*.5);st.bots.push(b)}}
function botsAct(){const L=live();if(!L.length)return;
 const mood=L.reduce((t,a)=>t+chg(a),0)/L.length;S.mood=mood;
 const hot=[...L].sort((p,q)=>chg(q)-chg(p)).slice(0,5),cold=[...L].sort((p,q)=>chg(p)-chg(q)).slice(0,5),loud=[...L].sort((p,q)=>vol1(q)-vol1(p)).slice(0,5);
 const newsy=L.filter(a=>a.ev&&a.ev.d>=S.day-1),good=newsy.filter(a=>a.ev.v>0),fresh=L.filter(a=>nb(a)>0),fN=fresh.reduce((m,a)=>Math.max(m,nb(a)),0);
 const hc={};for(const b of S.bots)for(const id in b.pos)hc[id]=(hc[id]||0)+1;const pop=a=>1+(hc[a.id]||0)*.6;
 const herd=S.herd!=null?L.find(a=>a.id===S.herd):null,buys={};let big=0;
 for(const b of S.bots){b.cash+=500;
  if(Math.random()>Math.min(.95,b.act*(1+mood*6)))continue;
  // 売り：利確・狼狽売り・タイプ別
  for(const id in b.pos){const a=S.apps[id];if(!a||a.delisted||S.day<a.ipo||!a.bars.length)continue;const h=b.pos[id],r=last(a)/(h.c/h.q)-1;let sell=0;
   if(nb(a)){if(Math.random()<.12)trade(b,a,-Math.max(1,Math.floor(h.q*.2)),BIMP);continue}
   if(r>b.tp&&Math.random()<(b.style==='hold'||b.style==='fan'?.08:.5))sell=Math.ceil(h.q*(b.style==='hold'?.3:.6));
   else if(r<b.sl&&Math.random()<(mood<-.02?.6:.2))sell=h.q;
   else if(b.style==='momo'&&chg(a)<-.05&&Math.random()<.5)sell=Math.ceil(h.q/2);
   else if(b.style==='news'&&a.ev&&a.ev.d>=S.day-1&&a.ev.v<0)sell=h.q;
   else if(b.style==='contra'&&r>.15)sell=h.q;
   else if(b.style==='noise'&&Math.random()<.12)sell=Math.ceil(h.q/2);
   if(sell>0)trade(b,a,-Math.min(sell,h.q),BIMP)}
  // 買い：目に入った銘柄から（注目・人気に寄る）
  let a=null;
  if(fresh.length&&(b.style==='ipo'||Math.random()<.2+.4*fN))a=pickW(fresh,x=>1+nb(x)*4+pop(x)*.3);
  else if(herd&&Math.random()<.18)a=herd;
  else switch(b.style){
   case'momo':a=pickW(Math.random()<.7?hot:loud,x=>pop(x)*(1+Math.max(0,chg(x))*10));break;
   case'news':a=good.length?pickW(good,pop):(Math.random()<.3?pickW(loud,pop):null);break;
   case'value':{const c=Array.from({length:5},()=>pickOne(L));a=c.sort((p,q)=>fair(q)/last(q)-fair(p)/last(p))[0];if(fair(a)<last(a)*1.05)a=null;break}
   case'contra':a=pickW(cold,x=>1+Math.max(0,-chg(x))*10);break;
   case'hold':a=pickW(L.filter(x=>x.rating>=3.3),x=>pop(x)*x.rating);if(a&&b.pos[a.id]&&Math.random()<.5)a=null;break;
   case'ipo':a=fresh.length?pickW(fresh,pop):null;break;
   case'fan':{b.fav=(b.fav||[]).filter(id=>L.some(x=>x.id===id));if(b.fav.length<2){const c=pickW(L.filter(x=>x.univ===b.univ).concat(L),pop);if(c&&!b.fav.includes(c.id))b.fav.push(c.id)}const id=pickOne(b.fav);a=L.find(x=>x.id===id);break}
   default:a=Math.random()<.5?pickW(L,pop):pickOne(L)}
  if(!a||!a.bars.length)continue;
  const budget=b.cash*b.risk*(1+Math.max(-.6,Math.min(1,mood*5))),q=Math.floor(budget/last(a));
  if(q>0&&!trade(b,a,q,BIMP)){buys[a.id]=(buys[a.id]||0)+1;if(q*last(a)>=5000&&big<1&&Math.random()<.5){big++;news(`【大口買い】AI投資家「${b.name}」が ${a.name} を ${fmt(q)}株 買いました`)}}}
 // 群れ：きょう一番買われた銘柄は明日も買われやすい
 let top=null,tn=0;for(const id in buys)if(buys[id]>tn){tn=buys[id];top=+id}S.herd=tn>=4?top:null;
 if(S.herd!=null&&tn>=12&&S.herdNews!==S.herd&&S.day-(S.herdDay||-9)>=3){S.herdNews=S.herd;S.herdDay=S.day;const a=S.apps[S.herd];news(`【人気集中】${a.name} にAI投資家の買いが集中（${tn}人）`)}
 // 株主数の節目
 for(const a of L){const n=(hc[a.id]||0);a.hm=a.hm||0;for(const m of [10,25,50])if(n>=m&&a.hm<m){a.hm=m;news(`【株主${m}人突破】${a.name} の株主が${m}人を超えました`)}}}
function value(w){let v=w.cash;for(const id in w.pos)v+=w.pos[id].q*last(S.apps[id]);return v}
function nextDay(animate){
  S.day++;S.me.cash+=500;botsAct();
  for(const a of live()){a.views+=Math.round(rnd(3,12)+a.growth*40);a.opens+=Math.round(a.views*a.ctr*.05)}
  let path=null;
  for(const a of S.apps){if(S.day<a.ipo||a.delisted)continue;if(S.day===a.ipo&&!a.bars.length){makeBar(a,S.day,rnd(-.05,.25),rnd(300,600));news(`【新規上場】${a.name}（${a.univ}）が本日上場。初値がつきました`);continue}
    if(a.pd){const lb=a.bars[a.bars.length-1];if(lb){lb.c=+(lb.c*Math.exp(-a.pd)).toFixed(1);lb.h=Math.max(lb.h,lb.c);lb.l=Math.min(lb.l,lb.c)}a.pd=0}
    const p=stepApp(a,S.day,false);if(a.id===sel)path=p}
  if(S.day%7===0){news('【決算】今週の数字が出ました。実力（星・伸び・更新）が株価に反映されます');S.apps.forEach(a=>{if(!a.bars.length||a.delisted)return;const b=a.bars[a.bars.length-1];b.c=+(b.c+(fair(a)-b.c)*.15).toFixed(1);b.h=Math.max(b.h,b.c);b.l=Math.min(b.l,b.c)})}
  delistCheck();
  (S.me.vh=S.me.vh||[]).push([S.day,Math.round(value(S.me))]);if(S.me.vh.length>120)S.me.vh.shift();
  if(S.day%4===0&&S.pending.length&&listedN()<LIST_MAX){const a=mkApp(S.pending.shift(),S.apps.length,S.day+1);S.apps.push(a);news(`【上場予定】${a.name}（${a.univ}）が明日上場します`)}
  save();renderAll(animate?path:null)}
const chg=a=>{const B=a.bars;return B.length>1?B[B.length-1].c/B[B.length-2].c-1:0};
const vol1=a=>a.bars.length?a.bars[a.bars.length-1].v:0;
function realUrl(a){return a.url&&/^https:\/\//.test(a.url)?a.url:''}
const GR={N:{w:58,q:1,n:'ノーマル'},R:{w:28,q:2,n:'レア'},SR:{w:11,q:3,n:'激レア'},UR:{w:3,q:5,n:'神レア'}},GCOST=300,GMAX=5,RK=['N','R','SR','UR'];
const BETS=[{m:1,c:300},{m:3,c:900,lv:2,v:20000},{m:10,c:3000,lv:3,v:50000},{m:30,c:9000,lv:4,v:150000}];
const ASSET_T=[[20000,1],[50000,2],[100000,3],[200000,5]];
const gLv=()=>1+Math.floor((S.me.trades||0)/3);
const gAssetB=()=>{const v=value(S.me);let b=0;for(const[t,n]of ASSET_T)if(v>=t)b=n;return b};
const gMax=()=>5+Math.min(5,gLv()-1)+gAssetB();
function gachaPool(){const R=live().filter(x=>realUrl(x));return R.length?R:live()}
function pickStock(r){const P=gachaPool(),M=P.filter(x=>!isMine(x.id)),L=(M.length?M:P).sort((p,q)=>last(q)-last(p)),n=L.length,h=Math.ceil(n/2),rnd=(a,b)=>L[Math.min(n-1,a+Math.floor(Math.random()*Math.max(1,b-a)))];
 // 株価の順位で決める: 神=株価1位 / 激レア=2〜4位 / レア=5位〜上位半分 / ノーマル=下位半分
 if(r==='UR')return L[0];if(r==='SR')return rnd(1,Math.min(4,n));if(r==='R')return rnd(Math.min(4,n-1),Math.max(h,5));return rnd(h,n)}
function rollR(){let x=Math.random()*100;for(const k of RK){x-=GR[k].w;if(x<0)return k}return'N'}
const ch=p=>Math.random()<p;
const SELF=['アプリ株式市場','慶應大','#0a1324','株',0,'学生アプリに株価がつく。無料コインで目利き勝負',4.8,64,12,.28,'web'];
function ensureSelf(st){if(st.apps.some(a=>a.name===SELF[0]))return;const prev=S;S=st;const a=mkApp(SELF,st.apps.length,st.day);a.self=true;a.verified=true;
 stepApp(a,st.day,true);a.lastUpd=st.day;a.log=[{v:'1.0',day:st.day,n:'上場しました（URLを貼るだけ・7操作）'}];st.apps.push(a);
 st.news.unshift({day:st.day,t:'【新規上場】アプリ株式市場が、アプリ株式市場に上場しました',id:a.id});S=prev}
function feeNow(){return(S.inv||S.apps.length<LIST_MAX)?0:LIST_FEE}
const ADMIN_H='31fae6ae9124937c17fb0ffda053c1abcd185a0e7ca777c72f0d6fad168161a4',OWN_SALT='appkabu-own-v1',OWNER_SHARES=100;
const IOS=/iPhone|iPad|Macintosh/.test(navigator.userAgent),PK_L=IOS?'Face IDで保存':'指紋・顔認証で保存',SAVE_BONUS=5000;
function heldList(){return Object.entries(S.me.pos||{}).map(([id,h])=>({a:S.apps.find(x=>String(x.id)===String(id)),h})).filter(o=>o.a&&o.h&&o.h.q>0)}
function holders(a){let n=0;for(const b of S.bots)if(b.pos[a.id])n++;return n+(a.hn||0)+Math.round((a.reviews||0)/12)}
return {setS:x=>{S=x},getS:()=>S,lastFill:()=>lastFill,holders,UPL,DNL,nb,tgt,NEWD,addPlay,plays7,makeBar,nextDay,trade,quote,mkBots,upgradeBots,ensureSelf,fresh,rollR,pickStock,GR,BETS,gMax,gLv,value,heldList,invProfit,bbCap,bbLeft,locked,rvCalc,rvInit,listedN,feeNow,mkApp,LIST_MAX,fair,live,chg,news,last,addRv,OWNER_SHARES,LIST_FEE,SAVE_BONUS,rnd,depth,MY_MAX,myIds,isMine,myLive,demoApps,delist};
}
