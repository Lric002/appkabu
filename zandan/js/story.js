// 話の中身：アイテムの場所、敵の出る場所、書類。数字や文章はここだけ直せば変わる
export const DOCS={
  n1:{t:'警備日誌',b:'二十三時四十分。\n第三病棟から悲鳴。見に行った同僚が戻らない。\n\n停電で電気錠は全部止まっている。機械室の配電盤に合うヒューズがあれば、電気は戻るはずだ。\n予備は第三病棟の事務机にあったと思う。病棟の鍵は診察室。\n\n頭を撃て。胴を撃っても、あいつらは起き上がる。'},
  n2:{t:'診察メモ',b:'患者の脈はない。体温は二十一度。\nそれなのに、歩いている。\n\n足をつぶせば立てなくなる。だが、はってでも来る。'},
  n3:{t:'看護師の申し送り',b:'手術室の扉は四けたの番号で開きます。\n先生は忘れっぽいので、番号は「小夜ちゃんが運ばれてきた時刻」にしたそうです。\n\n時刻は第三病棟の入院記録（壁の白い板）で確認してください。\n停電のあいだは番号を押しても開きません。'},
  n4:{t:'小夜の絵日記',b:'きょうも いんちょう先生が おちゅうしゃを しにきた。\n\n先生の右うでは このまえより おおきくなっていた。\nなかで なにかが うごいていた。'},
  n5:{t:'院長の手記',b:'成功だ。右腕の組織は、撃たれても数分で元に戻る。\nただし、赤く光る袋だけは別だ。あれが破れると、体が言うことをきかなくなる。\n\nカードはここに置いていく。私はもう、エレベーターのある搬送ホールから出られそうにない。'},
};
// type: ammo 拳銃弾 / shell 散弾 / heal 止血スプレー / key / doc / shotgun
export const ITEMS=[
  ['a1','ammo',10,1.95,.745,7.1],['d1','doc','n1',1.05,.745,7.2],['h1','heal',1,4.4,.42,10],
  ['kward','key','ward',7.35,.745,6.15],['d2','doc','n2',6.75,.745,6.2],['a2','ammo',8,6.5,0,10.9],['h2','heal',1,11.35,.62,7.2],
  ['a3','ammo',8,13.55,.875,6.35],['h3','heal',1,14.9,0,9.4],
  ['a4','ammo',10,22.1,1.06,8.1],['d3','doc','n3',20.9,1.06,8.12],['a5','ammo',6,18.3,.89,10.6],
  ['a6','ammo',6,19.6,.89,12.6],['a7','ammo',10,26.9,.89,5.2],
  ['kfuse','key','fuse',2.05,.745,20.25],['d4','doc','n4',2.05,.745,20.95],['a8','ammo',10,10.5,.62,16.8],['h4','heal',1,7.6,.62,24.6],
  ['a9','ammo',8,33,0,9],['s0','shell',2,28.9,0,8.8],
  ['sg','shotgun',4,23.95,.63,20.05],['s1','shell',4,21,1.0,17.6],['s2','shell',4,24.6,.56,19.2],['h5','heal',1,21,1.0,19.2],
  ['a10','ammo',10,17.4,.865,20.55],['s3','shell',4,18.9,.89,23],
  ['kcard','key','card',22.1,.745,-2.25],['d5','doc','n5',21.6,.745,-2.2],['s4','shell',5,19.6,.405,-.6],['h6','heal',1,18.3,.48,-.2],['a11','ammo',12,24.8,0,-3.2],
  ['s5','shell',4,26.2,.92,21.6],['s6','shell',4,36.3,0,24.6],['a12','ammo',16,31.3,.89,22.1],['h7','heal',1,27,0,27.6],['h8','heal',1,35.8,0,18.6],['s7','shell',4,29.6,0,28.4],
];
export const KEYNAME={ward:'第三病棟の鍵',fuse:'ヒューズ',dir:'院長室の鍵',card:'院長のカード'};
// 敵。g は出てくるきっかけ（0=最初から）
export const FOES={
  c1:{g:0,x:14.4,z:13.2,yaw:1.6,state:'eat',model:'m1'},c1b:{g:0,x:14.9,z:13.75,yaw:1.4,state:'corpse',model:'f2',side:1},
  w1:{g:0,x:15,z:10.2,yaw:3.1,model:'m2'},e1:{g:0,x:10.9,z:9.9,yaw:.3,model:'f1'},
  n1:{g:0,x:23.4,z:10.2,yaw:-2,model:'g1'},n2:{g:0,x:19.6,z:9.3,yaw:.4,state:'corpse',model:'g1',side:-1},
  v1:{g:0,x:26.2,z:3.6,yaw:0,model:'m3'},m1:{g:0,x:34.2,z:9.2,yaw:2.2,model:'m1'},
  p1:{g:0,x:4.5,z:24.9,yaw:Math.PI,state:'lie',bedY:.70,bedOut:[0,-2.1],model:'g1',scripted:1},p2:{g:0,x:10.5,z:24.9,yaw:Math.PI,state:'lie',bedY:.70,bedOut:[0,-2.1],model:'g1',scripted:1},p3:{g:0,x:8.4,z:22,yaw:1,model:'f3'},p4:{g:0,x:7.6,z:18.6,yaw:2,state:'corpse',model:'m2',side:-1},
  o1:{g:0,x:16.2,z:20,yaw:0,state:'lie',bedY:1.0,bedOut:[-1.3,0],model:'g1',type:'runner',scripted:1},
  k1:{g:'key',x:9,z:13,yaw:Math.PI,aware:true,state:'chase',model:'f3'},
  q1:{g:'power',x:33.6,z:13.6,yaw:-1.5,aware:true,state:'chase',model:'m2'},q2:{g:'power',x:28.6,z:13.2,yaw:1.5,aware:true,state:'chase',model:'f1'},q3:{g:'power',x:22,z:13.7,yaw:1.5,aware:true,state:'chase',model:'g1'},
  s1:{g:'gun',x:21.4,z:13.4,yaw:0,aware:true,state:'chase',model:'m1'},s2:{g:'gun',x:19.6,z:14.2,yaw:0,aware:true,state:'chase',model:'f2'},s3:{g:'gun',x:26,z:13.4,yaw:0,aware:true,state:'chase',model:'m3'},
  t1:{g:'card',x:26,z:4.4,yaw:Math.PI,aware:true,state:'chase',model:'m3'},t2:{g:'card',x:26.6,z:7.5,yaw:Math.PI,aware:true,state:'chase',model:'g1',type:'runner'},t3:{g:'card',x:25.8,z:9.5,yaw:Math.PI,aware:true,state:'chase',model:'f2'},
  b1:{g:'dock',x:31.2,z:26.2,yaw:Math.PI,state:'idle',model:'m3',type:'boss',scale:1.36,scripted:1},
  b2:{g:'rage',x:27,z:28,yaw:Math.PI,aware:true,state:'chase',model:'g1',type:'runner'},b3:{g:'rage',x:35.6,z:28,yaw:Math.PI,aware:true,state:'chase',model:'m2'},b4:{g:'rage',x:36,z:20,yaw:Math.PI,aware:true,state:'chase',model:'f3'},
};
