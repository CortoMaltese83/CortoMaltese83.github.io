'use strict';
/* ====== story.js — Progressione degli atti, dialoghi, voci, cutscene, finale ====== */
/* ============ progressione atti ============ */
function snapshot(){return{sk:[...P.sk],tokens:P.tokens,med:P.med,gren:Object.assign({},P.gren),hpMax:P.hpMax,w:P.w.map(x=>Object.assign({},x,{m:Object.assign({},x.m)})),gsel:P.gsel,wi:P.wi};}
/* gli acquisti fatti al banco restano anche se muori e riprovi il livello: aggiorno lo snapshot di inizio livello (token spesi compresi) */
function keepPurchase(cost){const s=G.snap;if(!s)return;
  s.sk=[...P.sk];s.hpMax=P.hpMax;s.tokens=Math.max(0,s.tokens-(cost|0));
  P.w.forEach((w,i)=>{const o=s.w[i];if(!o)return;if(w.own&&!o.own)s.w[i]=Object.assign({},w,{m:Object.assign({},w.m||{})});else o.m=Object.assign({},w.m||{});});
  for(const g of GTYPES)if(P.sk.has(g.sk)&&!(s.gren[g.id]>0)&&P.gren[g.id]>0)s.gren[g.id]=1;}
function restore(s){P.sk=new Set(s.sk);P.tokens=s.tokens;P.med=s.med;P.gren=Object.assign({},s.gren);P.hpMax=s.hpMax;P.w=s.w.map(x=>Object.assign({},x,{m:Object.assign({mg:0,sg:0,lz:0,br:0,gr:0},x.m)}));P.gsel=s.gsel;P.wi=s.wi;}
/* ============ dialoghi di inizio atto (comunicazioni radio, non bloccano il gioco) ============ */
const DLG={
 1:[['Voce radio','#33d4e4','Zero, mi senti? Qui la Società Rivoluzionaria. Sei vivo.'],
    ['Zero','#e8e2d0','Forte e chiaro. L\'Oregon è ridotto a un cimitero di ricordi.'],
    ['Voce radio','#33d4e4','Malakor ha cancellato la memoria di mezza città. Tu sei uno dei pochi che ancora ricordano tutto.'],
    ['Zero','#e8e2d0','Allora non possiamo sprecarlo. Recupero armi e attrezzatura, poi si comincia.'],
    ['Voce radio','#33d4e4','Cerca i banchi da lavoro e sblocca almeno tre granate: ti serviranno.']],
 'esc':[['Byte','#33d4e4','Malakor è a terra, ma il generatore del Reset è fuori controllo: il palazzo sta crollando!'],
    ['Rook','#e08a3a','L\'ascensore di servizio è dall\'altra parte del piano. Corri, ragazzo!'],
    ['Zero','#e8e2d0','Muoviamoci, adesso!']],
 4:[['Byte','#33d4e4','Siamo fuori! L\'aereo di evacuazione è atterrato in fondo alla strada: è lo stesso che ti ha portato qui!'],
    ['Rook','#e08a3a','Il palazzo sta crollando e i suoi soldati ci inseguono. Non fermarti!'],
    ['Zero','#e8e2d0','Fino all\'aereo. Andiamo a casa.']],
 '2.1':[['Zero','#e8e2d0','Sono dentro, ma Byte e Rook non rispondono più alla radio... Dove vi hanno portati?'],
    ['Byte','#33d4e4','Zero... siamo nelle celle dell\'atrio. Ci hanno presi mentre coprivamo la tua entrata.'],
    ['Rook','#e08a3a','Un soldato ha la chiave della cella. Trovalo, ragazzo, e non farti ammazzare prima di aver aperto questa gabbia.'],
    ['Zero','#e8e2d0','Resistete. Non vi lascio qui: vi tiro fuori e poi saliamo insieme.']],
 '2.1k':[['Zero','#e8e2d0','Ho la chiave! Byte, Rook, arrivo alla cella.'],
    ['Byte','#33d4e4','Siamo qui in fondo, a destra dell\'ingresso. Sbrigati prima che arrivino altri soldati.']],
 '2.1f':[['Byte','#33d4e4','Finalmente aria! Grazie, Zero. Ancora un po\' e mi avrebbero cancellato come un ricordo.'],
    ['Rook','#e08a3a','Mi hanno tolto l\'arma ma non l\'orgoglio. Ora tocca a loro pagare.'],
    ['Zero','#e8e2d0','Insieme, come sempre. Ci sono ancora due piani prima di Malakor.'],
    ['Byte','#33d4e4','Completa le missioni di questo piano: poi si aprirà la porta delle scale.']],
 '2.2':[['Byte','#33d4e4','Questa è la sala server: da qui Malakor controlla i terminali di Reset.'],
    ['Rook','#e08a3a','Tra i rack si sta stretti. Occhi aperti, ragazzo.']],
 '2.3':[['Byte','#33d4e4','I laboratori del Reset. È qui che cancellano i ricordi, Zero.'],
    ['Zero','#e8e2d0','Di tutto questo non resterà niente in piedi. Avanti.']],
 '2.4':[['Malakor','#e0452b','Sei arrivato fin quassù, Zero. Eppure non ricordi nemmeno chi te lo ha permesso.'],
    ['Zero','#e8e2d0','Ricordo abbastanza per fermarti.'],
    ['Byte','#33d4e4','Sabota i tre terminali per abbattere il suo scudo, poi finiscilo!']],
 3:[['Malakor','#e0452b','Zero... So che sei qui. Ogni ricordo che hai è un mio regalo, e posso riprendermelo quando voglio.'],
    ['Zero','#e8e2d0','Stavolta no, Malakor. Oggi restituiamo la memoria al mondo.'],
    ['Rook','#e08a3a','Resta concentrato: io e Byte siamo con te fino alla fine.'],
    ['Byte','#33d4e4','Sabota i terminali di Reset, poi vai a prenderlo. Ora o mai più.']]
};
let dlgTok=0,VMODE='radio',radioTm=0,radioBus=null;
/* voci: sintesi vocale del browser (italiano) con tono diverso per personaggio; se non disponibile, mormorio sintetico */
const VOX={'Voce radio':{p:1,r:1,v:0},'Zero':{p:.82,r:.97,v:1},'Byte':{p:1.2,r:1.04,v:2},'Rook':{p:.7,r:.92,v:3},'Malakor':{p:.6,r:.88,v:4}};
function itVoices(){try{const L=(speechSynthesis.getVoices()||[]).filter(v=>/^it/i.test(v.lang));
  const sc=v=>(/natural|neural|online|enhanced|premium/i.test(v.name)?4:0)+(/google|microsoft|siri|luca|alice|federica|paola|elsa|diego|isabella|cosimo/i.test(v.name)?2:0)+(v.localService?0:1);
  return L.sort((a,b)=>sc(b)-sc(a));}catch(_){return[];}}
