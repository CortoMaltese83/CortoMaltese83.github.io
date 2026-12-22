'use strict';
/* sensibilita' in mira: cecchino .3, fucile con ACOG (prima persona, zoom 2,5x) .4, altre armi .65 */
function aimK(){const id=WEAPONS[P.wi].id;return id==='sniper'?.3:(G.fp&&id==='rifle'&&!G.unarmed)?.5:.65;}
/* ====== input.js — Input (mouse/tastiera/touch), menu, impostazioni ====== */
/* ============ input ============ */
let lookDX=0,lookDY=0,lookSkip=0;
function lockOnce(){const c=$('c');try{let r;try{r=G.raw===false?c.requestPointerLock():c.requestPointerLock({unadjustedMovement:true});}catch(_){r=c.requestPointerLock();}if(r&&r.catch)r.catch(()=>{try{c.requestPointerLock();}catch(_){}});}catch(e){}setTimeout(()=>{if(!document.pointerLockElement){G.noLock=true;$('c').style.cursor='none';}},700);}
document.addEventListener('pointerlockerror',()=>{G.noLock=true;});
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===$('c')){G.noLock=false;lookDX=lookDY=0;lookSkip=2;if(G.state==='pause'){G.state='play';$('pause').classList.remove('on');}}
  else if(G.state==='play'&&!G.noLock){G.state='pause';$('pause').classList.add('on');for(const k in keys)keys[k]=false;mouse[0]=mouse[2]=false;}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.state==='play'){G.state='pause';$('pause').classList.add('on');for(const k in keys)keys[k]=false;mouse[0]=mouse[2]=false;}});
