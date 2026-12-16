# 本番版をつくる： mobile/index.html → site/index.html
# 試作専用の機能（隠し無制限ガチャ・期間限定イベント・テスト用フック）を外し、
# 本番用のOGP・CSP・クリックジャッキング対策を入れる。
import re,sys,os
D=os.path.dirname(os.path.abspath(__file__))
s=open(os.path.join(D,'site-src/mobile.html'),encoding='utf-8').read()
head=open(os.path.join(D,'head_ogp.html'),encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    if s.count(a)!=cnt: sys.exit(f'NOT FOUND ({s.count(a)}): {a[:80]}')
    s=s.replace(a,b)
# 1) タイトルとOGP
t0=s.index('<title>');t1=s.index('</title>',t0)+8;s=s[:t0]+head+s[t1:]
s=re.sub(r"const PUB='[^']*'","const PUB='https://appkabu.vercel.app/'",s,count=1)
# サーバーと同期する
# 旧リンク（GitHub Pages）から来た人は本番（Vercel）へ
s=s.replace("<head>","<head><script>if(location.hostname.endsWith('github.io'))location.replace('https://appkabu.vercel.app/'+location.search+location.hash)</script>",1)
rep("const API=null;","const API=location.hostname.endsWith('github.io')?null:'/api';")
# 2) セキュリティ：CSP を厳しく、フレーム埋め込み禁止
csp=("default-src 'none'; script-src 'self' 'unsafe-inline' https://itunes.apple.com; style-src 'self' 'unsafe-inline'; "
     "img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'none'; worker-src 'none'; "
     "manifest-src 'self'; media-src 'self' data: blob:; form-action 'none'; base-uri 'none'; object-src 'none'; upgrade-insecure-requests")
s=re.sub(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">',f'<meta http-equiv="Content-Security-Policy" content="{csp}">',s,count=1)
rep('<head>','<head>\n<script>if(window.top!==window.self){try{window.top.location.replace(window.self.location.href)}catch(e){document.documentElement.style.display="none"}}</script>')
# 3) 試作専用の機能を外す
rep("const FEVER_UNTIL=Date.parse('2026-12-14T08:47:00Z'),EVT=()=>Date.now()<FEVER_UNTIL,","const FEVER_UNTIL=0,EVT=()=>false,")
rep("const GOD=()=>{if(EVT())return true;try{return localStorage.getItem('as_gacha_unlim')==='1'}catch(e){return false}};","const GOD=()=>false;")
i=s.index("{let n=0,tm=null;$('gTitle').onclick=");j=s.index("$('gSpin').onclick=spin;",i);s=s[:i]+"/* 隠し無制限モードは本番では無し */"+s[j:]
rep("function rollR(){if(window.__gforce){const k=window.__gforce;window.__gforce=null;return k}","function rollR(){")
rep("P=Object.assign(planG(r),window.__gp||{});window.__gp=null;","P=planG(r);")
# 4) 表記
rep("※試作です。アプリ・数字・人物はすべて架空。","※見本のアプリと数字をふくみます。")
rep("アップデートを出した（試作用）","アップデートを出した")
rep("本番では、貼ったURLから自動で読み込みます（試作では手動）。","URLから自動で入らないときは、ここで選んでください。")
rep("toast('機種変更しても、同じ方法で続きから遊べます（試作なので本当の登録はしていません）')","toast('この端末に保存しました。機種変更での引き継ぎは近日対応します')")
rep("toast((a.plat==='web'?'本番ではWebアプリが開きます':'本番ではApp Storeが開きます')+'（試作）')","toast('見本のアプリなので開けません')")
for need in ["$('gSpin').onclick=spin","$('gClose').onclick=closeGacha"]:
    assert need in s,need
for bad in ['__gforce','__gp','as_gacha_unlim\')===']:
    if bad in s: sys.exit('leftover '+bad)
open(os.path.join(D,'index.html'),'w',encoding='utf-8').write(s)
print('built',len(s))
