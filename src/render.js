const City = (() => {
const S=44,TAU=Math.PI*2;
const themes=[
  ['#41c6ff','#9a63ff','#ff458f',215],['#ff605b','#ffa441','#ff356a',259],
  ['#35f6db','#35a7ee','#66ff96',191],['#ffab40','#98b4e9','#ff683a',214],
  ['#ff62ba','#ffcb55','#a477fb',257],['#ff6840','#4b9dff','#fa3e75',237]
];
function palette(level){
  return themes[Game.tuning(level).district].slice();
}
function canvas(w,h){const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c;}
function rect(c,x,y,w,h,color,r=0){
  c.fillStyle=color;
  if(!r)c.fillRect(x,y,w,h);
  else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
}
function poly(c,pts,color){
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fillStyle=color;c.fill();
}
function disc(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
function glow(c,x,y,r,col,alpha=1){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,col+'00');c.save();c.globalAlpha*=alpha;rect(c,x-r,y-r,2*r,2*r,g);c.restore();
}
function label(c,text,x,y,size,col,font='Arial',italic=false){
  c.font=(italic?'italic ':'')+'900 '+size+'px '+font;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(text,x,y);
}
function roof(c,x,y,w,h,p,rnd,inferno){
  const [a,b,z,hue]=p,accent=rnd()<.48?a:rnd()<.65?b:z;
  c.save();c.translate(x,y);
  const lot=w>94&&h>70&&rnd()<.105;
  rect(c,-3,-3,w+6,h+8,'#03061b',6);
  rect(c,0,0,w,h,'hsl('+hue+' 36% 22%)',5);
  rect(c,1.5,2,w-3,h-4,'#080c20',4);
  const pane=c.createLinearGradient(0,0,w,h);
  pane.addColorStop(0,'hsl('+hue+' 43% '+(13+rnd()*5)+'%)');pane.addColorStop(1,'#0c1127');
  rect(c,4,5,w-8,h-14,pane,2);
  const min=Math.min(w,h);
  for(let i=6;i<w-7;i+=9){
    rect(c,i,h-8,6,4,rnd()<.4?accent+'83':'#1f294c',.5);
    if(rnd()<.23)rect(c,i,2,5,1,accent+'93');
  }
  const bright=rnd()<.82;
  if(bright){
    c.shadowBlur=9;c.shadowColor=accent;
    const t=Math.min(w*.68,72);
    rect(c,5,1,t,2,accent+'c2');rect(c,1,5,2,Math.min(h*.44,39),accent+'a4');c.shadowBlur=0;
  }
  if(lot){
    for(let i=12;i<w-24;i+=18){
      rect(c,i,12,1.2,19,'#606a88');rect(c,i,h-35,1.2,20,'#606a88');
      if(rnd()<.4)rect(c,i+3,13,11,18,'#39405b',2);
    }
    label(c,'P',w/2,h/2,19,'#62708f');
  }else{
    for(let i=23;i<w-10;i+=46)rect(c,i,8,1,h-21,'#637caf18');
    for(let i=22;i<h-11;i+=32)rect(c,8,i,w-16,1,'#7786cd16');
    const roll=rnd(),feature=min<61?'fan':roll<.15?'pad':roll<.33?'tank':roll<.57?'sign':roll<.78?'glass':'fan';
    if(min>37&&feature==='fan'){
      const k=Math.min(1+Math.floor(rnd()*3),Math.floor((w-16)/25)),offset=10+rnd()*Math.max(0,h-49);
      for(let j=0;j<k;j++){
        const lx=10+j*24;
        rect(c,lx+2,offset+4,20,20,'#070c23',2);
        rect(c,lx,offset,20,20,'#334061',2);
        rect(c,lx+1.5,offset+1.5,17,17,'#171f37');
        disc(c,lx+10,offset+10,7,'#080f25');
        for(let a=0;a<6;a++)disc(c,lx+10+4*Math.cos(a*1.047),offset+10+4*Math.sin(a*1.047),2,'#2d3956');
      }
    }
    if(w>76&&h>58&&feature==='fan'&&rnd()<.72){
      const lx=w-31,ly=10+rnd()*(h-48);
      rect(c,lx+2,ly+4,22,25,'#03091e');rect(c,lx,ly,22,25,'#2c3755');
      for(let n=0;n<6;n++)rect(c,lx+3,ly+3+n*3,16,2,'#0c1730');
    }
    if(feature==='sign'&&w>90){
      const msg=['HOTEL','OPEN','24 H','RAMEN','MOTEL','PARK','NITE','CLUB'][Math.floor(rnd()*8)];
      c.save();c.translate(w/2,h*.50);c.rotate(-.085);
      rect(c,-38,-12,76,24,'#070c20',3);
      c.strokeStyle=accent+'87';c.lineWidth=1;c.strokeRect(-36,-10,72,20);
      c.shadowBlur=8;c.shadowColor=accent;label(c,msg,0,1,14,accent,'monospace',true);c.restore();
      if(inferno)signs.push({x:x+w/2,y:y+h/2,accent,phase:(x*23+y*127)%73});
    }else if(feature==='pad'&&min>85){
      c.strokeStyle='#6372937a';c.lineWidth=3;c.beginPath();c.arc(w*.57,h/2,27,0,TAU);c.stroke();
      label(c,'H',w*.57,h/2,30,'#56658d');
      for(const sx of [-1,1])for(const sy of [-1,1])disc(c,w*.57+sx*27,h/2+sy*27,1.6,accent);
    }else if(feature==='tank'){
      const r=Math.min(23,min*.23),cx=w*.43,cy=h*.47;
      disc(c,cx+4,cy+7,r+3,'#070e1f');
      disc(c,cx,cy,r+2,'#485271');disc(c,cx,cy,r,'#19233c');
      for(let k=0;k<8;k++){
        c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+r*Math.cos(k*TAU/8),cy+r*Math.sin(k*TAU/8));
        c.strokeStyle='#364366';c.stroke();
      }
      disc(c,cx,cy,6,'#344566');
      rect(c,w-13,11,3,h-30,accent+'88');
    }else if(feature!=='fan'){
      const n=Math.floor((w-18)/23);
      for(let k=0;k<n;k++)for(let j=0;j<Math.floor((h-22)/24);j++){
        const u=11+k*23,v=11+j*24;
        rect(c,u,v,20,20,'#090f27');
        rect(c,u+1,v+1,18,18,accent+'22');
        poly(c,[u+1,v+1,u+14,v+1,u+1,v+18],accent+'22');
        rect(c,u+1,v+9,18,1,'#080d20');
      }
    }
  }
  c.restore();
}
// Animate a shared set of small, transparent flame frames. Each is drawn
// entirely inside its own non-driveable block, after the static road pass.
let fireFrames,fireLots=[],signs=[];
function fireFrame(frame){
  const a=canvas(136,120),c=a.getContext('2d'),t=frame*TAU/32;
  for(let i=0;i<9;i++){
    const age=(frame/32+i/9)%1;
    const x=59+19*Math.sin(i*7)+age*20,y=80-62*age;
    c.globalAlpha=.6*(1-age);disc(c,x,y,12+13*age,'#10111c');
    glow(c,x,y,13+21*age,'#8c435f',.74);
  }
  c.globalAlpha=1;
  glow(c,66,82,72,'#ff2200',.85);glow(c,64,87,43,'#ff690c',.8);
  for(let i=0;i<9;i++){
    const x=27+i*9,y=93+6*Math.sin(i*3+t),q=t*(i%3+1)+i*7;
    const h=24+23*Math.sin(i*.386)+10*Math.sin(q),drift=Math.cos(q)*10;
    for(const [scale,color] of [[1,'#ff3908'],[.7,'#ff9010'],[.38,'#ffef83']]){
      const r=h*scale,w=(10+Math.cos(q)*3)*scale;
      c.beginPath();c.moveTo(x-w,y);
      c.bezierCurveTo(x-w*1.5,y-r*.43,x+w,y-r*.68,x+drift,y-r);
      c.bezierCurveTo(x+drift+7,y-r*.59,x+1.4*w,y-r*.37,x+w,y);
      c.quadraticCurveTo(x,y+12*scale,x-w,y);c.fillStyle=color;c.fill();
    }
  }
  for(let i=0;i<16;i++){
    const y=86-80*((frame/32+i*.137)%1),x=24+(i*41)%77+6*Math.cos(t+i);
    rect(c,x,y,1.6,3,i%2?'#ff7834':'#ffcf5b');
  }
  return a;
}
function burn(c,t){
  if(!lastReduced)for(const {x,y,phase,accent} of signs){
    const s=(Math.floor(t*9)+phase)%73;
    if(s<4||s===6){
      c.save();c.translate(x,y);c.rotate(-.085);
      rect(c,-38,-12,76,24,'#06091eb2',3);c.restore();
    }else if(s<10)glow(c,x,y,36,accent,.21);
  }
  if(!fireFrames)fireFrames=Array.from({length:32},(_,i)=>fireFrame(i));
  for(const {x,y,size,offset} of fireLots){
    const n=(Math.floor((17+offset%8)*t)+offset)%32;
    // Vary the height, direction and timing from one burning roof to another.
    const h=size*(.65+(offset%6)*.046);
    c.save();c.translate(x+(offset%2?size:0),y+size*.882-h);
    if(offset%2)c.scale(-1,1);
    c.drawImage(fireFrames[n],0,0,size,h);c.restore();
    if(offset%3===1){
      const col=Math.sin(5*t+offset)>0?'#ff3465':'#4897ff';
      glow(c,x+4,y+6,20,col,.63);rect(c,x+1,y+4,11,3,col,1);
    }
  }
}
function buildMap(m,level,p){
  fireLots=[];signs=[];
  const fireSeed=Game.seed(m.key+97112);
  const rnd=Game.seed(82000+m.key),W=m.w*S,H=m.h*S,layer=canvas(W,H),c=layer.getContext('2d');
  rect(c,0,0,W,H,'#070d22');
  const road=c.createLinearGradient(0,0,0,H);
  road.addColorStop(0,'#25304a');road.addColorStop(.48,'#283251');road.addColorStop(1,'#202947');
  for(const i of m.roads){
    const x=i%m.w*S,y=Math.floor(i/m.w)*S;
    rect(c,x-7,y-7,S+14,S+14,road,6);
  }
  for(let j=0;j<m.size*40;j++)rect(c,rnd()*W,rnd()*H,rnd()*2+1,1,'#9dc9ff12');
  // Sidewalks and continuous luminous curbs trace the actual collision lanes.
  for(const i of m.roads){
    const x=(i%m.w+.5)*S,y=(Math.floor(i/m.w)+.5)*S;
    const dirs=m.dirs[i];
    c.save();c.translate(x,y);
    for(let d=0;d<4;d++){
      if(!dirs.includes(d)){
        rect(c,20,-22,8,44,'#131b38');rect(c,21,-22,2,44,'#53668a');
        rect(c,20,-22,1.4,44,p[0]+'91');
        if(rnd()<.3){
          const a=rnd()<.65?p[0]:p[1];
          glow(c,19,0,40,a,.23);rect(c,20,-10,2,20,a);
        }
      }else if(dirs.length>=3){
        for(let j=0;j<6;j++)rect(c,16,j*5-14,5,2.3,'#cad9ff4d');
      }else if(dirs.includes((d+2)%4))rect(c,12,-1,8,2,'#cad9ff28');
      c.rotate(Math.PI/2);
    }
    c.restore();
  }
  // Merge wall cells into city blocks, then parcel their roofs.
  const used=m.grid.slice();
  for(let i=0;i<m.size;i++){
    if(used[i])continue;
    const x=i%m.w,y=Math.floor(i/m.w);
    let w=1,h=1;
    while(w<5&&x+w<m.w&&!used[i+w])w++;
    outer:while(h<4&&y+h<m.h){for(let k=0;k<w;k++)if(used[i+h*m.w+k])break outer;h++;}
    for(let j=0;j<h;j++)for(let k=0;k<w;k++)used[i+j*m.w+k]=1;
    roof(c,x*S+6,y*S+6,w*S-12,h*S-12,p,rnd,m.spec.inferno);
    if(m.spec.inferno&&w>1&&h>1&&fireSeed()<.37+.25*m.spec.fire){
      const size=Math.min(w*S-13,(h*S-14)*1.13,90+fireSeed()*45);
      const left=x*S+6+fireSeed()*(w*S-size-12),top=(y+h)*S-size*.882-6;
      const cx=left+size*.48,cy=top+size*.68;
      glow(c,cx,cy,size*.61,'#110417',.96);
      glow(c,cx,cy+size*.16,size*.9,'#ff4a14',.35);
      for(let d=0;d<12;d++)rect(c,cx+(fireSeed()-.5)*size,cy+size*.19+5*fireSeed(),3+fireSeed()*13,1.6,'#ff894666');
      fireLots.push({x:left,y:top,size,offset:Math.floor(fireSeed()*32)});
    }
  }
  for(const y of m.wraps)for(const side of [1,-1]){
    c.save();c.translate(side===1?0:W,(y+.5)*S);c.scale(side,1);
    glow(c,0,0,42,p[0],.6);
    for(let t=0;t<2;t++)poly(c,[10+t*8,-13,2+t*8,0,10+t*8,13,14+t*8,13,6+t*8,0,14+t*8,-13],p[0]);
    c.restore();
  }
  return layer;
}
function sprite(kind){
  const img=canvas(90,90),c=img.getContext('2d');c.translate(45,45);
  if(kind<2){
    c.rotate(kind*Math.PI/2);
    glow(c,0,0,12,'#a1ebff',.45);
    rect(c,-5.75,-2.4,11.5,4.8,'#f2fdff',2);
  }
  if(kind===2){
    glow(c,0,0,24,'#11ff92',.58);
    c.rotate(-.18);rect(c,-12,-6,24,16,'#008351',2);rect(c,-12,-9,24,16,'#47ff97',2);
    rect(c,-10,-7,20,12,'#007e50',1);label(c,'$',0,0,15,'#e3ffd7','monospace');
  }
  if(kind===3){
    glow(c,0,0,33,'#ff6012',.82);
    disc(c,0,0,14,'#ffe284');disc(c,0,0,12,'#ef3e11');
    poly(c,[2,-10,-7,2,-1,2,-3,10,7,-2,1,-2], '#fffbaf');
  }
  return img;
}
const icons=[0,1,2,3].map(sprite);
// All cars face east before rotation. Windows and fenders differ by unit type.
function vehicle(taxi,type,lit){
  const car=canvas(160,160),c=car.getContext('2d');
  c.translate(80,80);
  const king=taxi&&type===1;
  const trim=taxi?'#ffca17':['#4d9dff','#ff6656','#00f6eb','#f382ff','#ff9966','#ffec75'][type];
  const nose=taxi?24:[22,24,21,25,24,26][type];
  glow(c,0,0,taxi?39:32,trim,taxi ? .6 : .3);
  for(const side of [-1,1]){
    const g=c.createLinearGradient(21,0,77,0);g.addColorStop(0,taxi?'#fff6ba66':'#adeaff44');g.addColorStop(1,'#ebfff700');
    poly(c,[21,side*6,21,side*10,74,side*20,74,-side*3],g);
    glow(c,-23,side*9,14,'#ff2244',.55);
  }
  rect(c,-24,-13,48,30,'#01061dcc',6);
  for(const x of [-18,10])for(const y of [-15,10])rect(c,x,y,11,5,'#080b15',2);
  const shell=[-23,-10,-19,-13,15,-13,nose,-9,nose,9,15,13,-19,13,-23,10];
  poly(c,shell,king?'#090a1c':taxi?'#ffb90e':'#11172f');c.lineWidth=1.8;c.strokeStyle=taxi?'#fff1a3':trim;c.stroke();
  if(!taxi){
    rect(c,-9,-12,17,24,type===3?'#493873':type===2?'#62a8c2':'#cadfff',1);
    rect(c,12,-9,nose-14,18,'#233251',2);
    rect(c,-21,-2,8,4,trim);
    if(type===1||type===3)for(const x of [12,17])poly(c,[x,-7,x+4,0,x,7,x+2,7,x+6,0,x+2,-7],trim);
    if(type===2||type>=4)rect(c,-24,-13,3,26,trim);
    if(type>=4)for(const sign of [-1,1])rect(c,-19,sign*11-1,36,2,trim);
    if(type===5)poly(c,[12,-6,17,-2,21,-7,22,7,17,2,12,6],trim);
  }else{
    rect(c,12,-9,9,18,'#ffdd38',2);rect(c,-21,-9,5,18,'#ffdb1f');
    for(let i=0;i<9;i++)for(const y of [-1,1])rect(c,-13+i*3,y*(11-(i%2)*2)-1,3,2,king?'#ffe783':'#161322');
  }
  poly(c,[-15,-8,8,-10,13,-7,13,7,8,10,-15,8,-18,5,-18,-5],'#0b1023');
  poly(c,[6,-8,11,-6,11,6,6,8],taxi?'#4e5580':'#52719b');
  rect(c,9,-5,1.6,10,'#a9c9f8');
  rect(c,-10,-8,15,16,taxi?'#ffe248':'#182645',2);
  if(taxi){
    if(king)rect(c,-10,-8,15,16,'#181327',2);
    rect(c,-5,-6,6,12,'#74470b',1);rect(c,-4,-5,4,10,'#ffffca',1);
  }else{
    for(let s of [-1,1]){
      const v=lit===s,clr=s>0?'#198aff':'#ff2246';
      if(v)glow(c,-2,s*9,24,clr,.94);
      rect(c,-5,s*6-5,6,10,clr,1);rect(c,-4,s*6-4,3,8,v?'#fff':'#ffffff80');
    }
  }
  for(const s of [-1,1]){
    rect(c,nose-2,s*7-3,3,6,'#fffee9');rect(c,-24,s*7-3,3,6,'#ff3d48');
    rect(c,4,s*14-1,4,3,taxi?'#ffd221':trim,1);
  }
  return car;
}
const taxi=vehicle(true,0,0),kingpin=vehicle(true,1,0);
const units=Array.from({length:Game.units.length},(_,i)=>[-1,0,1].map(l=>vehicle(false,i,l)));
const screen=document.getElementById('board'),ctx=screen.getContext('2d',{alpha:false});
let map,layer,pal,fx=[],skids=[],sparks=[],waves=[],smoke=[],scorch=[],shake=0,impact=0,lastReduced=false;
function load(g){
  map=g.map;pal=palette(g.level);if(map.part%2)[pal[0],pal[1]]=[pal[1],pal[0]];
  if(map.part>1)[pal[1],pal[2]]=[pal[2],pal[1]];
  layer=buildMap(map,g.level,pal);
  screen.width=layer.width;screen.height=layer.height;screen.style.setProperty('--ratio',map.w/map.h);
  fx=[];skids=[];sparks=[];waves=[];smoke=[];scorch=[];shake=impact=0;
}
function puff(v,col,num){
  for(let i=0;i<num&&sparks.length<125;i++){
    const speed=(.5+Math.random()*3)*(num>6?1.7:.75),a=Math.random()*TAU;
    sparks.push({x:(v.x+.5)*S,y:(v.y+.5)*S,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,l:1,col});
  }
}
function event(type,v,n){
  if(!v)return;
  const color=({hot:'#ff8c32',impact:'#ffdc86',bust:'#ff9751',hit:'#ff3972',life:'#ffdf38',combo:'#ffdf38',bundle:'#4effa1',shield:'#66edff',chain:'#ff74b5'})[type];
  if(!lastReduced){
    if(type==='turn')skids.push({x:v.x,y:v.y,a:n*Math.PI/2,l:1});
    if(color||type==='coin')puff(v,color||'#a6f9ff',type==='coin'?3:type==='bust'?31:12);
    if(color&&type!=='bundle'&&type!=='chain'){
      waves.push({x:v.x,y:v.y,type,color,l:1});
      if(type==='bust'){
        shake=7;impact=5;
        scorch.push({x:v.x,y:v.y,l:1});
        for(let j=0;j<10;j++)smoke.push({x:v.x,y:v.y,l:1,vx:(Math.random()-.5)*2.5,vy:-Math.random()*2,r:7+Math.random()*8});
      }
      if(type==='hit')shake=9;
    }
  }
  const caption=({bust:'+'+n,bundle:'+$'+n,life:'+1 LIFE',hit:'−1',shield:'BLOCK',combo:'×'+n})[type];
  if(caption)fx.push({x:v.x,y:v.y,caption,col:color||'#ffed65',l:1});
}
function tick(){
  // Briefly slow the debris and shockwave, keeping driving and timers at 60 Hz.
  const rate=impact>0?.36:1;
  if(impact)impact--;if(shake)shake--;
  for(const p of fx)p.l-=.024;for(const p of skids)p.l-=.027;
  for(const p of waves)p.l-=(p.type==='impact'?.085:.042)*rate;
  for(const p of scorch)p.l-=.005;
  for(const p of smoke){p.l-=.027*rate;p.x+=p.vx*rate/S;p.y+=p.vy*rate/S;p.vx*=.95;p.vy*=.97;}
  for(const p of sparks){p.l-=.056*rate;p.x+=p.vx*rate;p.y+=p.vy*rate;p.vx*=.91;p.vy*=.91;}
  const alive=p=>p.l>0;
  fx=fx.filter(alive);skids=skids.filter(alive);sparks=sparks.filter(alive);
  waves=waves.filter(alive);scorch=scorch.filter(alive);smoke=smoke.filter(alive);
}
function gate(g,t,back){
  const i=back?map.back:map.exit,top=i<map.w,d=top?1:-1;
  const x=(i%map.w+.5)*S,open=back||g.open,c=ctx;
  const accent=back?'#68ceff':open?'#4affab':'#ff9a50';
  const age=g.area.overtime/Game.HZ,animate=!lastReduced&&open&&!back;
  const reveal=animate?Math.min(1,age/.42):1;
  const pulse=animate?(1+Math.sin(t*5))*.5:0;
  c.save();c.translate(x,top?S/2:screen.height-S/2);
  if(open&&!back){
    // Beacons stay on the actual exit. The sweep and sparks run once per unlock.
    glow(c,0,d*22,136+12*pulse,accent,.34+.18*pulse);
    const beam=c.createLinearGradient(0,0,0,d*125);
    beam.addColorStop(0,'#3affafc9');beam.addColorStop(.58,'#34ffb350');beam.addColorStop(1,'#20ff9300');
    poly(c,[-23,0,23,0,29,d*124,-29,d*124],beam);
    for(const side of [-1,1]){
      rect(c,side*21-1.5,d>0?17:-83,3,66,accent);
      glow(c,side*22,d*77,18,'#8affcc',.5+.4*pulse);
    }
    if(animate&&age<2.55){
      c.save();
      for(let j=0;j<3;j++){
        const f=(age-j*.44)/1.48;
        if(f<0||f>=1)continue;
        c.globalAlpha=(1-f)**2*.88;
        c.strokeStyle=accent;c.lineWidth=9*(1-f)+1;
        c.beginPath();c.arc(0,d*24,15+230*f,0,TAU);c.stroke();
      }
      for(let j=0;j<30;j++){
        const f=(age-.038*(j%10))/.96;
        if(f<0||f>=1)continue;
        const a=(.08+((j*13)%31)/36)*Math.PI;
        const r=30+(70+16*(j%6))*f;
        c.globalAlpha=1-f;c.lineWidth=2+j%4;c.strokeStyle=j%3?'#65ffbd':'#fffdb8';
        c.beginPath();c.moveTo(Math.cos(a)*r,d*(14+Math.sin(a)*r));
        c.lineTo(Math.cos(a)*(r+15),d*(14+Math.sin(a)*(r+15)));c.stroke();
      }
      c.restore();
    }
  }
  const half=back?54:open?89:56;
  rect(c,-half,-21,2*half,42,'#040e1e',5);
  if(!back&&open){
    rect(c,-half+3,-18,2*half-6,36,accent,3);
    const offset=31+49*(1-(1-reveal)**3);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let k=0;k<2;k++){
        const u=offset-8*k;
        poly(c,[u,-15,u+6,-15,u,15,u-6,15],'#023e37');
      }
      c.restore();
    }
    label(c,g.forward,0,1,31,'#03162b','Arial',true);
    if(reveal<1){
      const gap=half*(1-(1-reveal)**3);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);rect(c,gap,-18,half-gap,36,'#132f40',2);
        rect(c,gap,-18,5,36,'#ecfff9',2);c.restore();
      }
    }
  }else{
    for(const xx of [-half+3,half-7])rect(c,xx,-18,4,36,accent,1);
    rect(c,-half+3,top?-19:16,2*half-6,3,accent);
    label(c,back?g.backward:'LOCKED',0,1,back?23:18,accent,'Arial',true);
  }
  for(let k=0;k<3;k++){
    const yy=d*(32+k*17),w=open?15:10;
    c.globalAlpha=open?(lastReduced?1:.66+.34*Math.sin(7*t+k*1.8)):.38;
    poly(c,[-w,yy,0,yy-9*d,w,yy,w,yy+d*7,0,yy-2*d,-w,yy+7*d],!back&&open?'#e7fff4':accent);
  }
  c.restore();
}
function effects(c){
  for(const p of smoke){
    c.globalAlpha=p.l*.75;
    disc(c,(p.x+.5)*S,(p.y+.5)*S,p.r*(1.65-p.l),'#141831');
  }
  for(const w of waves){
    const x=(w.x+.5)*S,y=(w.y+.5)*S,f=1-w.l;
    const r=(w.type==='hot'?132:w.type==='impact'?32:80)*f+10;
    c.globalAlpha=w.l;
    c.lineWidth=1+4*w.l;c.strokeStyle=w.color;
    c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
    if(w.type==='bust'||w.type==='impact'){
      c.globalAlpha=w.l*w.l;
      glow(c,x,y,r*1.75,w.color);
      if(w.type==='bust')for(let j=0;j<7;j++)disc(c,x+Math.cos(j*.897)*r*.49,y+Math.sin(j*.897)*r*.49,7+w.l*11,j%2?'#ff5940':'#ffb31a');
      disc(c,x,y,w.l*19,'#fffee9');
    }
  }
  for(const p of sparks){c.globalAlpha=p.l;rect(c,p.x,p.y,4,4,p.col);}
  c.globalAlpha=1;
}
function draw(g,t,reduced){
  if(map!==g.map)load(g);
  const c=ctx,W=screen.width;lastReduced=reduced;
  if(reduced)t=0;
  c.save();c.globalAlpha=1;
  if(shake&&!reduced){c.fillStyle='#081023';c.fillRect(0,0,W,screen.height);c.translate(2.5*Math.sin(4*shake),2*Math.cos(5*shake));}
  c.drawImage(layer,0,0);
  if(fireLots.length)burn(c,t);
  gate(g,t,false);if(map.back>=0)gate(g,t,true);
  if(!reduced)for(const v of scorch)glow(c,(v.x+.5)*S,(v.y+.5)*S,39,'#090812',v.l*.8);
  for(const i of map.roads){
    const kind=g.pickups[i];if(!kind)continue;
    const x=(i%map.w+.5)*S,y=(Math.floor(i/map.w)+.5)*S;
    if(kind===1){
      const vertical=map.next[i][1]>=0&&map.next[i][3]>=0&&map.dirs[i].length===2;
      c.drawImage(icons[vertical?1:0],x-45,y-45);
    }else{
      c.drawImage(icons[kind],x-45,y-45);
      if(kind===3){c.strokeStyle='#ffba7780';c.lineWidth=1.8;c.beginPath();c.arc(x,y,17+2*Math.sin(t*5),0,TAU);c.stroke();}
    }
  }
  for(const p of skids){
    c.save();c.translate((p.x+.5)*S,(p.y+.5)*S);c.rotate(p.a);c.globalAlpha=p.l*.7;
    rect(c,-40,-10,39,3,'#03061c');rect(c,-40,7,39,3,'#03061c');c.restore();
  }
  function drawCar(v,sprite,pl=false){
    const y=(v.y+.5)*S,x=(v.x+.5)*S;
    function at(xx){
      c.save();c.translate(xx,y);c.rotate(v.angle);
      if(pl){
        if(g.phase==='clear'){
          let scale=Math.max(0,1-g.clearAge/33);c.scale(scale,scale);
        }
        if(g.shield&&!g.hot){
          c.strokeStyle='#7fffea';c.lineWidth=2.8;c.beginPath();c.arc(0,0,35,0,TAU);c.stroke();
        }
        if(g.ranks[0]||g.kingpin){
          for(const side of [-1,1])rect(c,-20,side*14-1,38,2,g.kingpin?'#ffe570':'#7cfcff',1);
        }
        if(g.hot){
          glow(c,0,0,47,'#ff5416',.8);
          c.strokeStyle='#100b19';c.lineWidth=9;
          c.beginPath();c.arc(0,0,31,0,TAU);c.stroke();
          c.strokeStyle=g.hot<=90?'#ff5363':'#ffb52d';c.lineWidth=5.5;
          c.beginPath();c.arc(0,0,31,-Math.PI/2-v.angle,-Math.PI/2-v.angle+TAU*g.hotFraction);c.stroke();
          for(const y of [-7,7]){
            const flame=46+8*Math.sin(t*29);
            poly(c,[-20,y-5,-flame,y,-20,y+5],'#ff8b25');
            poly(c,[-20,y-3,-flame*.78,y,-20,y+3],'#fffece');
            if(!reduced){
              poly(c,[-28,y,-flame,y-3,-57,y+3,-74,y,-57,y+6,-flame,y],'#93f6ff');
              rect(c,-86,y-1,50,2,'#ff7b3a80',1);
            }
          }
        }
        if(!g.hot&&g.inv&&g.phase!=='clear'){
          const start=-Math.PI/2-v.angle;
          glow(c,0,0,43,'#32d8ff',.37);
          c.strokeStyle='#061428';c.lineWidth=6.5;
          c.beginPath();c.arc(0,0,29,0,TAU);c.stroke();
          c.strokeStyle='#6aeaff';c.lineWidth=4;
          c.beginPath();c.arc(0,0,29,start,start+TAU*g.safeFraction);c.stroke();
        }
      }
      c.drawImage(sprite,-80,-80);
      if(g.testing&&g.outlines&&g.phase!=='clear'){
        // Same spine and radius as the sweep. Exclude headlights and sparks.
        const h=Game.HALF_SPINE*S,r=Game.DIAMETER*S/2;
        const ink=!pl?'#ff5271':g.hot?'#ff901f':g.inv?'#63eeff':'#ffe969';
        c.beginPath();c.roundRect(-h-r,-r,2*(h+r),2*r,r);
        c.fillStyle=ink+'59';c.fill();c.strokeStyle='#08081a';c.lineWidth=4;c.stroke();
        c.strokeStyle=ink;c.lineWidth=2.25;c.stroke();
      }
      if(!pl&&v.flash&&!reduced)glow(c,0,0,30,'#fffce4',v.flash*.12);
      c.restore();
      if(!pl&&v.hp<v.maxHP){
        const ty=y<40?y+27:y-30;
        rect(c,xx-21,ty-2,42,8,'#0b0b20',2);
        for(let j=0;j<v.maxHP;j++){
          const w=38/v.maxHP;
          rect(c,xx-19+j*w,ty,w-1,4,'#492744');
          rect(c,xx-19+j*w,ty,(w-1)*Math.max(0,Math.min(1,v.hp-j)),4,v.hp<=1?'#ff5f68':'#ffdc5a');
        }
        if(!reduced){
          const f=(t*2.8+v.id)%1;
          disc(c,xx-Math.cos(v.angle)*18+f*4,y-Math.sin(v.angle)*18-11*f,3+f*6,'#060822a0');
          if(v.hp<=1)disc(c,xx-17*Math.cos(v.angle),y-17*Math.sin(v.angle),2.5,'#ffa159');
        }
      }
    }
    at(x);if(x<80)at(x+W);if(x>W-80)at(x-W);
  }
  for(const b of g.shots){
    const x=(b.x+.5)*S,y=(b.y+.5)*S;
    c.save();c.translate(x,y);c.rotate(b.d*Math.PI/2);rect(c,-13,-2,15,4,'#ff8326',2);rect(c,-5,-3,8,6,'#fff689',2);c.restore();
  }
  for(const cop of g.cops)if(!cop.down){
    if(g.phase==='clear')c.globalAlpha=Math.max(0,1-g.clearAge/42);
    drawCar(cop,units[cop.kind][cop.memory&&!reduced?(Math.floor(t*6)%2)*2:1]);
  }
  c.globalAlpha=1;
  if(!reduced)effects(c);
  drawCar(g.player,g.kingpin?kingpin:taxi,true);
  for(const p of fx){
    const x=Math.min(W-39,Math.max(39,(p.x+.5)*S)),y=(p.y+.5)*S+(p.y<1?1:-1)*(30+(reduced?0:(1-p.l)*26));
    c.globalAlpha=Math.min(1,p.l*3);c.shadowColor='#030517';c.shadowBlur=5;
    label(c,p.caption,x,y,21,p.col,'Arial',true);c.shadowBlur=0;
  }
  c.globalAlpha=1;c.restore();
}
return {load,draw,tick,event};
})();
