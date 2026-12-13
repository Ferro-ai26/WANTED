const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({headless:true});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768},offline:url.startsWith('file:')});
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(8000);
    await page.goto(url);
    await page.waitForFunction(()=>typeof game!=='undefined');
    assert.equal(await page.locator('#testSwitch').isVisible(),false);
    assert.deepEqual(await page.evaluate(()=>{action('toggleTest');start(false,true);return [mode,modal,game,Practice.on,buttons().length]}),['home','',null,false,4]);
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.evaluate(()=>buttons()[selected].dataset.action),'settings');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert(await page.evaluate(()=>mode==='play'&&!game.testing&&game.level===1&&!game.wallet&&game.lives===3));
    await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>game.frames>=12);
    await page.keyboard.press('Escape');await page.waitForFunction(()=>modal==='pause');
    assert(!await page.locator('[data-action="testCrash"]').count());
    await page.click('[data-action="resume"]');
    await page.waitForFunction(()=>game.frames>=18);
    assert.deepEqual(errors,[]);
    console.log(await page.title(),'public play, controls and practice exclusion passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
