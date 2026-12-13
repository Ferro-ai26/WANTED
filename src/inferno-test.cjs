'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const G=new Function(fs.readFileSync('engine.js','utf8')+';return Game')();
const {Run,cell,CFG,tuning}=G;
function garage(level,testing=false){
  const g=new Run(()=>{},level,testing);
  g.phase='garage';g.wallet=50000;g.ranks.fill(4);g.kingpin=true;
  return g;
}
function buy(g,k,expected){
  const q=g.offer(k),w=g.wallet;
  assert.equal(q.price,expected);assert.equal(q.reason,'');
  assert(g.buy(q));assert(!g.buy(q));assert.equal(g.wallet,w-(g.testing?0:expected));
}
function finish(g){
  while(!g.last){
    g.area.open=true;g.transfer(g.part+1);
  }
  g.area.open=true;g.finish();g.garage();assert.equal(g.phase,'garage');
}
for(const l of [1,6,11,21,25,26,30,31,100,1000,1000000,9999999]){
  const g=new Run(()=>{},l),s=tuning(l);
  assert.equal(g.spec.inferno,l>=26);assert.equal(g.spec.sections,g.areas.length);
  if(l>=26){
    assert.equal(s.district,5);assert.equal(s.sections,4);
    assert(s.fire<tuning(l+1).fire&&s.hold<tuning(l+1).hold&&s.sight<tuning(l+1).sight);
    assert(s.recover>tuning(l+1).recover);
  }
  assert(g.areas.every(a=>a.map.h===21&&a.map.w<=45));
  assert(g.areas.every(a=>new Set(a.map.wraps).size===a.map.wraps.length));
}
{
  const g=garage(24);assert(!g.tierII);
  for(const k of [11,12]){assert(!g.buy(g.offer(k)));assert.equal(g.offer(k).reason,'Tier II only');}
  buy(g,8,2000);buy(g,9,1500);g.nextLevel();
  assert.equal(g.hot,180);assert.equal(g.shieldHits,1);g.steer(1);finish(g);
  assert.equal(g.level,25);assert(g.tierII&&!g.shield&&!g.hot);
  const offer=g.offer(11);g.wallet=7499;assert(!g.buy(offer));assert.equal(g.wallet,7499);
  g.wallet=7500;buy(g,11,7500);assert.equal(g.wallet,0);assert(g.card);assert(!g.buy(g.offer(11)));
  g.nextLevel();assert.equal(g.level,26);assert(g.card);g.steer(1);finish(g);
  assert(g.card);assert.equal(g.offer(11).reason,'Equipped');assert(!g.buy(g.offer(11)));
}
{
  const g=garage(53);g.ranks[0]=3;
  for(const k of [7,8,9,10,11,12])assert(!g.buy(g.offer(k)));
  buy(g,0,2100);assert(g.tierII);buy(g,10,0);assert(!g.kingpin&&g.tierII);
  g.wallet=90000;
  for(const price of [5000,6000,7000,8000,9000,9000]){
    g.lives=4;buy(g,7,price);assert.equal(g.lives,6);
  }
  buy(g,7,4500);assert.equal(g.lives,7);assert(!g.buy(g.offer(7)));
}
for(const testing of [true,false]){
  const g=garage(testing?26:25,testing);assert(g.tierII);
  for(const [k,price] of [[8,3500],[9,2500],[11,7500],[12,1500]]){
    const w=g.wallet;if(!testing){g.wallet=price-1;assert(!g.buy(g.offer(k)));g.wallet=w;}
    buy(g,k,price);assert(!g.buy(g.offer(k)));
  }
  g.nextLevel();assert.equal(g.hot,360);assert.equal(g.level,26);
  for(let i=0;i<120;i++)g.step();assert.equal(g.hot,360);
  g.steer(3);g.combo=20;g.mult=3;g.clock=20;g.hit();
  assert(g.insured&&g.shieldHits===1&&g.lives===3);g.area.open=true;g.transfer(1);
  assert(g.insured&&g.shieldHits===1&&g.card&&g.hot===360);g.hit();assert(!g.shield);
  g.hit();assert(!g.insured&&g.lives===2&&g.mult===3&&g.combo===20&&g.clock===g.comboTicks);
  g.hit();assert(g.lives===1&&g.combo===0&&g.mult===1);
  g.area.open=true;g.transfer(2);g.area.open=true;g.area.overtime=247;
  assert.equal(g.forward,'TO D');assert.equal(g.backward,'TO B');assert(!g.last);
  g.score=2000455;g.active=454;g.kills=12;g.levelCash=1300;g.wallet+=1300;g.earned=17900;
  g.cops[0].hp=1;g.cops[1].down=69;g.cops[1].hp=0;g.shots.push({x:4,y:9});
  for(const a of g.areas){
    a.pickups[a.map.money[0]]=0;a.count=a.open?a.map.goal:0;a.bags=1;
    a.report={place:32};a.radio=4;a.cops[0].target=5;a.cops[0].memory=19;
  }
  g.hit();assert.equal(g.phase,'arrest');assert.equal(g.lives,0);
  const areas=g.areas,active=g.area;
  const snapshot=()=>JSON.stringify([g.score,g.earned,g.wallet,g.levelCash,g.damage,g.frames,g.active,g.level,g.part,g.kills,g.ranks,g.kingpin,
    g.areas.map(a=>[a.count,a.open,a.overtime,a.bags,a.pickups,a.map.grid,a.cops.map(c=>[c.hp,c.x,c.y,c.dir,c.down,c.wait])])]);
  const copy=snapshot();
  for(let i=0;i<200;i++){g.steer(1);g.step();}
  assert.equal(snapshot(),copy);assert(g.revive());assert(!g.revive());
  assert(!g.card&&g.phase==='ready'&&g.lives===1&&g.returning&&g.inv===180);
  assert.equal(cell(g.map,g.player),g.map.spawn);assert.equal(g.player.dir,-1);
  assert.equal(g.area,active);assert.equal(g.areas,areas);assert.equal(g.letter,'C');
  assert(!g.alert&&!g.seen&&!g.shots.length&&!g.hot&&!g.combo);
  for(const a of g.areas)assert(!a.radio&&!a.report&&a.cops.every(c=>!c.memory&&!c.react&&!c.seen&&c.target===-1));
  for(let i=0;i<350;i++)g.step();
  assert.equal(g.inv,180);assert.equal(snapshot(),copy);
  g.steer(2);g.step();assert(!g.returning&&g.phase==='drive'&&g.inv===179);
  g.hit();assert.equal(g.phase,'arrest');assert(!g.revive());
}
{
  const g=garage(25);buy(g,12,1500);g.nextLevel();g.steer(1);
  g.combo=41;g.mult=5;g.clock=1;g.step();
  assert(!g.insured&&g.mult===5&&g.clock===g.comboTicks);g.clock=1;g.step();
  assert.equal(g.mult,1);assert.equal(g.lives,3);
  finish(g);buy(g,12,1500);buy(g,8,3500);g.nextLevel();g.steer(0);finish(g);
  assert(!g.insured&&!g.shield);
  const fresh=new Run();assert(!fresh.card&&!fresh.insured&&!fresh.kingpin&&!fresh.wallet&&!fresh.maxed);
}
console.log('PASS endless districts, tier boundaries, cash, equipment lifetimes, insurance, arrest and exact section restore');
