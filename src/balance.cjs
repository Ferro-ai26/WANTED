const fs=require('node:fs'),assert=require('node:assert/strict');
const G=new Function(fs.readFileSync('engine.js','utf8')+';return Game')();
const {Run,cell,tuning,CFG}=G;
const driveOne=new Function('cell',fs.readFileSync('check.cjs','utf8').split('function driveOne')[1].split('let base;')[0].replace('(g,target){','return function(g,target){'))(cell);
function drive(g,sweep=false){
  const m=g.map;
  let attempts=0;
  while(g.phase!=='arrest'&&(sweep?g.count<m.total||g.area.bags<m.budget:!g.open)){
    const ds=g.field(cell(m,g.player)),valid=m.roads.filter(i=>g.pickups[i]===1||sweep&&g.pickups[i]===2);
    const target=valid.reduce((a,b)=>ds[a]<ds[b]?a:b);
    driveOne(g,target);
    if(++attempts>m.total*2)throw Error('bad route');
  }
  if(g.phase!=='arrest')driveOne(g,m.exit);
}
function routes(l,sweep){
  const g=new Run(()=>{},l);
  for(const a of g.areas)a.cops=[];
  for(let part=0;part<g.areas.length;part++){
    assert.equal(g.part,part);drive(g,sweep);
    if(part===g.areas.length-1)break;
    assert.equal(g.part,part+1);assert.equal(g.phase,'drive');assert.equal(g.cleared,l-1);assert.equal(g.bonus,null);
    const saved=g.areas[part].count;
    for(let i=0;i<9;i++)g.step();
    driveOne(g,g.map.back);assert.equal(g.part,part);assert(g.open);
    assert.equal(g.count,saved);
    assert.equal(cell(g.map,g.player),g.map.exit);
    const credits=g.wallet,pts=g.score;
    for(let i=0;i<8;i++)g.step();driveOne(g,g.map.exit);assert.equal(g.part,part+1);
    assert.equal(g.wallet,credits);assert.equal(g.score,pts);
    assert.equal(cell(g.map,g.player),g.map.back);
  }
  assert.equal(g.phase,'clear');assert.equal(g.bonus.clear,l*500);assert.equal(g.bonus.clean,l*500);
  if(sweep){
    assert.equal(g.bonus.sweep,1000*l);assert.equal(g.wallet,g.spec.bundles*100);
  }
  const score=g.score;
  for(let j=0;j<500;j++){g.finish();g.step();}
  assert.equal(g.phase,'garage');assert.equal(g.score,score);assert.equal(g.cleared,l);
  const money=g.wallet;
  g.nextLevel();g.nextLevel();assert.equal(g.level,l+1);assert.equal(g.phase,'ready');assert.equal(g.wallet,money);
  console.log('Clear',l,sweep?'sweep':'quota',Math.round(g.frames/60)+'s',score,'pts',money,'cash');
}
for(const l of [1,5,6,10,11,13,20,21,25,26,30,1000])for(const s of [false,true])routes(l,s);
function shopTest(rate,expected){
  const g=new Run();let available=0,prior=0;
  while(!g.maxed){
    const l=g.level;assert(l<60);available+=g.spec.bundles;
    const collected=Math.floor(available*rate);
    g.wallet+=(collected-prior)*100;prior=collected;g.cleared=l;
    assert(!g.buy(g.offer(0)));g.phase='garage';
    assert(!g.buy(g.offer(7)));assert(!g.buy(g.offer(10)));
    const score=g.score;
    for(let j=0;j<4;j++)for(let k=0;k<7;k++){
      const o=g.offer(k);if(!o.reason){
        assert(g.ranks[k]<4);const w=g.wallet;
        assert(g.buy(o));assert(!g.buy(o));assert.equal(g.wallet,w-o.price);assert(g.wallet>=0);
      }
    }
    assert.equal(g.score,score);
    if(!g.maxed)g.nextLevel();
  }
  console.log('Full upgrades',rate,'level',g.level,'collected',prior*100,'spent',prior*100-g.wallet);
  assert.equal(g.level,expected);assert.equal(prior*100-g.wallet,29800);
  assert(g.kingpin);assert(!g.buy(g.offer(1)));assert(g.buy(g.offer(10)));assert(!g.kingpin);
  g.wallet=50000;
  const advanced=g.tierII;
  for(const cost of advanced?[5000,6000]:[3000,4000,5000,6000]){assert.equal(g.offer(7).price,cost);assert(g.buy(g.offer(7)));}
  assert(!g.buy(g.offer(7)));assert.equal(g.lives,7);
  assert(g.buy(g.offer(8)));assert(g.buy(g.offer(9)));assert(!g.buy(g.offer(8)));assert(!g.buy(g.offer(9)));
  g.nextLevel();assert.equal(g.hot,advanced?360:180);g.steer(0);if(advanced)g.hit();g.hit();assert.equal(g.lives,7);assert(!g.shield);
  g.hit();assert.equal(g.lives,6);assert.equal(g.inv,216);
  assert(new Run().ranks.every(n=>n===0));assert.equal(new Run().wallet,0);
}
for(const [rate,l] of [[1,18],[.8,22],[.6,28],[.4,40]])shopTest(rate,l);
{
  const g=new Run(()=>{},20);g.phase='drive';
  for(let i=0;i<6;i++){
    const c=g.cops[i];
    assert.equal(G.units[c.kind][2],c.hp);const hp=c.hp;
    for(let j=0;j<hp;j++)g.strike(c);
    g.strike(c);assert(c.down>0);assert.equal(g.kills,i+1);
  }
  assert.equal(g.score,4000);g.area.cops=[];for(let j=0;j<360;j++)g.step();assert.equal(g.chain,0);
  const i=g.map.money[0];g.player.x=i%g.map.w;g.player.y=Math.floor(i/g.map.w);
  g.collect(i);g.collect(i);assert.equal(g.wallet,100);assert.equal(g.score,4000);assert.equal(g.count,0);assert.equal(g.lifeProgress,0);
}
const stats=[];
for(const l of [1,3,5,6,8,10,11,13,15,16,20,25,30,40,50,100,1000]){
  const g=new Run(()=>{},l);
  g.ranks.fill(l<4?0:l<8?1:l<12?2:l<18?3:4);
  g.lives=l<4?3:5;
  for(let p=0;p<g.areas.length&&g.phase!=='arrest';p++)drive(g);
  stats.push([l,g.phase,g.lives,g.damage,Math.round(g.frames/60),g.levelCash,g.kills]);
}
console.table(stats);
