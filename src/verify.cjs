const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const fs=require('fs'),assert=require('node:assert/strict');
const file=require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../WANTED-v3.3-Test.html')).href;
const errors=[],external=[];
(async()=>{
 const b=await chromium.launch({headless:true});
 try{
 const ctx=await b.newContext({offline:true,viewport:{width:1366,height:768}});
 ctx.on('request',r=>{if(r.url()!==file)external.push(r.url().slice(0,80));});
 const p=await ctx.newPage();
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 p.on('pageerror',e=>{console.error(e);errors.push(String(e))});
 p.setDefaultTimeout(9500);
 await p.addInitScript(()=>{
  const old=AudioContext.prototype.createDynamicsCompressor;
  AudioContext.prototype.createDynamicsCompressor=function(...a){
   const node=old.apply(this,a);
   const metre=this.createAnalyser();metre.fftSize=4096;node.connect(metre);
   window.peak=()=>{
    const data=new Float32Array(metre.fftSize);metre.getFloatTimeDomainData(data);
    return Math.max(...data.map(Math.abs));
   };
   return node;
  };
 });
 await p.goto(file);const press=k=>p.keyboard.press(k);
 const shot=async name=>{await p.waitForTimeout(275);await p.screenshot({path:name+'.jpg',quality:93})};
 const state=()=>p.evaluate(()=>({modal,mode,phase:game?.phase,score:game?.score,level:game?.level,p:game?.player,frames:game?.frames,records}));
 const click=k=>p.locator('button[data-action="'+k+'"]:visible').first().click();
 const show=async x=>assert.equal((await state()).modal,x);
 await p.waitForTimeout(420);await shot('finalmenu');
 await click('settings');await show('settings');await shot('settings');
 await p.waitForTimeout(220);
 let peak=await p.evaluate(()=>window.peak());console.log('Audio peak',peak);
 assert(peak>.0005);
 await p.locator('[data-set="mute"]').check();await p.waitForTimeout(720);assert(await p.evaluate(()=>peak()<.000005));
 await p.locator('[data-set="music"]').focus();await press('ArrowLeft');
 await p.locator('[data-set="effects"]').focus();await press('ArrowRight');
 await p.locator('[data-set="reduce"]').check();await click('close');
 await p.reload();
 assert.deepEqual(await p.evaluate(()=>settings),{music:56,effects:76,reduce:true,mute:true});
 await click('settings');await p.locator('[data-set="reduce"]').uncheck();await click('close');
 await press('m');await press('ArrowDown');await press('ArrowDown');await press('Enter');await show('help');await shot('help');await press('Escape');
 console.log('Audio, mute, visual settings, local prefs and keyboard selection passed');
 await p.evaluate(()=>{stamp=performance.now()-15100});
 await p.waitForFunction(()=>mode==='demo'&&game.active>30);
 await shot('attract');
 await press('Enter');
 assert.equal((await state()).phase,'ready');
 await shot('board');
 for(const [width,height] of [[1024,600],[1280,720],[1440,900],[1920,1080],[2560,1080],[800,680],[1366,768]]){
   await p.setViewportSize({width,height});
   const result=await p.evaluate(()=>{
     const box=s=>document.querySelector(s).getBoundingClientRect(),board=box('#board');
     return [board.top>=box('header').bottom-1&&board.bottom<=box('footer').top+1&&board.width<=innerWidth+1,
       box('.wanted').right<=box('#tools').left||!box('.wanted').width,box('#exitBox').right<=innerWidth,
       Math.abs(board.width/board.height-game.map.w/game.map.h)<.002];
   });
   assert(result.every(Boolean),[width,height,result].join(' '));
 }
 console.log('7 desktop sizes and attract mode passed');
 await click('fullscreen');await p.waitForFunction(()=>!!document.fullscreenElement);
 await click('fullscreen');await p.waitForFunction(()=>!document.fullscreenElement);
 await press('ArrowLeft');await p.waitForFunction(()=>game.frames>=9);await press('w');await p.waitForFunction(()=>game.player.dir===3);
 await press('Escape');await show('pause');const frozen=await state();await shot('pauseNew');assert.deepEqual(await state(),frozen);
 await click('settings');await show('settings');await press('Escape');await show('pause');await press('Escape');await p.waitForFunction(x=>game.frames>x,frozen.frames);
 console.log('Fullscreen, driving after release, buffered turn, pause and resume passed');
 await p.evaluate(()=>{game.hot=330;game.alert=3;game.cops[0].seen=true;});await shot('hot');
 await p.evaluate(()=>{
  const m=game.map;game.area.cops=[];game.area.count=m.goal-1;game.wallet=game.levelCash=game.earned=1300;
  const i=Game.cell(m,game.player);game.player.x=i%m.w;game.player.y=Math.floor(i/m.w);game.player.dir=-1;game.player.queued=-1;game.player.toCenter=0;
  game.pickups[i]=1;game.collect(i);
 });
 await shot('exit');assert(await p.evaluate(()=>game.open));
 await p.evaluate(()=>{
  const m=game.map;
  game.player.x=m.exit%m.w;game.player.y=m.top?2:m.h-3;
  game.steer(m.top?3:1);
 });
 await p.waitForFunction(()=>game.phase==='clear');const cleared=await state();
 await press('Escape');await press('Escape');await p.waitForTimeout(250);await shot('escaped');
 await show('');assert.equal((await state()).score,cleared.score);
 await press('Enter');await p.waitForFunction(()=>mode==='garage');
 await shot('garage-stock');
 assert.equal(await p.evaluate(()=>game.wallet),1300);
 await press('Enter');
 assert.deepEqual(await p.evaluate(()=>[game.wallet,game.ranks[0]]),[1000,1]);
 await press('Enter');assert.equal(await p.evaluate(()=>game.wallet),1000);
 await p.waitForTimeout(360);await p.click('[data-part="1"]');await click('buy');await shot('garage-built');
 assert.deepEqual(await p.evaluate(()=>[game.wallet,game.ranks[1]]),[600,1]);
 await press('Escape');await show('confirm');await press('Escape');await show('');
 for(const [width,height] of [[1024,600],[1280,720],[1440,900],[1920,1080],[2560,1080],[800,680],[1366,768]]){
   await p.setViewportSize({width,height});
   const result=await p.evaluate(()=>{
     const box=s=>document.querySelector(s).getBoundingClientRect();
     return [box('#advance').bottom<=innerHeight,box('.shopFoot').bottom<=innerHeight+1,box('#buy').width>80,
       box('.shopWallet').right<box('#tools').left,box('#advance').right<=innerWidth,box('#buy').right<box('#advance').left||box('#buy').bottom<box('#advance').top];
   });
   assert(result.every(Boolean),[width,height,result].join(' '));
 }
 await press('n');await p.waitForFunction(()=>game.level===2);
 assert.deepEqual(await p.evaluate(()=>[game.wallet,game.ranks[0],game.ranks[1]]),[600,1,1]);
 console.log('Garage keyboard, mouse, carry, prices, gating, placement passed');
 const level2=await state();assert.equal(level2.score,cleared.score);assert.equal(level2.phase,'ready');
 await press('Escape');await click('retire');await click('finish');await show('name');
 await p.keyboard.type('Cab 01');await shot('save');
 await press('Enter');await show('summary');await click('scores');await press('ArrowRight');await shot('ranked');
 let s=await state();assert.equal(s.records.score.length,1);assert.equal(s.records.cleared[0].name,'CAB 01');assert.equal(s.records.score[0].cleared,1);
 await press('Escape');await show('summary');await press('r');assert.equal((await state()).score,0);
 assert.deepEqual(await p.evaluate(()=>[game.lives,game.wallet,...game.ranks]),[3,0,0,0,0,0,0,0,0]);
 await p.evaluate(()=>{game.score=82000;game.lives=1;game.steer(2);game.hit();});
 await p.waitForFunction(()=>modal==='name');await p.keyboard.type('ace');await press('Enter');await press('q');
 assert.equal((await state()).mode,'home');await p.reload();
 s=await state();assert.equal(s.records.score.length,2);assert.equal(s.records.score[0].name,'ACE');
 assert.equal(s.records.cleared[0].name,'CAB 01');assert.equal(s.records.cleared.length,1);
 console.log('Getaway bonus once, transition skip, retire, death, two independent leaderboards and reload OK');
 await press('r');
 for(const l of [6,11,16,21,26,1000]){
    await p.evaluate(l=>{game.load(l);game.steer(0);},l);await p.waitForTimeout(290);
    if(l<=21)await shot('district'+l);
    assert.equal((await state()).level,l);
 }
 await p.evaluate(()=>{while(!game.last){game.area.open=true;game.transfer(game.part+1);}game.area.open=true;game.finish()});await p.waitForFunction(()=>mode==='garage',null,{timeout:8000});
 await shot('late');
 await p.evaluate(()=>{game.ranks.fill(4);game.ranks[0]=3;game.wallet=10200;Garage.begin(game)});
 await p.waitForTimeout(260);await press('Enter');await shot('kingpin');
 await p.waitForTimeout(300);await press('2');await press('Enter');await p.waitForTimeout(390);await press('3');await press('Enter');await p.waitForTimeout(450);
 assert.deepEqual(await p.evaluate(()=>[game.kingpin,game.shield,game.reserve,game.wallet]),[true,true,true,2100]);
 await click('advance');
 await p.waitForFunction(()=>game.level===1001);assert.equal((await state()).phase,'ready');
 console.log('All districts and automatic transition beyond 1000 passed');
 await press('ArrowUp');
 assert(await p.evaluate(()=>game.hot>0&&game.hot<=360&&game.shield));
 await p.evaluate(()=>{
   game.load(13);game.steer(0);game.area.open=true;
   const m=game.map;
   Object.assign(game.player,{x:m.exit%m.w,y:m.top?2:m.h-3,dir:m.top?3:1,queued:-1,toCenter:0});
   game.wallet=1600;
 });
 await p.waitForFunction(()=>game.part===1);
 await shot('sectionB');
 await press('Escape');await show('pause');await shot('both-sections');
 await press('Escape');
 await p.evaluate(()=>{
   const m=game.map;game.area.bags=1;game.area.count=10;
   Object.assign(game.player,{x:m.back%m.w,y:m.top?m.h-3:2,dir:m.top?1:3,queued:-1,toCenter:0});
 });
 await p.waitForFunction(()=>game.part===0);assert(await p.evaluate(()=>game.open&&game.wallet===1600+game.levelCash));
 await p.evaluate(()=>{
   game.transfer(1);
   const m=game.map;game.hot=255;game.chain=2;game.chainTime=300;
   const i=m.spawn;Object.assign(game.player,{x:i%m.w,y:Math.floor(i/m.w),dir:0,queued:-1,toCenter:0});
   game.cops[0].hp=1;game.cops[1].hp=1;
   game.steer(0);game.collect(m.money[0]);game.strike(game.cops[0]);
   const j=m.money[0];
   emit('bundle',{x:j%m.w,y:Math.floor(j/m.w)},100);
 });
 await p.screenshot({path:'blast.jpg',quality:95});
 await p.waitForTimeout(680);assert.equal(await p.locator('.flying').count(),0);
 assert(await p.evaluate(()=>game.count>=10&&game.area.bags>=1&&game.chain>=3));
 await p.evaluate(()=>{while(!game.last){game.area.open=true;game.transfer(game.part+1);}game.area.open=true;game.finish();game.garage()});
 await p.waitForFunction(()=>mode==='garage');
 await press('Escape');await show('confirm');await click('finish');await show('name');
 await press('Enter');await show('summary');await click('play');
 assert(await p.evaluate(()=>game.level===1&&game.lives===3&&game.wallet===0&&!game.kingpin));
 console.log('New section, return, action cues, garage retirement and run reset OK');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('No errors or external requests');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
