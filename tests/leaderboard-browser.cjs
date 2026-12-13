// Play the release in Chromium with all network calls intercepted. PostgreSQL
// runs locally. Only the Supabase identity service and HTTP transport are simulated.
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {database,run}=require('./database.cjs');
const build=require('../src/build.cjs');
const config={project:'a'.repeat(20),publishableKey:'sb_publishable_'+'a'.repeat(30)};
const url='https://ferro-ai26.github.io/WANTED/',api='https://'+config.project+'.supabase.co';
const cors={'access-control-allow-origin':new URL(url).origin,
  'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'authorization, content-type, apikey'};
const access=new Map(),refresh=new Map(),calls=[],submissions=[],errors=[];
let disconnect=false,unavailable=false;
function token(id){
  const a=randomUUID(),r=randomUUID();
  access.set(a,id);refresh.set(r,id);
  return {access_token:a,refresh_token:r,expires_in:3600,user:{id}};
}
(async()=>{
  assert.throws(()=>build(false,{...config,publishableKey:'sb_secret_'+'a'.repeat(30)}));
  assert(!build(true,config).includes(config.publishableKey));
  const html=build(false,config);
  const {user,rankings,submit,db}=await database();
  const browser=await chromium.launch({headless:true});
  try{
    const names=['NOIR','PIXEL','ROXY','BEACON','XENON','MANGO','PEPPER','STARLIGHT','SHADY','DASH',
      'ECHO','LASER','NEBULA','GLITCH','ROADRUNNER','ACE','DRIFT','BLAZE','TURBO','SUNDOWN','SKY','NITRO','ASTRA','VIPER'];
    for(const [i,name] of names.entries())
      assert.equal(await submit(await user(),run(name,40000+i*790,i%4+3,20000+i*613,12+i%13)),'improved');
    async function profile(){
      const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(6000);
      await p.route('**/*',async route=>{
        const req=route.request(),u=new URL(req.url());
        if(req.url()===url)return route.fulfill({body:html,contentType:'text/html'});
        if(u.origin!==api)return route.abort();
        if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
        const headers=req.headers(),args=req.postDataJSON(),path=u.pathname+u.search;
        const id=access.get(headers.authorization?.slice(7));
        calls.push(path);
        const respond=data=>route.fulfill({headers:cors,contentType:'application/json',body:JSON.stringify(data)});
        try{
          assert.equal(headers.apikey,config.publishableKey);
          assert.equal(req.method(),'POST');
          if(unavailable)return route.abort();
          if(path==='/auth/v1/signup'){
            assert.deepEqual(args,{data:{}});
            return respond(token(await user()));
          }
          if(path==='/auth/v1/token?grant_type=refresh_token'){
            const uid=refresh.get(args.refresh_token);assert(uid);refresh.delete(args.refresh_token);
            return respond(token(uid));
          }
          if(path==='/rest/v1/rpc/wanted_rankings')return respond(await rankings(id));
          assert.equal(path,'/rest/v1/rpc/wanted_submit');
          assert(id);assert(!args.player);submissions.push(args);
          const result=await submit(id,args);
          if(disconnect){disconnect=false;return route.abort();}
          return respond(result);
        }catch(e){errors.push(e.message);return route.abort();}
      });
      await p.goto(url);
      return p;
    }
    const click=(p,k)=>p.locator('[data-action="'+k+'"]:visible').first().click();
    const waitText=(p,selector,s)=>p.waitForFunction(([sel,msg])=>document.querySelector(sel)?.innerText.includes(msg),[selector,s]);
    const ready=p=>waitText(p,'#boardStatus','Worldwide');
    async function result(p,score,cleared,name){
      await click(p,'play');
      await p.evaluate(({score,cleared})=>{
        Object.assign(game,{score,cleared,level:cleared+1,frames:16000,kills:5});
        endRun(true);
      },{score,cleared});
      await p.fill('#name',name);
    }
    async function share(p,score,cleared,name,message='improved'){
      await result(p,score,cleared,name);await click(p,'save');
      await waitText(p,'#submitStatus',message);
    }
    async function preview(p,file){
      if(process.env.WANTED_PREVIEWS)await p.screenshot({path:require('node:path').resolve(__dirname,'../src/'+file+'.jpg'),quality:90});
    }
    const alice=await profile();
    assert.equal(calls.length,0);
    await click(alice,'scores');await ready(alice);
    assert.deepEqual(calls,['/rest/v1/rpc/wanted_rankings']);
    assert.equal(await alice.locator('#boardRows tr').count(),20);
    assert(await alice.locator('#personalRank').isHidden());
    await alice.keyboard.press('PageDown');
    assert(await alice.evaluate(()=>$('boardScroll').scrollTop>0));
    await alice.keyboard.press('Escape');
    await result(alice,10000,1,'SPRINT');
    await preview(alice,'share');
    await click(alice,'localOnly');
    assert.equal(calls.length,1);
    await result(alice,12000,2,'RACER');await alice.keyboard.press('Escape');
    assert.equal(calls.length,1);
    await result(alice,12000,2,'...');await click(alice,'save');
    await waitText(alice,'#nameNote','another nickname');
    assert.equal(calls.length,1);
    await alice.fill('#name','racer');await alice.keyboard.press('Enter');
    await waitText(alice,'#submitStatus','improved');
    await click(alice,'scores');await ready(alice);
    await waitText(alice,'#personalRank','#25');
    assert.equal(await alice.locator('#boardRows .mine').count(),0);
    await alice.keyboard.press('l');
    assert.equal(await alice.locator('#boardRows tr').count(),3);
    await alice.keyboard.press('g');await ready(alice);
    await alice.keyboard.press('ArrowRight');
    await waitText(alice,'#personalRank','2 CLEARED');
    await alice.keyboard.press('Escape');
    assert.equal(await alice.evaluate(()=>modal),'summary');
    await share(alice,90000,3,'RACER');
    disconnect=true;
    await share(alice,30000,7,'SWIFT','interrupted');
    await click(alice,'retryScore');await waitText(alice,'#submitStatus','already been received');
    assert.equal(submissions.at(-1).p_run,submissions.at(-2).p_run);
    await click(alice,'scores');await ready(alice);
    await waitText(alice,'#personalRank','90,000 PTS');
    assert.match(await alice.innerText('#boardRows .mine'),/RACER/);
    for(const [width,height] of [[1366,768],[1024,600],[800,680],[1920,1080]]){
      await alice.setViewportSize({width,height});
      assert(await alice.evaluate(()=>['panel','boardScroll'].every(id=>$(id).scrollWidth<=$(id).clientWidth+1)&&
        $('panel').scrollHeight<=$('panel').clientHeight+1),'board overflow '+width+'x'+height);
      if(width===1366)await preview(alice,'top20');
    }
    await alice.keyboard.press('ArrowRight');
    await waitText(alice,'#personalRank','7 CLEARED');
    assert.match(await alice.innerText('#boardRows .mine'),/SWIFT/);
    await alice.evaluate(project=>{
      const k='wanted.neon.auth.'+project,x=JSON.parse(localStorage.getItem(k));
      x.expiresAt=0;localStorage.setItem(k,JSON.stringify(x));
    },config.project);
    await alice.reload();await click(alice,'scores');await ready(alice);
    await waitText(alice,'#personalRank','90,000 PTS');
    assert(calls.includes('/auth/v1/token?grant_type=refresh_token'));
    assert.equal(calls.filter(c=>c==='/auth/v1/signup').length,1);
    const bob=await profile();
    await share(bob,94000,4,'RACER');
    await click(bob,'scores');await ready(bob);
    assert.equal(await bob.locator('#boardRows .mine').count(),1);
    await waitText(bob,'#personalRank','94,000 PTS');
    assert.equal(await bob.locator('#boardRows tr').filter({hasText:'RACER'}).count(),2);
    assert.equal(calls.filter(c=>c==='/auth/v1/signup').length,2);
    unavailable=true;
    await bob.keyboard.press('g');await waitText(bob,'#boardStatus','Last known');
    await bob.keyboard.press('l');await waitText(bob,'#boardRows','94,000');
    await bob.keyboard.press('Escape');
    await share(bob,40000,2,'RACER','interrupted');
    unavailable=false;await click(bob,'retryScore');await waitText(bob,'#submitStatus','stand');
    await bob.evaluate(()=>{start();game.testing=true;game.score=100000;endRun();});
    assert.equal(await bob.evaluate(()=>modal),'testSummary');
    assert.equal(submissions.length,6);
    assert.deepEqual(errors,[]);
    console.log('PASS private saves, public guest reads, nickname checks, independent records, own ranks, keyboard, responsive layout, retries, session refresh, two profiles, test exclusion');
  }finally{await browser.close();await db.close();}
})().catch(e=>{console.error(e.message,e.stack.slice(0,520),errors);process.exitCode=1;});
