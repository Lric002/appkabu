import postgres from 'postgres';
let sql=null;
export function db(){
  if(sql)return sql;
  const E=process.env,k=Object.keys(E);
  // 連携の名前の付け方（接頭辞つき等）が違っても見つけられるようにする
  const url=E.POSTGRES_URL||E.DATABASE_URL||E[k.find(x=>/(^|_)(POSTGRES_URL|DATABASE_URL)$/.test(x))]||E[k.find(x=>/POSTGRES.*URL|DATABASE.*URL/.test(x)&&/^postgres/.test(E[x]||''))];
  if(!url)throw new Error('POSTGRES_URL が設定されていません');
  // Supabase のプール（transaction モード）向けに prepare を切る
  sql=postgres(url,{prepare:false,max:3,idle_timeout:20,connect_timeout:10,ssl:url.includes('localhost')?false:'require'});
  return sql;
}
export function setDb(x){sql=x}
let ready=false;
export async function migrate(q){
  if(ready)return;
  // 2回目以降のコールドスタートは1回の問い合わせで済ませる
  try{const r=(await q`select to_regclass('public.notices') as t`)[0];if(r&&r.t){ready=true;return}}catch(e){}
  await q`create table if not exists market(id int primary key,doc jsonb not null,ver bigint not null default 0,tick_at bigint not null default 0,updated_at timestamptz not null default now())`;
  await q`create table if not exists users(id text primary key,tok text not null,doc jsonb not null,created_at timestamptz not null default now(),updated_at timestamptz not null default now())`;
  await q`create table if not exists owner_codes(code text primary key,app_id int not null,created_at timestamptz not null default now(),expires_at timestamptz not null,used_by text,used_at timestamptz)`;
  await q`create table if not exists gift_codes(code text primary key,coins int not null default 0,app_id int,shares int not null default 0,max_uses int not null default 1,uses int not null default 0,note text,created_at timestamptz not null default now(),expires_at timestamptz not null)`;
  await q`create table if not exists gift_uses(code text not null,user_id text not null,used_at timestamptz not null default now(),primary key(code,user_id))`;
  // 株主の声・通報・お知らせ（notices は最後に作る。上の確認で「全部できている」の目印に使う）
  await q`create table if not exists voices(id serial primary key,app_id int not null,user_id text not null,nick text not null,kind text not null,body text not null,day int not null,reply text,reply_day int,done_note text,done_day int,reports int not null default 0,hidden boolean not null default false,dev_hidden boolean not null default false,created_at timestamptz not null default now())`;
  await q`create index if not exists voices_app on voices(app_id,id desc)`;
  await q`create index if not exists voices_user on voices(user_id,created_at)`;
  await q`create table if not exists voice_reports(voice_id int not null,user_id text not null,created_at timestamptz not null default now(),primary key(voice_id,user_id))`;
  await q`create table if not exists notices(id serial primary key,user_id text not null,app_id int not null,voice_id int not null,kind text not null,read boolean not null default false,created_at timestamptz not null default now())`;
  await q`create index if not exists notices_user on notices(user_id,id desc)`;
  // Supabase の公開API（anonキー）から直接読めないように RLS をオン（ポリシーなし＝全拒否。サーバーはテーブル所有者なので通る）
  for(const t of ['market','users','owner_codes','gift_codes','gift_uses','voices','voice_reports','notices']){try{await q.unsafe(`alter table ${t} enable row level security`)}catch(e){}}
  ready=true;
}