// mouse: gli eventi (anche a 1000 Hz) vengono sommati e applicati UNA volta per frame in applyLook()
window.addEventListener('mousemove',e=>{
  if(G.wheel){wheelMove(e.movementX||0,e.movementY||0);return;}
  if(G.state!=='play'||G.mode==='mobile')return;
  if(lookSkip>0){lookSkip--;return;}
  const mx=e.movementX||0,my=e.movementY||0;
  if(mx>900||mx<-900||my>900||my<-900)return;   // scatto spurio del pointer lock: scartato
  lookDX+=mx;lookDY+=my;
},{passive:true});
function applyLook(){
  if(lookDX===0&&lookDY===0)return;
  let dx=lookDX,dy=lookDY;lookDX=lookDY=0;
  const m=Math.abs(dx)>Math.abs(dy)?Math.abs(dx):Math.abs(dy);if(m>700){const k=700/m;dx*=k;dy*=k;}
  const s=.0022*G.sens*(P.aim?aimK()*(G.sensAim||1):1);
  P.yaw-=dx*s;P.pitch=clamp(P.pitch-dy*s*(G.invY?-1:1),-.75,1.05);
}
window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(G.mode!=='mobile')mouse[0]=mouse[2]=false;lookDX=lookDY=0;});
window.addEventListener('mousedown',e=>{
  if(G.wheel){e.preventDefault();return;}
  if(G.state!=='play'||G.mode==='mobile')return;if(!document.pointerLockElement){G.noLock=false;lockOnce();}   /* cursore visibile mentre si gioca: lo sparo lo nasconde e ripristina il blocco del mouse */
  if(e.button===0){mouse[0]=true;fireClick=true;}if(e.button===2)mouse[2]=true;e.preventDefault();
});
window.addEventListener('mouseup',e=>{if(e.button===0)mouse[0]=false;if(e.button===2)mouse[2]=false;});
window.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('wheel',e=>{
  if(G.state!=='play')return;const d=e.deltaY>0?1:-1;let i=P.wi;
  for(let k=0;k<4;k++){i=(i+d+4)%4;if(weaponOK(i)){selectWeapon(i);break;}}
},{passive:true});
function cycleGren(){
  for(let k=1;k<=4;k++){const i=(P.gsel+k)%4;if(has(GTYPES[i].sk)){P.gsel=i;toast('Granata: '+GTYPES[i].name,'ok');return;}}
  P.gsel=(P.gsel+1)%4;toast('Nessuna granata sbloccata: usa un banco da lavoro','warn');
}
function doSpace(){
  if(P.vault||P.dodge>0)return;
  const sY=sin(P.yaw),cY=cos(P.yaw),fw=clamp((keys.KeyW?1:0)-(keys.KeyS?1:0)+joy.y,-1,1),sd=clamp((keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x,-1,1);
  let mx=fw*sY+sd*-cY,mz=fw*cY+sd*sY;const l=hyp(mx,mz);
  if(l<.05){if(!tryVault(sY,cY))doDodge(-sY,-cY);}
  else{mx/=l;mz/=l;if(!tryVault(mx,mz))doDodge(mx,mz);}
}
/* ---- layout dei comandi: tastiera riassegnabile + pulsanti touch spostabili ---- */
let LAYCAP=null;
const ACT=[['fw','Avanti','KeyW'],['bk','Indietro','KeyS'],['lf','Sinistra','KeyA'],['rt','Destra','KeyD'],['sp','Corri','ShiftLeft'],['jd','Salta / Schiva','Space'],['cr','Accovacciati','KeyC'],['pr','Sdraiati','KeyZ'],['rl','Ricarica','KeyR'],['gr','Lancia granata','KeyG'],['gs','Cambia granata','KeyQ'],['hl','Benda','KeyH'],['us','Usa / Interagisci','KeyE'],['wh','Ruota armi','Tab'],['w1','Pistola','Digit1'],['w2','Fucile d\'assalto','Digit2'],['w3','Fucile a pompa','Digit3'],['w4','Fucile di precisione','Digit4'],['mu','Audio on/off','KeyM']];
const KMAP={},DEFC={};ACT.forEach(a=>{KMAP[a[0]]=a[2];DEFC[a[2]]=a[0];});
function canon(code){for(const a of ACT)if(KMAP[a[0]]===code)return a[2];return DEFC[code]?'__off':code;}
function keyLabel(c){if(!c)return'—';if(/^Key[A-Z]$/.test(c))return c.slice(3);if(/^Digit\d$/.test(c))return c.slice(5);const M={Space:'Spazio',ShiftLeft:'Shift Sx',ShiftRight:'Shift Dx',ControlLeft:'Ctrl Sx',ControlRight:'Ctrl Dx',AltLeft:'Alt Sx',AltRight:'Alt Dx',Tab:'Tab',Enter:'Invio',Backquote:'\\',CapsLock:'Bloc Maiusc'};return M[c]||c.replace('Numpad','Num ').replace('Arrow','Freccia ');}
const kl=id=>keyLabel(KMAP[id]);
const BTNS=[['tbFire','FUOCO',91,80,88],['tbAim','MIRA',77,82,62],['tbDodge','SALTA<br>SCHIVA',91,57,62],['tbReload','RICARICA',79,60,54],['tbUse','USA',67,64,64],['tbWeap','ARMA',64,40,50],['tbGren','GRANATA',5,50,50],['tbGsel','CAMBIA<br>GRAN.',5,63,50],['tbHeal','BENDA',5,76,50],['tbStance','POSA',5,89,50],['tbPause','II',50,7,40]];
let LPOS={},TSZ=84;
function setTsz(v){TSZ=v;document.body.style.setProperty('--ts',v/100);try{$('tsz').value=v;$('tszO').textContent=v+'%';}catch(_){}}
function saveLay(){try{localStorage.setItem('ror-lay',JSON.stringify({keys:KMAP,pos:LPOS,size:TSZ}));}catch(_){}}
function applyLay(){
  const has=true;document.body.classList.add('customlay');
  BTNS.forEach(b=>{const el=$(b[0]);if(!el)return;const q=LPOS[b[0]];
    if(has){const d=q||[b[2],b[3]];el.style.left=d[0]+'%';el.style.top=d[1]+'%';}else{el.style.left=el.style.top='';}});
}
function refreshHints(){
  const d=['fw','bk','lf','rt'].map(kl).join('');
  CTL_DESK='<span><kbd>'+(['fw','lf','bk','rt'].map(kl).join(' '))+'</kbd> muovi</span><span><kbd>'+kl('sp')+'</kbd> corri</span><span><kbd>Sx</kbd> spara</span><span><kbd>Dx</kbd> mira</span><span><kbd>'+kl('rl')+'</kbd> ricarica</span><span><kbd>'+kl('cr')+'</kbd> accovacciati</span><span><kbd>'+kl('jd')+'</kbd> schiva</span><span><kbd>'+kl('us')+'</kbd> usa</span><span><kbd>'+kl('gr')+'</kbd> granata</span><span><kbd>'+kl('hl')+'</kbd> benda</span>';
  if(G.mode!=='mobile')$('ctl').innerHTML=CTL_DESK;
  const wh=document.querySelector('.wh-hint');if(wh)wh.innerHTML='Muovi il mouse per scegliere · rilascia <kbd>'+kl('wh')+'</kbd> per confermare';
}
function renderKeys(){
  const L=$('keyList');L.innerHTML='';
  ACT.forEach(a=>{const r=document.createElement('div');r.className='kr';const s=document.createElement('span');s.textContent=a[1];
    const b=document.createElement('button');b.type='button';b.className='kb';b.textContent=keyLabel(KMAP[a[0]]);
    b.addEventListener('click',()=>{renderKeys();const nb=$('keyList').children[ACT.indexOf(a)].lastChild;nb.classList.add('w');nb.textContent='Premi un tasto…';LAYCAP=a[0];});
    r.appendChild(s);r.appendChild(b);L.appendChild(r);});
}
window.addEventListener('keydown',e=>{
  if(!LAYCAP)return;e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='Escape'){LAYCAP=null;renderKeys();return;}
  if(['MetaLeft','MetaRight','ContextMenu'].indexOf(e.code)>=0)return;
  const act=LAYCAP,old=KMAP[act];LAYCAP=null;
  for(const k in KMAP)if(k!==act&&KMAP[k]===e.code)KMAP[k]=old;
  KMAP[act]=e.code;saveLay();renderKeys();refreshHints();
},true);
function renderPhone(){
  const ph=$('phone');ph.innerHTML='<div class="joy"></div>';const W=ph.clientWidth||480,k=W/820;
  BTNS.forEach(b=>{const q=LPOS[b[0]]||[b[2],b[3]];const el=document.createElement('div');el.className='pb';el.innerHTML=b[1];
    const s=Math.round(b[4]*k*1.15*TSZ/100*1.2);el.style.width=el.style.height=s+'px';el.style.fontSize=Math.max(7,Math.round(11*k*1.2))+'px';el.style.left=q[0]+'%';el.style.top=q[1]+'%';
    el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('d');el._d=1;});
    el.addEventListener('pointermove',e=>{if(!el._d)return;const r=ph.getBoundingClientRect();const x=clamp((e.clientX-r.left)/r.width*100,4,96),y=clamp((e.clientY-r.top)/r.height*100,6,94);
      el.style.left=x+'%';el.style.top=y+'%';LPOS[b[0]]=[+x.toFixed(1),+y.toFixed(1)];});
    const up=()=>{if(!el._d)return;el._d=0;el.classList.remove('d');BTNS.forEach(bb=>{if(!LPOS[bb[0]])LPOS[bb[0]]=[bb[2],bb[3]];});saveLay();applyLay();};
    el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
    ph.appendChild(el);});
}
function layTab(m){$('layK').classList.toggle('on',m==='k');$('layM').classList.toggle('on',m==='m');$('layKeys').hidden=m!=='k';$('layMob').hidden=m!=='m';if(m==='m')renderPhone();else renderKeys();LAYCAP=null;}
function openLay(){$('settings').classList.remove('on');$('layout').classList.add('on');layTab(G.mode==='mobile'?'m':'k');}
(function(){let st=null;try{st=JSON.parse(localStorage.getItem('ror-lay')||'null');}catch(_){}
  if(st){if(st.keys)for(const a of ACT)if(typeof st.keys[a[0]]==='string')KMAP[a[0]]=st.keys[a[0]];
    // sicurezza: se due comandi condividono lo stesso tasto torna ai predefiniti
    const u=new Set(Object.values(KMAP));if(u.size!==ACT.length)ACT.forEach(a=>KMAP[a[0]]=a[2]);
    if(st.pos&&typeof st.pos==='object')LPOS=st.pos;if(st.size)TSZ=clamp(+st.size,45,110);}
  setTsz(TSZ);applyLay();$('tsz').addEventListener('input',e=>{setTsz(+e.target.value);saveLay();renderPhone();});
  $('btnLay').addEventListener('click',openLay);$('btnLay2').addEventListener('click',openLay);
  $('layClose').addEventListener('click',()=>{LAYCAP=null;$('layout').classList.remove('on');});
  $('layout').addEventListener('click',e=>{if(e.target===$('layout')){LAYCAP=null;$('layout').classList.remove('on');}});
  $('layK').addEventListener('click',()=>layTab('k'));$('layM').addEventListener('click',()=>layTab('m'));
  $('layReset').addEventListener('click',()=>{if(!$('layKeys').hidden){ACT.forEach(a=>KMAP[a[0]]=a[2]);renderKeys();}else{LPOS={};setTsz(72);renderPhone();}saveLay();applyLay();refreshHints();});
  window.addEventListener('keydown',e=>{if(e.code==='Escape'&&!LAYCAP&&$('layout').classList.contains('on'))$('layout').classList.remove('on');});
})();
window.addEventListener('keydown',e=>{
  if(LAYCAP)return;
  if(G.state==='pause'&&($('settings').classList.contains('on')||$('layout').classList.contains('on')))return;
  const c=canon(e.code);
  if(G.state==='cut'){if(c==='Space'||c==='Enter'||c==='Escape')endCut();e.preventDefault();return;}
  if(G.state==='bench'){if(c==='Escape'||c==='KeyE')closeBench();if(c!=='F5'&&c!=='F12')e.preventDefault();return;}
  if(G.state==='keypad'){
    const dm=/^(?:Digit|Numpad)(\d)$/.exec(e.code);
    if(dm)kpPress(dm[1]);else if(e.code==='Backspace')kpBack();else if(e.code==='Enter'||e.code==='NumpadEnter')kpSubmit();else if(e.code==='Escape')closeKeypad();
    if(e.code!=='F5'&&e.code!=='F12')e.preventDefault();return;}
  if(G.state==='pause'&&c==='Escape'&&G.noLock){G.state='play';$('pause').classList.remove('on');return;}
  if(G.state!=='play')return;
  if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.code)>=0)e.preventDefault();
  if(c==='Escape'&&G.noLock){G.state='pause';$('pause').classList.add('on');for(const k in keys)keys[k]=false;return;}
  keys[c]=true;if(e.repeat)return;
  switch(c){
    case 'Digit1':selectWeapon(0);break;case 'Digit2':selectWeapon(1);break;case 'Digit3':selectWeapon(2);break;case 'Digit4':selectWeapon(3);break;
    case 'KeyR':startReload();break;case 'KeyG':throwNade();break;case 'KeyQ':cycleGren();break;case 'KeyH':useMed();break;
    case 'KeyC':if(!P.vault&&P.dodge<=0)doCrouch();break;
    case 'KeyZ':if(!P.vault&&P.dodge<=0)P.stance=P.stance===2?0:2;break;
    case 'Tab':openWheel();break;
    case 'KeyE':interactPress=true;break;
    case 'KeyM':muted=!muted;if(master)master.gain.value=muted?0:.55;toast(muted?'Audio disattivato':'Audio attivo','ok');break;
    case 'Space':doSpace();break;
  }
});
window.addEventListener('keyup',e=>{const c=canon(e.code);keys[c]=false;if(c==='Tab'&&G.wheel)closeWheel(true);
  if(c==='KeyC')P.cHold=0;});
