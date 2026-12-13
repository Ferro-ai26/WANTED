// Original sixteenth-note patterns, one per district plus the menu and garage themes.
// Each line holds BPM, tonic, progression, lead motif and syncopated bass hits.
const Sound=(()=>{
const songs=[
 [118,38,[0,-4,3,-2],[12,19,22,19,15,14,10,7],[0,3,6,8,10,14]],
 [132,40,[0,3,-2,-4],[19,19,24,22,19,15,22,17],[0,2,3,6,8,9,12,14]],
 [121,35,[0,5,3,-2],[24,19,15,14,12,19,10,14],[0,3,7,9,11,14]],
 [136,36,[0,0,-4,-2],[12,10,7,12,22,19,12,7],[0,1,4,6,9,12,15]],
 [128,37,[0,-2,3,5],[15,19,22,26,24,19,17,14],[0,2,5,8,11,13]],
 [109,38,[0,-4,-2,3],[12,19,22,24,15,14,12,7],[0,3,6,10,12]],
 [96,40,[0,-2,-4,-5],[19,17,15,10,14,12,7,10],[0,3,7,10,14]],
 [139,35,[0,-2,-4,1],[24,19,13,12,24,22,15,13],[0,2,3,6,7,8,10,11,14]]
];
let ac,out,fx,music,delay,noise,eng,engineVol,siren,sirenVol,params;
let intensity=0,position=0,next=0,track=-1,coin=0,hot=false,alert=0,escape=false,suspended=false;
const hz=m=>440*2**((m-69)/12);
function ramp(param,v,sec=.035){param.setTargetAtTime(v,ac.currentTime,sec);}
function gain(dest,value){
  const g=ac.createGain();g.gain.value=value;g.connect(dest);return g;
}
function oscillator(type,freq,to){
  const o=ac.createOscillator();o.type=type;o.frequency.value=freq;o.connect(to);return o;
}
function init(settings){
  params=settings;
  if(ac){
    if(ac.state==='suspended')ac.resume().catch(()=>{});
    return;
  }
  try{
    ac=new (window.AudioContext||window.webkitAudioContext)();
    const comp=ac.createDynamicsCompressor();
    comp.threshold.value=-16;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.16;
    comp.connect(ac.destination);out=gain(comp,settings.mute?0:.86);
    fx=gain(out,settings.effects/100);music=gain(out,settings.music/100);
    delay=ac.createDelay();delay.delayTime.value=.257;
    delay.connect(gain(music,.25));delay.connect(gain(delay,.23));
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const wave=noise.getChannelData(0);
    for(let k=0;k<wave.length;k++)wave[k]=Math.random()*2-1;
    engineVol=gain(fx,0);eng=oscillator('triangle',60,engineVol);eng.start();
    sirenVol=gain(fx,0);siren=oscillator('sine',530,sirenVol);siren.start();
    tone(56,'sawtooth',ac.currentTime,.68,.095,fx,133,350,.16);
    chord([62,69,74],.12,.09);
  }catch(_){ac=null;}
}
function settings(s){
  params=s;if(!ac)return;
  ramp(fx.gain,s.effects/100);ramp(music.gain,suspended?0:s.music/100);
  ramp(out.gain,s.mute?0:.86);
}
function tone(freq,type,t,duration,vol,bus,end=freq,low=0,attack=.006,echo=false){
  const g=gain(bus,0);
  if(echo)g.connect(delay);
  let target=g;
  if(low){
    const filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=low;
    filter.connect(g);target=filter;
  }
  const osc=oscillator(type,freq,target);
  osc.frequency.setValueAtTime(freq,t);
  if(end!==freq)osc.frequency.exponentialRampToValueAtTime(end,t+duration);
  g.gain.setValueAtTime(.00001,t);
  g.gain.exponentialRampToValueAtTime(vol,t+attack);
  g.gain.exponentialRampToValueAtTime(.00001,t+duration);
  osc.start(t);osc.stop(t+duration+.025);
}
function hiss(t,dur,vol,freq,bus){
  const g=gain(bus,0),n=ac.createBufferSource(),filter=ac.createBiquadFilter();
  n.buffer=noise;filter.type='highpass';filter.frequency.value=freq;
  n.connect(filter);filter.connect(g);g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.start(t);n.stop(t+dur+.01);
}
function chord(notes,gap,vol){
  notes.forEach((n,k)=>tone(hz(n),'triangle',ac.currentTime+k*gap,.46,vol,fx));
}
function effect(which){
  if(!ac||params.mute)return;
  const t=ac.currentTime;
  switch(which){
    case 'insured':chord([62,69,74,83],.047,.133);break;
    case 'revive':chord([47,54,59,62,66,71,78],.077,.175);break;
    case 'inferno':case 'arrest':
      hiss(t,.92,.16,650,fx);tone(93,'sawtooth',t,1.5,.19,fx,33,680);
      for(let j=0;j<3;j++)tone(j%2?756:445,'triangle',t+j*.43,.49,.11,fx,j%2?445:756,1200,.072,true);
      break;
    case 'select':tone(550,'sine',t,.065,.095,fx,800);break;
    case 'install':hiss(t,.08,.18,1600,fx);tone(90,'triangle',t,.25,.29,fx,46);chord([64,71,76,83],.053,.155);break;
    case 'deny':tone(174,'triangle',t,.14,.2,fx,105);break;
    case 'kingpin':chord([52,59,64,68,71,76,80,83,88],.095,.19);break;
    case 'section':tone(83,'sawtooth',t,.38,.15,fx,380,590);chord([69,74,81],.08,.16);break;
    case 'shield':hiss(t,.23,.16,1500,fx);chord([85,78,73,66],.026,.14);break;
    case 'impact':hiss(t,.1,.14,850,fx);tone(218,'square',t,.09,.085,fx,49,720);break;
    case 'record':chord([57,62,69,74,81,86],.095,.16);break;
    case 'bank':chord([68,71,76,83,88],.08,.13);break;
    case 'chain':chord([57,64,69,73,76],.05,.165);break;
    case 'ok':chord([69,76],.04,.14);break;
    case 'district':chord([50,57,62,65],.075,.17);break;
    case 'coin':tone(hz([83,86,88,90,88,86][coin++%6]),'sine',t,.105,.11,fx);break;
    case 'bundle':chord([81,86,93],.042,.15);break;
    case 'shot':tone(320,'triangle',t,.083,.08,fx,85);hiss(t,.05,.034,2700,fx);break;
    case 'turn':hiss(t,.16,.036,3200,fx);break;
    case 'hit':hiss(t,.44,.39,540,fx);tone(160,'sawtooth',t,.4,.26,fx,28,680);break;
    case 'bust':hiss(t,.29,.26,450,fx);tone(230,'triangle',t,.22,.28,fx,42);break;
    case 'hot':tone(110,'sawtooth',t,.46,.18,fx,950,1100);chord([62,69,74,81],.065,.14);break;
    case 'cold':chord([74,69,62],.045,.13);break;
    case 'warning':tone(930,'sine',t,.09,.13,fx,780);break;
    case 'combo':chord([74,81],.08,.115);break;
    case 'life':chord([62,66,69,74,78,81],.075,.16);break;
    case 'open':
      tone(147,'triangle',t,.32,.2,fx,587);
      chord([57,64,69,76,81,88],.064,.19);chord([69,73,76,81],.145,.13);break;
    case 'sweep':chord([69,74,78,81,86],.10,.19);break;
    case 'clear':
      [50,57,62,66,69,74,73,74].forEach((n,i)=>tone(hz(n),'sawtooth',t+i*.115,.65,.11,fx,hz(n),1750,.015));
      [50,57,62,66,74].forEach(n=>tone(hz(n),'triangle',t+.92,1.45,.17,fx));
      break;
    case 'end':chord([69,65,62,57,53,50,38],.135,.2);tone(130,'sawtooth',t,1.6,.18,fx,26,500);break;
  }
}
function step(s,t,unit){
  const [bpm,root,prog,mel,bass]=songs[track],i=s%16,bar=Math.floor(s/16),deg=prog[bar%4],low=root+deg;
  const third=deg===0||deg===5?3:4;
  if(!i){
    for(const pitch of [low+12,low+12+third,low+19,low+26]){
      const freq=hz(pitch);
      tone(freq,'sawtooth',t,unit*19,.048,music,freq*1.006,900+track*85,.105);
      tone(freq*.995,'triangle',t,unit*16,.044,music,freq,0,.08);
    }
  }
  if(track===7){
    if(i===7||i===15||intensity>.45&&i===3)tone(106,'triangle',t,.18,.21,music,51);
    if(i%4===3)hiss(t,.06,.027+.047*intensity,4200,music);
    if(i%4===2)tone(hz(low+19),'sawtooth',t,.12,.063,music,hz(low+19),1050,.012,true);
  }
  if(bass.includes(i)){
    const freq=hz(low+((i===6||i===12)?12:0));
    tone(freq,'sawtooth',t,unit*3,.175,music,freq*.992,hot?850:410,.013);
    tone(freq*.5,'sine',t,unit*3.5,.2,music);
  }
  if(i%4===0||(alert>2&&(i===7||i===15)))tone(171,'sine',t,.28,.48,music,36);
  if(i===4||i===12){
    hiss(t,.19,.17,1100,music);hiss(t+.022,.11,.076,2500,music);
    tone(207,'triangle',t,.13,.16,music,122);
  }
  if(i%2===0||hot||alert>1)hiss(t,i%4===2 ? .104 : .038,i%4===2 ? .07 : .03,7000,music);
  if([0,3,6,10,12].includes(i)&&bar%8!==7){
    const idx=([0,3,6,10,12].indexOf(i)+bar*3)%8;
    const freq=hz(root+mel[idx]+12+(bar%8===6?12:0));
    tone(freq,track%2?'sawtooth':'triangle',t,unit*3.7,.083,music,freq,2020,.025,true);
  }
  if((hot||alert>.5||escape)&&(i%2||hot)){
    const arp=[0,third,7,12,7,third,12,15][Math.floor(i/2)];
    const freq=hz(low+arp+(hot?24:12));
    tone(freq,'square',t,unit*1.6,.046,music,freq,hot?2600:1380,.009);
  }
}
function tick(g,screen,pause){
  if(!ac||ac.state!=='running')return;
  const playing=g&&screen==='play',running=playing&&g.phase==='drive'&&!pause;
  const intro=screen==='scene'&&g.phase==='ready';
  const index=screen==='garage'?6:intro||playing&&g.spec.inferno?7:playing?g.spec.district:5;
  intensity=index===7?g.spec.fire:0;
  const quiet=pause||screen==='scene'&&!intro||(playing&&(g.phase==='clear'||g.phase==='ended'));
  if(suspended!==quiet){suspended=quiet;settings(params);}
  if(track!==index||quiet||next<ac.currentTime-.2){track=index;next=ac.currentTime+.035;position=0;}
  alert=running?g.alert:0;hot=running&&g.hot>0;escape=running&&g.open;
  ramp(engineVol.gain,running&&g.player.dir>=0 ? .042 : 0);
  ramp(eng.frequency,running?g.speed*12.5:58,.14);
  ramp(sirenVol.gain,alert>.4 ? .034 : 0,.18);
  if(alert)ramp(siren.frequency,660+Math.sin(ac.currentTime*6.1)*163,.045);
  if(quiet)return;
  const unit=15/(songs[index][0]+6*intensity+(running?Math.min(12,(g.speed-6)*2):0)+(hot?10:alert>1?5:0));
  while(next<ac.currentTime+.105){
    if(!params.mute&&params.music)step(position,next,unit);
    position++;next+=unit;
  }
}
function sleep(){if(ac)ac.suspend().catch(()=>{});}
return {init,effect,tick,settings,sleep};
})();
