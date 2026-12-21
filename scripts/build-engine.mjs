// mobile 版の HTML からゲームのしくみ（株価・ボット・売買・ガチャ）だけを取り出して、サーバー用のモジュールにする
import fs from 'fs';import * as acorn from 'acorn';import * as walk from 'acorn-walk';
const [,,htmlPath,outPath]=process.argv;
const html=fs.readFileSync(htmlPath,'utf8');
const src=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function nextDay('));
const ast=acorn.parse(src,{ecmaVersion:2022});
let body=ast.body;const blk=body.find(n=>n.type==='BlockStatement');if(blk)body=[...body.filter(n=>n!==blk),...blk.body];
const decl=new Map();
for(const n of body){const names=[];if(n.type==='FunctionDeclaration')names.push(n.id.name);else if(n.type==='VariableDeclaration')for(const d of n.declarations)walk.full(d.id,x=>{if(x.type==='Identifier')names.push(x.name)});for(const k of names)decl.set(k,n)}
const refs=n=>{const s=new Set();walk.full(n,x=>{if(x.type==='Identifier')s.add(x.name)});return s};
const ROOTS='addPlay,plays7,nb,tgt,nextDay,trade,quote,mkBots,upgradeBots,ensureSelf,fresh,rollR,pickStock,GR,BETS,gMax,gLv,value,holders,heldList,invProfit,bbCap,bbLeft,locked,rvCalc,rvInit,listedN,feeNow,mkApp,LIST_MAX,fair,live,chg,news,addRv,OWNER_SHARES,LIST_FEE,SAVE_BONUS,MY_MAX,myIds,isMine,myLive,demoApps,delist'.split(',');
const STUB=new Set('$,toast,renderAll,renderAcct,save,show,closeSheet,openSheet,setChart,liveChart,animateBar,nudge'.split(','));
const need=new Set();const q=[...ROOTS];
while(q.length){const k=q.shift();if(need.has(k)||STUB.has(k)||!decl.has(k))continue;need.add(k);for(const r of refs(decl.get(k)))if(decl.has(r)&&!need.has(r))q.push(r)}
const nodes=[...new Set([...need].map(k=>decl.get(k)))].sort((a,b)=>a.start-b.start);
let code=nodes.map(n=>src.slice(n.start,n.end)).join('\n');
code=code.replace('function holders(','function holders_client(').replace(/if\(window\.__gforce\)\{[^}]*\}/,'');
const exp=['UPL','DNL','nb','tgt','NEWD','addPlay','plays7','makeBar','nextDay','trade','quote','mkBots','upgradeBots','ensureSelf','fresh','rollR','pickStock','GR','BETS','gMax','gLv','value','heldList','invProfit','bbCap','bbLeft','locked','rvCalc','rvInit','listedN','feeNow','mkApp','LIST_MAX','fair','live','chg','news','last','addRv','OWNER_SHARES','LIST_FEE','SAVE_BONUS','rnd','depth','MY_MAX','myIds','isMine','myLive','demoApps','delist'].filter(k=>need.has(k));
const out=`// 自動生成：scripts/build-engine.mjs（手で直さない）
export function makeEngine(){
const $=()=>null,toast=()=>{},renderAll=()=>{},renderAcct=()=>{},save=()=>{},show=()=>{},closeSheet=()=>{},openSheet=()=>{},setChart=()=>{},liveChart=()=>{},animateBar=()=>{},nudge=()=>{};
const window={};
${code}
function holders(a){let n=0;for(const b of S.bots)if(b.pos[a.id])n++;return n+(a.hn||0)+Math.round((a.reviews||0)/12)}
return {setS:x=>{S=x},getS:()=>S,lastFill:()=>lastFill,holders,${exp.join(',')}};
}
`;
fs.writeFileSync(outPath,out);console.log('engine',need.size,'decls',out.length,'bytes; missing exports:',['SAVE_BONUS','last','depth','addRv'].filter(k=>!need.has(k)).join(','));
