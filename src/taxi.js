// Garage layers use the 1672 × 940 coordinates of the original side view.
// Each tier changes the geometry of its own part. No pre-rendered combinations.
const TaxiArt=(()=>{
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const plate='url(#steel)',black='url(#carbon)',gilt='url(#gilt)';
  const defs=`<defs>
    <linearGradient id="steel" x2=".2" y2="1">
      <stop stop-color="#e8f1ff"/><stop offset=".08" stop-color="#7485aa"/><stop offset=".34" stop-color="#303a54"/>
      <stop offset=".47" stop-color="#697297"/><stop offset=".51" stop-color="#182037"/><stop offset=".89" stop-color="#121427"/><stop offset="1" stop-color="#84829b"/>
    </linearGradient>
    <linearGradient id="carbon" x2="0" y2="1">
      <stop stop-color="#494d69"/><stop offset=".1" stop-color="#22253a"/><stop offset=".43" stop-color="#070b18"/>
      <stop offset=".45" stop-color="#262942"/><stop offset="1" stop-color="#040815"/>
    </linearGradient>
    <linearGradient id="gilt" x2=".15" y2="1">
      <stop stop-color="#fff5b2"/><stop offset=".22" stop-color="#ffb813"/><stop offset=".51" stop-color="#ffe985"/>
      <stop offset=".65" stop-color="#a95804"/><stop offset="1" stop-color="#ffdd70"/>
    </linearGradient>
    <linearGradient id="rays"><stop stop-color="#fff595" stop-opacity="0"/><stop offset="1" stop-color="#ffec78" stop-opacity=".85"/></linearGradient>
    <radialGradient id="bounce"><stop stop-color="#ff4fca" stop-opacity=".64"/><stop offset="1" stop-color="#ff1995" stop-opacity="0"/></radialGradient>
    <radialGradient id="rotor"><stop stop-color="#162b48"/><stop offset=".48" stop-color="#0a0e1d"/><stop offset=".86" stop-color="#35405b"/><stop offset="1" stop-color="#020510"/></radialGradient>
  </defs>`;
  const glow=(col,r=7)=>`style="filter:drop-shadow(0 0 ${r}px ${col})"`;
  function wheels(n,gold,centers=[398,1253]){
    if(!n)return '';
    const color=gold?'#ffcf38':'#35eeff',edge=gold?gilt:plate;
    const spokes=[0,5,6,10,12][n];
    const shape=['','M-11-9 -16-61 6-70 11-17Z','M-9-8 -22-62 -8-69 2-27 12-68 20-66 11-8Z',
      'M-8-13 Q-36-26-25-63 L-8-68 Q-18-38 8-14Z','M-12-11 -22-54 -1-59 12-18Z'][n];
    return centers.map(x=>`<g transform="translate(${x} 629)">
      <circle r="82" fill="url(#rotor)" stroke="#080b16" stroke-width="6"/>
      <circle r="77" stroke="${edge}" stroke-width="9" fill="none"/>
      <circle r="${n===4?64:73}" fill="none" stroke="${color}" stroke-width="${n===4?12:5}" ${glow(color,6)}/>
      <g stroke="#061324" stroke-width="2">
      ${repeat(spokes,j=>`<g transform="rotate(${360*j/spokes})">
        <path d="${shape}" fill="${n===4?edge:n===1?plate:color}"/>
        <path d="M-6-11 -9-44 1-54 4-14Z" fill="${n===1?color:black}"/>
      </g>`)}
      </g>
      <circle r="${14+2*n}" fill="${edge}" stroke="#02081a" stroke-width="4"/>
      <circle r="${8+2*n}" fill="#08112a" stroke="${color}" stroke-width="4"/>
      <path d="M0-9 8-4 8 4 0 9-8 4-8-4Z" fill="${color}"/>
      ${n>=3?`<circle r="79" fill="none" stroke="${color}" stroke-width="6" stroke-dasharray="27 14" ${glow(color)}/>`:''}
    </g>`).join('');
  }
  function power(n,gold){
    if(!n)return '';
    const red=gold?'#ffca46':'#ff365c',w=126+n*33,h=29+n*12;
    return `<g transform="translate(419 450) rotate(-5)" stroke-linejoin="round">
      <path d="M${-w/2-27} 9L${-w/2-5}-4H${w/2-25}L${w/2+11} 12Z" fill="#110e1e"/>
      <path d="M${-w/2} 0V${-h+9}L${-w/2+12} ${-h}H${w/2-40}L${w/2} -3Z" fill="${plate}" stroke="#0d091a" stroke-width="5"/>
      <path d="M${-w/2+7} -4V${-h+12}l10-6H${w/2-47}L${w/2-20} -6Z" fill="#0a0b1a"/>
      <path d="M${-w/2+4}-6V${-h+13}l12 -9H${w/2-44}" fill="none" stroke="${red}" stroke-width="5" ${glow(red)}/>
      ${repeat(n+2,j=>`<path d="M${-w/2+17+j*33} -11l-4 ${-h+24}h17l7 ${h-24}Z" fill="${red}" ${glow(red,5)}/>`)}
      ${n>1?`<path d="M-162 23H54L-5 38H-195Z" fill="#130e1c"/><path d="M-157 27h155l-28 7h-148Z" fill="${red}"/>`:''}
      ${n>2?`<path d="M-123 ${-h-6}l14-13h132l25 13Z" fill="${plate}" stroke="#130b1b" stroke-width="4"/>`:''}
      ${n===4?`<path d="M-103 -89H10" stroke="${red}" stroke-width="7" ${glow(red)}/>`:''}
    </g>`;
  }
  function lights(n){
    if(!n)return '';
    const color='#fff19e',reach=53+n*18;
    return `<g>
      <path d="M137 526L${137-reach} ${518-n*13}V${567+n*13}L137 563Z" fill="url(#rays)"/>
      <path d="M131 517H208L218 571H124Z" fill="#0c1124" stroke="#534957" stroke-width="4"/>
      <g ${glow(color,12)}>
      ${n===1?'<path d="M139 525h58l6 35h-69Z" fill="#fff9bd"/>' :repeat(n===2?2:3,j=>`<circle cx="${145+j*(n===2?39:23)}" cy="544" r="${n===2?16:10}" fill="white" stroke="#ffe45c" stroke-width="4"/>`)}
      <path d="M104 596H209" stroke="#fff8af" stroke-width="7"/>
      </g>
      <path d="M90 701L124 676H218L276 633V696Z" fill="${black}" stroke="#080918" stroke-width="4"/>
      <path d="M97 696H264" stroke="#ffe362" stroke-width="5" ${glow(color,8)}/>
      ${n>=2?`<path d="M84 590L109 589 104 632H196L210 656 103 663 80 635Z" fill="${plate}" stroke="#030510" stroke-width="4"/>
      <path d="M97 649H${110+n*22}" stroke="${color}" stroke-width="9" ${glow(color,9)}/>`:''}
      ${n>=3?`<path d="M70 608H111L105 674H56Z" fill="#060919" stroke="#dadde3" stroke-width="4"/><path d="M88 615L79 662" stroke="white" stroke-width="12" ${glow('#ffec69',16)}/>`:''}
      ${n===4?`<path d="M38 688L184 663H256L244 697 32 710Z" fill="${plate}" stroke="#111223" stroke-width="4"/><path d="M43 704L236 690" stroke="${color}" stroke-width="7" ${glow(color)}/>`:''}
    </g>`;
  }
  function battery(n,gold){
    if(!n)return '';
    const heat=gold?'#ffd562':'#ff731c',y=404-25*n;
    return `<g transform="translate(0 ${y})" stroke-linejoin="round">
      <path d="M1411 ${447-y}L1443 0H1477L1450 ${447-y}ZM1486 ${451-y}L1513 0H1536L1520 ${453-y}Z" fill="${plate}" stroke="#0a0b14" stroke-width="4"/>
      <path d="M${1350-12*n} 5L${1372-12*n} -10L1569 -20L1555 6L1365 13Z" fill="${black}" stroke="#050714" stroke-width="5"/>
      <path d="M${1371-12*n} 0L1561 -11" stroke="${heat}" stroke-width="7" ${glow(heat,9)}/>
      <path d="M1472 16L1523 -29H1580L1552 14Z" fill="${plate}" stroke="#080d19" stroke-width="4"/>
      <path d="M1498 7L1529 -20H1568L1547 5Z" fill="${heat}"/>
      ${n>=3?`<path d="M1340 37L1559 25 1542 53H1349Z" fill="${black}" stroke="#090712" stroke-width="5"/><path d="M1350 42L1547 34" stroke="${heat}" stroke-width="7" ${glow(heat,9)}/>`:''}
      <g transform="translate(0 ${-y})"><path d="M1376 540L1498 538V577L1397 582Z" fill="#0b0911" stroke="#e5a155" stroke-width="3"/>
      ${repeat(4,j=>`<path d="M${1390+26*j} 546h18l6 25h-18Z" fill="${j<n?heat:'#41344a'}" ${j<n?glow(heat,8):''}/>`)}
      ${n>=2?`<path d="M1499 627h53l-13 32h-48Z" fill="${plate}" stroke="#090615" stroke-width="4"/><path d="M1545 632l${12+24*n} 15 -76 1 26 9 -66 -4Z" fill="${heat}" ${glow(heat,8)}/><path d="M1545 636l48 9-53 5Z" fill="#fffad1"/>`:''}
      </g>
    </g>`;
  }
  function protection(n,gold){
    if(!n)return '';
    const edge=gold?'#ffda62':'#afbfff',y=n===1?589:542;
    return `<g stroke-linejoin="round">
      <path d="M525 ${y}L889 ${y-3}L895 657H585L549 647Z M902 ${y-3}L1117 ${y-6}L1086 654H906Z" fill="${gold?black:plate}" stroke="#0e0c17" stroke-width="5"/>
      <path d="M547 ${y+9}L877 ${y+6}M911 ${y+6}L1103 ${y+2}" stroke="${edge}" stroke-width="5"/>
      <path d="M549 ${y+17}H602L640 642H576Z M1089 ${y+17}H1046L1010 639H1075Z" fill="#080d18"/>
      ${repeat(n+1,j=>`<path d="M${622+j*39} ${y+19}h21l41 ${617-y}h-22Z" fill="${gold?gilt:'#212945'}"/>`)}
      ${[583,866,927,1074].map(x=>`<circle cx="${x}" cy="${y+19}" r="5" fill="#eef5ff" stroke="#080812" stroke-width="2"/>`).join('')}
      ${n>=3?[398,1253].map(x=>`<g transform="translate(${x} 629)">
        <path d="M-146 20L-124 -68 -72 -120 59 -125 118 -70 149 14 125 25 96 -53 48 -97 -62 -92 -103 -47 -122 21Z" fill="${gold?gilt:plate}" stroke="#0b0a16" stroke-width="4"/>
        <path d="M-119 -64L-70 -114 54 -119 111 -67" stroke="${edge}" stroke-width="4" fill="none"/>
        ${repeat(7,j=>`<circle transform="rotate(${j*29-87})" cy="-112" r="5" fill="#131224" stroke="#d8e1f4" stroke-width="2"/>`)}
      </g>`).join(''):''}
      ${n===4?`<path d="M590 462L742 329H1112L1210 438V458H1185L1089 344H766L636 462Z" fill="${plate}" stroke="#020611" stroke-width="4"/>
        <path d="M657 419L748 339 1105 340 1188 440" fill="none" stroke="${edge}" stroke-width="5"/>
        <path d="M897 337H938L931 458H881Z" fill="${black}" stroke="#657295" stroke-width="4"/>`:''}
    </g>`;
  }
  function streak(n,gold){
    if(!n)return '';
    const pink=gold?'#ffdf68':'#ff3eb8';
    return `<g>
      <ellipse cx="829" cy="737" rx="${265+n*45}" ry="${31+n*5}" fill="url(#bounce)" opacity="${gold ? .32 : .94}"/>
      <path d="M518 705L555 669H1139V711H516Z" fill="${black}" stroke="#030819" stroke-width="4"/>
      <path d="M536 699H1090L1123 676" stroke="${pink}" stroke-width="9" fill="none" ${glow(pink,14)}/>
      ${repeat(n*2,j=>`<path d="M${570+52*j} 677h37l-17 13h-37Z" fill="${pink}"/>`)}
      <g transform="translate(0 0)">
        ${repeat(n,j=>`<path d="M${943+42*j} 439l40-77h31l-41 77Z" stroke="#0a1024" stroke-width="3" fill="${pink}" opacity=".85"/>`)}
        ${n>1?`<path d="M682 446l69-73h100l-92 34 114-12 -93 51Z" fill="#0b1028" stroke="${pink}" stroke-width="4"/>
          <path d="M791 370L738 414H772L748 443 822 395H787L824 370Z" stroke="#3d1036" stroke-width="3" fill="#fff3fc"/>`:''}
        ${n>=3?`<path d="M693 458L760 359H860" stroke="${pink}" stroke-width="6" fill="none" ${glow(pink)}/>`:''}
        ${n===4?`<path d="M863 437H940L1056 400H1144L1014 432 981 451H843Z" fill="${pink}" stroke="#091122" stroke-width="3"/>`:''}
      </g>
    </g>`;
  }
  function magnet(n,gold){
    if(!n)return '';
    const green=gold?'#ffdf4e':'#45ffac',dx=n*18;
    return `<g>
      <path d="M${838-dx} 314L${854-dx} 279H${1003+dx}L${1020+dx} 314Z" fill="${plate}" stroke="#060713" stroke-width="5"/>
      <path d="M830 311L852 258H1001L1023 311Z" fill="#091b20" stroke="${green}" stroke-width="5" ${glow(green,10)}/>
      <text x="925" y="299" text-anchor="middle" font-family="Arial,sans-serif" font-size="43" font-style="italic" font-weight="1000" fill="${green}">TAXI</text>
      ${[-1,1].map(side=>`<g transform="translate(925 0) scale(${side} 1)">
        ${repeat(n,j=>`<path d="M${103+j*16} 304l-8 -20h10l9 20Z" fill="${green}"/>`)}
        ${n>=2?`<path d="M${101+dx} 307l-16 -51 17 -15 20 66Z" fill="${plate}" stroke="#061219" stroke-width="4"/><circle cx="${92+dx}" cy="245" r="9" fill="${green}" ${glow(green,11)}/>`:''}
        ${n>=3?repeat(n-1,j=>`<path d="M${112+dx+j*21} ${238-j*13}q${22+12*j} 17 12 ${35+j*15}" fill="none" stroke="${green}" stroke-width="6" stroke-linecap="round" ${glow(green,6)}/>`):''}
      </g>`).join('')}
      ${n===4?`<circle cx="925" cy="225" r="27" stroke="${green}" stroke-width="4" fill="#031b17" ${glow(green,8)}/>
        <text x="925" y="239" font-family="Arial" font-size="39" text-anchor="middle" fill="${green}" font-weight="900">$</text>`:''}
    </g>`;
  }
  const crown=`<path d="M608 498L640 465 1182 462 1189 496Z M1266 453L1485 464 1506 495H1219Z" fill="${black}" stroke="#ffdc7a" stroke-width="3"/>
    <path d="M720 571l37 24 26-39 25 39 35-24-13 61H735Z" fill="${gilt}" stroke="#ffeda1" stroke-width="4"/>`;
  const layers=[wheels,power,lights,battery,protection,streak,magnet];
  const targets=[[398,629,113],[395,421,107],[165,584,99],[1464,390,118],[822,598,115],[957,684,93],[927,272,88]];
  function render(g,installed=-1){
    let svg=defs+layers.map((draw,k)=>`<g data-mod="${k}" class="${k===installed?'mounted':''}">${draw(g.ranks[k],g.kingpin)}</g>`).join('');
    if(g.kingpin)svg+=crown;
    if(installed>=0&&installed<7&&!settings.reduce){
      const [x,y,r]=targets[installed];
      const flash=`<circle r="${r}" fill="none" stroke="#fffae5" stroke-width="5"/>`+repeat(14,j=>`<path transform="rotate(${j*360/14})" stroke-width="6" stroke="#ffdf52" d="M0 ${r+12}v${j%2?22:43}"/>`);
      for(const cx of installed===0?[398,1253]:[x])svg+=`<g transform="translate(${cx} ${y})"><g class="weld">${flash}</g></g>`;
    }
    $('mods').innerHTML=svg;
  }
  // Reuse the real installed layers. The arrest illustration has a buckled
  // chassis, a crooked front wheel and a different camera angle.
  function wreck(g){
    const gold=g.kingpin,r=g.ranks;
    const mount=(k,transform,layer=layers[k](r[k],gold))=>r[k]?
      '<g data-damage="'+k+'" transform="'+transform+'">'+layer+'</g>':'';
    const rim=wheels(r[0],gold,[0]);
    const art=defs+
      mount(0,'translate(258 615) rotate(-15) scale(.37 .64) translate(0 -629)',rim)+
      mount(0,'translate(758 604) scale(.64 .66) translate(0 -629)',rim)+
      mount(1,'translate(237 474) rotate(13) scale(.46 .48) translate(-419 -450)')+
      mount(2,'translate(127 566) rotate(5) skewX(-8) scale(.55 .54) translate(-171 -544)')+
      mount(3,'translate(874 473) rotate(8) scale(.47 .49) translate(-1470 -449)')+
      mount(4,'matrix(.58 -.014 .022 .702 -8 191)')+
      mount(5,'matrix(.565 -.012 .017 .72 10 158)')+
      mount(6,'translate(534 391) rotate(-3) scale(.525 .54) translate(-925 -313)')+
      (gold?'<g transform="translate(4 184) scale(.58 .702)">'+crown+'</g>':'')+
      (r[4]?`<path fill="#07061396" d="M324 574L446 590 512 570 466 604 382 622 438 597Z M560 613L607 566 599 581 673 564Z"/>
        <path fill="none" stroke="#e2d7bfaf" stroke-width="2" d="M341 577L445 594 489 581M373 621l67-23m174-17 52-14M432 588l-27-8M520 603l24-3m-6 12 26-8"/>
        <path d="M430 441l34 14 33 3m79-25 27 8 43-23m-38 17 32 37" stroke="#d7f8ff9e" fill="none"/>`:'')+
      (r[5]?'<path d="M405 656l58-18 35 3-30 6 14 7-43-4-24 13Z" fill="#08080e"/>':'');
    $('wreck').innerHTML=art.replaceAll('id="','id="wreck-').replaceAll('url(#','url(#wreck-');
  }
  return {render,wreck};
})();