/* effetti radio: scatto di apertura/chiusura del microfono e fruscii casuali che disturbano la voce */
function radioSquelch(open,heavy){sfx&&AC&&!muted&&(nz(.09,.32,3200,'highpass'),tone(open?1500:950,.05,'square',.07,open?1900:700),nz(.14,.12,1800,'bandpass',.03));}
function radioStatic(tok,loud,t0){
  if(tok!==dlgTok||!AC||muted)return;
  const k=Math.random();
  if(k<.45)nz(.05+Math.random()*.1,.1*loud,2000+Math.random()*3000,'bandpass',0,900);
  else if(k<.75){nz(.18+Math.random()*.2,.07*loud,3500,'highpass',0,1500);tone(700+Math.random()*900,.06,'square',.02*loud,300);}
  else{nz(.3,.09*loud,1400,'bandpass',0,400);}
  const d=$('dlg');d.classList.add('glt');setTimeout(()=>d.classList.remove('glt'),90);
  radioTm=setTimeout(()=>radioStatic(tok,loud,t0),220+Math.random()*520);
}
function rbus(){
  if(!AC)return null;if(radioBus)return radioBus;
  const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1100;bp.Q.value=.7;const g=AC.createGain();g.gain.value=2.2;
  const sh=AC.createWaveShaper();const c=new Float32Array(256);for(let k=0;k<256;k++){const x=k/128-1;c[k]=Math.tanh(x*2.2);}sh.curve=c;
  bp.connect(sh);sh.connect(g);g.connect(master);radioBus=bp;return bp;
}
/* mormorio da radio: sillabe brevi e filtrate, ritmo irregolare, tono diverso per personaggio */
function mumble(text,who){
  if(!AC||muted)return;const v=VOX[who]||VOX.Zero,bus=rbus(),words=text.split(/\s+/);let t=.05;const base=120+95*v.p;
  words.forEach((w,wi)=>{const syl=Math.max(1,Math.round(w.length/2.6));
    for(let s=0;s<syl;s++){const f=base*(1+.28*Math.sin(wi*1.3+s*2.1)+(Math.random()-.5)*.14);
      tone(f,.07,'sawtooth',.1,f*(.9+Math.random()*.2),t,bus);tone(f*2.01,.05,'square',.03,0,t,bus);t+=.085;}
    t+=.06+(/[,.]$/.test(w)?.18:0);});
  return t;
}
function dlgStop(){dlgTok++;clearTimeout(radioTm);const d=$('dlg');if(d)d.classList.remove('on','rad');try{speechSynthesis.cancel();}catch(_){}}
function playDialog(n,key){
  const L=DLG[key||n];if(!L)return;const tok=++dlgTok,d=$('dlg');let i=0;
  const step=()=>{
    if(tok!==dlgTok||G.act!==n)return;
    clearTimeout(radioTm);
    if(i>=L.length){d.classList.remove('on','rad');return;}
    const l=L[i++],who=l[0],txt=l[2],mal=who==='Malakor';
    $('dlgWho').textContent=who;$('dlgWho').style.color=l[1];d.style.borderLeftColor=l[1];$('dlgTxt').textContent=txt;d.classList.add('on');d.classList.add('rad');
    if(VMODE!=='off'){sfx('click');radioSquelch(true);}
    const loud=who==='Zero'?.55:mal?1.2:1;
    if(VMODE!=='off')radioTm=setTimeout(()=>radioStatic(tok,loud),350);
    const fb=Math.max(3300,txt.length*65)+300;let done=false,spoken=false;
    const next=()=>{if(done||tok!==dlgTok)return;done=true;clearTimeout(radioTm);if(VMODE!=='off')radioSquelch(false);setTimeout(step,mal?700:450);};
    if(false&&window.speechSynthesis&&window.SpeechSynthesisUtterance){
      const vs=itVoices();
      if(vs.length){
        try{const u=new SpeechSynthesisUtterance(txt),v=VOX[who]||VOX.Zero;u.lang='it-IT';u.voice=vs[v.v%vs.length];u.pitch=v.p;u.rate=v.r;u.volume=.95;
          u.onstart=()=>{spoken=true;};u.onend=next;u.onerror=()=>{if(!spoken)mumble(txt,who);};
          speechSynthesis.cancel();speechSynthesis.speak(u);spoken=true;setTimeout(next,Math.max(fb,txt.length*110)*1.8);return;}catch(_){}
      }
    }
    setTimeout(next,fb);
  };
  setTimeout(step,1200);
}
function resetPlayerMotion(){
  P.dodge=0;P.dodgeCd=0;P.roll=0;P.vault=null;P.slide=0;P.cover=false;P.stance=0;P.stV=0;P.y=0;P.sy=0;P.vxs=P.vzs=0;P.aim=false;P.aimT=0;P.reload=0;P.hurt=0;P.legYaw=0;
  for(const k of['vyv','vv','jv','airT','vaultT','slideT'])if(P[k]!=null)P[k]=0;
  if(typeof pm!=='undefined'&&pm&&pm.g){pm.g.rotation.order='XYZ';pm.g.rotation.x=0;pm.g.rotation.z=0;pm.g.position.y=0;if(pm.inner){pm.inner.position.y=0;pm.inner.rotation.x=0;pm.inner.rotation.z=0;pm.inner.position.z=0;pm.inner.scale.y=1;}}
  P.vk=null;
}
function startAct(n,retry,fl){mouse[0]=mouse[2]=false;
  if(retry&&G.snap)restore(G.snap);else G.snap=snapshot();
  resetPlayerMotion();
  dlgStop();G.act=n;G.floor=n===3?4:n===2?(fl||(retry&&G.floor&&G.floor<4?G.floor:1)):0;G.state='trans';document.body.classList.add('playing');$('hud').classList.remove('on');$('bench').classList.remove('on');$('dead').classList.remove('on');
  const t=$('trans');t.classList.remove('fade');t.classList.add('on');
  $('transLbl').textContent=(n===0?'PROLOGO':n+'° ATTO')+(n===2?' · PIANO '+G.floor:'');$('transSub').textContent=n===2?FL[G.floor].name.replace(/^Piano \d · /,''):ACTS[n].name;
  setMusic('amb');
  setTimeout(()=>{
    if(G.mode==='mobile'&&(n>=2&&n<=3||n===5)&&GFXQ!=='low'&&GFXQ!=='min')gfxApply('low');   // interni pesanti: su telefono grafica bassa
    if(n===5&&!retry)omReset();
    buildScenario(n);refreshAudioEnv();MS={kills:0,head:0,crKills:0,vault:0,gKills:0,throws:0,intel:0,sneak:0,far:0};killTimes=[];mdone=curDefs().map(()=>false);G.actT=0;spawnT=4;G.sab={started:false,done:0,t:null};G.escape=false;G.escT=0;
    resetPlayerMotion();P.hp=P.hpMax;P.dead=false;P.shd=has('a_shield')?40:0;{const bb=$('boss').querySelector('b');if(bb&&n!==5)bb.textContent='MALAKOR';}P.slide=0;P.cover=false;P.stance=0;P.stV=0;P.vault=null;P.dodge=0;P.reload=0;P.resetLock=0;P.flash=0;P.y=0;P.vxs=P.vzs=0;
    boss&&showBossBar(false);$('boss').style.display='none';$('alarm').style.display='none';$('scope').classList.remove('on');$('acog').classList.remove('on');hc.ao=0;
    $('toasts').innerHTML='';
    renderMissions(true);
  },500);
  setTimeout(()=>{
    t.classList.add('fade');
    const PLN=n===1&&!retry,OMI=n===5&&!retry&&OM.stage==='ring';
    if(PLN){ensureLockQuiet();startPlane();}else if(OMI){ensureLockQuiet();omIntro();}else if(n===3){ensureLock();startCut();}else $('hud').classList.add('on');
    setTimeout(()=>{t.classList.remove('on','fade');if(PLN||OMI)return;if(n!==3)G.state='play';
      toast(n===0?'Esplora il Bastione: leggi i terminali (E), poi parla con Elena':n===1?'Completa le 5 missioni e sblocca almeno 3 granate al banco da lavoro':n===2?(G.floor===1?'Piano 1: Byte e Rook sono prigionieri. Trova il soldato con la chiave (puntino giallo)':'Piano '+G.floor+': completa le missioni per sbloccare le scale'):n===4?'Raggiungi l\'aereo di evacuazione (puntino verde sulla minimappa)':n===5?(OM.stage==='ring'?'Fase 1: sovraccarica i 3 stabilizzatori prima dello scadere del timer':OM.stage==='arena'?'Fase 2: sconfiggi l\'Esecutore MK-IV':'Fase 3: raggiungi il terminale Omega'):'Ultimo piano: sabota i 3 terminali per abbattere lo scudo di Malakor','warn');ensureLock();if(n!==3&&!(n===0&&retry))playDialog(n,n===2?'2.'+G.floor:n===5?(OM.stage==='ring'?'5.a':OM.stage==='arena'?'5.2r':'5.d'):null);},900);
  },3300);
}
/* ============ animazione d'ingresso: Malakor si alza dal trono ============ */
let cutEl=null;
const sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function ensureCutEl(){
  if(!cutEl){cutEl=document.createElement('div');cutEl.style.cssText='position:fixed;inset:0;z-index:9;pointer-events:none;';
    cutEl.innerHTML='<div style="position:absolute;left:0;right:0;top:0;height:11%;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:11%;background:#000"></div>'+
    '<div id="cutTitle" style="position:absolute;left:0;right:0;bottom:17%;text-align:center;color:#e0261b;font-family:var(--display,sans-serif);letter-spacing:.28em;font-weight:700;font-size:min(7vw,44px);text-shadow:0 0 18px #000,0 0 6px #000;opacity:0;transition:opacity .8s">MALAKOR<div style="font-size:.3em;letter-spacing:.35em;color:#e8e2d0;margin-top:6px">IL GENERALE DEI COMANDI DI RESET</div></div>'+
    '<div id="cutSkip" style="position:absolute;right:14px;bottom:13%;color:#9aa;font:12px sans-serif;letter-spacing:.1em">Spazio / tocca per saltare</div>';
    document.body.appendChild(cutEl);}
}
function setCutTitle(a,b,col){const e=$('cutTitle');e.style.color=col;e.innerHTML=a+'<div style="font-size:.3em;letter-spacing:.35em;color:#e8e2d0;margin-top:6px">'+b+'</div>';}
function startCut(){
  const b=boss;if(!b)return;
  G.state='cut';G.cutT=0;G.cutFx=false;b.state='throne';b.x=0;b.z=HALF-9;b.yaw=Math.PI;bossSit(b,1);b.m.g.position.set(b.x,0,b.z);b.m.g.rotation.y=b.yaw;
  $('hud').classList.remove('on');
  ensureCutEl();setCutTitle('MALAKOR','IL GENERALE DEI COMANDI DI RESET','#e0261b');
  $('cutTitle').style.opacity=0;cutEl.style.display='block';G.cutK='boss';
}
function endCut(){
  if(G.state!=='cut')return;if(G.cutK==='plane'){endPlane();return;}if(G.cutK==='outro'){endOutro();return;}if(G.cutK&&G.cutK.indexOf('om')===0){omCutEnd();return;}G.state='play';G.dbg=null;const b=boss;
  if(b){b.state='dormant';bossSit(b,0);b.x=0;b.z=HALF-11.7;b.yaw=Math.PI;if(b.m.aL!=null)b.m.armL.rotation.x=b.m.aL;b.m.g.position.set(b.x,0,b.z);}
  if(cutEl)cutEl.style.display='none';$('hud').classList.add('on');G.actT=0;ensureLockQuiet();playDialog(3,'2.4');
}
function updateCut(dt){
  if(G.cutK&&G.cutK.indexOf('om')===0){omCut(dt);return;}
  if(G.cutK==='plane'){updatePlane(dt);return;}
  if(G.cutK==='outro'){updateOutro(dt);return;}
  const b=boss;if(!b){endCut();return;}
  G.cutT+=dt;const t=G.cutT,bz=HALF-9,fz=HALF-11.7;let cam;
  if(t<2.6){const k=t/2.6;cam={x:5-3*k,y:1.6,z:bz-14+3*k,tx:0,ty:1.75,tz:bz};}
  else if(t<4.8){const k=sm((t-2.6)/2.2);bossSit(b,1-k);cam={x:2-1.4*k,y:1.5-.3*k,z:bz-11+2.5*k,tx:0,ty:1.6+.9*k,tz:bz};}
  else if(t<6.6){const u=(t-4.8)/1.8;b.z=bz+(fz-bz)*sm(u);poseHuman(b,2.6*(1-.5*u),dt);b.m.g.position.set(b.x,0,b.z);b.m.g.rotation.y=b.yaw;
    cam={x:-2.2+.8*u,y:1.1,z:fz-8+1.2*u,tx:0,ty:2.4,tz:b.z};}
  else{const k=sm((t-6.6)/1);poseHuman(b,0,dt);b.m.armL.rotation.x=(b.m.aL!=null?b.m.aL:-1.25)*(1-k)+(-2.1)*k;b.m.g.position.set(b.x,0,b.z);b.m.g.rotation.y=b.yaw;
    cam={x:-.5*(t-6.6),y:.7+.15*(t-6.6),z:fz-6.4-.3*(t-6.6),tx:0,ty:2.7,tz:b.z};
    if(!G.cutFx&&t>7.1){G.cutFx=true;explosionFx(b.x,.3,b.z,10,0xd9402b);sfx('reset',1);P.shake=.7;$('cutTitle').style.opacity=1;}}
  G.dbg=cam;
  if(t>9.6)endCut();
}
/* ============ animazione d'arrivo: Zero si lancia da un aereo su Oregon ============ */
let PL=null;
/* ===== AEREO: texture procedurali (pannelli, rivetti, usura, scritte) ===== */
const _pgeo={};
function pTex(key,w,h,fn){return tcache('pl_'+key,()=>{const t=paint(w,h,fn);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.max(t.anisotropy||1,4);return t;});}
function pWear(c,W,H,seed,streak,dirt){const R=rngS(seed);
  for(let i=0;i<streak;i++){const x=R()*W,y=R()*H,l=20+R()*90;const g=c.createLinearGradient(0,y,0,y+l);g.addColorStop(0,'rgba(20,18,12,0)');g.addColorStop(.5,'rgba(20,18,12,'+(.05+R()*.1)+')');g.addColorStop(1,'rgba(20,18,12,0)');c.fillStyle=g;c.fillRect(x,y,1+R()*2.5,l);}
  for(let i=0;i<dirt;i++){c.fillStyle='rgba('+(30+R()*30|0)+','+(26+R()*20|0)+',16,'+(R()*.09)+')';c.beginPath();c.arc(R()*W,R()*H,2+R()*14,0,7);c.fill();}
  for(let i=0;i<260;i++){c.fillStyle='rgba(215,220,200,'+(R()*.1)+')';c.fillRect(R()*W,R()*H,1+R()*2,1);}}   /* graffi chiari */
