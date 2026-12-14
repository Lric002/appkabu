export function send(res,code,obj){res.statusCode=code;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(obj))}
export async function body(req){if(req.body&&typeof req.body==='object')return req.body;
  let s='';for await(const c of req){s+=c;if(s.length>300000)throw new Error('too large')}try{return JSON.parse(s||'{}')}catch(e){return{}}}
// 同じサイトからの呼び出しだけ受け付ける（CSRF対策）
export function sameOrigin(req){const o=req.headers.origin;if(!o)return true;try{return new URL(o).host===req.headers.host}catch(e){return false}}