function doCrouch(){
  P.cHold=1;P.cHoldT=0;
  const sp=hyp(P.vxs,P.vzs);
  if(P.slide>0)return;
  P.stance=P.stance===1?0:1;sfx('step',.35);
}

/* ============ menu e schermate ============ */
function newGame(){
  resetPlayerFull();G.stats={kills:0,head:0};G.snap=null;G.over=false;G.proCP=0;
  $('title').classList.remove('on');$('win').classList.remove('on');$('dead').classList.remove('on');$('pause').classList.remove('on');
  startAct(0);
}
function toTitle(){
  if(typeof OH!=='undefined'&&OH)omHomeCleanup();bkClean();dlgStop();$('hud').classList.remove('on');document.body.classList.remove('playing');for(const id of['win','dead','pause','bench','trans'])$(id).classList.remove('on');
  $('title').classList.add('on');G.state='title';setMusic('amb');refreshAudioEnv();showBossBar(false);showDiff(false);
}
function beginGame(d){G.diff=d;audioInit();if(G.mode==='mobile'){G.noLock=true;try{const de=document.documentElement;if(de.requestFullscreen)de.requestFullscreen().then(()=>{try{screen.orientation.lock('landscape').catch(()=>{});}catch(_){}}).catch(()=>{});}catch(_){}}else lockOnce();wakeOn();playStory();}
const STORY=[
 {t:'Il mondo è schiavizzato dal generale <em>Malakor</em>.'},
 {t:'Possiede i <em>Comandi di Reset</em>: una specie di poteri che gli permettono di «resettare» la memoria delle persone.'},
 {t:'Oregon è stata devastata. Nessuno ricorda più chi era, né perché dovrebbe ribellarsi.'},
 {t:'Nessuno, tranne uno.'},
 {t:'<em>Zero</em>, ex militare della società rivoluzionaria, è uno dei pochi ad aver mantenuto i propri ricordi.'},
 {t:'Per sconfiggere Malakor dovrà diventare più forte e unire le forze con chi si oppone al regime.'},
 {t:'Per restituire la memoria al mondo intero.'},
 {t:'The Rise of Rebellion',big:true,hold:3.2}
];
let stTimer=0,stIdx=-1,stGen=0;
function playStory(){
  G.state='story';$('title').classList.remove('on');$('story').classList.add('on');
  const gen=++stGen;stIdx=-1;let acc=0;
  const el=$('storyTxt'),bar=$('storyBar');
  const total=STORY.reduce((a,l)=>a+(l.hold||(2.2+l.t.replace(/<[^>]+>/g,'').length*.045))+1.6,0);
  function show(i){
    if(gen!==stGen)return;
    if(i>=STORY.length){endStory();return;}
    const l=STORY[i],len=l.hold||(2.2+l.t.replace(/<[^>]+>/g,'').length*.045);
    stIdx=i;el.className=l.big?'big':'';el.innerHTML=l.t;void el.offsetWidth;el.classList.add('on');
    stTimer=setTimeout(()=>{if(gen!==stGen)return;el.classList.remove('on');stTimer=setTimeout(()=>{acc+=len+1.6;show(i+1);},1500);},len*1000);
  }
  const t0=performance.now();(function tick(){if(gen!==stGen)return;bar.style.width=Math.min(100,(performance.now()-t0)/10/total)+'%';requestAnimationFrame(tick);})();
  el.className='';el.innerHTML='';stTimer=setTimeout(()=>show(0),900);
}
function endStory(){stGen++;clearTimeout(stTimer);$('story').classList.remove('on');$('storyTxt').className='';newGame();}
$('story').addEventListener('click',e=>{if(G.state==='story')endStory();});
addEventListener('keydown',e=>{if(G.state==='story'&&(e.code==='Space'||e.code==='Enter'||e.code==='Escape')){e.preventDefault();endStory();}});
function showDiff(on){$('menuMain').hidden=on;$('menuDiff').hidden=!on;const f=on?$('menuDiff').querySelector('.mi'):$('btnStart');if(f)f.focus({preventScroll:true});}
$('btnStart').addEventListener('click',()=>{audioInit();showDiff(true);});
$('btnDiffBack').addEventListener('click',()=>showDiff(false));
for(const b of $('menuDiff').querySelectorAll('[data-d]'))b.addEventListener('click',()=>beginGame(b.dataset.d));
addEventListener('keydown',e=>{if(G.state!=='title'||$('menuDiff').hidden)return;const L=[...$('menuDiff').querySelectorAll('.mi')],i=L.indexOf(document.activeElement);
  if(e.code==='ArrowDown'||e.code==='ArrowUp'){e.preventDefault();L[(i+(e.code==='ArrowDown'?1:-1)+L.length)%L.length].focus();}
  else if(e.code==='Escape')showDiff(false);});