function pPanels(c,W,H,cols,rows,line,rv){c.strokeStyle=line;c.lineWidth=2;
  for(let i=0;i<=cols;i++){const x=i*W/cols;c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}
  for(let j=0;j<=rows;j++){const y=j*H/rows;c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  c.fillStyle=rv;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)for(let k=0;k<8;k++){const x=i*W/cols+(k+.5)*W/cols/8;c.fillRect(x,j*H/rows+5,2,2);c.fillRect(x,(j+1)*H/rows-7,2,2);}}
function planeTex(kind){
  if(kind==='hull')return pTex('hull',512,512,c=>{const g=c.createLinearGradient(0,0,0,512);g.addColorStop(0,'#9aa585');g.addColorStop(.5,'#8a9478');g.addColorStop(1,'#727b62');c.fillStyle=g;c.fillRect(0,0,512,512);
    for(let j=0;j<4;j++){c.fillStyle='rgba(255,255,255,'+(j%2?.03:.06)+')';c.fillRect(0,j*128,512,128);}
    pPanels(c,512,512,4,4,'rgba(30,34,24,.55)','rgba(30,34,24,.6)');pWear(c,512,512,3,90,60);});
  if(kind==='wing')return pTex('wing',512,512,c=>{c.fillStyle='#7a846a';c.fillRect(0,0,512,512);
    pPanels(c,512,512,4,2,'rgba(25,28,20,.6)','rgba(25,28,20,.6)');
    c.fillStyle='rgba(20,22,18,.55)';for(let i=0;i<4;i++)c.fillRect(30+i*128,100,70,56);   /* zone antiscivolo */
    c.fillStyle='rgba(230,200,70,.55)';for(let i=0;i<8;i++){c.save();c.translate(10+i*64,440);c.rotate(-.6);c.fillRect(0,0,18,64);c.restore();}
    pWear(c,512,512,7,120,90);});
  if(kind==='dark')return pTex('dark',256,256,c=>{c.fillStyle='#4d5446';c.fillRect(0,0,256,256);pPanels(c,256,256,2,2,'rgba(10,10,8,.6)','rgba(10,10,8,.5)');pWear(c,256,256,11,50,50);});
  if(kind==='tail')return pTex('tail',256,256,c=>{c.fillStyle='#8a9478';c.fillRect(0,0,256,256);pPanels(c,256,256,2,3,'rgba(30,34,24,.55)','rgba(30,34,24,.6)');
    c.fillStyle='#d9a336';c.fillRect(0,18,256,26);c.fillStyle='#161a14';c.fillRect(0,50,256,10);pWear(c,256,256,5,40,30);});
  /* fiancata della fusoliera: finestrini + fascia + scritta */
  return pTex('side',1024,256,c=>{const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'#9aa585');g.addColorStop(1,'#78816a');c.fillStyle=g;c.fillRect(0,0,1024,256);
    pPanels(c,1024,256,8,2,'rgba(30,34,24,.5)','rgba(30,34,24,.55)');
    c.fillStyle='#d9a336';c.fillRect(0,196,1024,14);c.fillStyle='#161a14';c.fillRect(0,214,1024,6);
    for(let i=0;i<9;i++){const x=150+i*84;c.fillStyle='#10161a';c.fillRect(x,70,46,40);c.fillStyle='rgba(120,200,230,.55)';c.fillRect(x+3,73,40,34);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x+6,76,12,5);}
    c.fillStyle='#e8e2d0';c.font='bold 38px monospace';c.fillText('RR-07',60,120);c.font='bold 18px monospace';c.fillText('EVAC',64,150);
    c.strokeStyle='#33d4e4';c.lineWidth=7;c.beginPath();c.moveTo(900,150);c.lineTo(940,120);c.lineTo(980,150);c.stroke();
    pWear(c,1024,256,13,140,90);});
}
const _pg={};
function pBox(w,h,d,tile,facesTex){   /* box con UV in unità reali: la texture non si deforma */
  const k=[w,h,d,tile].join('_');let g=_pg[k];if(!g){g=_pg[k]=new THREE.BoxGeometry(w,h,d);const uv=g.attributes.uv,S=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v;uv.setXY(i,uv.getX(i)*S[f][0]/tile,uv.getY(i)*S[f][1]/tile);}uv.needsUpdate=true;}return g;}
