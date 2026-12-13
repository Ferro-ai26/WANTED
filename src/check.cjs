const fs=require('fs'),assert=require('node:assert/strict');
const G=new Function(fs.readFileSync('engine.js','utf8')+';return Game')();
console.time('check');
const {Run,makeCity,tuning,cell,distances,sort}=G;
const tol=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
let sections=0;
let minDensity=1,maxDensity=0,tiles=0,cashCount=0;
for(let l=1;l<=1000;l++){
 let bags=0;
 assert.equal(tuning(l).sections,l<6?1:l<11?2:l<21?3:4);
 assert.equal(tuning(l).district,l>=26?5:Math.floor((l-1)/5));
 for(let p=0;p<tuning(l).sections;p++){
 const m=makeCity(l,p),n=makeCity(l,p);
 sections++;
 assert.equal(m.w,l<=5?37:l<=10?41:45);assert.equal(m.h,21);
 assert.equal(m.money.length,m.budget);bags+=m.money.length;
 assert(m.money.every(i=>m.pickups[i]===2));
 if(p){assert(m.dirs[m.back].length===1);assert(m.grid[m.backNeck]);}
 assert.deepEqual(m.grid,n.grid);assert.deepEqual(m.pickups,n.pickups);assert.deepEqual(m.starts,n.starts);
 const ds=distances(m,m.spawn);
 assert(m.roads.every(i=>ds[i]>=0));assert(m.dirs[m.exit].length===1);
 assert(m.next[m.exit].includes(m.neck));
 assert.equal(m.dirs[m.spawn].length,4);
 const junction=m.next[m.neck].find(i=>i!==-1&&i!==m.exit);
 assert.equal(m.dirs[junction].length,3);
 assert(m.dirs[junction].includes(0)&&m.dirs[junction].includes(2));
 assert(!m.pickups[m.neck]&&!m.pickups[m.exit]&&!m.pickups[m.spawn]);
 assert.equal(new Set(m.starts).size,m.spec.units);
 for(const i of m.starts)assert(ds[i]>=9);
 let cash=0,heat=0;
 for(let i=0;i<m.size;i++){
   if(m.pickups[i]){assert(ds[i]>0);m.pickups[i]===3?heat++:cash++;}
   if(m.grid[i]){
    if(!m.ports.has(i))assert(m.dirs[i].length>=2);
    if(!m.pickups[i]&&!m.ports.has(i))assert(m.next[i].every(n=>n<0||m.pickups[n]));
   }
 }
 assert.equal(cash,m.total+m.budget);assert.equal(heat,m.spec.packs);assert(cash>=m.goal);
 const den=cash/(m.roads.length-1-m.ports.size-heat);
 minDensity=Math.min(minDensity,den);maxDensity=Math.max(maxDensity,den);
 tiles+=m.roads.length;cashCount+=cash;
 }assert.equal(bags,tuning(l).bundles);
}
assert.equal(sections,3965);console.log('1000 levels validated', {sections,minDensity,maxDensity,tiles,cashCount});
for(const l of [1,5,10,15,20,30,100,1000,50000]){
 const m=makeCity(l);
 for(const i of m.roads)for(let d=0;d<4;d++){
  const x=i%m.w,y=Math.floor(i/m.w);
  function car(){return {x,y,dir:-1,queued:d,toCenter:0,angle:0};}
  const dest=m.next[i][d],a=car();
  G.advance(m,a,.64);
  if(dest<0){assert(a.x===x&&a.y===y&&a.dir===-1);continue;}
  a.queued=(d+2)%4;G.advance(m,a,.64);
  tol(a.x,x);tol(a.y,y);
  for(const rate of [1,1.22,1.2*1.22]){
   const v=m.spec.speed*rate/60;
   for(const s of [1,3]){
    const b=car(),q=(d+s)%4;
    G.advance(m,b,v);b.queued=q;
    const n=Math.floor(1/v)+1;
    for(let k=1;k<n;k++){G.advance(m,b,v);assert(Number.isInteger(b.x)||Number.isInteger(b.y));assert(m.grid[cell(m,b)]);}
    const expected=m.next[dest][q]>=0?q:m.next[dest][d]>=0?d:-1;
    const rem=n*v-1;
    tol(b.x,dest%m.w+rem*(G.DX[expected]||0));
    tol(b.y,Math.floor(dest/m.w)+rem*(G.DY[expected]||0));
   }
  }
 }
}
console.log('Normal, HOT, reversal, dead ends, wraps and centered turns passed');
function driveOne(g,target){
 const m=g.map,p=g.player,ds=g.field(target);
 let limit=1800;
 while(cell(m,p)!==target||p.toCenter>.0001){
   if(g.phase!=='drive'&&g.phase!=='ready')break;
   const speed=g.speed/60;
   const i=cell(m,p);
   if(p.toCenter<=speed+1e-6){
     if(i===target){if(m.ports.has(target))g.step();return;}
     const d=m.dirs[i].find(d=>ds[m.next[i][d]]===ds[i]-1);
     if(d==null)throw Error('no direction');
     g.steer(d);
   }
   g.step();
   if(m!==g.map)break;
   if(--limit<=0)throw Error('too long');
 }
}
let base;
for(const fps of [30,60,120,144]){
 let g=new Run(), state={rem:0},count=0;g.steer(2);
 for(let f=0;f<fps*24;f++){
  G.fixedTick(state,1/fps,()=>{if(count===100)g.steer(3);if(count===360)g.steer(0);if(count===570)g.steer(1);g.step();count++});
 }
 assert.equal(count,24*60);
 const data=[g.player,g.cops,g.score,g.lives,g.frames,g.hot,g.count];
 if(base)assert.deepEqual(data,base);base=data;
}
console.log('Identical simulation at 30, 60, 120 and 144 FPS');
let g=new Run();
const cash=()=>{g.pickups[g.map.spawn]=1;g.collect(g.map.spawn)};
for(let i=0;i<40;i++)cash();assert.equal(g.mult,5);assert.equal(g.score,1040);
g.phase='drive';g.area.cops=[];for(let i=0;i<300;i++)g.step();assert.equal(g.mult,1);
g.hit();assert.equal(g.lifeProgress,0);assert.equal(g.lives,2);
for(let i=0;i<G.lifeGoal(2);i++)cash();assert.equal(g.lives,3);
g.pickups[g.map.spawn]=3;g.collect(g.map.spawn);assert.equal(g.hot,330);for(let i=0;i<330;i++)g.step();assert.equal(g.hot,0);
const a={cleared:3,score:8000,frames:250,kills:1},b={...a,cleared:4,score:7000},c={...b,score:8000};
assert.equal(sort('score',[a,b])[0],a);assert.equal(sort('cleared',[a,b])[0],b);assert.equal(sort('score',[a,c])[0],c);
console.log('Scoring, combo timeout, life award, HOT time and both rankings passed');
console.timeEnd('check');
