// Online play uses Supabase Auth and two Postgres RPCs. No privileged key,
// browser-provided player ID or test result belongs in a global submission.
const Rankings=(()=>{
  const config=/*CONFIG*/null;
  const enabled=!!config&&location.protocol==='https:'&&location.hostname==='ferro-ai26.github.io'&&location.pathname.startsWith('/WANTED/');
  const base=config?'https://'+config.project+'.supabase.co':'';
  const sessionKey='wanted.neon.auth.'+config?.project;
  let view='local',last=null,requestId=0,busy=false,offline=false,submission=null;

  async function post(path,payload,token){
    const cancel=new AbortController(),timer=setTimeout(()=>cancel.abort(),7500);
    try{
      const headers={'Content-Type':'application/json',Accept:'application/json',apikey:config.publishableKey};
      if(token)headers.Authorization='Bearer '+token;
      const res=await fetch(base+path,{method:'POST',headers,body:JSON.stringify(payload),
        signal:cancel.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
      if(!res.ok)throw Error('Request failed ('+res.status+')');
      return await res.json();
    }finally{clearTimeout(timer);}
  }
  // Only create a guest session when the player chooses to post. Reading the
  // public board alone does not register a guest. Serialize refreshes across tabs.
  function session(create){
    const resolve=async()=>{
      const saved=JSON.parse(localStorage.getItem(sessionKey)||'null');
      if(!saved&&!create)return null;
      if(saved?.expiresAt>Date.now()+60000)return saved.access;
      if(saved&&!saved.refresh)throw Error('Missing session');
      const data=saved?await post('/auth/v1/token?grant_type=refresh_token',{refresh_token:saved.refresh})
                      :await post('/auth/v1/signup',{data:{}});
      if(!data.access_token||!data.refresh_token||!data.user?.id||
        (saved&&saved.id!==data.user.id))throw Error('Invalid guest session');
      localStorage.setItem(sessionKey,JSON.stringify({id:data.user.id,access:data.access_token,
        refresh:data.refresh_token,expiresAt:Date.now()+data.expires_in*1000}));
      return data.access_token;
    };
    return navigator.locks?navigator.locks.request(sessionKey,resolve):resolve();
  }
  const shareable=g=>enabled&&storageOK&&!!g&&!g.testing&&g.firstLevel===1&&g.frames>0&&g.score>0;
  function reset(){submission=null;}
  function validName(name){
    const folded=name.replace(/[^A-Z0-9]/g,'').replace(/[013457]/g,c=>'OIEAST'['013457'.indexOf(c)]);
    return folded.length>0&&!/(FUCK|SHIT|CUNT|BITCH|ASSHOLE|NIGGER|FAGGOT)/.test(folded);
  }
  function save(g,row){
    if(!shareable(g))return;
    submission={payload:{p_run:crypto.randomUUID(),p_name:row.name,p_score:row.score,
      p_cleared:row.cleared,p_frames:row.frames,p_kills:row.kills,p_rules:'neon-3.4'}};
    send();
  }
  async function send(){
    const s=submission;
    if(!s||s.sending||s.done)return;
    s.sending=true;s.message='Saved locally. Sending your run…';
    updateStatus();
    try{
      const token=await session(true);
      const result=await post('/rest/v1/rpc/wanted_submit',s.payload,token);
      const messages={
        improved:'Your best on the global boards improved!',
        unchanged:'Your existing global records stand.',
        duplicate:'This run has already been received.',
        invalid:'Saved locally. This run failed the global score checks.',
        invalid_name:'Saved locally. Choose another nickname next time.',
        slow_down:'Saved locally. Wait one minute before retrying.'
      };
      if(!Object.hasOwn(messages,result))throw Error('Unavailable');
      s.message=messages[result];s.done=result!=='slow_down';
      if(['improved','unchanged','duplicate'].includes(result))refreshGlobal();
    }catch{ s.message='Saved locally. Global submission interrupted.'; }
    finally{s.sending=false;if(submission===s)updateStatus();}
  }
  function updateStatus(){
    const host=$('submitStatus');
    if(!host||!submission)return;
    host.querySelector('span').textContent=submission.message;
    host.querySelector('button').hidden=!!(submission.done||submission.sending);
  }
  function status(){
    return submission?'<div id="submitStatus" role="status"><span></span> <button data-action="retryScore" hidden>Retry</button></div>':'';
  }

  function normalize(row){
    if(!row||typeof row.name!=='string'||!['rank','score','cleared','frames','kills'].every(k=>Number.isSafeInteger(row[k])&&row[k]>=0)||!row.rank)throw Error('Invalid row');
    return {rank:row.rank,name:clean(row.name),score:row.score,cleared:row.cleared,frames:row.frames,kills:row.kills,mine:row.mine===true};
  }
  async function refreshGlobal(){
    if(!enabled)return;
    const id=++requestId;
    busy=true;offline=false;draw();
    try{
      let token=null;
      if(storageOK)token=await session(false).catch(()=>null);
      const data=await post('/rest/v1/rpc/wanted_rankings',{},token);
      const next={mine:{}};
      for(const key of ['score','cleared']){
        next[key]=data[key].slice(0,20).map(normalize);
        if(data.mine?.[key])next.mine[key]=normalize(data.mine[key]);
      }
      if(id===requestId)last=next;
    }catch{if(id===requestId)offline=true;}
    finally{if(id===requestId){busy=false;draw();}}
  }
  function open(){
    view=enabled?'global':'local';boardKind='score';panelView();
    if(enabled)refreshGlobal();
  }
  function toggle(k){
    if(modal!=='scores'||(k==='global'&&!enabled))return;
    if(k==='local'||k==='global')view=k;else boardKind=k;
    draw();
    $('boardScroll').scrollTop=0;
    if(k==='global')refreshGlobal();
  }
  function panelView(){
    panel('scores','NEON NIGHT &nbsp; / &nbsp; TOP 20','Leaderboards',
      '<div class="boardTabs"><div class="tabs">'+
      '<button data-action="score">High scores</button><button data-action="cleared">Most wanted</button></div>'+
      '<div class="scopes"><button data-action="global">Global</button><button data-action="local">Local</button></div></div>'+
      '<div id="boardStatus" role="status"></div><div id="boardScroll" tabindex="0" aria-label="Rankings">'+
      '<table><thead><tr><th>Rank</th><th>Driver</th><th>Score</th><th>Cleared</th><th>Cops</th><th>Time</th></tr></thead>'+
      '<tbody id="boardRows"></tbody></table><p id="noScores"></p></div>'+
      '<div id="personalRank"></div><div class="boardKeys">← → &nbsp; Ranking &nbsp; · &nbsp; G / L &nbsp; Global / Local &nbsp; · &nbsp; ↑ ↓ &nbsp; Scroll</div>'+
      choice('close','Back'),true);
    $('panel').classList.add('rankings');
    if(!enabled){document.querySelector('.scopes').hidden=true;
      document.querySelector('.boardKeys').textContent='← →   Ranking   ·   ↑ ↓   Scroll';}
    draw();
  }
  function draw(){
    if(modal!=='scores'||!$('boardRows'))return;
    const global=view==='global',me=global&&last?.mine[boardKind];
    const list=global?(last?.[boardKind]||[]):records[boardKind];
    for(const b of document.querySelectorAll('.boardTabs button')){
      const on=[view,boardKind].includes(b.dataset.action);
      b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
    }
    const message=!global?(storageOK?'Local · Saved in this browser':'Local · Saved for this session only'):!enabled?'Global scores unavailable in this build':
      busy?'Updating global rankings…':offline?last?'Offline · Last known global rankings':'Global rankings unavailable · Try Local':
      'Worldwide · One best per browser profile';
    set('boardStatus',message);
    $('boardStatus').classList.toggle('warning',global&&(offline||!enabled));
    $('boardRows').innerHTML=list.map((r,i)=>{
      const place=i+1;
      return '<tr class="'+(global&&r.mine?'mine ':'')+(place<4?'podium p'+place:'')+'">'+
        '<td><span>'+pad(place)+'</span></td><td>'+clean(r.name)+(global&&r.mine?' <small>YOU</small>':'')+'</td>'+
        '<td>'+pts(r.score)+'</td><td>'+pts(r.cleared)+'</td><td>'+pts(r.kills)+'</td><td>'+time(r.frames)+'</td></tr>';
    }).join('');
    $('boardScroll').classList.toggle('byLevel',boardKind==='cleared');
    $('noScores').hidden=!!list.length;
    set('noScores',global&&!last?busy?'Connecting…':'Check your local scores or try Global again.':
      boardKind==='score'?'End a run to set the first score.':'Clear a level to rank on Most Wanted.');
    $('personalRank').hidden=!me;
    if(me)set('personalRank','YOUR RANK   #'+pts(me.rank)+'   /   '+me.name+'   ·   '+pts(me[boardKind])+(boardKind==='score'?' PTS':' CLEARED'));
  }
  return {open,toggle,save,shareable,validName,status,updateStatus,retry:send,reset};
})();
