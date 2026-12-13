'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const engine=path=>new Function(fs.readFileSync(path,'utf8')+';return Game')();
const G=engine('engine.js'),previous=process.argv[2]?engine(process.argv[2]):null;
let n=0,boltsChanged=0,prior;
for(let level=1;level<=1000;level++){
  const spec=G.tuning(level);
  assert.equal(spec.packs,level<=8?3:4);
  assert(spec.quota>=.35&&spec.quota<=.82);
  assert(spec.duration>=2.7*G.HZ&&spec.duration<=5.5*G.HZ);
  if(prior){
    assert(spec.duration<=prior.duration);
    assert(spec.speed>=prior.speed&&spec.ratio>=prior.ratio);
    assert(spec.units>=prior.units&&spec.sight>prior.sight);
    if(spec.sections===prior.sections)assert(spec.quota>=prior.quota);
  }
  prior=spec;
  if(!previous)continue;
  for(let part=0;part<spec.sections;part++){
    const a=previous.makeCity(level,part),b=G.makeCity(level,part);
    const unchanged=['grid','starts','money','wraps','spawn','exit','back','budget'];
    for(const key of unchanged)assert.deepEqual(b[key],a[key],level+'/'+part+' '+key);
    for(const i of a.roads){
      if(a.pickups[i]===b.pickups[i])continue;
      assert.equal(a.pickups[i],3);assert.equal(b.pickups[i],1);boltsChanged++;
    }
    assert.equal(b.total,a.total+a.spec.packs-b.spec.packs);
    n++;
  }
}
console.log('PASS 1,000 levels of speed, police pressure, HOT supply and goal checks');
if(previous)console.log('Compared',n,'routes and cash placements,',boltsChanged,'bolts replaced with lines');
if(process.argv[3]&&process.argv[4]){
  const [a,b]=process.argv.slice(3,5).map(f=>JSON.parse(fs.readFileSync(f,'utf8')));
  const key=r=>[r.profile,r.seed,r.level].join('/');
  const complete=d=>new Set(d.filter(r=>r.phase==='clear').map(key));
  const ca=complete(a),cb=complete(b);
  const summary=rows=>{
    const sum=k=>rows.reduce((x,r)=>x+r[k],0);
    return {n:rows.length,seconds:Math.round(sum('frames')/60/rows.length),
      hot:Math.round(100*sum('hot')/sum('frames')),
      protected:Math.round(100*(sum('hot')+sum('safe'))/sum('frames')),
      hits:+(sum('hits')/rows.length).toFixed(1)};
  };
  for(const [l,h] of [[1,5],[6,10],[11,15],[16,20],[21,25],[26,30],[31,40],[41,60],[26,60]]){
    const filter=r=>ca.has(key(r))&&cb.has(key(r))&&r.level>=l&&r.level<=h;
    console.log(l+'–'+h,summary(a.filter(filter)),summary(b.filter(filter)));
  }
}
