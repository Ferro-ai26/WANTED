const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const assert=require('node:assert/strict');
const file=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../WANTED-v3.4-Test.html')).href;
(async()=>{
  const browser=await chromium.launch({headless:true}),errors=[];
  try{
    const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:768}});
    const p=await ctx.newPage();p.setDefaultTimeout(8500);
    p.on('pageerror',e=>errors.push(String(e)));
    ctx.on('request',r=>{if(r.url()!==file)errors.push(r.url().slice(0,50));});
    const ev=fn=>p.evaluate(fn),press=k=>p.keyboard.press(k);
    const click=k=>p.locator('button[data-action="'+k+'"]:visible').first().click();
    await p.goto(file);
    await click('toggleTest');await click('pick-21');await click('preset-2');await click('launchTest');await click('advance');
    await press('c');
    await p.waitForFunction(()=>game.outlines&&$('heatLabel').textContent==='SAFE');
    await p.waitForTimeout(180);
    assert.equal(await ev(()=>$('timer').textContent),'2.0s');
    await p.screenshot({path:'outlines.jpg',quality:95});
    await press('ArrowRight');await p.waitForFunction(()=>game.frames>12);
    await press('Escape');const before=await ev(()=>[game.inv,$('timer').textContent,game.frames]);
    await p.waitForTimeout(120);assert.deepEqual(await ev(()=>[game.inv,$('timer').textContent,game.frames]),before);
    await press('Escape');await press('c');assert(!await ev(()=>game.outlines));
    await press('Escape');await click('toggleTest');await click('play');
    await press('c');assert(!await ev(()=>game.outlines));
    // Set up with normal protection disabled, then issue actual direction keys
    // through the document handler. Inspect the exact simulation tick synchronously.
    const state=await ev(()=>{
      game.load(30);game.phase='drive';game.ranks.fill(4);game.inv=0;
      const p=game.player,c=game.cops[0],x=p.x,y=p.y;
      game.area.cops=[c];game.pickups.fill(0);
      Object.assign(p,{x:x-.01,dir:0,angle:0,toCenter:.01});
      Object.assign(c,{x,y:y-.735,dir:1,angle:Math.PI/2,toCenter:.735,memory:100});
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'}));
      tick();paint(0);
      return [game.damage,game.lives,game.player.dir,game.inv,$('heatLabel').textContent,$('timer').textContent,$('timer').closest('.heat').classList.contains('safe')];
    });
    assert.deepEqual(state,[1,2,1,216,'SAFE','3.6s',true]);
    await p.waitForTimeout(230);await p.screenshot({path:'protected.jpg',quality:93});
    assert(await ev(()=>game.lives===2&&game.damage===1));
    const labels=await ev(()=>{
      game.area.cops=[];game.hot=game.hotCapacity=5;paint(0);
      const a=[$('heatLabel').textContent,$('hotClock').hidden];
      for(let i=0;i<5;i++)tick();paint(0);
      a.push($('heatLabel').textContent,$('hotClock').hidden);
      while(game.inv)tick();paint(0);
      return a.concat($('heatLabel').textContent,$('timer').textContent);
    });
    assert.deepEqual(labels,['HOT',false,'SAFE',true,'HOT','OFF']);
    assert.deepEqual(errors,[]);
    console.log('PASS offline turn contact, SAFE countdown, HOT precedence, pause and Test Mode outlines');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
