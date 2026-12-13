'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const G=new Function(fs.readFileSync('engine.js','utf8')+';return Game')();
const {Run,contact,motion,cell}=G;
function stage(level=30){
  const events=[],g=new Run(type=>events.push(type),level);
  g.phase='drive';g.ranks.fill(4);g.inv=0;g.pickups.fill(0);
  const {x,y}=g.player,c=g.cops[0];g.area.cops=[c];
  const at=(v,dx,dy,dir,left=0)=>Object.assign(v,{x:x+dx,y:y+dy,dir,angle:dir*Math.PI/2,toCenter:left,queued:-1});
  return {g,events,at,p:g.player,c};
}
{
  // The near side of the taxi passed through the rear of a crossing patrol.
  const {g,events,at,p,c}=stage();
  at(p,-.82,0,0,.82);at(c,0,-.23,3,.77);
  for(let i=0;i<6;i++){g.step();assert(G.apart(g.map,p,c)>.58);}
  assert.equal(g.damage,1);assert.equal(events.filter(e=>e==='hit').length,1);
}
for(const [offset,hits] of [[.735,1],[.76,0],[1.2,0]]){
  // The taxi turns within the tick. At .735 both sampled endpoints are clear.
  const {g,at,p,c}=stage();
  at(p,-.01,0,0,.01);at(c,0,-offset,1,offset%1);c.memory=100;
  g.steer(1);assert(!contact(g.map,p,p,c,c));
  g.step();assert.equal(g.player.dir,1);
  assert(!contact(g.map,p,p,c,c));assert.equal(g.damage,hits);
}
{
  // A late turn rewinds the taxi to the intersection. Include this short
  // correction even if the cop is already moving away in the next tick.
  const {g,at,p,c}=stage();
  at(p,.19,0,0,.81);at(c,-.89,0,2,.11);c.memory=10;
  g.steer(3);assert.equal(p.x,g.map.spawn%g.map.w);
  g.step();assert.equal(p.dir,3);assert.equal(g.damage,1);assert(!p.snap);
}
{
  const {g,at,p,c}=stage();
  at(p,.22,0,0,.78);at(c,-1.32,0,2,.68);g.steer(2);
  g.step();assert.equal(p.dir,2);assert.equal(g.damage,0);
}
for(const sign of [-1,1]){
  const {g,p,c}=stage(1000),m=g.map,y=m.wraps[0];
  Object.assign(p,{x:sign>0?m.w-.61:-.39,y,dir:sign>0?0:2,toCenter:.61,angle:sign>0?0:Math.PI});
  Object.assign(c,{x:sign>0?.47:m.w-1.47,y,dir:sign>0?2:0,toCenter:.47,angle:sign>0?Math.PI:0});
  g.step();assert.equal(g.damage,1,'Tunnel seam');
  assert.equal(g.lives,2);
}
{
  const {g,p,c}=stage(),m=g.map;
  Object.assign(p,{x:m.w-.60,y:m.wraps[0],dir:0,toCenter:.6});
  Object.assign(c,{x:Math.floor(m.w/2),y:p.y,dir:2,angle:Math.PI,toCenter:.6});
  g.step();assert.equal(g.damage,0,'No sweep through the middle of a wrapped street');
}
for(const level of [1,6,11,21,26,40,100,1000]){
  const {g,p,c,at}=stage(level);g.ranks[0]=level<6?0:4;
  at(p,-.61,0,0,.61);at(c,.61,0,2,.61);
  for(let i=0;i<6;i++)g.step();
  assert.equal(g.damage,1);assert.equal(g.lives,2);
}
{
  // Contact with two units in the same tick is still a single hit.
  const {g,p,c,at}=stage();
  at(p,-.4,0,0,.4);at(c,.48,0,2,.48);
  const other={...c,id:7};at(other,0,.55,3,.55);g.cops.push(other);
  g.step();assert.equal(g.lives,2);assert.equal(g.damage,1);assert.equal(g.inv,216);
}
for(const reason of ['safe','hot','pickup','shield','disabled','teleport']){
  const {g,p,c,at,events}=stage();
  at(p,-.2,0,0,.2);at(c,.2,0,2,.2);
  if(reason==='safe')g.protect(1);
  if(reason==='hot'){g.hot=1;g.cool=99;}
  if(reason==='pickup'){g.pickups[g.map.spawn]=3;g.cool=99;}
  if(reason==='shield')g.shieldHits=2;
  if(reason==='disabled')c.down=30;
  if(reason==='teleport')c.down=1;
  g.step();
  assert.equal(g.lives,3,reason);assert.equal(g.damage,0);
  if(reason==='teleport')assert(G.apart(g.map,p,c)>1);
  if(reason==='pickup')assert(g.hot>0);
  if(reason==='shield'){assert.equal(g.shieldHits,1);assert(events.includes('shield'));}
  if(reason==='safe'||reason==='hot'){
    assert.equal(g.inv+g.hot,0);g.step();assert.equal(g.lives,2);assert.equal(g.damage,1);
  }
}
{
  const {g,c,p,at}=stage();
  g.lives=1;g.card=true;at(p,-.5,0,0,.5);at(c,.5,0,2,.5);
  g.step();assert.equal(g.phase,'arrest');assert(g.revive());
  for(let i=0;i<200;i++)g.step();
  assert.equal(g.inv,180);assert.equal(g.phase,'ready');assert.equal(g.lives,1);
  g.steer(3);g.step();assert.equal(g.lives,1);assert.equal(g.inv,179);
}
{
  const {g}=stage();
  g.transfer(1);assert.equal(g.inv,70);
  g.protect(151);g.transfer(0);assert.equal(g.inv,151);
}
// Independent dense sampling of rotating, bent paths against rounded bodies.
// A 512-sample reference has <0.001 tile temporal uncertainty in this range.
function oracle(a,b,steps=512){
  let best=Infinity;
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    const [x,y,u,v]=a(t),[xx,yy,uu,vv]=b(t);
    const dx=xx-x,dy=yy-y;
    const tip=(px,py,h,k)=>{
      const q=px*h+py*k;
      return Math.hypot(Math.max(0,Math.abs(q)-.23),px*k-py*h);
    };
    for(const s of [-.23,.23])best=Math.min(best,tip(dx+s*u,dy+s*v,uu,vv),tip(dx+s*uu,dy+s*vv,u,v));
  }
  return best;
}
const rng=G.seed(819203),map={w:45};
function randomPath(x,y){
  const q=Math.floor(rng()*4),dx=G.DX[q],dy=G.DY[q],v=rng()*.2,turn=rng()>.3;
  const angle=q*Math.PI/2+rng()*.7-.35,spin=(rng()-.5)*1.5,bend=turn ? .02+rng()*.96 : 1;
  const fn=t=>{
    const u=v*Math.min(bend,t),w=v*Math.max(0,t-bend);
    return [x+dx*u-dy*w,y+dy*u+dx*w,Math.cos(angle+t*spin),Math.sin(angle+t*spin)];
  };
  const start={x,y,angle},last=fn(1);
  if(turn){const pos=fn(bend);start.bend={x:pos[0],y:pos[1],t:bend};}
  return {start,end:{x:last[0],y:last[1],angle:angle+spin},fn};
}
let hits=0,misses=0;
for(let i=0;i<3000;i++){
  const a=randomPath(20,10),b=randomPath(20+2.5*(rng()-.5),10+2.5*(rng()-.5));
  const d=oracle(a.fn,b.fn),hit=contact(map,a.start,a.end,b.start,b.end);
  assert.equal(hit,contact(map,b.start,b.end,a.start,a.end));
  const precise=Math.abs(d-.50)<.001?oracle(a.fn,b.fn,65536):d;
  assert.equal(hit,precise<.5,'Mismatch at path '+i+' and clearance '+precise);
  if(hit)hits++;else misses++;
}
assert(hits>300&&misses>300);
console.log('PASS crossing, turn, correction, reversal, seam, multi-car, shields, invulnerability and arrest');
console.log('Independent sweep comparison:',hits,'contacts,',misses,'clean passes');
