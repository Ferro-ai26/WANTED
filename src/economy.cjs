'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const Game=new Function(fs.readFileSync('engine.js','utf8')+';return Game')();
const {parts,Run}=Game;
const fullCost=parts.reduce((total,p)=>total+p.prices.reduce((a,b)=>a+b),0);
assert.equal(fullCost,29800);
// Independent cash boundary checks at every tier, in the first garage.
for(const [k,p] of parts.entries()){
  const g=new Run();g.phase='garage';g.cleared=1;
  for(const [rank,price] of p.prices.entries()){
    g.wallet=price-1;
    const before=g.stat(k);
    assert.equal(g.offer(k).price,price);
    assert(!g.buy(g.offer(k)));assert.equal(g.ranks[k],rank);
    g.wallet++;
    const quote=g.offer(k);
    assert(!g.buy({...quote,price:0}));
    assert(g.buy(quote));assert(!g.buy(quote));
    assert.equal(g.wallet,0);assert.equal(g.ranks[k],rank+1);
    assert.equal(g.stat(k),p.values[rank+1]);assert(g.stat(k)>before);
  }
  assert.equal(g.offer(k).reason,'Maxed');assert.equal(g.offer(k).price,null);
  assert(!g.buy(g.offer(k)));assert.equal(g.score,0);
}
// Settle each level's actual unique bundles, including all sections and revisits.
// No time estimates here. The separate route simulation handles driving.
function progress(rate,plan){
  const g=new Run(),firstMax={},milestones=[];
  let possible=0;
  while(!g.maxed){
    const level=g.level;assert(level<60);g.steer(1);
    const available=g.areas.reduce((sum,a)=>sum+a.map.money.length,0);
    possible+=available;
    let left=Math.floor(possible*rate)-g.earned/100;
    for(let p=0;p<g.areas.length;p++){
      if(p)g.transfer(p);
      const m=g.map;
      for(const j of m.money){
        if(!left)break;
        const prior=g.wallet;
        Object.assign(g.player,{x:j%m.w,y:Math.floor(j/m.w)});
        g.collect(j);g.collect(j);left--;
        assert.equal(g.wallet,prior+100);
      }
      g.area.open=true;
    }
    assert.equal(left,0);assert.equal(g.levelCash,g.areas.reduce((n,a)=>n+a.bags*100,0));
    g.finish();g.garage();
    while(!g.maxed){
      const candidates=parts.map((_,k)=>g.offer(k)).filter(q=>q.price!==null);
      if(plan==='spread')candidates.sort((a,b)=>a.rank-b.rank||a.price-b.price);
      if(plan==='engine')candidates.sort((a,b)=>a.k-b.k);
      if(plan==='save'&&g.earned<fullCost)break;
      const offer=candidates[0];
      if(offer.price>g.wallet)break;
      assert.equal(offer.reason,'');
      assert(g.buy(offer));
      if(g.ranks[offer.k]===4)firstMax[offer.k]=level;
    }
    const spent=g.ranks.reduce((n,r,k)=>n+parts[k].prices.slice(0,r).reduce((a,b)=>a+b,0),0);
    assert.equal(g.wallet+spent,g.earned);
    if([1,3,5,10,15,17,18].includes(level))milestones.push([level,g.earned,g.ranks.reduce((a,b)=>a+b)]);
    if(rate===1&&level===17)assert.equal(g.earned,27700);
    if(!g.maxed)g.nextLevel();
  }
  return {level:g.level,firstEngine:firstMax[0],milestones};
}
for(const [rate,expected] of [[1,18],[.8,22],[.6,28],[.4,40]]){
  for(const plan of ['spread','engine','save']){
    const result=progress(rate,plan);
    assert.equal(result.level,expected);
    if(plan==='engine'&&rate===1)assert.equal(result.firstEngine,4);
    if(rate===1)console.log(plan,result.milestones);
  }
  console.log('All three spending plans at',rate*100+'%', 'complete by',expected);
}
console.log('Every price boundary, stat effect and max tier passed');
