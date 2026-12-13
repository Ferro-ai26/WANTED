const fs=require('node:fs'),assert=require('node:assert/strict');
const G=new Function(fs.readFileSync('engine.js','utf8')+';return Game')();
const {Run,cell,apart}=G;
function place(m,c,i,d=-1){
  Object.assign(c,{x:i%m.w,y:Math.floor(i/m.w),dir:d,queued:-1,toCenter:0,from:i,to:i});
}
function longRoad(m,n){
  for(const i of m.roads){
    if(i%m.w+n>=m.w)continue;
    if(Array.from({length:n+1},(_,k)=>m.grid[i+k]).every(Boolean))return i;
  }
  throw Error('No long horizontal road');
}
{
  const g=new Run(),m=g.map,i=longRoad(m,4);
  // Base and upgraded cash pull, including seams, walls and ignored line markers.
  place(m,g.player,i);g.pickups[i+1]=2;g.collect(i+1);assert.equal(g.wallet,0);
  g.ranks[6]=4;g.collect(i+1);assert.equal(g.wallet,100);
  g.pickups[i+1]=1;g.collect(i+1);assert.equal(g.score,0);assert.equal(g.pickups[i+1],1);
  const side=m.w*m.wraps[0];place(m,g.player,side);g.pickups[side+m.w-1]=2;
  g.collect(side+m.w-1);assert.equal(g.wallet,200);
  const gap=m.roads.find(i=>i%m.w<m.w-1&&m.grid[i+m.w+1]&&!m.grid[i+1]&&!m.grid[i+m.w]);
  if(gap){place(m,g.player,gap);g.pickups[gap+m.w+1]=2;g.collect(gap+m.w+1);assert.equal(g.wallet,200);}
  assert.equal(g.count,0);
}
{
  const g=new Run(()=>{},20),m=g.map,i=longRoad(m,11),[commander]=g.cops;
  place(m,g.player,i,0);place(m,commander,i+9,2);g.area.cops=[commander];
  function fire(){
    g.hot=1;g.cool=0;g.hotTick();g.hot=0;
    for(let j=0;j<60;j++)g.hotTick();
  }
  fire();assert.equal(commander.hp,5);
  g.ranks[2]=2;g.ranks[1]=1;fire();assert.equal(commander.hp,3.5);
  g.transfer(1);g.transfer(0);assert.equal(g.cops[0].hp,3.5);
  place(m,g.player,i,0);g.ranks[1]=4;fire();assert.equal(commander.hp,.5);
  fire();assert(commander.down);assert.equal(g.kills,1);assert.equal(g.score,200);
  fire();assert.equal(g.kills,1);assert.equal(g.score,200);
  for(let j=0;j<commander.down-1;) {g.patrol();}
  g.patrol();assert(!commander.down);assert.equal(commander.hp,5);
  assert(g.field(cell(m,g.player))[cell(m,commander)]>=10);
  g.phase='drive';g.hit();assert.equal(g.chain,0);
}
{
  const g=new Run(()=>{},1),m=g.map;
  g.area.cops=[];g.ranks.fill(4);g.pickups[m.spawn]=3;g.collect(m.spawn);
  assert.equal(g.hot,450);
  g.pickups[m.spawn]=1;g.collect(m.spawn);assert.equal(g.clock,540);
  g.steer(0);g.step();g.steer(1);g.step();assert.equal(g.player.dir,1);
  assert.equal(g.player.x,m.spawn%m.w);assert.equal(g.player.queued,-1);
}
for(const l of [1,4,8,11,15,20,30,250,1000]){
  const g=new Run(()=>{},l),m=g.map;
  const deployed=new Set(g.cops.map(c=>c.kind));
  G.units.forEach((unit,i)=>assert.equal(deployed.has(i),l>=unit[1]));
  let sees=false;
  g.steer(1);g.ranks.fill(4);
  for(let step=0;step<2200;step++){
    if(step%21===0)g.steer((step/21)%4);
    g.inv=2;
    g.step();if(g.seen)sees=true;
    for(const c of g.cops){
      if(c.down)continue;
      assert(c.hp>0);assert(m.grid[cell(m,c)]);assert(!m.ports.has(cell(m,c)));
      for(const b of g.cops)if(!b.down&&b.id>c.id)assert(apart(m,b,c)>.68,'Police overlap at level '+l);
    }
  }
  if(!sees)console.log('No sighting in sample loop',l);
}
console.log('Cash pull, HOT duration, late turns, shot range, health, police spacing and spawn checks passed');
