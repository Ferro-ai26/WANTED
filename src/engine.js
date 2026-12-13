'use strict';
// World speeds are road tiles per second. All cooldowns use fixed 60 Hz ticks.
const Game = (() => {
const DX=[1,0,-1,0], DY=[0,1,0,-1], HZ=60;
const districts=['Downtown','Redline','Waterfront','Industrial','Midnight Heights','Downtown Inferno'];
const sectionName=index=>'ABCD'[index];
const min=Math.min,max=Math.max,mod=(x,n)=>(x%n+n)%n;
const CFG={
  // level, base speed, units per map, HOT seconds, white goal %, police pace
  ramp:[[1,6.2,3,5.5,35,.52],[3,6.5,4,5.25,40,.56],[4,6.65,4,5.1,42,.58],
    [5,6.8,5,5,45,.60],[6,6.96,5,4.9,45,.61],[10,7.6,7,4.5,55,.67],
    [11,7.77,7,4.4,48,.68],[13,8.1,8,4.2,51.5,.70],[15,8.45,9,4,58,.72],
    [16,8.62,9,3.9,60,.73],[20,9.3,11,3.8,68,.76],
    [21,9.37,11.3,3.8,64,.764],[25,9.65,12.5,3.7,70,.78],[30,10,14,3.55,74,.80]],
  hotBoost:1.22,coin:10,bundle:100,bust:200,clear:500,sweep:1000,clean:500,
  inferno:26,maxLives:7,chainTicks:360,clearTicks:270,spawnTicks:120
};
const parts=[
  ['Engine','Cruising speed','%', [300,700,1200,2100],[0,5,10,15,20]],
  ['Firepower','Damage per hit',' HP',[400,800,1400,2400],[1,1.5,2,2.5,3]],
  ['Range','Shot distance',' tiles',[200,500,1000,1700],[7,9,11,14,17]],
  ['HOT battery','Extra HOT time','s',[400,800,1400,2300],[0,.5,1,1.5,2]],
  ['Armor','Protection after a hit','s',[400,850,1450,2500],[2,2.4,2.8,3.2,3.6]],
  ['Combo system','Time to keep a combo','s',[200,500,1000,1700],[5,6,7,8,9]],
  ['Cash magnet','Cash pickup radius',' tiles',[300,600,1000,1700],[.35,.55,.8,1.1,1.5]]
].map(([name,stat,unit,prices,values])=>({name,stat,unit,prices,values}));
const units=[['Patrol',1,1,0],['Interceptor',4,2,.045],['Tracker',8,2,.005],
  ['Enforcer',11,3,.01],['Elite',15,4,.035],['Commander',20,5,.02]];
function tuning(level){
  const a=CFG.ramp;
  let j=1;while(j<a.length-1&&a[j][0]<level)j++;
  const u=a[j-1],v=a[j],t=min(1,(level-u[0])/(v[0]-u[0]));
  const val=k=>u[k]+t*(v[k]-u[k]);
  const tail=max(0,level-30), late=tail/(tail+35), rank=(level-1)/(level+18);
  // Fewer simultaneous cars on the shorter streets. Sight, coordination
  // and pursuit speed keep climbing during the endless district.
  const inferno=level>=CFG.inferno,fire=inferno?1-16/(level-25+16):0;
  return {inferno,fire,speed:val(1),units:Math.round(val(2)*min(1,1.12-rank*.32)+2*late),duration:Math.round((val(3)-.85*late)*HZ),
    quota:(val(4)+8*late)/100,ratio:val(5)+.045*late,
    sight:6+rank*6,hold:1.25+3*rank,recover:8-4.5*rank,
    sections:level<6?1:level<11?2:level<=20?3:4,bundles:level<=5?13:level<=10?15:level<=15?19:21,
    packs:level<9?3:4,district:inferno?5:Math.floor((level-1)/5)};
}
function seed(n){
  let s=(Math.imul(n,0x85ebca6b)^Math.floor(n/4294967296))>>>0;
  return ()=>{s=(s+0x6D2B79F5)|0;let r=Math.imul(s^(s>>>15),s|1);r^=r+Math.imul(r^(r>>>7),r|61);return ((r^(r>>>14))>>>0)/4294967296;};
}
function shuffle(items,rnd){
  for(let i=items.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[items[i],items[j]]=[items[j],items[i]];}
  return items;
}
function distances(map,source){
  const d=new Int16Array(map.size).fill(-1),q=new Int16Array(map.size);
  let a=0,b=0;q[b++]=source;d[source]=0;
  while(a<b){
    const i=q[a++];
    for(const n of map.next[i])if(n>=0&&d[n]<0){d[n]=d[i]+1;q[b++]=n;}
  }
  return d;
}
function makeCity(level,part=0){
  const key=level+part*0x75a1c173;
  const spec=tuning(level),rnd=seed(key),tier=min(2,Math.floor((level-1)/5));
  // Independent streams for road generation, collectibles, patrols and rendering.
  const w=37+4*tier,h=21,size=w*h,idx=(x,y)=>y*w+x;
  function avenues(width,count){
    const steps=Array(count).fill(3);
    for(let i=0;i<width-5-count*3;i++){
      const places=steps.map((n,i)=>i).filter(i=>steps[i]<5);
      steps[places[Math.floor(rnd()*places.length)]]++;
    }
    const ar=[2];for(const len of steps)ar.push(ar.at(-1)+len);return ar;
  }
  const xs=avenues(w,8+tier),ys=avenues(h,5);
  const nx=xs.length, ny=ys.length, nodes=nx*ny;
  const cross=[],edges=[],deg=Array(nodes).fill(0);
  function edge(a,b){edges.push([a,b]);deg[a]++;deg[b]++;}
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const k=y*nx+x;cross.push([xs[x],ys[y]]);
    if(x)edge(k-1,k);if(y)edge(k-nx,k);
  }
  // Keep a connected skeleton and at least two ways out of every junction.
  function connected(){
    const seen=new Set([0]);
    for(const k of seen)for(const e of edges){
      if(e.cut)continue;
      if(k===e[0])seen.add(e[1]);
      if(k===e[1])seen.add(e[0]);
    }
    return seen.size===nodes;
  }
  let cuts=Math.round(edges.length*(.18+.022*tier));
  for(const e of shuffle(edges,rnd)){
    const [a,b]=e;if(deg[a]<3||deg[b]<3)continue;
    e.cut=true;
    if(!connected()){e.cut=false;continue;}
    deg[a]--;deg[b]--;if(--cuts===0)break;
  }
  const grid=new Uint8Array(size);
  for(const e of edges)if(!e.cut){
    const [x,y]=cross[e[0]],[x1,y1]=cross[e[1]];
    for(let j=y;j<=y1;j++)for(let i=x;i<=x1;i++)grid[idx(i,j)]=1;
  }
  const wraps=[ys[1],ys[ny-2]];if(tier>=2)wraps.push(ys[2]);
  for(const y of wraps)for(const x of [0,1,w-2,w-1])grid[idx(x,y)]=1;
  const mid=cross.map(([x,y],i)=>({x,y,count:deg[i],dist:Math.abs(x-w/2)+Math.abs(y-h/2)}))
      .sort((a,b)=>(a.dist-2*a.count)-(b.dist-2*b.count))[0];
  const spawn=idx(mid.x,mid.y);
  // All four initial directions should feel responsive. Restore any missing exit.
  const ix=xs.indexOf(mid.x),iy=ys.indexOf(mid.y);
  if(ix>0&&ix<nx-1&&iy>0&&iy<ny-1){
    for(let x=xs[ix-1];x<=xs[ix+1];x++)grid[idx(x,mid.y)]=1;
    for(let y=ys[iy-1];y<=ys[iy+1];y++)grid[idx(mid.x,y)]=1;
  }
  // Enter by turning off a through street, never by holding a straight route.
  const top=rnd()<.5;
  function bay(top){
  const exitY=top?0:h-1,street=top?2:h-3;
  const bays=[];
  for(let x=4;x<w-4;x++)if(!xs.includes(x)&&grid[idx(x,street)]&&grid[idx(x-1,street)]&&grid[idx(x+1,street)]&&!grid[idx(x,top?3:h-4)])bays.push(x);
  const exitX=shuffle(bays,rnd).sort((a,b)=>min(...xs.map(n=>Math.abs(b-n)))-min(...xs.map(n=>Math.abs(a-n))))[0];
  const exit=idx(exitX,exitY),neck=idx(exitX,top?1:h-2);
  grid[exit]=grid[neck]=1;
  return [exit,neck];
  }
  const [exit,neck]=bay(top),[back,backNeck]=part?bay(!top):[-1,-1];
  const ports=new Set([exit,neck]);if(part){ports.add(back);ports.add(backNeck);}
  const roads=[],next=Array(size),dirs=Array(size);
  for(let i=0;i<size;i++)if(grid[i]){
    roads.push(i);
    const x=i%w,y=Math.floor(i/w);
    next[i]=DX.map((dx,d)=>{
      const n=idx(mod(x+dx,w),y+DY[d]);
      return grid[n]?n:-1;
    });
    dirs[i]=[0,1,2,3].filter(d=>next[i][d]>=0);
  }
  const map={w,h,size,grid,roads,next,dirs,spawn,wraps,exit,neck,back,backNeck,ports,top,spec,part,key};
  const fromStart=distances(map,spawn);
  if(roads.some(i=>fromStart[i]<0))throw Error('Invalid road graph');
  const packRng=seed(key+45901),pickups=new Uint8Array(size);
  const legal=shuffle(roads.filter(i=>i!==spawn&&!ports.has(i)),packRng);
  // Use the original candidate order so cash routes stay stable when a
  // power-up is replaced with a line.
  const slots=min(6,3+Math.floor((level-1)/8)),bolts=[],packDists=[];
  for(let j=0;j<slots;j++){
    let best=-1,weight=-1;
    for(const i of legal){
      if(fromStart[i]<5||pickups[i])continue;
      const weightHere=min(fromStart[i],...packDists.map(ds=>ds[i]))+packRng()*4;
      if(weightHere>weight){best=i;weight=weightHere;}
    }
    if(best<0)throw Error('No accessible HOT pickup site');
    bolts.push(best);pickups[best]=3;packDists.push(distances(map,best));
  }
  // Leave small breathing spaces, never two consecutive holes.
  const gaps=new Set([spawn,...ports]);
  const target=Math.round((legal.length-slots)*.15);
  for(const i of legal){
    if(gaps.size-ports.size-1>=target)break;
    if(pickups[i]||next[i].some(n=>gaps.has(n)))continue;
    if(dirs[i].length>=3||packRng()<.5)gaps.add(i);
  }
  const cash=legal.filter(i=>!gaps.has(i)&&!pickups[i]);
  const budget=Math.floor(spec.bundles/spec.sections)+Number(part<spec.bundles%spec.sections);
  // Favor detours but spread bundles by distance along the actual streets.
  const nearest=new Int16Array(size).fill(15);
  const risk=new Float32Array(size);
  for(const i of cash){
    pickups[i]=1;
    risk[i]=min(22,fromStart[i])*.2+(dirs[i].length===2?1.3:0)+packRng()*3;
  }
  for(let j=0;j<budget;j++){
    let best=-1,value=-Infinity;
    for(const i of cash){
      if(nearest[i]<2||fromStart[i]<3)continue;
      const score=risk[i]+nearest[i]*1.6;
      if(score>value){best=i;value=score;}
    }
    if(best<0)throw Error('Cash placement failed');
    pickups[best]=2;
    const d=distances(map,best);
    for(const i of cash)nearest[i]=min(nearest[i],d[i]);
  }
  const starts=[];
  for(const i of legal){
    if(fromStart[i]<9||dirs[i].length<2||next[i].some(j=>ports.has(j)))continue;
    if(starts.some(s=>Math.hypot(s%w-i%w,Math.floor(s/w)-Math.floor(i/w))<3.5))continue;
    starts.push(i);if(starts.length===spec.units)break;
  }
  if(starts.length<spec.units)throw Error('No room for patrols');
  for(const i of bolts.slice(spec.packs))pickups[i]=1;
  const total=cash.length-budget+bolts.length-spec.packs;
  const hubs=legal.filter(i=>dirs[i].length>=3&&!next[i].some(j=>ports.has(j)));
  return Object.assign(map,{pickups,starts,hubs,budget,total,money:cash.filter(i=>pickups[i]===2),goal:Math.ceil(total*spec.quota)});
}

const cell=(m,v)=>Math.round(v.y)*m.w+mod(Math.round(v.x),m.w);
const car=(m,i)=>({x:i%m.w,y:Math.floor(i/m.w),dir:-1,queued:-1,angle:0,toCenter:0});
const diff=(a,b,w)=>mod(b-a+w*1.5,w)-w/2;
function apart(m,a,b){return Math.hypot(diff(a.x,b.x,m.w),a.y-b.y);}
function face(v){
  if(v.dir<0)return;
  const turn=mod(v.dir*Math.PI/2-v.angle+3*Math.PI,2*Math.PI)-Math.PI;
  v.angle=mod(v.angle+turn*.24,2*Math.PI);
}
// v1.1 centerline motion in tile units. The same integrator follows a patrol route.
function advance(m,v,distance,decide,turned,trace){
  const total=distance;
  if(!decide&&v.toCenter>0&&v.queued===(v.dir+2)%4){
    v.dir=v.queued;v.queued=-1;v.toCenter=1-v.toCenter;
  }
  while(distance>1e-9){
    if(v.toCenter===0){
      const at=cell(m,v),options=m.next[at],old=v.dir;
      if(decide)v.dir=decide(at);
      else if(v.queued>=0&&options[v.queued]>=0){v.dir=v.queued;v.queued=-1;}
      if(v.dir<0||options[v.dir]<0){v.dir=v.queued=-1;break;}
      if(turned&&old>=0&&old!==v.dir)turned(old);
      v.toCenter=1;
    }
    const step=min(distance,v.toCenter);
    v.x+=step*DX[v.dir];v.y+=step*DY[v.dir];
    if(v.x<-.5)v.x+=m.w;if(v.x>=m.w-.5)v.x-=m.w;
    distance-=step;v.toCenter-=step;
    if(v.toCenter<1e-9){
      v.x=mod(Math.round(v.x),m.w);v.y=Math.round(v.y);v.toCenter=0;
      if(trace&&distance>1e-9&&distance<total)trace.bend={x:v.x,y:v.y,t:1-distance/total};
    }
  }
  face(v);
}
// A 44px tile contains a ~47 × 26px car. The capsule is 42.2 × 22px,
// excluding lights, skid effects and the outermost few pixels of the bumpers.
// Keep the same dimensions for every paint scheme, speed and difficulty.
const HALF_SPINE=.23, DIAMETER=.50, BODY_LENGTH=2*HALF_SPINE+DIAMETER;
function motion(v){
  return {x:v.x,y:v.y,angle:v.angle,bend:null};
}
function segmentDistance(x,y,ux,uy){
  const s=max(-HALF_SPINE,min(HALF_SPINE,x*ux+y*uy));
  return Math.hypot(x-ux*s,y-uy*s);
}
// Distance between the two short center segments. Intersecting segments are
// already covered by the center test since each spine is shorter than a width.
function separation(x,y,a,b){
  const d=Math.hypot(x,y);
  if(d<=DIAMETER)return 0;
  if(d>BODY_LENGTH)return d-2*HALF_SPINE;
  const ax=Math.cos(a),ay=Math.sin(a),bx=Math.cos(b),by=Math.sin(b),h=HALF_SPINE;
  return min(segmentDistance(x+ax*h,y+ay*h,bx,by),segmentDistance(x-ax*h,y-ay*h,bx,by),
    segmentDistance(x+bx*h,y+by*h,ax,ay),segmentDistance(x-bx*h,y-by*h,ax,ay));
}
// Search both cars at the SAME time. With relative speed bounded by 'rate',
// the gap at a midpoint can rule out the entire interval. Resolve to <0.03px.
function intersects(gap,rate,lo=0,hi=1){
  const t=(lo+hi)/2,margin=gap(t)-DIAMETER,bound=(hi-lo)*rate*.5;
  if(margin<=0)return true;
  if(margin>bound||bound<.0005)return false;
  return intersects(gap,rate,lo,t)||intersects(gap,rate,t,hi);
}
function path(m,start,end){
  const dx=diff(start.x,end.x,m.w),dy=end.y-start.y;
  // Even at maximum boost there can only be one junction per tick.
  const turn=start.bend,da=mod(end.angle-start.angle+3*Math.PI,2*Math.PI)-Math.PI;
  if(!turn)return {x:t=>dx*t,y:t=>dy*t,a:t=>start.angle+da*t,rate:Math.hypot(dx,dy)+Math.abs(da)*HALF_SPINE};
  const midX=diff(start.x,turn.x,m.w),midY=turn.y-start.y,u=turn.t;
  const along=(k,end,t)=>t<=u?k*t/u:k+(end-k)*(t-u)/(1-u);
  return {x:t=>along(midX,dx,t),y:t=>along(midY,dy,t),a:t=>start.angle+da*t,
    rate:max(Math.hypot(midX,midY)/u,Math.hypot(dx-midX,dy-midY)/(1-u))+Math.abs(da)*HALF_SPINE};
}
function contact(m,a0,a,b0,b){
  const x=diff(a0.x,b0.x,m.w),y=b0.y-a0.y;
  // Each car moves under .25 tile and a late input can correct at most .28.
  if(Math.abs(x)>BODY_LENGTH+.8||Math.abs(y)>BODY_LENGTH+.8)return false;
  if(a0.snap){
    // The late-turn correction precedes the tick, while police are stationary.
    const dx=diff(a0.x,a0.snap.x,m.w),dy=a0.snap.y-a0.y;
    if(intersects(t=>separation(x-dx*t,y-dy*t,a0.angle,b0.angle),Math.hypot(dx,dy)))return true;
  }
  const p=path(m,a0,a),q=path(m,b0,b);
  return intersects(t=>separation(x+q.x(t)-p.x(t),y+q.y(t)-p.y(t),p.a(t),q.a(t)),p.rate+q.rate);
}
function sight(m,a,b,range){
  const dx=diff(a.x,b.x,m.w),dy=b.y-a.y;
  if(Math.abs(dx)+Math.abs(dy)>range||min(Math.abs(dx),Math.abs(dy))>.46)return false;
  const n=Math.ceil(max(Math.abs(dx),Math.abs(dy))*2);
  for(let i=1;i<n;i++)if(!m.grid[cell(m,{x:a.x+dx*i/n,y:a.y+dy*i/n})])return false;
  return true;
}
function copType(l,index){
  const types=[0,0,0];
  for(let k=1;k<units.length;k++)if(l>=units[k][1])types.unshift(k);
  if(index>=types.length&&types[index%types.length]===5)return 4;
  return types[index%types.length];
}
const lifeGoal=lives=>lives>=CFG.maxLives?Infinity:Math.round(35*1.47**(lives-1));
function police(m,i,kind,id){
  const c=car(m,i),dirs=m.dirs[i],dir=dirs[id%dirs.length],hp=units[kind][2];
  return Object.assign(c,{kind,id,hp,maxHP:hp,flash:0,target:-1,memory:0,seen:false,down:0,
    dir,angle:dir*Math.PI/2,wait:0,report:-1,react:0,from:i,to:i});
}
function section(level,part){
  const map=makeCity(level,part);
  return {map,pickups:map.pickups.slice(),rnd:seed(map.key+708),paths:new Map(),
    cops:map.starts.map((i,j)=>police(map,i,copType(level,j),j)),
    count:0,bags:0,open:false,overtime:0,report:null,radio:0};
}
class Run{
  constructor(emit=()=>{},level=1,testing=false){
    // The test flag belongs to a whole run and never changes while driving.
    this.testing=testing;this.outlines=false;this.firstLevel=level;this.preparing=testing;
    this.emit=emit;this.score=0;this.lives=3;this.lifeProgress=0;this.frames=0;this.kills=0;
    this.wallet=0;this.earned=0;this.ranks=parts.map(()=>0);this.kingpin=false;
    this.heartsBought=0;this.doubleHeartsBought=0;
    this.reserveSeconds=0;this.shieldHits=0;this.card=false;this.insured=false;this.revision=0;
    this.cleared=level-1;this.load(level);
    if(testing)this.phase='garage';
  }
  get destination(){return this.preparing?this.level:this.level+1;}
  get tierII(){return this.maxed&&this.destination>=CFG.inferno;}
  get reserve(){return this.reserveSeconds>0;}
  get shield(){return this.shieldHits>0;}
  get letter(){return sectionName(this.part);}
  get forward(){return this.last?'EXIT':'TO '+sectionName(this.part+1);}
  get backward(){return this.part?'TO '+sectionName(this.part-1):'';}
  get area(){return this.areas[this.part];}
  get map(){return this.area.map;}
  get cops(){return this.area.cops;}
  get pickups(){return this.area.pickups;}
  get open(){return this.area.open;}
  get count(){return this.area.count;}
  get maxed(){return this.ranks.every(r=>r===4);}
  get sweep(){return this.areas.every(a=>a.count===a.map.total&&a.bags===a.map.budget);}
  get last(){return this.part===this.areas.length-1;}
  get speed(){return this.spec.speed*(1+this.stat(0)/100)*(this.hot?CFG.hotBoost:1);}
  get hotTime(){return this.spec.duration+this.stat(3)*HZ;}
  get hotFraction(){return min(1,this.hot/this.hotCapacity);}
  get safeFraction(){return min(1,this.inv/this.invDuration);}
  get safeLabel(){return (Math.ceil(this.inv*10/HZ)/10).toFixed(1)+'s';}
  protect(ticks){this.inv=this.invDuration=ticks;}
  get hotLabel(){return (Math.ceil(this.hot*10/HZ)/10).toFixed(1)+'s';}
  get comboTicks(){return this.stat(5)*HZ;}
  stat(k){return parts[k].values[this.ranks[k]];}
  offer(k){
    const rank=this.ranks[k],advanced=this.tierII;
    const hearts=min(CFG.maxLives-this.lives,advanced?2:1);
    const heartPrice=advanced?min(9000,5000+1000*this.doubleHeartsBought)*(hearts===1 ? .5 : 1)
        :min(7000,3000+1000*this.heartsBought);
    const price=parts[k]?(parts[k].prices[rank]??null):
      [heartPrice,advanced?3500:2000,advanced?2500:1500,0,7500,1500][k-7];
    let reason='';
    if(!Number.isInteger(k)||k<0||k>12||this.phase!=='garage')reason='Unavailable';
    else if(k<7){if(rank===4)reason='Maxed';}
    else if(!this.maxed)reason='Max all upgrades';
    else if(k>=11&&!advanced)reason='Tier II only';
    else if(k===7&&!hearts)reason='Full health';
    else if(k===8&&this.shield||k===9&&this.reserve||k===11&&this.card||k===12&&this.insured)reason='Equipped';
    if(!this.testing&&!reason&&this.wallet<price)reason='Need $'+(price-this.wallet).toLocaleString('en-US');
    return {k,price,rank,reason,hearts,revision:this.revision};
  }
  buy(quote){
    if(!quote||this.phase!=='garage'||quote.revision!==this.revision)return false;
    const {price,reason,k,hearts}=this.offer(quote.k);
    if(reason||quote.price!==price||quote.rank!==this.ranks[k])return false;
    if(!this.testing)this.wallet-=price;
    this.revision++;
    if(k<7){
      this.ranks[k]++;
      if(this.maxed)this.kingpin=true;
    }else if(k===7){
      if(this.tierII)this.doubleHeartsBought++;else this.heartsBought++;
      this.lives+=hearts;if(this.lives===CFG.maxLives)this.lifeProgress=0;
    }else if(k===8)this.shieldHits=this.tierII?2:1;
    else if(k===9)this.reserveSeconds=this.tierII?6:3;
    else if(k===10)this.kingpin=!this.kingpin;
    else if(k===11)this.card=true;
    else if(k===12)this.insured=true;
    this.emit('install',this.player,k);
    return true;
  }
  load(level){
    this.spec=tuning(level);this.part=0;this.level=level;
    this.areas=Array.from({length:this.spec.sections},(_,i)=>section(level,i));
    this.player=car(this.map,this.map.spawn);
    this.shots=[];this.phase='ready';this.active=0;this.hot=this.reserveSeconds*HZ;this.returning=false;
    this.hotCapacity=this.hot||this.hotTime;this.reserveSeconds=0;this.cool=0;this.protect(CFG.spawnTicks);
    this.combo=0;this.mult=1;this.clock=0;this.chain=0;this.chainTime=0;
    this.alert=0;this.seen=0;this.damage=0;this.baseScore=this.score;
    this.levelCash=0;this.maxCombo=1;this.baseKills=this.kills;
    this.clearAge=0;this.bonus=null;this.revision++;
  }
  garage(){
    if(this.phase!=='clear')return;
    this.phase='garage';this.revision++;this.emit('garage');
  }
  nextLevel(){
    if(this.phase!=='garage')return;
    const destination=this.destination;
    this.preparing=false;this.load(destination);this.emit('district');
  }
  transfer(part){
    if(Math.abs(part-this.part)!==1||!this.areas[part])return;
    const forward=part>this.part;
    this.part=part;
    const m=this.map,i=forward?m.back:m.exit,d=i<m.w?1:3;
    // Roll into the new section toward the city center unless the driver overrides.
    this.player=Object.assign(car(m,i),{dir:d,queued:i%m.w<m.w/2?0:2,angle:d*Math.PI/2});
    this.shots=[];this.seen=0;this.alert=0;this.area.report=null;this.area.radio=0;
    if(this.inv<70)this.protect(70);
    this.emit('section',this.player,forward);
  }
  steer(d){
    if(!Number.isInteger(d)||d<0||d>3)return;
    if(this.phase==='ready'){this.phase='drive';this.returning=false;if(this.hot)this.emit('hot',this.player);}
    if(this.phase!=='drive')return;
    const m=this.map,p=this.player;
    // Accept a perpendicular tap just past a junction, even at full boost.
    if(p.toCenter>1-min(.28,this.speed/50)&&d%2!==p.dir%2){
      const i=cell(m,p);
      if(m.next[i][d]>=0){
        p.snap={x:p.x,y:p.y};p.x=i%m.w;p.y=Math.floor(i/m.w);p.toCenter=0;
      }
    }
    p.queued=d;
  }
  field(i){
    const {paths,map}=this.area;
    if(!paths.has(i)){
      if(paths.size>=32)paths.delete(paths.keys().next().value);
      paths.set(i,distances(map,i));
    }
    return paths.get(i);
  }
  respawn(c,stuck=false){
    const m=this.map,far=this.field(cell(m,this.player)),hp=c.hp;
    const options=m.roads.filter(i=>far[i]>=10&&!m.ports.has(i)&&!m.next[i].some(j=>m.ports.has(j))&&
      !this.cops.some(other=>other!==c&&!other.down&&apart(m,other,{x:i%m.w,y:Math.floor(i/m.w)})<2));
    if(!options.length){c.down=30;return;}
    const i=options[Math.floor(this.area.rnd()*options.length)];
    Object.assign(c,police(m,i,c.kind,c.id));
    if(stuck)c.hp=hp;
  }
  // Work from a delayed sighting. No new observations through walls.
  investigate(c,report){
    const m=this.map,rnd=this.area.rnd,{place,dir}=report;
    if(!c.kind||dir<0||rnd()<.08)return place;
    let j=place;
    for(let i=0;i<5;i++){
      const n=m.next[j][dir];if(n<0||m.ports.has(n))break;
      j=n;if(m.dirs[j].length>2)break;
    }
    if(c.kind===1)return j;
    if(c.kind===2)return report.previous!==place?report.previous:place;
    if(c.kind===3||c.kind===5){
      const dst=this.field(j),own=this.field(cell(m,c));
      let best=-Infinity,chosen=j;
      for(const i of m.hubs){
        if(dst[i]>7)continue;
        const score=m.dirs[i].length*2+(this.pickups[i]===2?4:0)-dst[i]*.6-own[i]*.18-
          (this.cops.some(o=>o!==c&&o.target===i)?5:0)+rnd();
        if(score>best){chosen=i;best=score;}
      }
      return chosen;
    }
    const turns=m.dirs[j].filter(d=>d!==(dir+2)%4&&!m.ports.has(m.next[j][d]));
    return turns.length?m.next[j][turns[c.id%turns.length]]:j;
  }
  route(c,i){
    const m=this.map,rnd=this.area.rnd;
    const reverse=c.dir<0?-1:(c.dir+2)%4;
    const choices=m.dirs[i].filter(d=>{
      const n=m.next[i][d];
      return !m.ports.has(n)&&!this.cops.some(o=>o!==c&&!o.down&&(o.from===n||o.to===n));
    });
    if(!choices.length){c.from=c.to=i;return -1;}
    if(c.target===i){
      c.target=-1;
      if(c.kind===2&&c.memory>0&&this.area.report)c.target=this.area.report.place;
    }
    const flee=this.hot>0;
    const goal=flee?cell(m,this.player):c.target,ds=goal>=0?this.field(goal):null;
    let winner=choices[0],best=-Infinity;
    for(const d of choices){
      const n=m.next[i][d];
      let weight=rnd()*(ds ? .48 : 2)+(c.dir===d ? .15 : 0);
      if(d===reverse)weight-=flee||c.seen?1.1:3;
      if(ds)weight+=ds[n]*(flee?1:-1);
      if(flee&&c.kind>=1&&d%2!==this.player.dir%2)weight+=c.kind>=3?2.8:1.4;
      for(const o of this.cops)if(o!==c&&!o.down&&m.next[n].includes(o.to))weight-=c.kind>=4?3:1;
      if(weight>best){best=weight;winner=d;}
    }
    c.from=i;c.to=m.next[i][winner];return winner;
  }
  patrol(playerStart=motion(this.player)){
    const a=this.area,m=a.map,p=this.player,q=this.spec,pressure=min(1,a.overtime/(45*HZ));
    let seen=0,lead=false;
    for(const c of this.cops){
      if(c.down){if(--c.down===0)this.respawn(c);continue;}
      if(c.flash)c.flash--;
      c.seen=!this.hot&&sight(m,c,p,q.sight+pressure*3);
      if(c.seen)seen++;
      if(c.kind===5)lead=true;
    }
    this.seen=seen;
    this.alert=this.hot?0:max(0,min(5,this.alert+(seen?(.018*seen+.012):-.013)));
    if(a.radio)a.radio--;
    if(seen&&!a.radio){
      const place=cell(m,p);
      a.report={place,dir:p.dir,previous:a.report?.place??place,time:this.frames};
      a.radio=lead?12:18;
      const field=this.field(place);
      const responders=this.cops.filter(c=>!c.down).sort((x,y)=>field[x.to]-field[y.to]);
      let limit=Math.floor(this.alert*(.8+.25*q.fire))+Number(lead);
      for(const c of responders){
        if(c.seen||limit-- > 0){
          if(!c.react)c.react=(c.seen?3:8)+Math.floor(a.rnd()*6);
        }
      }
    }
    for(const c of this.cops){
      if(c.down)continue;
      if(this.hot){c.memory=c.react=0;c.target=-1;}
      else if(c.react&&--c.react===0&&a.report){
        c.memory=Math.round(HZ*(q.hold+(c.kind===2?2:0)+pressure));
        c.target=c.seen&&c.kind!==1? a.report.place:this.investigate(c,a.report);
      }else if(c.memory>0&&--c.memory===0)c.target=-1;
      const ratio=min(.965,q.ratio+units[c.kind][3]+pressure*.045+this.alert*.005);
      const speed=q.speed*ratio*(this.hot ? .64+c.kind*.035 : c.memory>0?1:.87);
      const start=playerStart&&!this.hot&&!this.inv?motion(c):null;
      advance(m,c,speed/HZ,i=>this.route(c,i),null,start);
      if(c.toCenter===0)c.from=c.to=cell(m,c);
      c.wait=c.dir<0?c.wait+1:0;
      if(c.wait>HZ){this.respawn(c,true);continue;}
      if(start&&contact(m,playerStart,p,start,c)){
        this.hit();if(this.phase!=='drive')return;
      }
    }
  }
  breakCombo(){
    if(this.insured&&this.combo>0&&this.lives>0){
      this.insured=false;this.clock=this.comboTicks;this.emit('insured',this.player);return;
    }
    this.combo=this.clock=0;this.mult=1;
  }
  hit(){
    if(this.phase!=='drive')return;
    this.protect(Math.round(this.stat(4)*HZ));
    if(this.shield){this.shieldHits--;this.emit('shield',this.player);return;}
    this.lives--;this.damage++;
    this.lifeProgress=this.chain=this.chainTime=0;
    this.emit('hit',this.player);
    this.breakCombo();
    if(this.lives===0){this.phase='arrest';this.emit('end');}
  }
  revive(){
    if(this.phase!=='arrest'||!this.card||this.lives!==0)return false;
    // Keep the exact section instances, even damaged or disabled police.
    this.card=false;this.lives=1;
    this.player=car(this.map,this.map.spawn);
    this.shots=[];this.hot=this.cool=this.alert=this.seen=0;
    this.chain=this.chainTime=this.combo=this.clock=this.lifeProgress=0;this.mult=1;
    for(const a of this.areas){
      a.report=null;a.radio=0;
      for(const c of a.cops){c.seen=false;c.memory=c.react=0;c.target=-1;}
    }
    this.protect(3*HZ);this.returning=true;this.phase='ready';
    this.emit('revive',this.player);return true;
  }
  collect(i){
    const kind=this.pickups[i];if(!kind)return;
    const p=this.player,m=this.map,pos={x:i%m.w,y:Math.floor(i/m.w)};
    const dist=apart(m,p,pos);
    if(kind===2){
      if(dist>this.stat(6)+1e-8)return;
      // Trace the pull across the nearest wrapped edge, including corners.
      const dx=diff(p.x,pos.x,m.w),dy=pos.y-p.y;
      for(let k=1;k<10;k++)if(!m.grid[cell(m,{x:p.x+dx*k/10,y:p.y+dy*k/10})])return;
    }else if(dist>.35)return;
    this.pickups[i]=0;
    if(kind===3){
      this.hot=this.hotCapacity=this.hotTime;this.cool=0;this.emit('hot',p);return;
    }
    if(kind===2){
      this.area.bags++;this.wallet+=CFG.bundle;this.earned+=CFG.bundle;this.levelCash+=CFG.bundle;
      this.emit('bundle',pos,CFG.bundle);
      if(this.levelCash===this.spec.bundles*CFG.bundle)this.emit('bank',p);
    }else{
      this.area.count++;this.combo++;this.clock=this.comboTicks;
      const prev=this.mult;
      this.mult=min(5,1+Math.floor(this.combo/10));this.maxCombo=max(this.maxCombo,this.mult);
      const amount=CFG.coin*this.mult;
      this.score+=amount;this.emit('coin',p,amount);
      if(prev!==this.mult)this.emit('combo',p,this.mult);
      if(this.lives<CFG.maxLives&&++this.lifeProgress>=lifeGoal(this.lives)){
        this.lifeProgress=0;this.lives++;this.emit('life',p);
      }
      if(!this.open&&this.count>=m.goal){this.area.open=true;this.emit('open',p);}
    }
    if(this.sweep)this.emit('sweep',p);
  }
  strike(c){
    if(c.down||c.hp<=0)return;
    c.hp=max(0,c.hp-this.stat(1));c.flash=8;
    if(c.hp){this.emit('impact',c);return;}
    c.down=Math.round(this.spec.recover*HZ);c.seen=false;this.kills++;
    this.chain++;this.chainTime=CFG.chainTicks;
    const amount=CFG.bust*min(5,this.chain);
    this.score+=amount;this.emit('bust',c,amount);
    if([2,3,5].includes(this.chain))this.emit('chain',c,this.chain);
  }
  hotTick(){
    const p=this.player,m=this.map;
    if(this.hot&&p.dir>=0&&this.cool<=0){
      this.shots.push({x:p.x,y:p.y,d:p.dir,left:this.stat(2)});
      this.cool=10;this.emit('shot',p);
    }
    if(this.cool)this.cool--;
    for(let j=this.shots.length-1;j>=0;j--){
      const b=this.shots[j],step=min(.38,b.left);
      b.x=mod(b.x+step*DX[b.d]+.5,m.w)-.5;b.y+=step*DY[b.d];b.left-=step;
      if(!m.grid[cell(m,b)]){this.shots.splice(j,1);continue;}
      const c=this.cops.find(c=>!c.down&&apart(m,b,c)<.48);
      if(c)this.strike(c);
      if(c||b.left<=0)this.shots.splice(j,1);
    }
  }
  finish(){
    if(this.phase!=='drive'||!this.last||!this.areas.every(a=>a.open))return;
    const l=this.level;
    this.bonus={clear:l*CFG.clear,sweep:this.sweep?l*CFG.sweep:0,clean:!this.damage?l*CFG.clean:0};
    this.score+=this.bonus.clear+this.bonus.sweep+this.bonus.clean;
    this.phase='clear';this.cleared=l;this.hot=0;this.alert=0;this.shots=[];this.shieldHits=0;this.insured=false;
    this.emit('clear');
  }
  step(){
    if(this.phase==='clear'){
      if(++this.clearAge>=CFG.clearTicks)this.garage();
      return;
    }
    if(this.phase!=='drive')return;
    this.frames++;this.active++;if(this.open)this.area.overtime++;
    if(this.clock&&--this.clock===0)this.breakCombo();
    if(this.chainTime&&--this.chainTime===0)this.chain=0;
    const m=this.map,p=this.player;
    const start=this.inv||this.hot?null:motion(p);
    if(start)start.snap=p.snap;
    p.snap=null;
    if(this.inv)this.inv--;
    advance(m,p,this.speed/HZ,null,old=>this.emit('turn',p,old),start);
    const i=cell(m,p);
    this.collect(i);
    if(this.ranks[6]&&this.area.bags<m.budget)for(const j of m.money)if(this.pickups[j])this.collect(j);
    if((i===m.exit&&this.open||i===m.back)&&Math.abs(p.y-Math.floor(i/m.w))<.09&&
       (p.dir===-1||p.dir===(i<m.w?3:1))){
      if(i===m.back||!this.last)this.transfer(this.part+(i===m.back?-1:1));else this.finish();
      return;
    }
    this.hotTick();this.patrol(start);
    if(this.hot&&--this.hot===0){this.shots=[];this.emit('cold',p);}
  }
  result(name){
    return {name,score:this.score,cleared:this.cleared,frames:this.frames,kills:this.kills};
  }
}
function sort(board,rows){
  const a=board==='score'?'score':'cleared', b=a==='score'?'cleared':'score';
  return rows.filter(row=>row[a]>0).sort((x,y)=>y[a]-x[a]||y[b]-x[b]||x.frames-y.frames||y.kills-x.kills).slice(0,20);
}
function fixedTick(state,dt,tick){
  state.rem+=min(.25,max(0,dt))*HZ;
  while(state.rem>=1-1e-9){state.rem--;tick();}
}
return {parts,units,sectionName,Run,CFG,HZ,DX,DY,districts,HALF_SPINE,DIAMETER,makeCity,tuning,seed,mod,advance,apart,motion,contact,cell,distances,lifeGoal,sort,fixedTick};
})();
