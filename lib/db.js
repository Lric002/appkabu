import postgres from 'postgres';
let sql=null;
export function db(){
  if(sql)return sql;
  const url=process.env.POSTGRES_URL||process.env.DATABASE_URL;
  if(!url)throw new Error('POSTGRES_URL が設定されていません');
  // Supabase のプール（transaction モード）向けに prepare を切る
  sql=postgres(url,{prepare:false,max:3,idle_timeout:20,connect_timeout:10,ssl:url.includes('localhost')?false:'require'});
  return sql;
}
export function setDb(x){sql=x}
let ready=false;
export async function migrate(q){
  if(ready)return;
  await q`create table if not exists market(id int primary key,doc jsonb not null,ver bigint not null default 0,tick_at bigint not null default 0,updated_at timestamptz not null default now())`;
  await q`create table if not exists users(id text primary key,tok text not null,doc jsonb not null,created_at timestamptz not null default now(),updated_at timestamptz not null default now())`;
  await q`create table if not exists owner_codes(code text primary key,app_id int not null,created_at timestamptz not null default now(),expires_at timestamptz not null,used_by text,used_at timestamptz)`;
  // Supabase の公開API（anonキー）から直接読めないように RLS をオン（ポリシーなし＝全拒否。サーバーはテーブル所有者なので通る）
  for(const t of ['market','users','owner_codes']){try{await q.unsafe(`alter table ${t} enable row level security`)}catch(e){}}
  ready=true;
}