const _pm={};
function pMat(kind,extra){const k=kind+(extra||'');return _pm[k]||(_pm[k]=new THREE.MeshLambertMaterial(Object.assign({map:planeTex(kind)},extra==='metal'?{emissive:0x050605}:{})));}
function makePlane(landed){
  const g=new THREE.Group(),dk=M(0x3a4034),gr=M(0x555a60),blk=M(0x1b1d1f),props=[];
  const hull=pMat('hull'),wing=pMat('wing'),dark=pMat('dark'),tailM=pMat('tail');
  const P_=(mat,x,y,z,sx,sy,sz,par)=>{const m=mesh(geoBox,mat,x,y,z,sx,sy,sz,par||g);m.castShadow=false;return m;};
  const T_=(mat,w,h,d,x,y,z,tile,par)=>{const m=new THREE.Mesh(pBox(w,h,d,tile||4),mat);m.position.set(x,y,z);if(par||g)(par||g).add(m);return m;};
  /* fusoliera con fiancate decorate (le due facce laterali usano la texture lunga con finestrini) */
  const sideM=pMat('side');T_(hull,3.2,3.2,18,0,0,0,4);
  for(const sx of[1,-1]){const d=new THREE.Mesh(geoPlane,sideM);d.scale.set(17.6,3.0,1);d.position.set(sx*1.612,0,0);d.rotation.y=sx*Math.PI/2;g.add(d);}
  /* naso arrotondato + vetro cabina */
  const nose=new THREE.Mesh(geoSph,hull);nose.scale.set(1.5,1.45,2.6);nose.position.set(0,-.1,9.4);g.add(nose);
  T_(hull,2.6,2.8,3.2,0,-.1,10.2,4);
  P_(MB(0x6fa6c4),0,.95,10.7,2.3,.85,1.5);P_(MB(0x9fd6ee),0,1.25,10.9,2.0,.12,1.1);
  for(const sx of[-1,1]){const w=P_(MB(0x6fa6c4),sx*1.38,.35,10.1,.08,.9,1.4);}
  P_(dark,0,-1.55,0,3.0,.2,17);
  /* coda */
  T_(hull,2.6,2.6,5,0,.5,-11,4);T_(hull,2.2,2.2,3,0,1.1,-13.5,4);
  T_(tailM,.45,5,3.4,0,4,-13,4);P_(MB(0x33d4e4),0,5.2,-13,.5,1,3.3);T_(hull,10,.35,2.4,0,2.2,-13.4,4);
  /* ali: tavola superiore con zone antiscivolo, sotto scura, bordo d'attacco */
  const wTop=T_(wing,30,.5,4.6,0,1.35,1,6);T_(dark,29,.1,4.2,0,1.05,1,4);
  P_(M(0x2e332a),0,1.35,3.45,30.2,.34,.32);P_(M(0xd9a336),-13.5,1.62,3.1,2.2,.04,.5);P_(M(0xd9a336),13.5,1.62,3.1,2.2,.04,.5);
  for(const x of[-11,-5.5,5.5,11]){
    const e=mesh(geoCyl,gr,x,.9,2.5,.8,3.2,.8,g);e.rotation.x=Math.PI/2;e.castShadow=false;
    const cw=mesh(geoCyl,M(0x2b2f2c),x,.9,4.2,.95,.5,.95,g);cw.rotation.x=Math.PI/2;cw.castShadow=false;      /* presa d'aria */
    const hub=mesh(geoSph,M(0xb9bcc0),x,.9,4.55,.32,.32,.5,g);hub.castShadow=false;
    const sc=mesh(geoCyl,M(0x3a3f44),x,.4,2.6,.18,.5,.18,g);sc.castShadow=false;
    const pr=new THREE.Group();pr.position.set(x,.9,4.3);g.add(pr);P_(blk,0,0,0,3.4,.18,.08,pr);P_(blk,0,0,0,.18,3.4,.08,pr);
    P_(M(0xd9a336),0,1.55,0,.2,.28,.1,pr);P_(M(0xd9a336),0,-1.55,0,.2,.28,.1,pr);P_(M(0xd9a336),1.55,0,0,.28,.2,.1,pr);P_(M(0xd9a336),-1.55,0,0,.28,.2,.1,pr);props.push(pr);}
  /* rampa */
  let rp;
  if(landed){rp=P_(M(0x2a2d28),0,-1.95,-18,2.6,.15,6.2);rp.rotation.x=-.2;P_(MB(0x4cc24a),0,-1.85,-18,2.2,.02,6);
    for(let i=0;i<7;i++)P_(M(0x55595a),0,-1.84,-15.4-i*.8,2.4,.03,.12);
    for(const z of[4,-3,-8])for(const x of[-1.5,1.5]){P_(blk,x,-2.05,z,.5,.9,1.1);P_(M(0x3a3f44),x,-1.7,z,.18,.7,.18);}}
  else{rp=P_(M(0x2a2d28),0,-1.1,-14.2,2.6,.15,3.6);rp.rotation.x=.4;}
  /* dettagli: luci, antenna, ugelli di manutenzione */
  P_(MB(0xff3a2a),-15,1.35,1,.4,.4,.4);P_(MB(0x4cc24a),15,1.35,1,.4,.4,.4);P_(MB(0xffffff),0,6.6,-13,.4,.4,.4);
  P_(MB(0xfff2c0),-1.5,-.8,11.6,.35,.3,.2);P_(MB(0xfff2c0),1.5,-.8,11.6,.35,.3,.2);
  P_(M(0x2b2f2c),0,1.9,6,.08,.7,.08);P_(M(0x2b2f2c),0,2.2,6,.7,.05,.05);
  P_(M(0x2b2f2c),0,1.72,-3,.9,.25,2);
  g.rotation.y=Math.PI/2;return{g,props,ramp:rp};
}

