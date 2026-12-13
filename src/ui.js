const $=id=>document.getElementById(id);
const iconsUI={
 test:'M4 21V4m0 1 6-2 5 3 6-2v10l-6 2-5-3-6 2',
 trophy:'M6 4h12v4c0 5-2 8-6 8s-6-3-6-8zM6 6H2c0 4 1 6 5 6m11-6h4c0 4-1 6-5 6m-5 4v4m-5 1h10',
 play:'M6 3l14 9-14 9z',
 settings:'M9 4l.6-2h4.8l.6 2 2 .9 2.1-.4 2.4 4.2L20 10v4l1.5 1.3-2.4 4.2-2.1-.4-2 .9-.6 2H9.6L9 20l-2-.9-2.1.4-2.4-4.2L4 14v-4L2.5 8.7l2.4-4.2L7 4.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 book:'M12 20V6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1',
 audio:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 muted:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 small:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 close:'M5 5l14 14M19 5 5 19',pause:'M8 5v14m8-14v14',
 money:'M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h1m12 0h1',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
 exit:'M9 20H3V4h6m-1 8h13m-6-6 6 6-6 6',
 pad:'M2 6h20v12H2zM5 10h1m3 0h1m4 0h1m3 0h1M7 14h10'
};
function icon(k){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(k==='pause'?3:2)+'" stroke-linecap="round" stroke-linejoin="round" fill="'+(k==='play'?'currentColor':'none')+'"><path d="'+iconsUI[k]+'"/></svg>';
}
function setIcon(element,k){element.innerHTML='<i class="ic">'+icon(k)+'</i>';}
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const STORAGE='wanted.neon.v3.',defaults={music:57,effects:75,mute:false,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches};
let storageOK=true;
function read(key,def){
  try{return JSON.parse(localStorage.getItem(STORAGE+key))??def;}catch{storageOK=false;return def;}
}
function write(key,value){
  try{localStorage.setItem(STORAGE+key,JSON.stringify(value));}catch{storageOK=false;}
}
const settings={...defaults,...read('sound',{})};
for(const k of ['music','effects'])if(!Number.isFinite(settings[k])||settings[k]<0||settings[k]>100)settings[k]=defaults[k];
function clean(s){return String(s).toUpperCase().replace(/[^A-Z0-9 ._-]/g,'').trim().slice(0,10)||'ANON';}
const boards=read('boards',{});
const records={};
for(const k of ['score','cleared']){
  const list=Array.isArray(boards?.[k])?boards[k]:[];
  records[k]=Game.sort(k,list.filter(r=>r&&['score','cleared','frames','kills'].every(f=>Number.isSafeInteger(r[f])&&r[f]>=0))
    .map(r=>({...r,name:clean(r.name)})));
}
const pad=(n,len=2)=>String(n).padStart(len,'0');
const pts=n=>n.toLocaleString('en-US');
const time=t=>Math.floor(t/3600)+':'+pad(Math.floor(t/60)%60);
const best=k=>records[k][0]?.[k]||0;
function refresh(){
  $('record').textContent=pad(best('score'),7);
  $('recordLevel').textContent=pad(best('cleared'));
  setIcon($('audio'),settings.mute?'muted':'audio');
  $('audio').setAttribute('aria-pressed',String(settings.mute));
  document.body.classList.toggle('reduce',!!settings.reduce);
  Sound.settings(settings);
}
function saveSettings(){write('sound',settings);refresh();}
let mode='home',modal='',game=null,returnTo='',boardKind='score',selected=0,stamp=performance.now(),demoTime=0;
let newRecord=false,entered=false,candidate=null,qualifies=false,hadRecord=false,stage='',noticeLife=0,noticePriority=0;
const fixed={rem:0},notices=[];
let walletValue=0,oldMap=null;
function clearNotices(){
  notices.length=0;noticeLife=0;noticePriority=0;$('notice').hidden=true;
}
function resetFX(){
  clearNotices();document.querySelectorAll('.flying').forEach(el=>el.remove());oldMap=null;
}
const buttons=()=>[...document.querySelectorAll(modal?'#panel .choice':'#mainNav button:not([hidden])')];
function select(index,beep=false){
  const all=buttons();if(!all.length)return;
  const next=Game.mod(index,all.length);
  if(beep&&next!==selected)Sound.effect('select');
  selected=next;
  all.forEach((b,i)=>b.classList.toggle('selected',i===selected));
}
function choice(action,title){return '<button class="choice" data-action="'+action+'">'+title+'</button>';}
function panel(which,over,title,contents,wide=false,canClose=true){
  modal=which;$('shade').hidden=false;$('panel').className=wide?'wide':'';
  $('panel').innerHTML=(canClose?'<button class="close" data-action="close" aria-label="Close">'+icon('close')+'</button>':'')+
    '<span class="over">'+over+'</span><h2 id="heading">'+title+'</h2>'+contents;
  $('panel').scrollTop=0;select(0);fixed.rem=0;
  $('shop').inert=true;$('game').inert=true;$('home').inert=true;$('tools').inert=true;
}
function dismiss(){
  modal='';$('shade').hidden=true;$('panel').innerHTML='';fixed.rem=0;
  $('shop').inert=false;$('game').inert=false;$('home').inert=false;$('tools').inert=false;
  if(mode==='home')select(0);
  stamp=performance.now();
}
function help(){
  const items=[
    ['pad','Drive','Tap an arrow or WASD to start. Queue a turn early or tap the opposite direction to reverse. Side tunnels wrap around. Esc pauses.'],
    ['money','Lines for points, cash for upgrades','White lines score 10 points. Every 10 lines boosts your combo up to ×5. A hit or five empty seconds breaks it. Avoid hits to earn hearts. Each green bundle adds $100 to your wallet.'],
    ['bolt','Go HOT','Orange HOT gives speed, automatic fire and immunity. The blue SAFE ring shows temporary protection after a hit, a start or a gate crossing. Chain takedowns within six seconds to earn 200 to 1,000 points each. Break line of sight to lose the chase.'],
    ['exit','Find the exit','Collect enough white lines to open the green exit. Clear two sections from level 6, three from 11 and four from 21. Green takes you forward and blue takes you back. Earn 500 × level for escaping, the same again for losing no hearts and 1,000 × level for collecting all lines and cash.'],
    ['settings','Build your taxi','Spend cash on as many upgrades as you can afford after each level. Choose with ↑ and ↓, install with Enter and continue with N. Max out all seven upgrades for a new finish, extra hearts, a shield and HOT starts. From level 26, Kingpin Tier II offers stronger perks, combo insurance and a second chance after arrest. Cash and upgrades reset each run.'],
    ['trophy','Chase both records','High Scores rewards points. Most Wanted rewards levels cleared. End a run from Pause or the garage. Save locally or share a nickname in the online game.']
  ];
  panel('help','DRIVER GUIDE','How to play','<div class="help">'+items.map(([ic,t,s])=>'<i class="ic">'+icon(ic)+'</i><p><b>'+t+'</b><br>'+s+'</p>').join('')+'</div>'+choice('close','Got it'),true);
}
function prefs(){
  let body='';
  for(const [key,title] of [['music','Music'],['effects','Sound effects']])
    body+='<label class="setting">'+title+' <output id="'+key+'Val">'+settings[key]+'%</output><input type="range" min="0" max="100" data-set="'+key+'" value="'+settings[key]+'"></label>';
  for(const [key,title] of [['mute','Mute all audio'],['reduce','Reduced motion']])
    body+='<label class="setting">'+title+'<input type="checkbox" data-set="'+key+'" '+(settings[key]?'checked':'')+'></label>';
  panel('settings','AUDIO & DISPLAY','Settings',body+'<p>M toggles sound. F toggles full screen. Changes are saved automatically.</p>'+choice('close','Done'));
}
function pause(){
  if(mode!=='play'||modal||!['drive','ready'].includes(game.phase))return;
  const gear=[game.shield?'SHIELD ×'+game.shieldHits:'',game.insured?'COMBO INSURED':'',game.card?'JAIL CARD':''].filter(Boolean).join('  ·  ');
  const report='<div class="routeReport">'+game.areas.map((a,i)=>
    '<div class="'+(game.part===i?'here':'')+'"><span>'+(game.areas.length>1?'SECTION '+Game.sectionName(i):'CITY')+'</span><span>'+
    a.count+' / '+a.map.total+' LINES</span><span>$'+pts(a.bags*100)+' / $'+pts(a.map.budget*100)+'</span></div>'
  ).join('')+'</div>';
  panel('pause',(game.testing?'TEST  /  ':'')+'LEVEL '+pad(game.level)+' &nbsp; / &nbsp; '+Game.districts[game.spec.district],'Paused',
   report+(gear?'<p class="loadout">'+gear+'</p>':'')+choice('resume','Resume')+choice('settings','Settings')+choice('help','How to play')+choice('retire',game.testing?'Level select':'End run')+(game.testing?choice('testCrash','Test final hit')+choice('toggleTest','Turn off test mode'):''));
}
function home(){
  mode='home';game=null;dismiss();refresh();
  resetFX();$('shop').hidden=true;$('home').hidden=false;$('game').hidden=true;$('pause').hidden=true;
}
function notify(msg,color='#4fffb7',duration=88,priority=1){
  if(noticeLife&&priority<=noticePriority){
    if(priority&&notices.length<3)notices.push({msg,color,duration,priority,frame:game.frames});
    return;
  }
  noticePriority=priority;noticeLife=duration;
  const el=$('notice');el.textContent=msg;el.style.color=color;el.hidden=false;
  if(!settings.reduce)el.animate([{opacity:0,scale:'.86'},{opacity:1,scale:'1'}],{duration:135});
}
function award(id){
  if(settings.reduce)return;
  const el=$(id);el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');
}
function cashFly(v){
  if(settings.reduce)return;
  const board=$('board').getBoundingClientRect(),wallet=$('wallet').getBoundingClientRect(),m=game.map;
  const chip=document.createElement('div');chip.className='flying';chip.textContent='$';
  document.body.append(chip);
  const x=board.left+(v.x+.5)/m.w*board.width,y=board.top+(v.y+.5)/m.h*board.height;
  const dx=wallet.x+wallet.width/2-x,dy=wallet.y+wallet.height/2-y;
  chip.style.left=x+'px';chip.style.top=y+'px';
  const anim=chip.animate([{transform:'scale(.4)',opacity:0},{transform:'translate(0,-15px) scale(1.12)',offset:.24,opacity:1},
    {transform:'translate('+dx*.55+'px,'+(dy*.62-60)+'px) rotate(-20deg)',offset:.67,opacity:.95},
    {transform:'translate('+dx+'px,'+dy+'px) scale(.36)',opacity:.1}],{duration:410,easing:'ease-in'});
  anim.onfinish=()=>chip.remove();
}
function emit(type,v,n){
  City.event(type,v,n);
  if(mode==='demo')return;
  Sound.effect(type);
  if(['combo','bust','clear'].includes(type))award('score');
  if(type==='bundle'){award('wallet');cashFly(v);}
  if(type==='section'){
    clearNotices();
    notify('SECTION '+game.letter+'    /    '+(n?'BLUE GATE '+game.backward:'GREEN GATE '+game.forward),'#70eaff',105,3);
  }

  if(type==='sweep')notify('CLEAN SWEEP    /    +'+pts(game.level*Game.CFG.sweep)+' AT EXIT',undefined,110,4);
  if(type==='bank')notify('BANK CLEANED    /    +$'+pts(game.levelCash),undefined,85,2);
  if(type==='life')notify('EXTRA LIFE    /    '+game.lives+' HEARTS','#ffdf38',75,2);
  if(type==='insured')notify('INSURANCE    /    COMBO SAVED','#ffdb62',83,4);
  if(type==='shield')notify('SHIELD    /    '+game.shieldHits+' LEFT','#78eaff',62,3);
  if(type==='combo')notify(['','','ON A ROLL','UNTOUCHABLE','HIGH ROLLER','MAX COMBO'][n]+'    /    ×'+n,'#ffde46',59,1);
  if(type==='chain')notify(({2:'DOUBLE TROUBLE',3:'TRIPLE THREAT',5:'MOST WANTED'})[n]+'    /    '+n+' IN A ROW','#ff6eae',70,2);
  if(type==='hot')notify('HOT    /    AUTO FIRE','#ff9c42',46,1);
  if(type==='cold')notify('HOT ENDED','#ff945d',36,0);
  if(type==='hit'){clearNotices();notify('HIT    /    −1 HEART','#ff6387',45,2);}
}
function enterGarage(){
  mode='garage';fixed.rem=0;resetFX();$('shop').hidden=false;$('game').hidden=true;$('pause').hidden=true;
  Garage.begin(game);
}
function leaveGarage(){
  if(mode!=='garage'||modal||game.phase!=='garage')return;
  mode='play';fixed.rem=0;stage='';walletValue=game.wallet;
  $('shop').hidden=true;$('game').hidden=false;$('pause').hidden=false;
  const arrival=game.destination===Game.CFG.inferno||game.preparing&&game.destination>Game.CFG.inferno;
  game.nextLevel();paint(performance.now()/1000);
  if(arrival)Cinema.show('intro');
}
$('score').addEventListener('animationend',()=>$('score').classList.remove('pop'));
function start(demo=false,testing=false){
  if(testing&&!Practice.on)return;
  Rankings.reset();
  mode=demo?'demo':'play';dismiss();game=testing?Practice.create():new Game.Run(emit);
  stage='';newRecord=false;entered=false;candidate=null;hadRecord=false;
  demoTime=0;walletValue=0;resetFX();$('shop').hidden=true;
  $('game').hidden=false;$('home').hidden=true;$('demo').hidden=!demo;$('pause').hidden=demo;
  $('notice').hidden=true;
  if(testing){enterGarage();return;}
  if(demo)game.steer(2);else Sound.effect('district');
  paint(0);
}
function endRun(retired=false){
  if(entered)return;
  entered=true;game.phase='ended';game.retired=retired;
  if(game.testing){
    candidate=null;newRecord=false;qualifies=false;
    panel('testSummary','UNRANKED   /   LEVEL '+pad(game.level),'Test complete',
      '<div class="payout">'+pts(game.score)+' PTS</div><p>Started at level '+game.firstLevel+'. Cleared '+(game.cleared-game.firstLevel+1)+'. Test scores are never saved.</p>'+
      choice('selectLevel','Test another level')+choice('toggleTest','Turn off test mode')+choice('menu','Main menu'),false,false);
    return;
  }
  candidate=game.result('');
  qualifies=['score','cleared'].some(k=>Game.sort(k,records[k].concat(candidate)).includes(candidate));
  newRecord=game.score>best('score')||game.cleared>best('cleared');
  const share=Rankings.shareable(game);
  if(!qualifies&&!share){summary();return;}
  panel('name',newRecord?'PERSONAL BEST':qualifies?'LOCAL TOP 20':'RUN COMPLETE',retired?'Run complete':'Busted!',
    '<div class="payout">'+pts(game.score)+' PTS</div><p>'+game.cleared+(game.cleared===1?' level':' levels')+' cleared &nbsp; / &nbsp; '+game.kills+(game.kills===1?' takedown':' takedowns')+' &nbsp; / &nbsp; '+time(game.frames)+'</p>'+
    '<label for="name" class="over">DRIVER NAME</label><input autofocus autocomplete="off" maxlength="10" id="name" placeholder="ANON">'+
    (share?'<p id="nameNote" role="status">Sharing makes your nickname and run stats public if you reach the Top 20.</p>'+choice('save','Save & share')+choice('localOnly','Save locally only'):choice('save','Save record'))+
    (share?'<p>Enter to share. Esc saves locally as ANON.</p>':'<p>Enter to save. Esc saves as ANON.</p>'),false,false);
  const name=$('name');name.value=clean(read('driver',''))==='ANON'?'':clean(read('driver',''));name.focus();name.select();
}
function saveName(name,share=true){
  if(game?.testing||modal!=='name'||!candidate)return;
  const nickname=clean(name);
  if(share&&Rankings.shareable(game)){
    if(!Rankings.validName(nickname)){
      set('nameNote','Choose another nickname with letters or numbers, or save locally.');
      $('name').focus();$('name').select();return;
    }
    Rankings.save(game,{...candidate,name:nickname});
  }
  candidate.name=nickname;
  for(const k in records)records[k]=Game.sort(k,records[k].concat(candidate));
  write('boards',records);write('driver',candidate.name);candidate=null;refresh();summary();
}
function summary(){
  const stats=[['Levels cleared',game.cleared],['Police takedowns',game.kills],['Cash collected','$'+pts(game.earned)],['Upgrades installed',game.ranks.reduce((a,b)=>a+b)+' / 28'],['Time on the road',time(game.frames)]];
  panel('summary',newRecord?'PERSONAL BEST':qualifies?'LOCAL TOP 20':'RUN SUMMARY',game.retired?'Run complete':'Busted!',
   '<div class="payout">'+pts(game.score)+' PTS</div>'+
   stats.map(([t,n])=>'<div class="row">'+t+'<strong>'+n+'</strong></div>').join('')+
   (!storageOK?'<p>Records are in memory for this session.</p>':'')+
   Rankings.status()+choice('play','Drive again')+choice('scores','Leaderboards')+choice('menu','Main menu'),false,false);
  Rankings.updateStatus();
}
function close(){
  if(modal==='name'){saveName('ANON',false);return;}
  if(modal==='summary'||modal==='testSummary'){home();return;}
  if(modal==='pause'){dismiss();return;}
  if(returnTo==='garage'){dismiss();return;}
  if(returnTo==='summary'){summary();return;}
  if(returnTo==='pause'){dismiss();pause();return;}
  dismiss();
}
function action(k){
  stamp=performance.now();
  if(mode==='scene'&&k!=='mute'&&k!=='fullscreen'){Cinema.action(k);return;}
  if(!['mute','fullscreen','play','save','buy','advance'].includes(k))Sound.effect('ok');
  switch(k){
    case 'play':if(Practice.on)Practice.show();else start();break;
    case 'toggleTest':Practice.toggle();break;
    case 'selectLevel':Practice.show();break;
    case 'launchTest':case 'previous':case 'next':Practice.handle(k);break;
    default:if(modal==='test')Practice.handle(k);break;
    case 'buy':if(mode==='garage'&&!modal)Garage.buy(game);break;
    case 'partsView':if(mode==='garage'&&!modal)Garage.switchView(game);break;
    case 'advance':leaveGarage();break;
    case 'previewArrest':if(mode==='garage'&&!modal&&game?.testing)Cinema.show('preview');break;
    case 'testCrash':
      if(game?.testing&&modal==='pause'){
        dismiss();game.shieldHits=0;game.lives=1;game.phase='drive';game.hit();Cinema.show('arrest');
      }
      break;
    case 'scores':returnTo=modal;Rankings.open();break;
    case 'score':case 'cleared':case 'global':case 'local':Rankings.toggle(k);break;
    case 'retryScore':Rankings.retry();break;
    case 'localOnly':saveName($('name').value,false);break;
    case 'help':returnTo=modal;help();break;
    case 'settings':returnTo=modal;prefs();break;
    case 'pause':pause();break;
    case 'resume':case 'cancel':dismiss();break;
    case 'close':close();break;
    case 'retire':if(game.testing){Practice.show();break;}returnTo=mode==='garage'?'garage':'pause';panel('confirm','END RUN','Park the taxi?', '<p>Save your score and completed levels. A new run starts with three hearts, an empty wallet and a stock taxi.</p>'+choice('resume','Keep playing')+choice('finish','End run'));break;
    case 'finish':endRun(true);break;
    case 'menu':home();break;
    case 'save':saveName($('name').value);break;
    case 'mute':settings.mute=!settings.mute;saveSettings();if(modal==='settings')$('panel').querySelector('[data-set=mute]').checked=settings.mute;break;
    case 'fullscreen':{
      const promise=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();
      if(promise)promise.catch(()=>{$('full').title='Use the browser full screen key';});
      break;
    }
  }
}
document.addEventListener('fullscreenchange',()=>setIcon($('full'),document.fullscreenElement?'small':'full'));
document.addEventListener('input',e=>{
  if(e.target.id==='testNumber'){Practice.update();return;}
  const k=e.target.dataset.set;
  if(k){const box=e.target.type==='checkbox';settings[k]=box?e.target.checked:Number(e.target.value);if(!box)$(k+'Val').textContent=settings[k]+'%';saveSettings();}
});
document.addEventListener('change',e=>{if(e.target.dataset.set==='effects')Sound.effect('coin');});
document.addEventListener('pointerdown',()=>{Sound.init(settings);stamp=performance.now();});
document.addEventListener('pointermove',e=>{
  stamp=performance.now();
  const b=e.target.closest('nav button,.choice');
  if(b){const n=buttons().indexOf(b);if(n>=0&&n!==selected)select(n,true);}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(b){
    b.blur();
    if(b.dataset.part!=null&&mode==='garage'&&!modal)Garage.choose(game,+b.dataset.part);
    else action(b.dataset.action);
  }
  else if(mode==='demo')start();
});
document.addEventListener('focusin',e=>{
  const i=buttons().indexOf(e.target);if(i>=0)select(i);
});
const directions={ArrowUp:3,w:3,ArrowDown:1,s:1,ArrowLeft:2,a:2,ArrowRight:0,d:0};
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  Sound.init(settings);stamp=performance.now();
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  if(modal==='name'){
    if(key==='Enter'||key==='Escape'){e.preventDefault();if(!e.repeat){
      const local=key==='Escape'||e.target.dataset.action==='localOnly';
      saveName(key==='Escape'?'ANON':$('name').value,!local);
    }}
    return;
  }
  if(key==='Tab')return;
  if(modal==='test'){
    if(['Enter',' ','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','+','-','Escape'].includes(key)){
      e.preventDefault();Practice.key(e,key);
    }
    return;
  }
  if(modal==='settings'&&e.target.matches('input')&&key!=='Escape'&&key!=='Enter')return;
  if(e.repeat){e.preventDefault();return;}
  if(key==='f'||key==='m'){action(key==='f'?'fullscreen':'mute');return;}
  if(mode==='scene'){e.preventDefault();Cinema.key(key,e.target);return;}
  if(mode==='demo'){
    e.preventDefault();if(key==='Enter'||key==='r'||key===' ')start();else home();return;
  }
  if(modal||mode==='home'){
    if(key==='Escape'&&modal){e.preventDefault();close();return;}
    if(modal==='scores'&&['g','l'].includes(key)){action(key==='g'?'global':'local');return;}
    if(modal==='scores'&&['ArrowUp','ArrowDown','PageDown','PageUp'].includes(key)){
      e.preventDefault();
      const scroll=$('boardScroll');
      scroll.scrollTop+=(key.endsWith('Up')?-1:1)*(key.startsWith('Page')?scroll.clientHeight*.85:44);
      return;
    }
    if(modal==='scores'&&['ArrowLeft','ArrowRight','a','d'].includes(key)){action(boardKind==='score'?'cleared':'score');return;}
    if(key==='r'&&(!modal||modal==='summary'||modal==='pause')){action(modal==='pause'?'resume':'play');return;}
    if(key==='q'&&modal==='summary'){home();return;}
    const d=directions[key];
    if(d===1||d===3){e.preventDefault();select(selected+(d===1?1:-1),true);document.activeElement?.blur();return;}
    if(key==='Enter'||key===' '){
      e.preventDefault();
      const b=e.target.closest('button')||buttons()[selected];
      if(b){b.blur();action(b.dataset.action);}
    }
    return;
  }
  if(mode==='garage'){
    if((key==='Enter'||key===' ')&&e.target.closest('button'))return;
    e.preventDefault();Garage.key(game,key);return;
  }
  if(key==='Escape'){e.preventDefault();pause();return;}
  if(key==='c'&&game?.testing&&['ready','drive'].includes(game.phase)){
    game.outlines=!game.outlines;
    notify('COLLISION OUTLINES   /   '+(game.outlines?'ON':'OFF'),'#8aeaff',60,4);
    return;
  }
  if(key==='Enter'&&game.phase==='clear'){
    e.preventDefault();game.clearAge=Game.CFG.clearTicks-1;return;
  }
  if(directions[key]!=null){e.preventDefault();game.steer(directions[key]);}
});
function blurPause(){if(mode==='play')pause();fixed.rem=0;}
window.addEventListener('blur',blurPause);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){blurPause();Sound.sleep();}
  stamp=performance.now();fixed.rem=0;
});
function set(id,value){
  const el=$(id),s=String(value);if(el.textContent!==s)el.textContent=s;
}
function meter(id,value){const el=$(id),v='scaleX('+Math.min(1,Math.max(0,value)).toFixed(3)+')';if(el.style.transform!==v)el.style.transform=v;}
function drivingAids(g){
  const m=g.map,clock=$('hotClock'),unlock=$('unlock'),p=g.player;
  const showGate=g.phase==='drive'&&g.open&&g.area.overtime<156;
  if(showGate){
    if(unlock.hidden||oldMap!==m){
      const x=m.exit%m.w;
      const zone=x<m.w*.36?'LEFT':x>m.w*.64?'RIGHT':'CENTER';
      unlock.querySelector('strong').textContent=g.last?'EXIT OPEN':'ROUTE '+g.forward+' OPEN';
      unlock.querySelector('span').textContent=(m.top?'▲ TOP ':'▼ BOTTOM ')+zone;
      unlock.classList.toggle('lower',m.top);
    }
  }
  unlock.hidden=!showGate;
  clock.hidden=!g.hot||!['drive','ready'].includes(g.phase);
  if(!clock.hidden){
    clock.classList.toggle('urgent',g.hot<=90);
    clock.firstElementChild.textContent=g.hotLabel;
    clock.lastElementChild.style.transform='scaleX('+g.hotFraction+')';
    // Keep the digits upright, behind the direction of travel and inside the map.
    const below=p.y<1.7||(p.dir===3&&p.y<m.h-2.2);
    clock.style.setProperty('--unit','min('+(100/m.w)+'cqw,'+(100/m.h)+'cqh)');
    clock.style.setProperty('--dx',Math.max(1.6,Math.min(m.w-1.6,p.x+.5))-m.w/2);
    clock.style.setProperty('--dy',p.y+.5-m.h/2+(below?1.52:-1.52));
  }
}
function dashboard(g){
  drivingAids(g);
  const m=g.map,life=Game.lifeGoal(g.lives);
  if(oldMap!==m){
    oldMap=m;
    $('notice').classList.toggle('lower',m.top);
    set('level',(g.testing?'TEST ':'LEVEL ')+pad(g.level)+(g.areas.length>1?' / '+g.letter+' · '+(g.part+1)+'/'+g.areas.length:''));set('district',Game.districts[g.spec.district]);
    $('game').classList.toggle('inferno',g.spec.inferno);
    $('gears').innerHTML=g.ranks.map((r,k)=>'<span title="'+Game.parts[k].name+' '+r+' / 4"><i style="height:'+r*25+'%"></i></span>').join('');
    if(g.phase==='ready')clearNotices();
  }
  set('score',pad(g.score,7));set('best',g.testing?'UNRANKED':pad(mode==='demo'?best('score'):Math.max(g.score,best('score')),7));
  walletValue=settings.reduce?g.wallet:Math.min(g.wallet,walletValue+Math.ceil((g.wallet-walletValue)*.22));
  set('wallet',g.testing?'$∞':'$'+pts(walletValue));set('remaining','$'+pts(100*(m.budget-g.area.bags)));
  set('gearLabel',g.card?'JAIL CARD':g.kingpin?'KINGPIN':'TAXI '+g.ranks.reduce((a,b)=>a+b)+' / 28');
  set('lives','♥'.repeat(g.lives)+(g.shield?' ◆'.repeat(g.shieldHits):''));set('life',Number.isFinite(life)?'LIFE '+g.lifeProgress+' / '+life:'MAX LIVES');
  const stars=Math.min(5,Math.ceil(g.alert));
  if($('stars').dataset.n!==String(stars)){
    $('stars').innerHTML='<span>'+'★'.repeat(stars)+'</span>'+'★'.repeat(5-stars);
    $('stars').dataset.n=stars;
  }
  if(m.back>=0&&noticeLife)$('notice').classList.toggle('lower',g.player.y<m.h/2);
  set('pursuit',g.hot?'FLEEING':g.seen?'IN PURSUIT':g.alert?'SEARCHING':'WANTED');
  set('cashLabel',g.open?'LINES':'LINE GOAL');
  set('amount',g.count+' / '+(g.open?m.total:m.goal));
  meter('cashBar',g.count/(g.open?m.total:m.goal));
  const safe=!g.hot&&g.inv>0&&g.phase!=='clear';
  set('heatLabel',safe?'SAFE':g.chain?'HOT  /  '+g.chain+' KO':'HOT');
  set('timer',safe?g.safeLabel:g.hot?g.hotLabel:g.chain?'CHAIN '+Math.ceil(g.chainTime/60)+'s':'OFF');
  const heat=$('timer').closest('.heat');
  heat.classList.toggle('active',!!g.hot||safe);
  heat.classList.toggle('safe',safe);
  heat.classList.toggle('hotEnd',g.hot>0&&g.hot<=90);
  meter('hotBar',safe?g.safeFraction:g.hot?g.hotFraction:g.chainTime/Game.CFG.chainTicks);
  set('mult','×'+g.mult+(g.insured?' ◆':''));meter('comboBar',g.clock/g.comboTicks);
  $('exitBox').classList.toggle('open',g.open);
  set('exitLabel',g.last?'GETAWAY':g.forward);
  set('getaway',g.open?(g.map.top?'▲ OPEN':'▼ OPEN'):'Locked');
}
function paint(t){
  const g=game;City.draw(g,t,settings.reduce);dashboard(g);
  const b=$('banner');
  if(stage!==g.phase){
    stage=g.phase;
    $('pause').disabled=stage==='clear';
    b.className='';b.hidden=false;
    if(stage==='ready'){
      const debut=Game.units.find(u=>u[1]===g.level&&g.level!==1);
      const target=g.map.goal+' WHITE LINES TO OPEN '+(g.last?'EXIT':'ROUTE '+g.forward);
      const intro=g.returning?'<span>BACK ON THE STREET</span> &nbsp; • &nbsp; ARROWS OR WASD TO DRIVE &nbsp; • &nbsp; 3s PROTECTION':debut?'<span>NEW &nbsp; / &nbsp; '+debut[0]+' &nbsp; '+debut[2]+' HP</span> &nbsp; • &nbsp; '+target:
        g.level===1?'WASD OR ARROWS &nbsp; • &nbsp; '+target+' &nbsp; • &nbsp; <span>GREEN = $100</span>':
        target+' &nbsp; • &nbsp; <span>'+g.speed.toFixed(1)+' TILES/S</span>';
      b.innerHTML='<div class="hint'+(g.map.top?' lower':'')+'">'+intro+' </div>';
    }else if(stage==='clear'){
      clearNotices();
      b.className='win';b.innerHTML='<div><small>LEVEL '+pad(g.level)+' &nbsp; / &nbsp; '+Game.districts[g.spec.district]+'</small><strong><span class="checkers"></span>GETAWAY SUCCESSFUL<span class="checkers"></span></strong><span class="earned" id="totalBonus"></span><em class="break" id="breakdown"></em><div class="recap" id="recap"></div><em class="skip">ENTER &nbsp; / &nbsp; OPEN GARAGE</em></div>';
    }else b.hidden=true;
  }
  if(stage==='clear'){
    const a=g.clearAge,bonus=g.bonus;
    b.style.opacity=settings.reduce?'1':Math.min(1,a/28);
    const total=bonus.clear+bonus.clean+bonus.sweep;
    const f=settings.reduce?1:Math.min(1,a/75);
    set('totalBonus',pts(g.score-g.baseScore-total+Math.round(total*(1-(1-f)**3)))+' PTS THIS LEVEL');
    set('breakdown',['GETAWAY +'+pts(bonus.clear),bonus.clean?'NO HEARTS LOST +'+pts(bonus.clean):'',bonus.sweep?'CLEAN SWEEP +'+pts(bonus.sweep):''].filter(Boolean).join('  /  '));
    if(!$('recap').childElementCount){
      $('recap').innerHTML=[['CASH','$'+pts(g.levelCash)+' / $'+pts(g.spec.bundles*100)],['TAKEDOWNS',g.kills-g.baseKills],
        ['TOP COMBO','×'+g.maxCombo],[g.testing?'TEST WALLET':'WALLET',g.testing?'$∞':'$'+pts(g.wallet)]].map(([t,v])=>'<div>'+t+'<b>'+v+'</b></div>').join('');
      if(!g.testing&&g.cleared>best('cleared')&&best('cleared'))b.querySelector('small').textContent+='   /   NEW LEVEL RECORD';
    }
    if(!settings.reduce)b.firstElementChild.style.transform='translateY('+Math.max(0,32-a)+'px)';
  }else b.style.opacity='1';
}
// Attract mode uses the live simulation and never touches either record table.
function autopilot(g){
  const m=g.map,p=g.player;
  if(p.toCenter>g.spec.speed*1.25/60)return;
  let i=Game.cell(m,p);
  const reverse=(p.dir+2)%4;
  const options=m.dirs[i].filter(d=>d!==reverse&&m.next[i][d]!==m.neck);
  if(!options.length)return;
  let best=-Infinity;
  for(const d of options){
    let j=m.next[i][d],weight=d===p.dir ? .5 : 1.4;
    for(let k=0;k<6&&j>=0;k++){
      weight+=[0,.9,2,4][g.pickups[j]];
      if(!g.hot&&g.cops.some(c=>!c.down&&Game.cell(m,c)===j))weight-=6;
      j=m.next[j][d];
    }
    if(weight>best){best=weight;p.queued=d;}
  }
}
function tick(){
  if(!game||modal||!['play','demo'].includes(mode))return;
  if(mode==='demo'){
    if(++demoTime>60*19||game.phase==='arrest'||game.phase==='ended'){home();return;}
    autopilot(game);
  }
  if(mode==='play'&&game.phase==='drive'&&[90,60,30].includes(game.hot))Sound.effect('warning');
  game.step();City.tick();
  if(noticeLife>0&&--noticeLife===0){
    $('notice').hidden=true;
    while(notices.length){
      const n=notices.shift();
      if(game.frames-n.frame<=120){notify(n.msg,n.color,n.duration,n.priority);break;}
    }
  }
  if(mode==='play'&&game.phase==='garage'){enterGarage();return;}
  if(mode==='play'){
    if(!game.testing&&!hadRecord&&best('score')>0&&game.score>best('score')&&game.phase==='drive'){
      hadRecord=true;Sound.effect('record');notify('NEW HIGH SCORE','#ffde38',100,2);
    }
    if(game.phase==='arrest')Cinema.show('arrest');
  }
}
const weather=$('rain').getContext('2d');
const drops=Array.from({length:185},()=>[Math.random(),Math.random(),Math.random()]);
function skyline(t){
  const c=weather,w=innerWidth,h=innerHeight;
  if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h;}
  c.clearRect(0,0,w,h);
  if(settings.reduce)return;
  const scale=Math.max(w/1672,h/940);
  const X=x=>x*scale+(w-1672*scale)*.59,Y=y=>y*scale+(h-940*scale)*.5;
  c.globalCompositeOperation='lighter';
  function light(x,y,r,rgb,a){
    const g=c.createRadialGradient(X(x),Y(y),0,X(x),Y(y),r*scale);
    g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=g;c.fillRect(X(x-r),Y(y-r),2*r*scale,2*r*scale);
  }
  const pulse=.5+.5*Math.sin(t*9);
  light(669,401,127,'255,15,74',pulse*.59);light(764,396,126,'0,111,255',(1-pulse)*.72);
  light(1067,642,133,'255,149,40',.06+.055*Math.sin(t*2.2));
  light(779,18,29,'237,20,56',.44*Math.max(0,Math.sin(t*2)));
  light(1070,770,102,'255,152,30',pulse*.04);
  for(let k=0;k<7;k++)light(803+k*66,90+k%3*23,14,'96,201,255',.21*(1+Math.sin(t*2+k)));
  c.strokeStyle='#a3c7ff26';c.lineWidth=.85;c.beginPath();
  for(const [a,b,l] of drops){
    const speed=.49+l*.75,x=((a+1-t*speed*.13)%1+1)%1*w,y=(b+t*speed)%1*h;
    const len=4+20*l;c.moveTo(x,y);c.lineTo(x-len*.27,y+len);
  }
  c.stroke();c.globalCompositeOperation='source-over';
}
let previous=performance.now(),lastMenu=-100,lastFrame=-100;
function loop(now){
  const dt=(now-previous)/1000;previous=now;
  if(!document.hidden){
    if(mode==='home'&&!Practice.on&&!modal&&!settings.reduce&&now-stamp>=15000)start(true);
    if(mode==='home'){
      if(now-lastMenu>32){skyline(now/1000);lastMenu=now;}
    }else if(mode==='scene')Cinema.tick(dt);
    else if(!modal&&mode!=='garage'){
      Game.fixedTick(fixed,dt,tick);
      if(game&&(mode==='play'||mode==='demo')&&now-lastFrame>1000/120-1){paint(now/1000);lastFrame=now;}
    }
    Sound.tick(game,mode,!!modal&&mode!=='home');
  }
  requestAnimationFrame(loop);
}
refresh();home();Practice.menu();requestAnimationFrame(loop);
