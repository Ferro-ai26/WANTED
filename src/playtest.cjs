const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const assert=require('node:assert/strict');
const file=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../WANTED-v3.4-Test.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true}),errors=[];
 try{
  const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:768}});
  const p=await ctx.newPage();
  p.setDefaultTimeout(4000);
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
  ctx.on('request',r=>{if(r.url()!==file)errors.push('external '+r.url().slice(0,40))});
  const shot=async (name,delay=400)=>{await p.waitForTimeout(delay);await p.screenshot({path:name+'.jpg',quality:93})};
  await p.goto(file);await p.keyboard.press('Enter');
  const shop=async (level,ranks,wallet)=>p.evaluate(({level,ranks,wallet})=>{
    game=new Game.Run(emit,level);game.phase='garage';game.cleared=level;game.ranks=ranks;
    game.kingpin=game.maxed;game.wallet=wallet;game.levelCash=game.spec.bundles*100;
    enterGarage();
  },{level,ranks,wallet});
  await shop(3,Array(7).fill(1),1700);await shot('garage-one');
  const checkRows=async()=>p.evaluate(()=>{
    const rows=[...document.querySelectorAll('#catalog .part')];
    return rows.map((r,k)=>[r.querySelector('.owned')?.innerText,r.querySelectorAll('.filled').length,r.querySelector('.cost').textContent,r.scrollWidth<=r.clientWidth+1]);
  });
  const prices=await p.evaluate(()=>Game.parts.map(part=>part.prices));
  const expected=rank=>prices.map(costs=>[rank+'/4',rank,rank===4?'MAX':'Next$'+costs[rank].toLocaleString('en-US'),true]);
  assert.deepEqual(await checkRows(),expected(1));
  assert(await p.evaluate(()=>$('tier').innerText.includes('1 OF 4')&&!$('buy').disabled&&$('buy').textContent.includes('$700')));
  await p.click('#buy');await p.waitForTimeout(360);
  assert(await p.evaluate(()=>game.wallet===1000&&game.ranks[0]===2&&$('buy').disabled&&$('buy').textContent.includes('$1,200')&&$('buy').textContent.includes('$200')));
  await p.click('[data-part="2"]');await p.keyboard.press('Enter');
  assert(await p.evaluate(()=>game.ranks[2]===2&&game.wallet===500&&$('buy').disabled));
  // Every rank, including an unaffordable price and the MAX state.
  for(const rank of [0,1,2,3,4]){
    await shop(18,Array(7).fill(rank),10000);
    if(rank===4)await p.click('#partsView');
    assert.deepEqual(await checkRows(),expected(rank));
    await shot('build'+rank);
  }
  await shop(1,Array(7).fill(0),29800);
  await p.waitForTimeout(260);
  for(let r=1;r<=4;r++)for(let i=0;i<7;i++){
    await p.click('[data-part="'+i+'"]');
    const before=await p.evaluate(()=>game.wallet);
    await p.click('#buy');
    const actual=await p.evaluate(i=>[game.wallet,game.ranks[i],document.querySelector('[data-mod="'+i+'"]').childElementCount>0],i);
    assert.deepEqual(actual,[before-prices[i][r-1],r,true]);
  }
  assert(await p.evaluate(()=>game.maxed&&game.wallet===0&&game.kingpin));
  console.log('All 28 purchases, each price and tier label, depleted wallet, max inspection and Kingpin passed');
  for(const [width,height] of [[1024,600],[1280,720],[1920,1080],[800,680],[1366,768]]){
    await shop(3,Array(7).fill(1),1700);await p.setViewportSize({width,height});
    const measurements=await p.evaluate(()=>['.part','.shopFoot','#buy','#advance','.buyBox'].map(selector=>{
      const el=document.querySelector(selector);return el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().bottom<=innerHeight;
    }));
    assert(measurements.every(Boolean),[width,height,measurements].join(' '));
  }
  const stage=async (level,part,hot,reduce=false)=>{
    await p.evaluate(({level,part,hot,reduce})=>{
      start();game.load(level);if(part)game.transfer(1);
      const m=game.map;game.phase='drive';game.area.cops=[];game.area.count=m.goal-1;
      const i=m.spawn;Object.assign(game.player,{x:i%m.w,y:Math.floor(i/m.w),dir:-1,queued:-1,toCenter:0});
      settings.reduce=reduce;refresh();paint(performance.now()/1000);
      game.pickups[i]=1;game.collect(i);game.hot=hot;game.hotCapacity=330;
      paint(performance.now()/1000);
    },{level,part,hot,reduce});
    assert(await p.evaluate(()=>game.open&&!$('unlock').hidden&&$('hotClock').hidden===!game.hot));
  };
  await stage(1,0,330);await shot('exit-timer',710);
  const timerCheck=async()=>p.evaluate(()=>{
    const el=$('hotClock'),bounds=el.getBoundingClientRect(),taxi=$('board').getBoundingClientRect();
    return [el.firstElementChild.textContent===$('timer').textContent,el.firstElementChild.textContent===game.hotLabel,
      bounds.left>=taxi.left-1&&bounds.right<=taxi.right+1,bounds.top>=taxi.top-1&&bounds.bottom<=taxi.bottom+1];
  });
  assert((await timerCheck()).every(Boolean));
  await p.evaluate(()=>{game.hot=87;});await shot('urgent',220);
  assert(await p.evaluate(()=>$('hotClock').classList.contains('urgent')));
  await p.waitForFunction(()=>game.hot===0&&$('hotClock').hidden);
  await stage(11,0,230);await shot('to-b',504);
  await stage(13,1,0,true);await shot('reduced-gate');
  await p.evaluate(()=>{game.hot=180;game.hotCapacity=180;game.steer(1);});
  await p.waitForTimeout(180);
  await p.keyboard.press('Escape');const tick=await p.evaluate(()=>game.hot);
  await p.waitForTimeout(340);assert.equal(await p.evaluate(()=>game.hot),tick);
  console.log('Exit cue, section unlock, full and urgent HOT clocks, pause and reduced motion passed');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
