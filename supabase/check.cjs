// Read-only deployment check. This never registers guests or writes scores.
const assert=require('node:assert/strict');
async function check(config,request=fetch){
  const {project,publishableKey}=config;
  if(!/^[a-z0-9]{20}$/.test(project)||!/^sb_publishable_[A-Za-z0-9_-]{20,}$/.test(publishableKey))
    throw Error('Set the project ref and publishable key in src/leaderboard.json first.');
  async function read(path,method='GET'){
    const res=await request('https://'+project+'.supabase.co'+path,{
      method,redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{apikey:publishableKey,Accept:'application/json','Content-Type':'application/json'},
      body:method==='POST'?'{}':undefined
    });
    if(!res.ok)throw Error(path+' returned HTTP '+res.status);
    return res.json();
  }
  const auth=await read('/auth/v1/settings');
  if(auth.external?.anonymous_users!==true||auth.disable_signup)
    throw Error('Enable anonymous sign-ins and allow new users in WANTED Auth settings.');
  const data=await read('/rest/v1/rpc/wanted_rankings','POST');
  assert.deepEqual(Object.keys(data).sort(),['cleared','mine','score']);
  assert.deepEqual(data.mine,{});
  for(const k of ['score','cleared']){
    const rows=data[k];
    assert(Array.isArray(rows)&&rows.length<=20,'Incorrect list size');
    rows.forEach((r,i)=>{
      assert.deepEqual(Object.keys(r).sort(),['cleared','frames','kills','mine','name','rank','score']);
      assert.equal(r.rank,i+1);assert.equal(r.mine,false);
      assert.match(r.name,/^[A-Z0-9 ._-]{1,10}$/);
      assert(['score','cleared','kills','frames'].every(f=>Number.isSafeInteger(r[f])&&r[f]>=0));
      assert(r[k]>0&&(i===0||rows[i-1][k]>=r[k]),'Unexpected leaderboard order');
    });
  }
  return [data.score.length,data.cleared.length];
}
if(require.main===module){
  check(require('../src/leaderboard.json')).then(([points,levels])=>{
    console.log('Guest sign-in enabled. Public rankings returned',points,'scores and',levels,'level records.');
  }).catch(e=>{console.error('Leaderboard check failed.',e.message);process.exitCode=1;});
}
module.exports=check;
