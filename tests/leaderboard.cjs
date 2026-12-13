const assert=require('node:assert/strict');
const {database,run}=require('./database.cjs');
const check=require('../supabase/check.cjs');
(async()=>{
  const {user,as,submit,rankings,db}=await database();
  try{
    const one=await user(),two=await user();
    assert.deepEqual(await rankings(),{score:[],cleared:[],mine:{}});
    await assert.rejects(submit(null,run('ANON',1230)),/permission denied/);
    for(const who of [null,one]){
      await assert.rejects(as(who,'select * from wanted_private.bests'),/permission denied/);
      await assert.rejects(as(who,'delete from wanted_private.runs'),/permission denied/);
    }
    const good=run('Cabbie',34000,2);
    assert.equal(await submit(one,good),'improved');
    assert.equal(await submit(one,good),'duplicate');
    assert.equal(await submit(one,run('CABBIE',25800,4)),'improved');
    assert.equal(await submit(one,run('CABBIE',25000,3)),'unchanged');
    const both=await rankings(one);
    assert.equal(both.score.length,1);assert.equal(both.cleared.length,1);
    assert.equal(both.mine.score.score,34000);assert.equal(both.mine.cleared.cleared,4);
    assert.equal(both.mine.cleared.score,25800);assert.equal(both.mine.score.name,'CABBIE');
    assert.equal(await submit(two,run('CABBIE',34000,3)),'improved');
    assert.equal((await rankings(one)).mine.score.rank,2);
    assert.equal(await submit(one,run('CABBIE',34000,3,15000)),'improved');
    assert.equal((await rankings(one)).mine.score.rank,1);
    assert.equal(await submit(two,run('CABBIE',34000,3,15000,1)),'improved');
    assert.equal((await rankings(one)).mine.score.rank,2);
    const zero=await user();
    assert.equal(await submit(zero,run('ROOKIE',10,0,10)),'improved');
    assert.equal((await rankings(zero)).mine.cleared,undefined);
    for(const fake of [run('BAD',0),run('BAD',1234),run('BAD',-100),run('BAD',2000000000),
        run('BAD',15000,2,99),run('BAD',5000,9),run('BAD',4000,1,400,300),
        run('BAD',1000,0,-20),run('BAD',5000,-10),{...good,p_rules:'practice'}])
      assert.equal(await submit(await user(),fake),'invalid');
    for(const name of ['BAD<IMG>','CABTAXICAB1','F.U.C.K','...',''])
      assert.equal(await submit(await user(),run(name,2000)),'invalid_name');
    const fast=await user();
    for(let i=0;i<6;i++)assert.equal(await submit(fast,run('FAST',2010+i*10)),'improved');
    assert.equal(await submit(fast,run('FAST',2100)),'slow_down');
    await db.query("update wanted_private.runs set created_at=created_at-interval '61 seconds' where player=$1",[fast]);
    assert.equal(await submit(fast,run('FAST',2100)),'improved');
    for(let i=0;i<25;i++)await submit(await user(),run('DRIVER '+i,40000+i*100,5,25000));
    const top=await rankings(one);
    assert.equal(top.score.length,20);assert.equal(top.cleared.length,20);
    assert.equal(top.mine.score.rank,27);assert.equal(top.mine.cleared.rank,26);
    assert.equal(top.score[0].score,42400);
    assert.deepEqual(top.score.map(r=>r.rank),Array.from({length:20},(_,i)=>i+1));
    const publicRows=await rankings();
    assert.deepEqual(publicRows.mine,{});assert(publicRows.score.every(r=>!r.mine));
    assert(!JSON.stringify(publicRows).includes(one));
    assert.deepEqual(Object.keys(publicRows.score[0]).sort(),['cleared','frames','kills','mine','name','rank','score']);
    console.log('PASS SQL access, validation, duplicate and throttle, separate bests, ties, top 20 and own rank');
    // Exercise the deployment check without touching a live user or board.
    const config={project:'a'.repeat(20),publishableKey:'sb_publishable_'+'a'.repeat(32)};
    const transport=(enabled,rows)=>async(url,options)=>{
      assert.equal(options.headers.apikey,config.publishableKey);
      if(url.endsWith('/auth/v1/settings')){
        assert.equal(options.method,'GET');
        return Response.json({external:{anonymous_users:enabled},disable_signup:false});
      }
      assert(url.endsWith('/rest/v1/rpc/wanted_rankings'));
      assert.equal(options.method,'POST');
      return Response.json(rows);
    };
    await assert.rejects(check({},transport(true,publicRows)),/publishable/);
    await assert.rejects(check(config,transport(false,publicRows)),/anonymous/);
    await assert.rejects(check(config,transport(true,top)));
    assert.deepEqual(await check(config,transport(true,publicRows)),[20,20]);
    console.log('PASS read-only release check, missing setup, disabled sign-in and data leak detection');
    // Validate the envelope against actual game totals from completed and partial simulated runs.
    for(const f of process.argv.slice(2)){
      const rows=JSON.parse(require('node:fs').readFileSync(f,'utf8'));
      let uid,total,frames,kills;
      for(const r of rows){
        if(r.level===1){total=frames=kills=0;}
        if(r.level%6===1)uid=await user();
        total+=r.score;frames+=r.frames;kills+=r.kills;
        const outcome=await submit(uid,run('ROUTE',total,r.level-(r.phase==='clear'?0:1),frames,kills));
        assert(['improved','unchanged'].includes(outcome),r.profile+' '+r.seed+' '+r.level+' '+outcome);
      }
      console.log('PASS',rows.length,'simulated run results within score bounds');
    }
  }finally{await db.close();}
})().catch(e=>{console.error(e.message,e.stack.slice(0,540));process.exitCode=1;});
