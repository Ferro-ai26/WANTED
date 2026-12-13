// Scenes use wall time only while visible. Run.step is never called here.
const Cinema=(()=>{
  const sky=['#68bfff','#ff584d','#40fadd','#ffb45a','#ff6acb','#ff812f'];
  const ctx=document.getElementById('atmosphere').getContext('2d');
  const rnd=Game.seed(261075),dust=Array.from({length:125},()=>[rnd(),rnd(),rnd(),rnd()]);
  let kind='',elapsed=0,choice=false,previous=-1,district=0;
  function halo(x,y,r,color,power){
    const c=ctx,glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color);glow.addColorStop(1,color+'00');
    c.fillStyle=glow;c.globalAlpha=power;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function draw(t){
    const c=ctx,intro=kind==='intro',fire=district===5;
    c.clearRect(0,0,1672,940);
    c.save();
    if(!intro){
      c.globalCompositeOperation='screen';
      halo(400,300,339,sky[district],.28);
      halo(906,292,214,sky[district],.16);
      c.globalCompositeOperation='source-over';
      if(district===3||district===2){
        // Smokestacks in Industrial and the bridge cables in Waterfront.
        for(const x of [205,565]){
          c.globalAlpha=.74;c.fillStyle='#0d1429';
          c.fillRect(x,237,13,104);c.fillStyle=sky[district];c.fillRect(x,237,13,4);
          if(district===2){
            c.beginPath();c.moveTo(x-181,326);c.quadraticCurveTo(x-55,330,x+6,237);
            c.quadraticCurveTo(x+69,330,x+185,326);c.strokeStyle='#75feea';c.lineWidth=2;c.stroke();
          }else for(let i=0;i<5;i++)halo(x+6+i*7,224-i*13,17+i*4,'#555868',.76-i*.1);
        }
      }
      for(let i=0;i<20;i++){
        const p=(t*.32+i/20)%1;
        halo(154+16*Math.sin(18*p+t)+p*49,482-p*192,26+p*55,'#7887ac',.31*(1-p));
      }
      c.globalCompositeOperation='screen';
      const strobe=.5+.5*Math.sin(t*9);
      halo(1262,220,217,'#209cff',.13+.44*strobe);halo(1368,212,172,'#ff1b49',.55-.43*strobe);
      halo(6,575,293,'#397bff',.06+.27*strobe);halo(868,595,278,'#ff2261',.26-.22*strobe);
      halo(1280,714,81,'#51c3ff',.21*strobe);
      if(!settings.reduce)for(const [x,y,z] of dust){
        const yy=(y*940+t*(600+z*360))%940,xx=x*1672-yy*.08;
        c.globalAlpha=.12+.14*z;c.strokeStyle='#aad0ff';c.lineWidth=1;
        c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-1.1,yy+10+9*z);c.stroke();
      }
    }
    if(fire){
      c.globalCompositeOperation='screen';
      for(const [x,y,z,d] of dust){
        const age=(y+t*(.082+.14*z))%1,xx=x*(intro?1672:859)+32*Math.sin(t*.8+4*age+7*x),
          yy=(intro?865:422)-age*(intro?881:450);
        c.globalAlpha=(1-age)*.95;c.fillStyle=d>.56?'#fff193':'#ff6930';
        c.fillRect(xx,yy,1+z*3,1+z*5);
      }
      const flicker=.08*Math.sin(t*6)+.03*Math.sin(t*15);
      if(intro){halo(170,380,335,'#ff4508',.29+flicker);halo(1540,400,379,'#ff511e',.3-flicker);}
      else halo(276,258,265,'#ff4f21',.37+flicker);
    }
    c.restore();
  }
  function show(type){
    kind=type;mode='scene';fixed.rem=0;elapsed=0;previous=-1;choice=false;
    const intro=kind==='intro',preview=kind==='preview',level=preview?game.destination:game.level;
    district=Game.tuning(level).district;
    $('game').inert=$('shop').inert=true;$('pause').hidden=true;
    $('scene').className=(intro?'intro':'arrest')+(district===5?' fire':'');
    $('scene').style.setProperty('--tint',sky[district]);
    $('scene').hidden=false;$('introLogo').toggleAttribute('hidden',!intro);
    $('cardOffer').hidden=true;$('skipScene').hidden=false;$('skipScene').disabled=true;
    set('sceneLevel',(preview?'PREVIEW   /   ':'')+'LEVEL '+pad(level)+(intro?'   /   4 SECTIONS':'   /   '+Game.districts[district].toUpperCase()+'   /   SECTION '+(preview?'A':game.letter)));
    set('sceneTitle',intro?'Downtown Inferno':'Busted!');
    set('sceneSub',intro?'Outrun the lockdown':(game.kingpin?'Kingpin':game.ranks.some(Boolean)?'Custom':'Stock')+' taxi   /   '+game.ranks.reduce((a,b)=>a+b)+' of 28 upgrades');
    set('tally',intro?'':pts(game.score)+' PTS');
    set('skipScene',preview?'Back to garage':game.card&&!intro?'View options  ›':'Skip  ›');
    $('sceneTime').style.transform='scaleX(0)';
    if(intro)$('wreck').innerHTML='';else TaxiArt.wreck(game);
    Sound.effect(intro?'inferno':'arrest');draw(0);
  }
  function leave(garage=false){
    $('scene').hidden=true;$('game').inert=$('shop').inert=false;$('pause').hidden=garage;
    mode=garage?'garage':'play';fixed.rem=0;stage='';stamp=performance.now();kind='';choice=false;
    if(!garage){resetFX();paint(performance.now()/1000);}
  }
  function advance(){
    if(choice||elapsed<1)return;
    if(kind==='intro'){leave();return;}
    if(kind==='preview'){leave(true);return;}
    if(!game.card){leave();endRun();return;}
    choice=true;$('sceneTime').style.transform='scaleX(1)';$('skipScene').hidden=true;
    set('tally',pts(game.score)+' PTS   /   Get Out of Jail Free');
    $('cardOffer').hidden=false;$('useCard').focus({preventScroll:true});Sound.effect('select');
  }
  function action(k){
    if(k==='skipScene'){advance();return;}
    if(!choice||kind!=='arrest')return;
    if(k==='useCard'&&game.revive()){City.load(game);leave();}
    else if(k==='endChase'){leave();endRun();}
  }
  function key(key,target){
    if(!choice){
      if(['Enter','Escape',' '].includes(key))advance();
    }else if(key==='Enter'||key===' '){
      action(target.closest('#cardOffer button')?.dataset.action||'useCard');
    }else if(directions[key]!=null){
      const side=[0,1].includes(directions[key])?'endChase':'useCard';
      $(side).focus({preventScroll:true});Sound.effect('select');
    }
  }
  function tick(dt){
    elapsed+=Math.min(.25,dt);
    if(!settings.reduce&&elapsed-previous>=1/36){draw(elapsed);previous=elapsed;}
    if(choice)return;
    if(elapsed>=1)$('skipScene').disabled=false;
    if(!settings.reduce)$('sceneTime').style.transform='scaleX('+Math.min(1,elapsed/4)+')';
    if(elapsed>=4)advance();
  }
  return {show,tick,action,key};
})();