function makeChute(){ // paracadute militare tondo (verde oliva), collegato allo zaino con funi e due cinghie
  const g=new THREE.Group(),cols=[0x5b6240,0x4a5136];
  for(let i=0;i<16;i++){const cm=new THREE.Mesh(new THREE.SphereGeometry(1,3,8,i*Math.PI/8,Math.PI/8,0,Math.PI/2),new THREE.MeshLambertMaterial({color:cols[i%2],emissive:0x22261a,side:THREE.DoubleSide}));cm.scale.set(5.6,2.9,5.6);cm.position.y=5.9;g.add(cm);}
  const sk=new THREE.Mesh(new THREE.CylinderGeometry(5.6,5.6,.3,32,1,true),new THREE.MeshLambertMaterial({color:0x3a4030,emissive:0x1a1d12,side:THREE.DoubleSide}));sk.position.y=5.8;g.add(sk);
  const vent=new THREE.Mesh(new THREE.CircleGeometry(.55,12),new THREE.MeshBasicMaterial({toneMapped:false,color:0x14160e,side:THREE.DoubleSide}));vent.rotation.x=-Math.PI/2;vent.position.y=8.78;g.add(vent);
  const arr=[];for(let i=0;i<16;i++){const a=i*Math.PI/8,ax=(i%2?.26:-.26);arr.push(Math.cos(a)*5.6,5.8,Math.sin(a)*5.6,ax,1.0,0);}   // funi di sospensione -> due punti sopra le spalle
  for(const sx of[-1,1])arr.push(sx*.26,1.0,0,sx*.2,.05,0);                                                                            // cinghie di raccordo -> zaino
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(arr),3));g.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xc9c4a8})));
  return g;
}
function startPlane(){
  G.state='cut';G.cutK='plane';G.cutT=0;$('hud').classList.remove('on');
  ensureCutEl();setCutTitle('OREGON','ZERO È TORNATO PER RIPRENDERSI LA MEMORIA','#e8e2d0');$('cutTitle').style.opacity=0;cutEl.style.display='block';
  const pl=makePlane();world.add(pl.g);const ch=makeChute();ch.visible=false;world.add(ch);
  const pack=new THREE.Group();pack.add(mesh(geoBox,M(0x3a4036),0,1.3,-.3,.5,.6,.26,pack));pack.add(mesh(geoBox,M(0xd9402b),0,1.62,-.3,.34,.06,.28,pack));pm.inner.add(pack);
  PL={pack,pl,ch,fog:scene.fog?scene.fog.density:0,phase:0,v:0,x:0,y:74,z:-72,t1:0,landT:0,jumped:false};
  if(scene.fog)scene.fog.density=.003;
  P.yaw=0;P.vy=0;P.stance=0;P.vxs=P.vzs=0;P.x=0;P.y=74;P.z=-72;
  tone(58,5,'sawtooth',.06,50,0);tone(116,5,'square',.02,100,0);
}
function updatePlane(dt){
  const S=PL;if(!S){endPlane();return;}
  G.cutT+=dt;const t=G.cutT,JT=2.4,px=-170+50*t;
  S.pl.g.position.set(px,75,-72);for(const p of S.pl.props)p.rotation.z+=dt*45;
  let cam,lean=0,arms=0,roll=0,yawv=0,sh=0;
  if(t<JT){S.x=px-14.4;S.y=74;S.z=-72;yawv=-Math.PI/2;lean=-.25;arms=.2;
    cam=t<1.5?{x:0,y:2.5,z:-72,tx:px,ty:75,tz:-72}:{x:px-27,y:76.5,z:-72-8,tx:px-13,ty:74.2,tz:-72};}
  else{
    if(!S.jumped){S.jumped=true;S.vx=50;S.v=2;sfx('boom',.15);nz(1.6,.12,700);}
    const ft=t-JT;yawv=-Math.PI/2;
    if(S.phase===0){
      S.v+=16*dt*(1-Math.pow(S.v/34,2));S.vx*=Math.exp(-dt*.95);
      lean=Math.min(1.4,ft*1.9)+Math.sin(ft*9)*.04;arms=Math.min(1,ft*1.6);sh=.07;
      if(S.y<=48){S.phase=1;S.t1=t;S.ch.visible=true;if(S.pack)S.pack.visible=false;sfx('boom',.3);nz(.7,.18,1200,'highpass');}
    }else if(S.phase===1){
      const ct=t-S.t1;S.v+=(8-S.v)*Math.min(1,dt*(ct<.8?6:1.5));S.vx*=Math.exp(-dt*3);
      lean=0;arms=-1;roll=Math.sin(ct*2.3)*Math.exp(-ct*.55)*.3;
      S.x+=(0-S.x)*Math.min(1,dt*.35);S.z+=(SPAWN.z-S.z)*Math.min(1,dt*.3);
    }
    if(S.phase<2){S.x+=S.vx*dt;S.y-=S.v*dt;
      if(S.y<=0){S.y=0;S.phase=2;S.landT=0;sfx('step',1);S.z=SPAWN.z;S.x=0;}}
    else{S.landT+=dt;lean=0;arms=-.3;}
    if(S.y>40){const a=.35+.3*ft;cam={x:S.x+Math.cos(a)*13,y:S.y+(S.phase?-2:3),z:S.z+Math.sin(a)*13,tx:S.x,ty:S.y+(S.phase?3:.5),tz:S.z};}
    else cam={x:0,y:2,z:SPAWN.z-24,tx:S.x,ty:Math.max(S.y,0)+(S.phase===2?1.2:3.5),tz:S.z};
  }
  if(sh){cam.x+=(Math.random()-.5)*sh*2;cam.y+=(Math.random()-.5)*sh*2;}
  S.lean=(S.lean||0)+(lean-(S.lean||0))*Math.min(1,dt*6);S.arms=(S.arms||0)+(arms-(S.arms||0))*Math.min(1,dt*6);
  P.x=S.x;P.y=S.y;P.z=S.z;P.yaw=yawv;P.vy=yawv;
  poseHuman(P,0,dt);
  if(S.phase===0&&t>=JT||S.phase===1){ // niente arma in mano: braccia aperte in caduta, alzate verso le funi con il paracadute
    const a=S.arms;
    if(S.phase===0){pm.armL.rotation.x=-.5*a;pm.armR.rotation.x=-.5*a;pm.armL.rotation.z=1.2*a;pm.armR.rotation.z=-1.2*a;pm.legL.rotation.z=.25*a;pm.legR.rotation.z=-.25*a;pm.legL.rotation.x=.45*a;pm.legR.rotation.x=.45*a;}
    else{pm.armL.rotation.x=-2.7;pm.armR.rotation.x=-2.7;pm.armL.rotation.z=.25;pm.armR.rotation.z=-.25;pm.legL.rotation.z=.04;pm.legR.rotation.z=-.04;pm.legL.rotation.x=.1+Math.sin(t*3)*.06;pm.legR.rotation.x=.18;}
  }else if(S.phase===2){pm.legL.rotation.z=pm.legR.rotation.z=0;armIK(pm,pm.guns[P.wi],HID[P.wi]);}
  else armIK(pm,pm.guns[P.wi],HID[P.wi]);
  pm.g.rotation.order='YXZ';pm.g.rotation.x=S.lean;pm.g.rotation.z=roll;pm.g.position.set(P.x,P.y,P.z);
  if(S.phase===2)pm.inner.position.y=-.3*Math.max(0,1-S.landT*2.5);
  if(S.ch.visible){const ct=t-S.t1;const k=S.phase===2?Math.max(0,1-S.landT*1.6):Math.min(1,.12+(1-Math.exp(-ct*3.2))*1.0);
    S.ch.position.set(S.x,S.y+1.75,S.z-.3);S.ch.rotation.z=-roll*.35;S.ch.scale.set(k,Math.min(1.05,k*(1+Math.exp(-ct*5)*.15)),k);
    if(S.phase===2){S.ch.position.z-=S.landT*2;S.ch.position.y=Math.max(.1,S.ch.position.y-S.landT*.5);}if(k<=0)S.ch.visible=false;}
  G.dbg=cam;
  if(S.phase===2&&S.landT>.5)$('cutTitle').style.opacity=1;
  if(S.phase===2&&S.landT>2.6)endPlane();
}
function endPlane(){
  if(G.state!=='cut')return;const S=PL;
  if(S){if(S.pack)pm.inner.remove(S.pack);world.remove(S.pl.g);world.remove(S.ch);if(scene.fog)scene.fog.density=S.fog;}PL=null;
  G.state='play';G.dbg=null;pm.g.rotation.x=0;pm.g.rotation.z=0;pm.inner.position.y=0;pm.armL.rotation.z=pm.armR.rotation.z=0;pm.legL.rotation.z=pm.legR.rotation.z=0;pm.g.rotation.order='XYZ';G.foT=3;P.x=SPAWN.x;P.z=SPAWN.z;P.y=0;P.yaw=0;P.vy=0;P.pitch=.12;
  if(cutEl)cutEl.style.display='none';$('hud').classList.add('on');G.actT=0;ensureLockQuiet();
  toast('Completa le 5 missioni e sblocca almeno 3 granate al banco da lavoro','warn');playDialog(1);
}
/* ============ aereo che sorvola la città durante l'atto 1 ============ */
let FO=null;
function updateFlyover(dt){
  if(G.act!==1||G.state!=='play'){if(FO&&G.act!==1){if(FO.g.parent)FO.g.parent.remove(FO.g);FO=null;}return;}
  if(FO&&!FO.g.parent)FO=null;
  if(!FO){G.foT=(G.foT==null?20:G.foT)-dt;if(G.foT>0)return;
    const pl=makePlane();pl.g.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.fog=false;}});
    pl.g.rotation.y=-Math.PI/2;world.add(pl.g);FO={g:pl.g,props:pl.props,x:330,z:-40+Math.random()*80,y:82+Math.random()*10,snd:0};return;}
  FO.x-=46*dt;FO.g.position.set(FO.x,FO.y,FO.z);for(const p of FO.props)p.rotation.z+=dt*45;
  FO.snd-=dt;if(FO.snd<=0){FO.snd=.45;const d=Math.hypot(FO.x-P.x,FO.z-P.z);const v=Math.max(0,.05*(1-d/320));if(v>.004)tone(54,.55,'sawtooth',v,48,0);}
  if(FO.x<-340){world.remove(FO.g);FO=null;G.foT=70+Math.random()*50;}
}
function nextFloor(){if(G.state!=='play')return;
  if(G.act===3){if(!G.escape)return;sfx('gate');startAct(4);return;}
  if(G.act!==2)return;sfx('gate');if(G.floor>=3)startAct(3);else startAct(2,false,G.floor+1);}
