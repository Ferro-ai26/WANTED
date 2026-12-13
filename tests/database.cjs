// Ephemeral PostgreSQL with the minimal auth contract provided by Supabase.
const {PGlite}=require('@electric-sql/pglite');
const fs=require('node:fs'),path=require('node:path');
const {randomUUID}=require('node:crypto');
async function database(){
  const db=new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  `);
  const sql=fs.readFileSync(path.resolve(__dirname,'../supabase/migrations/202612130001_wanted.sql'),'utf8');
  await db.exec(sql);
  await db.exec(sql);
  let pending=Promise.resolve();
  // PGlite uses one connection. Serialize identity changes even if HTTP tests
  // issue requests concurrently from separate browser contexts.
  function serial(fn){
    const result=pending.then(fn);pending=result.catch(()=>{});return result;
  }
  function user(){
    return serial(async()=>{
      const id=randomUUID();
      await db.query('insert into auth.users(id) values ($1)',[id]);
      return id;
    });
  }
  function as(id,sql,args=[]){
    return serial(async()=>{
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);
      await db.exec('set role '+(id?'authenticated':'anon'));
      try{return (await db.query(sql,args)).rows[0]?.result;}
      finally{await db.exec('reset role');}
    });
  }
  function submit(id,row){
    return as(id,'select public.wanted_submit($1,$2,$3,$4,$5,$6,$7) as result',
      ['p_run','p_name','p_score','p_cleared','p_frames','p_kills','p_rules'].map(k=>row[k]));
  }
  function rankings(id){return as(id,'select public.wanted_rankings() as result');}
  return {user,as,submit,rankings,db};
}
const run=(p_name,score,levels=1,frames=16000,kills=0)=>({
  p_run:randomUUID(),p_name,p_score:score,p_cleared:levels,p_frames:frames,p_kills:kills,p_rules:'neon-3.4'
});
module.exports={database,run};
