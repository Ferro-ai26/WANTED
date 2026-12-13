const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const assert=require('node:assert/strict');
const file=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../WANTED-v3.4-Test.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true}),errors=[];
 try{
  const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:768}});
  const p=await ctx.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>{errors.push(String(e));console.error(e);});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200));});
  ctx.on('request',r=>{if(r.url()!==file)errors.push('external '+r.url().slice(0,48))});
  const ev=f=>p.evaluate(f),press=k=>p.keyboard.press(k);
  const shot=async (name,ms=380)=>{await p.waitForTimeout(ms);await p.screenshot({path:name+'.jpg',quality:93})};
  const click=k=>p.locator('button[data-action="'+k+'"]:visible').first().click();
  const skip=async()=>{await p.waitForFunction(()=>!$('skipScene').disabled);await press('Enter');};
  await p.goto(file);
  await click('toggleTest');await click('pick-26');await click('preset-2');await click('launchTest');
  assert(await ev(()=>game.tierII&&game.kingpin&&$('catalog').childElementCount===6&&game.wallet===0));
  await press('5');await shot('tier2',700);
  for(const [width,height] of [[1024,600],[1280,720],[1920,1080],[800,680],[1366,768]]){
    await p.setViewportSize({width,height});
    const outside=await ev(()=>[...document.querySelectorAll('.part,.shopFoot,#buy,#advance,.buyBox,.sectionName')].filter(el=>el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().bottom>innerHeight+1).map(el=>el.className));
    assert.deepEqual(outside,[],width+' '+height+' '+outside.join(','));
  }
  await click('buy');await press('6');await press('Enter');
  assert(await ev(()=>game.insured&&game.card&&$('buy').disabled));
  await click('previewArrest');await shot('preview32',900);await skip();
  assert(await ev(()=>mode==='garage'&&game.card&&game.lives===3&&game.phase==='garage'&&game.preparing));
  await click('advance');await press('ArrowUp');await press('Enter');
  assert(await ev(()=>mode==='scene'&&game.phase==='ready'&&game.frames===0));
  await shot('intro32',950);await skip();
  assert(await ev(()=>mode==='play'&&game.phase==='ready'&&game.frames===0&&game.level===26));
  await shot('inferno32');
  for(const [width,height] of [[1024,600],[1920,1080],[800,680],[1366,768]]){
    await p.setViewportSize({width,height});
    const fits=await ev(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      return rect('.wanted').right<=rect('#tools').left&&rect('#exitBox').right<=innerWidth+1&&rect('#board').height<=rect('#field').height+1;
    });
    assert(fits, 'Inferno HUD at '+width+'x'+height);
  }
  await press('ArrowRight');await p.waitForFunction(()=>game.frames>=20);
  await ev(()=>{
    game.area.open=true;game.transfer(1);game.area.open=true;game.transfer(2);
    game.score=823490;game.area.count=game.map.goal;game.area.open=true;
    game.cops[2].hp=.5;game.cops[0].down=84;
    game.levelCash=300;game.wallet=5400;game.pickups[game.map.money[0]]=0;
    game.area.bags=1;game.shots=[];game.area.overtime=60;paint(performance.now()/1000);pause();
    window.savedAreas=game.areas;window.savedFrames=game.frames;
  });
  await shot('pause32');await click('testCrash');await shot('bust32',850);await skip();
  assert(await ev(()=>mode==='scene'&&game.phase==='arrest'&&!$('cardOffer').hidden&&!candidate&&!modal));
  await shot('card32');
  assert(await ev(()=>$('sceneSub').getBoundingClientRect().bottom<$('cinematic').getBoundingClientRect().top+.34*$('cinematic').clientHeight&&$('tally').textContent.includes('823,490')&&$('wreck').querySelectorAll('[data-damage]').length===8));
  await press('ArrowRight');assert.equal(await ev(()=>document.activeElement.id),'endChase');
  await press('ArrowLeft');await press('Enter');await shot('back32');
  assert(await ev(()=>game.phase==='ready'&&game.returning&&game.lives===1&&!game.card&&game.inv===180&&game.frames===savedFrames&&
   game.areas===savedAreas&&game.letter==='C'&&game.open&&game.wallet===5400&&game.score===823490&&game.cops[2].hp===.5&&game.cops[0].down===84&&
   !game.pickups[game.map.money[0]]&&game.levelCash===300&&game.insured&&Game.cell(game.map,game.player)===game.map.spawn&&!candidate&&!entered));
  await press('ArrowLeft');await p.waitForFunction(()=>game.inv<177);await press('Escape');await click('testCrash');
  await skip();assert(await ev(()=>modal==='testSummary'&&!records.score.length&&!records.cleared.length&&!localStorage.getItem(STORAGE+'boards')));
  await click('toggleTest');await click('play');
  await ev(()=>{
    game.load(25);game.steer(2);game.wallet=7500;game.ranks.fill(4);game.kingpin=true;
    while(!game.last){game.area.open=true;game.transfer(game.part+1);}
    game.area.open=true;game.finish();game.garage();
  });
  await p.waitForFunction(()=>mode==='garage');
  assert(await ev(()=>game.tierII&&$('previewArrest').hidden));
  await p.waitForTimeout(250);await p.locator('[data-part="11"]').click();await shot('ranked-shop32');await click('buy');
  assert(await ev(()=>game.wallet===0&&game.card&&$('buy').disabled));
  await click('advance');await skip();
  await ev(()=>{game.steer(0);game.score=315600;game.lives=1;game.hit();});
  await p.waitForFunction(()=>mode==='scene');await skip();await click('useCard');
  assert(await ev(()=>!entered&&game.lives===1&&!modal&&!game.card&&game.score===315600));
  await ev(()=>{game.steer(0);game.score+=500;game.hit();});
  await p.waitForFunction(()=>mode==='scene');await skip();
  assert(await ev(()=>modal==='name'&&candidate.score===316100&&candidate.cleared===25));
  await p.fill('#name','KACE');await press('Enter');await press('r');
  await ev(()=>{game.load(27);game.cleared=26;game.score=419000;game.card=true;game.steer(1);game.lives=1;game.hit();});
  await p.waitForFunction(()=>mode==='scene');await p.waitForFunction(()=>!$('cardOffer').hidden);
  assert(await ev(()=>game.phase==='arrest'&&!entered&&!candidate&&records.score.length===1));
  await click('endChase');assert(await ev(()=>modal==='name'&&candidate.score===419000));
  await press('Enter');assert(await ev(()=>records.score.length===2&&records.cleared.length===2));
  await press('r');await ev(()=>{settings.reduce=true;refresh();game.steer(1);game.lives=1;game.score=120;game.hit();});
  await p.waitForFunction(()=>mode==='scene');await shot('stock32');
  assert(await ev(()=>$('scene').getAnimations({subtree:true}).length===0&&!$('wreck').querySelector('[data-damage]')));
  await p.waitForFunction(()=>modal==='name');
  assert.deepEqual(errors,[]);
  console.log('PASS offline Tier II, preview, arrival, card use and decline, last hit, score timing, reduced motion');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