(function ash(){const cv=$('ash'),x=cv.getContext('2d');let W=0,H=0;const P_=[];
  function rs(){W=cv.width=cv.clientWidth;H=cv.height=cv.clientHeight;}rs();addEventListener('resize',rs);
  for(let i=0;i<70;i++)P_.push({x:Math.random(),y:Math.random(),r:Math.random()*1.6+.4,vx:-(Math.random()*.02+.005),vy:Math.random()*.015+.004,a:Math.random()*.5+.15,o:Math.random()*6});
  let t=0;function f(){requestAnimationFrame(f);if(G.state!=='title')return;t+=.016;x.clearRect(0,0,W,H);
    for(const p of P_){p.x+=p.vx*.016+Math.sin(t+p.o)*.0004;p.y+=p.vy*.016;if(p.y>1.02){p.y=-.02;p.x=Math.random();}if(p.x<-.02)p.x=1.02;
      x.fillStyle='rgba(215,205,190,'+(p.a*(.6+.4*Math.sin(t*1.3+p.o)))+')';x.beginPath();x.arc(p.x*W,p.y*H,p.r,0,6.283);x.fill();}}f();})();
$('btnResume').addEventListener('click',()=>{if(G.state==='pause'){G.state='play';$('pause').classList.remove('on');ensureLockQuiet();}});
function ensureLockQuiet(){if(G.noLock)return;try{const r=$('c').requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
$('pause').addEventListener('click',e=>{if(e.target===$('pause')&&G.state==='pause'){G.state='play';$('pause').classList.remove('on');ensureLockQuiet();}});
$('btnRetry').addEventListener('click',()=>{$('dead').classList.remove('on');ensureLockQuiet();startAct(G.act,true);});
$('btnMenu1').addEventListener('click',toTitle);$('btnMenu2').addEventListener('click',toTitle);
$('btnBenchClose').addEventListener('click',closeBench);
for(const b of document.querySelectorAll('#benchTabs button'))b.addEventListener('click',()=>setBenchTab(b.dataset.t));


/* ============ impostazioni e comandi touch ============ */
let CTL_DESK=$('ctl').innerHTML;
const CTL_MOB='<div>Stick sinistro: muoviti (al massimo corri)</div><div>Trascina a destra: guarda intorno</div><div><b>FUOCO</b> spara · <b>MIRA</b> zoom (tocca per attivarlo, tocca ancora per toglierlo)</div><div><b>SALTA/SCHIVA</b>: scavalca un muro basso o schiva</div><div><b>POSA</b>: in piedi, accovacciato, prono</div><div><b>USA</b>: raccogli, banco da lavoro, terminali (tieni premuto)</div><div><b>ARMA</b> cambia arma · <b>RICARICA</b></div><div><b>GRANATA</b> lancia · <b>CAMBIA GRAN.</b> · <b>BENDA</b> cura</div>';
function saveSet(){if(G._init)return;try{localStorage.setItem('ror-set',JSON.stringify({hap:G.hap!==false,mode:G.mode,sens:G.sens,sa:G.sensAim,iy:!!G.invY,raw:G.raw!==false,cap:G.cap,muted,vm:VMODE,gq:GFXQ,fps:!!G.fps,dyn:G.dyn!==false,fp:!!G.fp}));}catch(_){}}
function setMode(m){
  G.mode=m;G.noLock=(m==='mobile');document.body.classList.toggle('mobile',m==='mobile');
  $('hapField').style.display=m==='mobile'?'':'none';$('modeD').classList.toggle('on',m!=='mobile');$('modeM').classList.toggle('on',m==='mobile');
  $('modeInfo').textContent=m==='mobile'?'Controlli touch: stick a sinistra per muoverti, trascina a destra per guardare, pulsanti per sparare, mirare e usare gli oggetti. Meglio con il telefono in orizzontale.':'Mouse e tastiera: WASD per muoverti, mouse per guardare e sparare. Il mouse viene catturato dal gioco: premi Esc per uscire.';
  $('ctl').innerHTML=m==='mobile'?CTL_MOB:CTL_DESK;
  const coarse=window.matchMedia&&window.matchMedia('(pointer:coarse)').matches;
  $('touchNote').textContent='Hai uno schermo touch? Apri le impostazioni in alto a destra e scegli Mobile.';
  $('touchNote').style.display=(coarse&&m!=='mobile')?'block':'none';
  saveSet();
}
function setMuted(v){muted=v;if(master)master.gain.value=v?0:.55;$('audOn').classList.toggle('on',!v);$('audOff').classList.toggle('on',v);saveSet();}
function setVox(m){VMODE='radio';}
function setGfx(q,ns){gfxApply(q);for(const[k,id]of[['min','gqX'],['low','gqL'],['med','gqM'],['high','gqH']])$(id).classList.toggle('on',GFXQ===k);if(!ns)saveSet();}
function setFps(v,ns){G.fps=!!v;$('fpsOn').classList.toggle('on',G.fps);$('fpsOff').classList.toggle('on',!G.fps);$('fps').classList.toggle('on',G.fps);if(!G.fps)$('fps').textContent='';if(!ns)saveSet();}
function setDyn(v,ns){G.dyn=!!v;$('dynOn').classList.toggle('on',G.dyn);$('dynOff').classList.toggle('on',!G.dyn);if(!G.dyn&&typeof perfReset==='function')perfReset();if(!ns)saveSet();}
function setFp(v,ns){G.fp=!!v;$('fpT').classList.toggle('on',!G.fp);$('fpF').classList.toggle('on',G.fp);if(!ns)saveSet();}
function setSens(v){v=clamp(+v||1,.1,4);G.sens=v;$('sens').value=v;$('sensO').textContent=v.toFixed(2)+'×';saveSet();}
function setSensAim(v){v=clamp(+v||1,.3,1.5);G.sensAim=v;$('sensAim').value=v;$('sensAimO').textContent=Math.round(v*100)+'%';saveSet();}
function setInvY(v,ns){G.invY=!!v;$('invOn').classList.toggle('on',G.invY);$('invOff').classList.toggle('on',!G.invY);if(!ns)saveSet();}
function setRaw(v,ns){G.raw=!!v;$('rawOn').classList.toggle('on',G.raw);$('rawOff').classList.toggle('on',!G.raw);if(!ns)saveSet();}
/* limite FPS: con un limite il gioco salta i frame in eccesso (meno calore e consumi su PC vecchi e portatili) */
function setCap(v,ns){G.cap=+v||0;G.capMs=G.cap?1000/G.cap:0;for(const[k,id]of[[30,'cap30'],[60,'cap60'],[0,'capMax']])$(id).classList.toggle('on',G.cap===k);if(!ns)saveSet();}
(function initSettings(){
  G._init=true;
  let st=null;try{st=JSON.parse(localStorage.getItem('ror-set')||'null');}catch(_){}
  const coarse=window.matchMedia&&window.matchMedia('(pointer:coarse)').matches;
  setSens(st&&st.sens?+st.sens:1);setSensAim(st&&st.sa?+st.sa:1);setInvY(!!(st&&st.iy),true);setRaw(st&&st.raw!=null?!!st.raw:true,true);setCap(st&&st.cap!=null?st.cap:60,true);
  setMode(st&&st.mode?st.mode:(coarse?'mobile':'desktop'));setHap(st&&st.hap!=null?!!st.hap:true,true);
  setMuted(!!(st&&st.muted));refreshHints();
  setVox(st&&st.vm?st.vm:'radio');
  setGfx(st&&st.gq&&GQ[st.gq]?st.gq:(coarse?(HW.tier==='min'?'min':'low'):HW.tier),true);
  setFps(!!(st&&st.fps),true);setDyn(st&&st.dyn!=null?!!st.dyn:true,true);setFp(!!(st&&st.fp),true);
  G._init=false;
})();
$('btnSet').addEventListener('click',()=>$('settings').classList.add('on'));
$('btnPauseSet').addEventListener('click',()=>$('settings').classList.add('on'));
$('fpT').addEventListener('click',()=>setFp(false));$('fpF').addEventListener('click',()=>setFp(true));
$('fpsOn').addEventListener('click',()=>setFps(true));$('fpsOff').addEventListener('click',()=>setFps(false));
$('dynOn').addEventListener('click',()=>setDyn(true));$('dynOff').addEventListener('click',()=>setDyn(false));
$('btnSetClose').addEventListener('click',()=>$('settings').classList.remove('on'));
$('settings').addEventListener('click',e=>{if(e.target===$('settings'))$('settings').classList.remove('on');});
$('modeD').addEventListener('click',()=>setMode('desktop'));
$('modeM').addEventListener('click',()=>setMode('mobile'));
(function(){const gr=$('kpGrid');['1','2','3','4','5','6','7','8','9','C','0','OK'].forEach(k=>{const b=document.createElement('button');b.type='button';b.textContent=k;b.className='kk'+(k==='OK'?' ok':'');
  b.addEventListener('click',()=>{if(G.state!=='keypad')return;if(k==='C')kpBack();else if(k==='OK')kpSubmit();else kpPress(k);});gr.appendChild(b);});
  $('kpClose').addEventListener('click',closeKeypad);})();
$('gqX').addEventListener('click',()=>setGfx('min'));$('gqL').addEventListener('click',()=>setGfx('low'));$('gqM').addEventListener('click',()=>setGfx('med'));$('gqH').addEventListener('click',()=>setGfx('high'));
$('audOn').addEventListener('click',()=>setMuted(false));
$('audOff').addEventListener('click',()=>setMuted(true));
$('sens').addEventListener('input',e=>setSens(+e.target.value));
$('sensAim').addEventListener('input',e=>setSensAim(+e.target.value));
$('invOn').addEventListener('click',()=>setInvY(true));$('invOff').addEventListener('click',()=>setInvY(false));
$('rawOn').addEventListener('click',()=>setRaw(true));$('rawOff').addEventListener('click',()=>setRaw(false));
$('cap30').addEventListener('click',()=>setCap(30));$('cap60').addEventListener('click',()=>setCap(60));$('capMax').addEventListener('click',()=>setCap(0));
$('btnFs').addEventListener('click',()=>{try{const de=document.documentElement;if(document.fullscreenElement){document.exitFullscreen();}else if(de.requestFullscreen){de.requestFullscreen().catch(()=>toast('Schermo intero non disponibile qui','warn'));}else toast('Schermo intero non disponibile qui','warn');}catch(_){}});
window.addEventListener('keydown',e=>{if(e.code==='Escape'&&$('settings').classList.contains('on')){$('settings').classList.remove('on');}});
function bindHold(id,down,up){
  const el=$(id);
  const d=e=>{e.preventDefault();el.classList.add('p');buzz(id==='tbFire'?9:6);if(down)down();};
  const u=()=>{if(!el.classList.contains('p'))return;el.classList.remove('p');if(up)up();};
  el.addEventListener('pointerdown',d);el.addEventListener('pointerup',u);el.addEventListener('pointercancel',u);el.addEventListener('pointerleave',u);
}
const tplay=f=>()=>{if(G.state==='play')f();};
bindHold('tbFire',tplay(()=>{mouse[0]=true;fireClick=true;}),()=>{mouse[0]=false;});
$('tbAim').addEventListener('pointerdown',e=>{e.preventDefault();if(G.state==='play')mouse[2]=!mouse[2];});
bindHold('tbDodge',tplay(doSpace));
bindHold('tbReload',tplay(startReload));
bindHold('tbUse',tplay(()=>{interactPress=true;keys.KeyE=true;}),()=>{keys.KeyE=false;});
bindHold('tbWeap',tplay(()=>{let i=P.wi;for(let k=0;k<4;k++){i=(i+1)%4;if(weaponOK(i)){selectWeapon(i);break;}}}));
bindHold('tbGren',tplay(throwNade));
bindHold('tbGsel',tplay(cycleGren));
bindHold('tbHeal',tplay(useMed));
bindHold('tbStance',tplay(()=>{if(!P.vault&&P.dodge<=0&&!(P.slide>0)){P.stance=(P.stance+1)%3;}}));
$('tokInfoBtn').addEventListener('click',()=>{const ti=$('tokInfo');const sh=ti.classList.toggle('shut');$('tokInfoBtn').setAttribute('aria-expanded',String(!sh));$('tokInfoBtn').lastChild.textContent=sh?'Mostra':'Nascondi';try{localStorage.setItem('ror-tokinfo','1');}catch(_){}});
/* vibrazione (solo touch) */
function buzz(ms){if(G.mode==='mobile'&&G.hap!==false&&navigator.vibrate){try{navigator.vibrate(ms);}catch(_){}}}
window.buzz=buzz;
function setHap(v,ns){G.hap=!!v;$('hapOn').classList.toggle('on',G.hap);$('hapOff').classList.toggle('on',!G.hap);if(!ns)saveSet();if(G.hap)buzz(18);}
$('hapOn').addEventListener('click',()=>setHap(true));$('hapOff').addEventListener('click',()=>setHap(false));
/* trascinando il dito dal tasto FUOCO si guarda attorno (mentre si spara) */
(function(){const el=$('tbFire');let id=null,lx=0,ly=0;
  el.addEventListener('pointerdown',e=>{id=e.pointerId;lx=e.clientX;ly=e.clientY;try{el.setPointerCapture(id);}catch(_){}});
  el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;if(G.state!=='play')return;
    const s=.0055*G.sens*(P.aim?aimK()*(G.sensAim||1):1);P.yaw-=dx*s;P.pitch=clamp(P.pitch-dy*s*(G.invY?-1:1),-.75,1.05);});
  const up=e=>{if(e.pointerId===id)id=null;};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  document.addEventListener('contextmenu',e=>{if(G.mode==='mobile')e.preventDefault();});
})();
/* schermo sempre acceso mentre si gioca da mobile */
let _wl=null;
async function wakeOn(){try{if(G.mode==='mobile'&&navigator.wakeLock&&!_wl){_wl=await navigator.wakeLock.request('screen');_wl.addEventListener('release',()=>{_wl=null;});}}catch(_){_wl=null;}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&G.state==='play')wakeOn();});
window.wakeOn=wakeOn;
bindHold('tbPause',tplay(()=>{G.state='pause';$('pause').classList.add('on');for(const k in keys)keys[k]=false;mouse[0]=mouse[2]=false;joy.x=joy.y=0;}));
(function(){
  const jz=$('joyZone'),jb=$('joyBase'),jk=$('joyKnob');let jid=null,jcx=0,jcy=0;
  jz.addEventListener('pointerdown',e=>{if(jid!==null)return;e.preventDefault();jid=e.pointerId;try{jz.setPointerCapture(jid);}catch(_){}jcx=e.clientX;jcy=e.clientY;jb.style.display='block';jb.style.left=jcx+'px';jb.style.top=jcy+'px';jk.style.transform='translate(0,0)';});
  jz.addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;const dx=e.clientX-jcx,dy=e.clientY-jcy,r=54,l=Math.hypot(dx,dy)||1,k=Math.min(1,l/r);joy.x=dx/l*k;joy.y=-dy/l*k;keys.ShiftLeft=k>.95;jk.style.transform='translate('+(dx/l*k*r)+'px,'+(dy/l*k*r)+'px)';});
  const ju=e=>{if(e.pointerId!==jid)return;jid=null;joy.x=joy.y=0;keys.ShiftLeft=false;jb.style.display='none';};
  jz.addEventListener('pointerup',ju);jz.addEventListener('pointercancel',ju);
  const lz=$('lookZone');let lid=null,lx=0,ly=0;
  lz.addEventListener('pointerdown',e=>{if(lid!==null)return;e.preventDefault();lid=e.pointerId;try{lz.setPointerCapture(lid);}catch(_){}lx=e.clientX;ly=e.clientY;});
  lz.addEventListener('pointermove',e=>{if(e.pointerId!==lid)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;if(G.state!=='play')return;
    const s=.0055*G.sens*(P.aim?aimK()*(G.sensAim||1):1);P.yaw-=dx*s;P.pitch=clamp(P.pitch-dy*s*(G.invY?-1:1),-.75,1.05);});
  const lu=e=>{if(e.pointerId!==lid)return;lid=null;};
  lz.addEventListener('pointerup',lu);lz.addEventListener('pointercancel',lu);
})();