function startEscape(){
  if(G.escape)return;G.escape=true;G.escT=100;
  if(G.exit){G.exit.open=true;G.exit.dm.color.setHex(0x4cc24a);}
  toast('Il palazzo sta crollando! Raggiungi l\'ascensore di servizio (porta verde)','warn');sfx('boom',.6);P.shake=1;
  playDialog(3,'esc');
}
/* ============ finale: Zero e gli alleati salgono sull'aereo, il palazzo crolla ============ */
let OUT=null;
function startOutro(){
  if(G.state!=='play')return;
  G.state='cut';G.cutK='outro';G.cutT=0;$('hud').classList.remove('on');
  ensureCutEl();setCutTitle('ATTO 4 COMPLETATO','IL VIAGGIO NON È FINITO · ATTO 5','#e8e2d0');$('cutTitle').style.opacity=0;cutEl.style.display='block';
  const X=G.ext;OUT={pl:X.pl,x:0,y:2.5,v:0,vy:0,ally:allies.slice(),fog:scene.fog?scene.fog.density:0,tw:0};
  if(scene.fog)scene.fog.density=.004;
  P.stance=0;P.yaw=Math.PI/2;P.vy=Math.PI/2;P.x=-20;P.z=-90;
  sfx('gate');tone(58,12,'sawtooth',.07,64,0);dlgStop();
}

