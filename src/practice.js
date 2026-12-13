// Included only in the separate --test build.
const Practice=(()=>{
  const available=true;
  let on=false,level=13,build=0;
  const presets=['Stock','Suggested','Maxed'];
  function menu(){
    $('testSwitch').hidden=!available;
    $('testSwitch').setAttribute('aria-checked',String(on));
    set('switchState',on?'ON':'OFF');
    set('playText',on?'Select level  /  '+pad(level):'Play');
  }
  function toggle(){
    if(!available)return;
    on=!on;menu();
    if(on)show();else{home();select(0);}
  }
  function show(){
    if(!available||!on)return;
    home();returnTo='home';
    const levels=[1,6,11,13,18,20,21,26];
    const markup='<div class="testPicker">'+
      '<div class="counter"><button data-action="previous" aria-label="Previous level">−</button>'+
      '<input id="testNumber" aria-label="Level number" type="text" inputmode="numeric" maxlength="7" autocomplete="off" value="'+level+'">'+
      '<button data-action="next" aria-label="Next level">+</button></div>'+
      '<div id="levelInfo"></div>'+
      '<div class="shortcuts">'+levels.map(n=>'<button data-action="pick-'+n+'">'+pad(n)+'</button>').join('')+'</div>'+
      '<div class="over">Starting taxi</div><div class="presets">'+presets.map((t,i)=>'<button data-action="preset-'+i+'">'+t+'</button>').join('')+'</div>'+
      '<div id="previewBuild"></div></div>'+
      '<p>All upgrades are free. Press C while driving to see collision outlines. Test scores stay off both leaderboards.</p>'+
      choice('launchTest','Open garage')+'<button class="turnOff" data-action="toggleTest">Turn off test mode</button>';
    panel('test','Test mode &nbsp; / &nbsp; Unranked','Select level',markup);
    update();focusInput();
  }
  function focusInput(){
    const el=$('testNumber');el.focus({preventScroll:true});el.select();
  }
  function ready(){
    const x=$('testNumber')?.value;
    return /^\d{1,7}$/.test(x)&&Number(x)>=1;
  }
  function update(){
    const valid=ready();
    const button=$('panel').querySelector('[data-action="launchTest"]');
    button.disabled=!valid;
    if(!valid){set('levelInfo','Enter a positive level number');return;}
    level=Number($('testNumber').value);menu();
    const spec=Game.tuning(level);
    set('levelInfo',Game.districts[spec.district]+'   /   '+spec.sections+' SECTION'+(spec.sections>1?'S':'')+'   /   '+spec.units+' COPS');
    for(const el of document.querySelectorAll('.shortcuts button,.presets button')){
      const [type,n]=el.dataset.action.split('-'),active=+n===(type==='pick'?level:build);
      el.setAttribute('aria-pressed',String(active));
    }
    const r=ranks(level,build),speed=spec.speed*(1+Game.parts[0].values[r[0]]/100);
    set('previewBuild',r.reduce((a,b)=>a+b)+' / 28 installed   ·   '+speed.toFixed(1)+' tiles/s   ·   3 hearts');
    button.textContent='Open garage   /   Level '+pad(level);
  }
  // Spend 75% of the cash from earlier levels in rounds, favoring speed and HOT time.
  function ranks(n,preset){
    const r=Game.parts.map(()=>preset===2?4:0);
    if(preset!==1)return r;
    let earned=0,spent=0;
    for(let l=1;l<Math.min(n,40);l++){
      earned+=Game.tuning(l).bundles;
      for(let pass=0;pass<4;pass++)for(const k of [0,3,1,4,6,2,5]){
        const price=Game.parts[k].prices[r[k]];
        if(price!==undefined&&spent+price<=Math.floor(earned*.75)*100){
          r[k]++;spent+=price;
        }
      }
    }
    return r;
  }
  function adjust(n){
    $('testNumber').value=Math.max(1,Math.min(9999999,n));
    update();focusInput();
  }
  function handle(action){
    if(!available||!on||modal!=='test')return;
    if(action==='launchTest'){
      if(ready())start(false,true);
      return;
    }
    if(action.startsWith('pick-'))adjust(+action.slice(5));
    else if(action.startsWith('preset-')){build=+action.slice(7);update();focusInput();}
    else if(action==='previous'||action==='next')adjust(level+(action==='next'?1:-1));
  }
  function key(e,key){
    if(key==='Escape'){close();return;}
    if(key==='Enter'||key===' '){
      if(!e.repeat)action(e.target.closest('button')?.dataset.action||'launchTest');
      return;
    }
    if(key==='ArrowUp'||key==='ArrowRight'||key==='+')adjust(level+1);
    if(key==='ArrowDown'||key==='ArrowLeft'||key==='-')adjust(level-1);
  }
  function create(){
    const g=new Game.Run(emit,level,true);
    g.ranks=ranks(level,build);g.kingpin=g.maxed;
    return g;
  }
  return {menu,toggle,show,handle,key,update,create,get on(){return on;}};
})();
