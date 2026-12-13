// A keyboard-only route follower. Never sends a turn off a center or alters game state.
const fs=require('node:fs'),assert=require('node:assert/strict');
const G=new Function(fs.readFileSync(process.argv[2]||'engine.js','utf8')+';return Game')();
function route(g,rnd,foresight,greed){
  const p=g.player,m=g.map,i=G.cell(m,p),speed=g.speed/60;
  if(p.toCenter>speed+1e-7)return;
  if(m.ports.has(i)&&p.dir>=0)return;
  const reverse=(p.dir+2)%4;
  const options=m.dirs[i].filter(d=>!m.ports.has(m.next[i][d])||m.next[i][d]===m.neck&&g.open);
  const ds=g.field(i);
  const getMoney=g.open&&g.area.bags<Math.floor(m.budget*greed);
  let dest=m.exit,value=-Infinity;
  if(!g.open||getMoney)for(const j of m.roads){
    if(!g.pickups[j]||getMoney&&g.pickups[j]!==2||i===j||!ds[j])continue;
    const score=[0,0,1,g.hot?0:2][g.pickups[j]]-ds[j]+rnd()*.45;
    if(score>value){dest=j;value=score;}
  }
  const target=g.field(dest);
  let best=-Infinity,turn=-1;
  for(const d of options){
    const n=m.next[i][d];
    let score=-target[n]+(d===reverse?-.95:0)+rnd()*.4;
    for(const c of g.cops){
      if(c.down)continue;
      const j=G.cell(m,c);
      if(ds[j]>foresight)continue;
      if(g.hot<24&&g.inv<20&&g.field(n)[j]<ds[j])score-=5-ds[j]*.38;
      else if(g.hot>45&&g.field(n)[j]<ds[j])score+=.15;
    }
    if(score>best){best=score;turn=d;}
  }
  if(turn>=0)g.steer(turn);
}
// Each profile uses actual queued inputs. No direct movement, forced
// hearts, missed collisions, or special garage prices in the benchmark.
// Use --same-lookahead to isolate collection policy from awareness.
const same=process.argv.includes('--same-lookahead');
const profiles=[['rush',same?4:2,0],['mixed',4,.60],['sweep',same?4:6,1]];
function trial([profile,foresight,greed],seed,until){
 let earned=0,shield=0,combo=0,armed=0;
 const g=new G.Run(type=>{
   if(type==='life')earned++;
   if(type==='shield')shield++;
   if(type==='insured')combo++;
   if(type==='hot')armed++;
 }),rnd=G.seed(seed),rows=[];
 while(g.level<=until){
   const start=g.lives,installed=g.ranks.reduce((a,b)=>a+b),begin=g.frames;
   let hot=0,safe=0,revived=0;
   earned=shield=combo=armed=0;
   while(g.active<18000){
     if(g.phase==='arrest'&&g.card){assert(g.revive());revived++;}
     if(!['drive','ready'].includes(g.phase))break;
     if(g.hot)hot++;else if(g.inv)safe++;
     route(g,rnd,foresight,greed);g.step();
   }
   const frames=g.frames-begin;
   const row={profile,seed,level:g.level,phase:g.phase,frames,hp:g.lives,start,earned,hot,safe,armed,shield,revived,combo,
     hits:g.damage,cash:g.levelCash,upgrades:installed,kills:g.kills-g.baseKills,score:g.score-g.baseScore};
   rows.push(row);
   if(g.phase==='arrest'||g.active>=18000)break;
   assert.equal(g.phase,'clear');g.garage();
   for(let i=0;i<4;i++)for(const k of [0,3,1,4,6,2,5])g.buy(g.offer(k));
   if(g.maxed){
     if(g.lives<3)g.buy(g.offer(7));
     if(g.tierII&&!g.card)g.buy(g.offer(11));
     else if(g.lives<5||g.tierII)g.buy(g.offer(8));
     else g.buy(g.offer(9));
   }
   row.built=g.maxed;row.wallet=g.wallet;
   g.nextLevel();
 }
 return rows;
}
const runs=+(process.argv[3]||3),until=+(process.argv[4]||40),data=[];
for(let n=0;n<runs;n++)for(const profile of profiles){
 const rows=trial(profile,30+37*n,until);
 data.push(...rows);
 const last=rows.at(-1);
 console.error(profile[0],last.seed,'through',last.level,last.phase,'max upgrades',rows.find(r=>r.built)?.level||'—');
}
if(process.argv[5]&&!process.argv[5].startsWith('--'))fs.writeFileSync(process.argv[5],JSON.stringify(data));
const summary=[];
for(const [from,to] of [[1,5],[6,10],[11,15],[16,20],[21,25],[26,30],[31,40],[41,until]]){
 const rows=data.filter(r=>r.level>=from&&r.level<=to),n=rows.length;
 if(!n)continue;
 const sum=k=>rows.reduce((s,r)=>s+r[k],0),per=k=>+(sum(k)/n).toFixed(1);
 summary.push({from,to,n,seconds:Math.round(sum('frames')/60/n),cash:per('cash'),
   hotPct:Math.round(sum('hot')*100/sum('frames')),protectedPct:Math.round((sum('hot')+sum('safe'))*100/sum('frames')),
   hits:per('hits'),livesEarned:per('earned'),hp:per('hp'),kills:per('kills'),deaths:rows.filter(r=>r.phase==='arrest').length});
}
console.table(summary);