/* ---- crollo del palazzo di Malakor: cedimento, collasso a "pancake" con detriti, nubi di polvere e onde d'urto ---- */
function outroTower(O,dt,c){
  const T=G.tower,TX=0,TZ=98,H0=100;
  if(!O.dbr){O.dbr=[];const mt=[M(0x2a2d33),M(0x1c1e23),M(0x3a3d44),MB(0xff7a2a)];
    for(let i=0;i<70;i++){const m=new THREE.Mesh(geoBox,mt[i%4===3&&i%8!==3?0:i%4]);m.visible=false;m.castShadow=false;scene.add(m);O.dbr.push({m,on:false,rest:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,vrx:0,vry:0,vrz:0,s:1});}
    O.dt=0;O.dt2=0;O.fl=0;O.stage=0;O.dust=0;}
  const fall=c<2.2?0:Math.min(1,(c-2.2)/7),f=Math.pow(fall,2.05),sy=Math.max(.035,1-.965*f),topY=H0*sy;
  /* il palazzo: prima trema, poi cede */
  if(T){T.scale.set(1+.14*f,sy,1+.14*f);
    const trem=c<2.2?Math.min(1,c/1.2)*.25:(1-f)*.18;
    T.position.set(Math.sin(c*47)*trem*.5,0,92+Math.cos(c*39)*trem*.4);
    T.rotation.set(-Math.sin(Math.min(1,fall*1.3)*2)*.04*(1-f),0,Math.sin(Math.min(1,fall*1.1)*1.7)*.05*(1-f));}
  /* fase 1: esplosioni che salgono lungo la facciata */
  O.dt-=dt;
  if(c<2.2&&O.dt<=0){O.dt=.16;const y=6+Math.min(1,c/2)*84*Math.random()+Math.random()*8;explosionFx(TX+rnd(-8,8),y,88.2,rnd(6,10),0xff8a2a);fxFlame(TX+rnd(-7,7),y,88.6,rnd(3,5));fxSmoke(TX+rnd(-7,7),y,89,rnd(4,7),true);sfx('boom',.2);}
  if(c<.05&&!O.fl){O.fl=1;sfx('boom',.55);tone(46,5,'sawtooth',.1,30,0);}
  /* fase 2: collasso */
  if(c>=2.2&&c<9.6){
    if(!O.stage){O.stage=1;sfx('boom',.7);tone(38,9,'sawtooth',.12,24,0);}
    O.dt2-=dt;if(O.dt2<=0){O.dt2=.1+(1-fall)*.08;
      const n=2+((fall*3)|0);
      for(let i=0;i<n;i++){const d=O.dbr.find(q=>!q.on);if(!d)break;const sz=rnd(.9,3.4);d.on=true;d.rest=false;d.s=sz;d.x=TX+rnd(-9,9);d.z=TZ+rnd(-8,8);d.y=topY+rnd(-2,3);
        d.vx=rnd(-1,1)*(5+fall*6);d.vz=rnd(-1,1)*(5+fall*6)-2;d.vy=rnd(-3,2);d.rx=rnd(0,6);d.ry=rnd(0,6);d.rz=rnd(0,6);d.vrx=rnd(-3,3);d.vry=rnd(-3,3);d.vrz=rnd(-3,3);
        d.m.visible=true;d.m.scale.set(sz*rnd(.7,1.4),sz*rnd(.5,1),sz*rnd(.7,1.4));}
      /* fumo e fuoco dalla sommità che si abbassa */
      fxFlame(TX+rnd(-8,8),topY,TZ+rnd(-6,6),rnd(3,5));fxSmoke(TX+rnd(-8,8),topY,TZ+rnd(-7,7),rnd(5,8),true);
      if(Math.random()<.45){explosionFx(TX+rnd(-9,9),rnd(2,Math.max(4,topY)),TZ+rnd(-9,9)-6,rnd(6,11),0xff8a2a);sfx('boom',.2+fall*.2);}}
    /* nube di polvere alla base: cresce col crollo e si allarga a onda */
    O.dust-=dt;if(O.dust<=0){O.dust=.07;const k=.4+fall*1.4;for(let i=0;i<2;i++){const a=Math.random()*6.283,r=rnd(8,14),sp=rnd(5,11)*k;
      fxSpawn(false,{x:TX+Math.cos(a)*r,y:rnd(.5,3),z:TZ+Math.sin(a)*r,vx:Math.cos(a)*sp,vy:rnd(1,3.5),vz:Math.sin(a)*sp,life:rnd(5,8),s0:rnd(5,8),s1:rnd(22,36),a0:.5,a1:0,ain:.1,c0:0x8d8678,c1:0xb9b2a4,f:2,rot:rnd(0,6.28),vr:rnd(-.2,.2),dr:.35,g:-.15});}}
    /* onde d'urto a terra a intervalli */
    if(((c*2)|0)!==((c*2-dt*2)|0)&&c>2.3&&Math.random()<.6){fxGlow(TX,1,TZ,10,70,.5,0xffd9a0,0xff8a2a,.8);}
  }
  /* detriti: cadono, rimbalzano e restano a formare le macerie */
  for(const d of O.dbr){if(!d.on||d.rest)continue;d.vy-=24*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.rx+=d.vrx*dt;d.ry+=d.vry*dt;d.rz+=d.vrz*dt;
    if(d.y<d.s*.35){d.y=d.s*.35;if(Math.abs(d.vy)>4){d.vy*=-.25;d.vx*=.5;d.vz*=.5;d.vrx*=.5;d.vrz*=.5;fxSmoke(d.x,.6,d.z,d.s*2.4,false,rnd(3,5));fxSpark(d.x,.8,d.z,rnd(-4,4),rnd(4,9),rnd(-4,4),.7,.35,0xffd27a);if(Math.random()<.3)sfx('boom',.12);}else{d.rest=true;d.vx=d.vz=d.vy=0;}}
    d.m.position.set(d.x,d.y,d.z);d.m.rotation.set(d.rx,d.ry,d.rz);}
  /* dopo il crollo: colonna di fumo e polvere che si deposita */
  if(c>=9.6){O.dt2-=dt;if(O.dt2<=0){O.dt2=.12;fxSmoke(TX+rnd(-8,8),rnd(1,6),TZ+rnd(-7,7),rnd(5,9),Math.random()<.5,rnd(5,8));if(Math.random()<.4)fxFlame(TX+rnd(-8,8),rnd(.5,2),TZ+rnd(-7,7),rnd(2,4));}}
  /* camera: parte larga e bassa, sale lentamente seguendo la sommità, con scossoni durante il crollo */
  const sh=(c<2.2?c/2.2*.25:(c<9.6?.35+fall*.55:Math.max(0,.5-(c-9.6)*.2)))*(1-(c>9.6?Math.min(1,(c-9.6)/3):0)*.5);
  const kk=Math.min(1,c/12),cx=lerp(-62,-48,kk),cy=lerp(34,48,kk),cz=lerp(40,34,kk);
  return{x:cx+rnd(-1,1)*sh,y:cy+rnd(-1,1)*sh*.7,z:cz+rnd(-1,1)*sh,tx:TX,ty:Math.max(10,topY*.55+8),tz:TZ-4};
}
function updateOutro(dt){
  const O=OUT;if(!O){endOutro();return;}
  G.cutT+=dt;const t=G.cutT,pl=O.pl.g;
  const rampY=x=>Math.max(0,Math.min(1,(x+21)/6))*1.05;
  // Zero (e gli alleati) camminano sulla rampa e dentro l'aereo
  if(t<1.9){const zx=-20+Math.min(1,t/1.7)*13;P.x=zx;P.z=-90;P.y=rampY(zx);poseHuman(P,3.2,dt);armIK(pm,pm.guns[P.wi],HID[P.wi]);pm.g.position.set(P.x,P.y,P.z);
    O.ally.forEach((a,i)=>{const ax=-20+Math.min(1,Math.max(0,t-.15*(i+1))/1.7)*13-1.2*(i+1);a.x=ax;a.z=-90+(i?.6:-.6);a.y=rampY(ax);if(a.m&&a.m.g){a.m.g.position.set(a.x,a.y,a.z);a.m.g.rotation.y=Math.PI/2;}});}
  else{P.x=O.x-5;P.y=O.y-1.4;P.z=-90;pm.g.position.set(P.x,P.y,P.z);for(const a of O.ally)if(a.m&&a.m.g)a.m.g.visible=false;if(O.pl.ramp.visible&&t>2.1){O.pl.ramp.visible=false;sfx('gate');}}
  // decollo
  if(t>2.8){O.v=Math.min(62,O.v+14*dt);O.x+=O.v*dt;if(O.v>40){O.vy+=3.2*dt;O.y+=O.vy*dt;}}
  const pitch=Math.min(.35,O.vy*.08);pl.rotation.order='YXZ';pl.rotation.x=-pitch;pl.position.set(O.x,O.y,-90);for(const p of O.pl.props)p.rotation.z+=dt*45;
  let cam;
  if(t<2.8)cam={x:-36,y:3,z:-80,tx:-12,ty:2.4,tz:-90};
  else if(t<8.4)cam={x:-34,y:5+Math.min(8,(t-2.8)*1.1),z:-78,tx:O.x,ty:O.y+1,tz:-90};
  else{cam=outroTower(O,dt,t-8.4);}
  G.dbg=cam;
  if(t>17.6)$('cutTitle').style.opacity=1;
  if(t>22)endOutro();
}
function endOutro(){
  if(G.state!=='cut')return;
  if(OUT){if(scene.fog)scene.fog.density=OUT.fog;if(OUT.dbr)for(const d of OUT.dbr)scene.remove(d.m);}OUT=null;G.dbg=null;
  if(cutEl)cutEl.style.display='none';
  G.state='play';startAct(5);
}
function nextAct(){if(G.act>=2){halfEnd();return;}sfx('gate');startAct(G.act+1);}
function halfEnd(){
  if(G.state==='win')return;G.state='win';
  try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}
  $('winTitle').textContent='Fine della prima metà';
  $('winTxt').textContent='Zero e i suoi alleati hanno compiuto la prima grande missione di sabotaggio. Malakor ha capito che sono una minaccia reale e ora dà loro la caccia. Il 3° atto, con lo scontro finale, arriverà presto.';
  $('winStats').innerHTML='<div><b>'+G.stats.kills+'</b>nemici eliminati</div><div><b>'+G.stats.head+'</b>headshot</div><div><b>'+gUnlocked()+'/4</b>granate sbloccate</div>';
  $('win').classList.add('on');setMusic('amb');
}
function showBossBar(v){$('boss').style.display=v?'block':'none';}
function die(msg){
  if(P.dead||(G.dev&&G.devGod))return;P.dead=true;G.state='dead';if(G.act===0)bkFx(0);
  try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}
  $('deadTitle').textContent='Missione fallita';$('deadTxt').textContent=msg;$('dead').classList.add('on');setMusic('amb');
}
function winGame(){
  if(G.state==='win')return;G.state='win';
  try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}
  $('winStats').innerHTML=G.winHtml||'<div><b>'+G.stats.kills+'</b>nemici eliminati</div><div><b>'+G.stats.head+'</b>headshot</div><div><b>'+gUnlocked()+'/4</b>granate sbloccate</div>';G.winHtml=null;
  $('win').classList.add('on');setMusic('amb');
}
function ensureLock(){
  if(G.noLock)return;try{$('c').requestPointerLock();}catch(e){}
  setTimeout(()=>{if(G.state==='play'&&!document.pointerLockElement&&!G.noLock){G.state='pause';$('pause').classList.add('on');}},350);
}
