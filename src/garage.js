const Garage=(()=>{
  const glyphs=[
    'M2 18a10 10 0 0 1 20 0H2ZM6 14l-1-1m7-4V7m0 11 5-7',
    'M10 3h4l-1 7 8-3 1 4-8 2 5 6-3 2-4-7-4 7-3-2 5-6-8-2 1-4 8 3Z',
    'M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0ZM12 2v6m0 8v6M2 12h6m8 0h6',
    'M14 2 4 14h7l-1 8 10-12h-7z',
    'M12 2 3 5v7q1 7 9 10 8-3 9-10V5zM12 7v9',
    'M2 16 9 6m-7 0 7 10m8-12-5 8h5l-1 8 6-11h-5z',
    'M4 3h5v10a3 3 0 1 0 6 0V3h5v10a8 8 0 1 1-16 0ZM4 8h5m6 0h5',
    'M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5Z',
    'M12 2 3 5v7q1 7 9 10 8-3 9-10V5zM8 12l3 3 5-6',
    'M7 5h10v17H7zM10 2h4m-1 6-4 6h5l-2 4',
    'M2 6l5 5 5-8 5 8 5-5-3 12H5zM6 21h12',
    'M2 5h20v14H2zM6 10l2 2-2 2m5 0 3-4m3 0 2 2-2 2',
    'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM14 6l-6 7h4l-1 5 6-8h-4z'
  ];
  const extras=['Extra heart','Shield','HOT reserve','Taxi finish','Get Out of Jail Free','Combo insurance'];
  const advanced=['Extra hearts II','Shield II','HOT reserve II',...extras.slice(3)];
  const perkCount=g=>g.tierII?6:4;
  const money=n=>'$'+pts(n);
  let cursor=0,quote=null,lock=0,lockedPart=-1,perks=false;
  const colors=['#59eaff','#ff5573','#f6f3ae','#ff9138','#9baaff','#ff6add','#51ffac'];
  function render(g){
    const k=cursor,rank=g.ranks[k],p=Game.parts[k],destination=g.destination,next=Game.tuning(destination),items=g.tierII?advanced:extras;
    quote=g.offer(k);
    const {price,reason}=quote;
    $('shop').classList.toggle('king',g.kingpin);
    $('shop').classList.toggle('tier2',g.tierII&&perks);
    $('previewArrest').hidden=!g.testing;
    set('balance',g.testing?'$∞':money(g.wallet));
    set('garageExit',g.testing?'Level select':'End run');
    set('shopLevel',(g.testing?'TEST ':'')+'LEVEL '+pad(g.level)+(g.preparing?'':' CLEARED'));
    set('shopEarned',g.preparing?'UNRANKED':'+'+money(g.levelCash)+' / '+money(g.spec.bundles*100));
    set('carTitle',(g.kingpin?'KINGPIN':g.ranks.some(Boolean)?'CUSTOM':'STOCK')+' TAXI');
    set('shopHearts','♥'.repeat(g.lives)+(g.shield?'  ◆'.repeat(g.shieldHits):'')+(g.card?'  / CARD':''));
    set('runTotal',pts(g.score)+' PTS   /   '+time(g.frames));
    set('listTitle',perks?(g.tierII?'Kingpin  /  Tier II':'Kingpin perks'):'Upgrades');
    $('partsView').hidden=!g.maxed;
    set('partsView',perks?'View upgrades':'View perks');
    set('built',g.ranks.reduce((a,b)=>a+b)+' / 28 INSTALLED');
    const perkTip=['Hearts carry over. One missing heart costs half the pair price.',
      'Both charges last through all sections of the next level.',
      'Drive HOT for the first six seconds of the next level.',
      'Switch between Kingpin gold and classic yellow for free.',
      'Carry one until used. Return to the same section after arrest.',
      'Covers one hit or timeout this level. You can still lose a heart.'][k-7];
    set('garageTip',g.maxed?perks?g.tierII?perkTip:'Shield and HOT last one level. Tier II unlocks at level 26.':'All four tiers installed on every part. View perks to spend cash.':
      g.testing?'Test mode. Unlimited cash. Prices shown for reference.':
      'Buy as many tiers as you can afford. Cash carries over.');
    $('specs').innerHTML=[['SPEED',(next.speed*(1+g.stat(0)/100)).toFixed(1)+' t/s'],['DAMAGE',g.stat(1)+' HP'],['RANGE',g.stat(2)+' tiles'],['HOT',(next.duration/60+g.stat(3)).toFixed(1)+'s']].map(([key,value])=>'<div>'+key+'<b>'+value+'</b></div>').join('');
    $('advance').innerHTML='<span>'+(g.testing?'Test ':'')+'Level '+pad(destination)+' &nbsp; / &nbsp; '+Game.districts[next.district]+'</span>'+icon('exit');
    $('catalog').innerHTML=Array.from({length:perks?perkCount(g):Game.parts.length},(_,i)=>{
      const n=perks?i+7:i,x=g.offer(n),r=x.rank;
      const status=n===10?g.kingpin?'GOLD':'CLASSIC':r===4?'MAX':perks&&['Full health','Equipped'].includes(x.reason)?x.reason:money(x.price);
      const caption=perks||r===4?'':'Next';
      const ticks=perks?'':'<span class="ticks" aria-hidden="true">'+Array.from({length:4},(_,j)=>'<i class="'+(j<r?'filled':'')+'"></i>').join('')+'</span>'+
        '<span class="owned">'+r+'/4</span>';
      const name=Game.parts[n]?.name||items[i];
      const described=perks?name+' '+status:name+', '+r+' of 4 installed. '+(r===4?'Maxed':'Next tier '+status+'. '+(x.reason||'Available'));
      return '<button class="part'+(n===k?' picked':'')+'" aria-pressed="'+(n===k)+'" aria-label="'+described+'" data-part="'+n+'" style="--accent:'+(colors[n]||'#ffdf38')+'"><svg viewBox="0 0 24 24"><path d="'+glyphs[n]+'"/></svg><b>'+name+'</b>'+ticks+
        '<span class="cost'+(x.reason?' dim':'')+'">'+(caption?'<small>'+caption+'</small>':'')+status+'</span></button>';
    }).join('');
    if(p){
      set('tier',p.name+'   /   '+rank+' OF 4 INSTALLED');
      set('partStat',p.stat);
      const value=j=>([0,3].includes(k)&&j?'+':'')+p.values[j]+p.unit;
      $('change').innerHTML=value(rank)+(rank<4?' <span>→</span> <b>'+value(rank+1)+'</b>':'');
    }else{
      set('tier',(g.tierII?'TIER II':'KINGPIN')+'   /   '+items[k-7]);
      set('partStat',[quote.hearts===2?'Add two hearts':quote.hearts?'Add one heart':'Full health',g.tierII?'Block two hits':'Absorb one collision',g.tierII?'Start HOT for 6s':'Start HOT for 3s','Switch paint','Return with 1 heart','Save one combo'][k-7]);
      set('change',[g.lives+' / 7 hearts','Next level','Next level',g.kingpin?'Gold → Classic':'Classic → Gold',g.card?'Card held':'Lasts until used','Next level'][k-7]);
    }
    $('buy').disabled=!!reason;
    if(perks)set('buy',reason||(k===10?'Switch':g.testing?'Equip free':'Buy '+money(price)));
    else if(rank===4)set('buy','Fully upgraded');
    else{
      const message=reason?reason+' more':g.testing?'Install free':'Install';
      $('buy').innerHTML='<small>Tier '+(rank+1)+' &nbsp; / &nbsp; '+money(price)+'</small><strong>'+message+'</strong>';
    }
  }
  function begin(g){
    perks=g.maxed;cursor=perks?7:0;lock=performance.now()+180;lockedPart=-1;
    $('upgradeToast').textContent='';$('upgradeToast').classList.remove('show');
    TaxiArt.render(g);render(g);
  }
  function switchView(g){
    if(!g.maxed)return;
    perks=!perks;cursor=perks?7:0;render(g);
  }
  function choose(g,n){
    if(perks?n<7||n>=7+perkCount(g):n<0||n>6)return;
    if(n!==cursor){cursor=n;Sound.effect('select');render(g);}
  }
  function buy(g){
    if(performance.now()<lock&&(lockedPart===-1||lockedPart===cursor))return;
    const wasMax=g.maxed,old=cursor;
    if(!g.buy(quote)){Sound.effect('deny');return;}
    lock=performance.now()+330;lockedPart=old;
    const toast=$('upgradeToast');
    const unlock=g.maxed&&!wasMax;
    if(unlock){perks=true;cursor=7;lockedPart=-1;Sound.effect('kingpin');}
    const partNames=['Rims','Hood','Headlights','Spoiler','Plating','Neon trim','Roof sign'];
    toast.textContent=unlock?(g.tierII?'TIER II UNLOCKED':'KINGPIN UNLOCKED'):old===10?'FINISH CHANGED':wasMax?(g.tierII?advanced:extras)[old-7]+' EQUIPPED':
      partNames[old]+'   /   '+Game.parts[old].name+'  '+g.ranks[old]+'/4';
    TaxiArt.render(g,old);render(g);
    toast.classList.remove('show');void toast.offsetWidth;toast.classList.add('show');
    clearTimeout(Garage.timeout);Garage.timeout=setTimeout(()=>{toast.classList.remove('show');},1550);
  }
  function key(g,key){
    const dir=directions[key],num=Number(key),offset=perks?7:0,total=perks?perkCount(g):7;
    if(key==='p'&&g.testing)action('previewArrest');
    else if(key==='n')action('advance');
    else if(key==='v')switchView(g);
    else if(key==='Enter'||key===' ')buy(g);
    else if(key==='Escape')action('retire');
    else if(dir!=null)choose(g,offset+Game.mod(cursor-offset+([1,0].includes(dir)?1:-1),total));
    else if(num>0&&num<=total)choose(g,offset+num-1);
  }
  return {begin,buy,key,choose,switchView};
})();
