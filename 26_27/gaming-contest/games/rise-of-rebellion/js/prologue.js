'use strict';
/* ====== prologue.js — Prologo: il Bastione Sotterraneo ====== */
/* ============================================================================================
   PROLOGO · IL BASTIONE SOTTERRANEO (atto 0) — prima dell'aereo che porta Zero in Oregon
   Area 1: alloggi, laboratorio, sala comando (3 terminali, Elena, piastrina, banco da lavoro spento)
   Area 2: corridoio centrale sotto attacco (detriti, travi, cassa d'armi, ondate), sala generatori
   Area 3: hangar (torretta da distruggere con la granata, effetto Reset progressivo, imbarco)
   ============================================================================================ */
const BK={half:84,n:5,wall:0x353a3f,wall2:0x474d54,col:0x24282b,ceil:0x15181a,acc:0x33d4e4,lamp:0xcfe8ff,sky:0x06080a};
const BKH=5.4,BKHH=13,BKW={bt:'wall',col:0xffffff,o:{tu:4,tv:7}};
let BKI=[],PRO=null,BKX=null,BKUI=null;
const BKLOG=[
 {id:'LOG 01',t:'Il progetto Reset',sub:'ARCHIVIO INGEGNERIA · RESPONSABILE: K. · CLASSIFICATO',p:[
  'Giorno 214. Il prototipo dei Comandi di Reset funziona: un impulso a banda stretta che isola un singolo ricordo e lo scioglie senza lasciare cicatrici. Il generale Malakor lo chiama «una cura per il dolore». Io ho firmato ogni schema: il nucleo centrale, in Oregon, l\'ho progettato io.',
  'Giorno 261. Per estendere l\'impulso a un\'intera città basta un solo ripetitore. Ho consegnato i calcoli stamattina. Nessuno mi ha fatto domande: qui nessuno ne fa.']},
 {id:'LOG 02',t:'Il tradimento',sub:'DIARIO PERSONALE · SALA COMANDO',p:[
  'Giorno 302. Ho trovato l\'ordine d\'uso. Malakor non vuole curare nessuno: il Reset cancella chi sa, chi protesta, chi ricorda. Un\'intera città che dimentica di essere stata libera. Nei registri del quartiere nord c\'è scritto «mai abitato».',
  'Giorno 305. Ho copiato i piani del nucleo su una scheda e ho lasciato la postazione. La Ribellione mi ha accolto: Elena ha fatto finta di non riconoscere il mio nome. Da oggi Kael l\'ingegnere non esiste più.',
  'Giorno 311. Una nuova onda di Reset è imminente. Il nucleo si distrugge solo da dentro, in Oregon, e chi lo fa resterà vicino all\'impulso: perderà tutto. Mi sono offerto io.']},
 {id:'LOG 03',t:'Lettere a me stesso',sub:'TERMINALE PERSONALE · ALLOGGIO 7',p:[
  'Se stai leggendo questo, il Reset è passato e non sai chi sei. Va bene. Ti chiamavi Kael. Eri un ingegnere, e hai costruito la cosa che ti ha cancellato.',
  'Ricorda solo questo: il nucleo è in Oregon, sotto il palazzo. Fidati di Elena. Se qualcuno ti chiama «Zero», è perché quel nome l\'ho scelto io: è quello che resta quando togli tutto.',
  'Non cercare di ricordare. Ripara.']}
];
Object.assign(DLG,{
 0:[['Elena','#ffb84a','Zero, sei sveglio? Tra poco partiamo per l\'Oregon. Prima fai un giro di ricognizione: laboratorio, alloggio e sala comando. Leggi i terminali: ti serviranno.'],
    ['Zero','#e8e2d0','Ricevuto. Mi guardo intorno e poi vengo da te.']],
 'p.1':[['Elena','#ffb84a','Questa è la tua piastrina... la tua vecchia vita. Dopo il Reset sarà l\'unica cosa a dirti chi eri.'],
    ['Zero','#e8e2d0','Tienila tu, Elena. Così qualcuno ricorderà Kael.'],
    ['Elena','#ffb84a','Lo farò. Ora vai alla pista: l\'aereo è pronto al decollo. Aspetta... che cos\'è questo rumore?'],
    ['Voce radio','#ff5a4a','ALLARME! Intrusione al livello 2! I portelloni stanno cedendo!']],
 'p.2':[['Elena','#ffb84a','Hanno forzato le porte! Resisti nel corridoio, io sigillo la sala comando.']],
 'p.3':[['Elena','#ffb84a','Il generatore è in sovraccarico: il portellone è rimasto senza energia. Riattiva i tre interruttori nella sala generatori, a nord del corridoio.'],
    ['Zero','#e8e2d0','Vado. Tenete duro.']],
 'p.4':[['Elena','#ffb84a','Energia ripristinata! Il portellone d\'uscita si apre: l\'aereo ti aspetta fuori, sulla pista.']],
 'p.5':[['Elena','#ffb84a','Una torretta automatica presidia la pista! Serve una granata, ragazzo: è l\'unica cosa in grado di fermarla.'],
    ['Zero','#e8e2d0','Sta partendo l\'impulso locale... mi pulsano le tempie. Devo sbrigarmi.']],
 'p.6':[['Zero','#e8e2d0','Il mio nome... come mi chiamavo? Kael? Non importa. Devo salire a bordo.']]
});
ACTS[0]={name:'Il Bastione Sotterraneo',sky:0x06080a,fog:.014,ground:0x24282b,bld:0x353a3f,hemiS:0xbfd6e0,hemiG:0x1a1c20,sunC:0xcfe8ff,sunI:.12,init:0,cap:0,elite:0,allies:0};

/* ---------- interfaccia del prologo (terminale, schermo nero, allarme, effetto Reset) ---------- */
function bkPortrait(pc){const g=pc.getContext('2d');
    const R=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    R('#16242b',0,0,26,26);R('#1d3340',0,0,26,9);R('#0f1a1f',0,20,26,6);
    R('#3c4f5a',3,19,20,7);R('#23282b',8,19,10,7);R('#ffb84a',19,21,2,2);   // giacca, gilet, gradi
    R('#b98466',11,16,4,4);                                                     // collo
    R('#7a2f1c',6,5,14,6);R('#7a2f1c',5,8,3,9);R('#7a2f1c',18,8,3,9);R('#7a2f1c',20,10,3,9);   // capelli rossi e coda
    R('#cf9f84',8,8,10,10);R('#cf9f84',9,18,8,1);                              // viso
    R('#7a2f1c',8,8,10,2);R('#7a2f1c',8,8,2,4);                                 // frangia
    R('#1a1c1b',10,12,2,1);R('#1a1c1b',14,12,2,1);                              // occhi
    R('#fff',10,11,2,1);R('#fff',14,11,2,1);R('#9a5a48',11,16,4,1);             // sclera, bocca
    R('#a8604f',17,12,1,4);                                                     // cicatrice
    R('#33d4e4',7,12,1,1);R('#222',6,11,1,5);R('#222',6,15,3,1);}
function bkUI(){
  if(BKUI)return BKUI;
  const st=document.createElement('style');st.textContent=`
  #bkTerm{position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);width:min(660px,90vw);max-height:76vh;overflow:auto;z-index:30;background:rgba(2,14,8,.94);border:1px solid #3dff7a;box-shadow:0 0 28px rgba(61,255,122,.28),inset 0 0 40px rgba(61,255,122,.07);color:#8dffb0;font:14px/1.55 "Courier New",monospace;padding:18px 22px;display:none;pointer-events:none;text-shadow:0 0 6px rgba(61,255,122,.5)}
  #bkTerm h3{margin:0 0 2px;font-size:15px;letter-spacing:.16em;color:#d6ffe2}#bkTerm small{display:block;opacity:.65;margin-bottom:12px;letter-spacing:.08em;font-size:11px}
  #bkTerm p{margin:0 0 10px}#bkTerm em{display:block;margin-top:10px;font-style:normal;opacity:.7;font-size:12px;text-align:right}
  #bkBlack{position:fixed;inset:0;background:#000;z-index:60;display:none;opacity:0;transition:opacity 1.4s;color:#e8e2d0;align-items:center;justify-content:center;text-align:center;font:italic 22px/1.7 Georgia,serif;padding:0 8vw}
  #bkBlack span{opacity:0;transition:opacity 1.2s}#bkBlack span.on{opacity:1}
  #bkRed{position:fixed;inset:0;z-index:4;pointer-events:none;background:radial-gradient(ellipse at center,rgba(255,20,10,0) 32%,rgba(255,20,10,.6) 100%);opacity:0}
  #bkGl{position:fixed;inset:0;z-index:6;pointer-events:none;opacity:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 3px);mix-blend-mode:overlay}
  body.bkUn .wp .ic,body.bkUn .wp .wname,body.bkUn .wp .am,body.bkUn .wp .tk,body.bkUn #cross{visibility:hidden}
  body.bkUn #tokHud{display:none}
  #dlg #bkPort{display:none;position:absolute;left:-84px;bottom:0;width:78px;height:78px;border:2px solid #ffb84a;background:#0b1013;image-rendering:pixelated;box-shadow:0 0 14px rgba(255,184,74,.35)}
  #dlg.el #bkPort{display:block}#dlg.el{border-left:0;border-bottom:3px solid #ffb84a;background:rgba(10,14,16,.9);margin-left:42px}
  #dlg.el b::after{content:'COMANDANTE DELLA BASE';display:block;font-size:9px;letter-spacing:.24em;opacity:.7;margin-top:1px;color:#aeb7bb}
  #dlg.el.glt{background:rgba(10,14,16,.9)}#dlg.el.glt span{opacity:1;transform:none;text-shadow:none}
  @media(max-width:700px){#dlg #bkPort{left:6px;top:-70px;bottom:auto;width:62px;height:62px}#dlg.el{margin-left:0}}
  #bkNpc{position:fixed;left:50%;bottom:7%;transform:translateX(-50%);width:min(700px,95vw);z-index:31;display:none;gap:16px;padding:16px 18px;background:rgba(8,12,14,.98);border:1px solid #ffb84a;box-shadow:0 0 26px rgba(255,184,74,.22);color:#e9edef;font-family:var(--body,sans-serif)}
  #bkNpc.on{display:flex}#bkNpc canvas{flex:none;width:104px;height:104px;image-rendering:pixelated;border:2px solid #ffb84a;background:#0b1013;align-self:flex-start}
  #bkNpc .b{flex:1;min-width:0}#bkNpc .nm{font:700 15px var(--display,sans-serif);letter-spacing:.16em;color:#ffb84a}#bkNpc .rl{font-size:10px;letter-spacing:.24em;color:#8d989e;margin:2px 0 8px}
  #bkNpc p{margin:0 0 12px;font-size:15px;line-height:1.5;min-height:3em}
  #bkNpc .o{display:flex;flex-direction:column;gap:6px}#bkNpc button{text-align:left;background:rgba(255,184,74,.08);color:#e9edef;border:1px solid rgba(255,184,74,.45);padding:9px 12px;font:600 13px var(--body,sans-serif);cursor:pointer}
  #bkNpc button:hover,#bkNpc button:focus-visible{background:rgba(255,184,74,.22);outline:none}#bkNpc button[disabled]{opacity:.35;cursor:default}#bkNpc button b{color:#ffb84a;margin-right:8px}
  @media(max-width:560px){#bkNpc{padding:10px;gap:10px;bottom:3%}#bkNpc canvas{width:64px;height:64px}#bkNpc p{font-size:13px}#bkNpc button{padding:7px 9px;font-size:12px}}
  #bkNpc{max-height:calc(100vh - 12px);max-height:calc(100dvh - 12px);overflow-y:auto;overscroll-behavior:contain}
  @media(max-height:480px){
  #bkNpc{bottom:6px;width:min(640px,96vw);padding:8px 10px;gap:10px}
  #bkNpc canvas{width:58px;height:58px}
  #bkNpc .nm{display:inline;font-size:13px}#bkNpc .rl{display:inline;margin:0 0 0 8px;font-size:9px;letter-spacing:.16em}
  #bkNpc p{margin:5px 0 7px;font-size:12.5px;line-height:1.35;min-height:0}
  #bkNpc .o{display:grid;grid-template-columns:1fr 1fr;gap:5px}
  #bkNpc button{padding:6px 8px;font-size:12px;min-height:32px}}
`;
  document.head.appendChild(st);
  const mk=(id,tag)=>{const e=document.createElement(tag||'div');e.id=id;document.body.appendChild(e);return e;};
  const np=mk('bkNpc');np.innerHTML='<canvas id="bkNpcP" width="26" height="26"></canvas><div class="b"><div class="nm">ELENA</div><div class="rl">COMANDANTE DELLA BASE</div><p id="bkNpcT"></p><div class="o" id="bkNpcO"></div></div>';bkPortrait($('bkNpcP'));
  for(const ev of['pointerdown','touchstart','mousedown','click'])np.addEventListener(ev,e=>e.stopPropagation());
  window.addEventListener('keydown',e=>{if(!bkNpcOpen())return;const m=/^Digit([1-4])$/.exec(e.code);
    if(m){bkNpcChoose(+m[1]-1);}else if(e.code==='KeyE'||e.code==='Escape'||e.code==='Enter'){bkNpcClose();}else return;
    e.preventDefault();e.stopImmediatePropagation();},true);
  mk('bkTerm');mk('bkBlack');mk('bkRed');mk('bkGl');
  const sv=document.createElement('div');sv.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  sv.innerHTML='<svg width="0" height="0"><filter id="bkCA" color-interpolation-filters="sRGB" x="-5%" y="-5%" width="110%" height="110%"><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/><feOffset id="bkCAr" in="r" dx="0" dy="0" result="ro"/><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/><feOffset id="bkCAb" in="b" dx="0" dy="0" result="bo"/><feBlend in="ro" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="bo" mode="screen"/></filter></svg>';
  document.body.appendChild(sv);
  /* scheda dialogo di Elena: ritratto pixel-art + nome + ruolo */
  const dl=$('dlg');if(dl){const pc=document.createElement('canvas');pc.id='bkPort';pc.width=pc.height=26;dl.appendChild(pc);bkPortrait(pc);}
  new MutationObserver(()=>{const w=($('dlgWho').textContent||'').toLowerCase()==='elena'&&G.act===0,d=$('dlg');
    d.classList.toggle('el',w);if(w){d.classList.remove('rad');d.style.borderBottomColor='#ffb84a';}}).observe($('dlgWho'),{childList:true,characterData:true,subtree:true});
  BKUI={fk:'',term:$('bkTerm'),black:$('bkBlack'),red:$('bkRed'),gl:$('bkGl'),caR:$('bkCAr'),caB:$('bkCAb')};return BKUI;
}
/* ===== INDICATORI di interazione: sopra ogni oggetto utilizzabile un cartellino col tasto (E / USA, Z per le travi) e una freccia che oscilla ===== */
function bkKey(id){try{return G.mode==='mobile'?(id==='pr'?'POSA':'USA'):kl(id==='pr'?'pr':'us');}catch(e){return id==='pr'?'Z':'E';}}
const BKMT={};
function bkMkTex(col,key){
  const k=col+'|'+key;if(BKMT[k])return BKMT[k];
  const cv=document.createElement('canvas');cv.width=128;cv.height=160;const g=cv.getContext('2d');
  const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
  g.shadowColor=col;g.shadowBlur=14;g.fillStyle='rgba(8,12,14,.88)';g.strokeStyle=col;g.lineWidth=6;rr(14,8,100,88,18);g.fill();g.stroke();
  g.shadowBlur=0;g.fillStyle=col;g.beginPath();g.moveTo(40,104);g.lineTo(88,104);g.lineTo(64,148);g.closePath();g.fill();   /* freccia verso l'oggetto */
  g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font='bold '+(key.length>2?34:key.length>1?44:62)+'px Arial,sans-serif';g.fillText(key,64,53);
  return BKMT[k]=new THREE.CanvasTexture(cv);
}
function bkMkMake(col,key){
  const m=new THREE.Sprite(new THREE.SpriteMaterial({map:bkMkTex(col,key),transparent:true,depthTest:false,toneMapped:false,fog:false}));
  m.scale.set(.6,.75,1);m.renderOrder=14;m.visible=false;world.add(m);return m;
}
function bkMarkers(dt){
  const X=BKX,p=PRO;if(!X||!p)return;
  X.mkT=(X.mkT||0)+dt;const t=X.mkT,show=G.state==='play'&&!bkTermOpen()&&!bkNpcOpen();
  const place=(sp,x,y,z,ph)=>{const d=hyp(x-P.x,z-P.z);const k=clamp(d*.045,.6,1.5);sp.position.set(x,y+Math.sin(t*3+ph)*.12,z);sp.scale.set(.6*k,.75*k,1);sp.visible=d<46;};
  for(let i=0;i<BKI.length;i++){const it=BKI[i];if(!it.mk)continue;
    const live=show&&(!it.on||it.on())&&!(it.log!=null&&p.logs[it.log]);   /* i terminali già letti non hanno più il cartellino */
    if(!it.sp){if(!live)continue;it.sp=bkMkMake(it.col||'#ffd23a',bkKey('us'));}
    if(!live){it.sp.visible=false;continue;}
    place(it.sp,it.mk[0],it.mk[1],it.mk[2],i);}
  /* travi: cartellino «Z» sopra ogni trave quando c'è l'allarme e ci si avvicina */
  for(const b of X.beams){
    const live=show&&p.st>=1&&p.st<4&&P.x<b.x+1&&P.x>b.x-26;
    if(!b.sp){if(!live)continue;b.sp=bkMkMake('#ffb84a',bkKey('pr'));}
    if(!live){b.sp.visible=false;continue;}
    place(b.sp,b.x,3.35,0,b.x);}
}
/* effetto del Comando di Reset locale: sfocatura, aberrazione cromatica, audio ovattato (r da 0 a 1) */
function bkFx(r){
  const U=bkUI(),c=$('c'),mob=G.mode==='mobile',k=Math.round(r*40)+(mob?'m':'d');
  if(U.fk!==k){U.fk=k;
    if(r<=.01){c.style.filter='';U.caR.setAttribute('dx','0');U.caB.setAttribute('dx','0');}
    else{c.style.filter=(!mob&&r>.18?'url(#bkCA) ':'')+'blur('+(r*(mob?1.3:2.4)).toFixed(2)+'px) saturate('+(1-.55*r).toFixed(2)+') contrast('+(1+.22*r).toFixed(2)+')';
      U.caR.setAttribute('dx',(r*6).toFixed(1));U.caB.setAttribute('dx',(-r*6).toFixed(1));}
    U.gl.style.opacity=r>.04?Math.min(.9,r*.95).toFixed(2):'0';
    if(AC&&mfilt)try{mfilt.frequency.setTargetAtTime(r>.02?450+20000*Math.pow(1-r,3):20000,AC.currentTime,.3);}catch(_){}}
}

/* ---------- costruzione del livello ---------- */
const bkSeg=(a,b,gaps,fn)=>{let c=a;for(const g of gaps.concat([[b,b]])){if(g[0]>c)fn(c,g[0]);c=Math.max(c,g[1]);}};
const bkLint=(cx,cz,w,d)=>BT.wall.box(cx,(3.3+BKH)/2,cz,w,BKH-3.3,d,0xffffff,BKW.o);   /* architrave sopra le aperture: niente vuoto fino al soffitto */
const bkWX=(z,xa,xb,gaps,h)=>{bkSeg(xa,xb,gaps||[],(p,q)=>addBox((p+q)/2,z,q-p,1.2,h||BKH,BKW,false));if(!h)for(const g of gaps||[])bkLint((g[0]+g[1])/2,z,g[1]-g[0],1.2);};
const bkWZ=(x,za,zb,gaps,h)=>{bkSeg(za,zb,gaps||[],(p,q)=>addBox(x,(p+q)/2,1.2,q-p,h||BKH,BKW,false));if(!h)for(const g of gaps||[])bkLint(x,(g[0]+g[1])/2,1.2,g[1]-g[0]);};
function bkDoor(x,z,len,horiz,col){
  const h=BKH-.15,m=new THREE.Mesh(geoBox,M(col||0x484e55));m.scale.set(horiz?len:.9,h,horiz?.9:len);m.position.set(x,h/2,z);m.castShadow=true;world.add(m);
  const st=mesh(geoBox,MB(0xd9402b),0,.9,0,horiz?len*.9:.94,.22,horiz?.94:len*.9,m);st.scale.set(horiz?.9:1.05,.06,horiz?1.05:.9);
  const c=addBox(x,z,horiz?len:.9,horiz?.9:len,BKH,null,false);
  return{x,z,len,horiz,mesh:m,col:c,open:false,t:0,h};
}
function bkOpen(d,quiet){
  if(!d||d.open)return;d.open=true;const i=cols.indexOf(d.col);if(i>=0)cols.splice(i,1);
  if(quiet){d.t=1;d.mesh.visible=false;return;}sfxAt('gate',d.x,d.z,.9);
}
function bkBreach(d,quiet){
  if(!d||d.open)return;bkOpen(d,true);if(quiet)return;
  explosionFx(d.x,1.6,d.z,5,0xffa040);sfxAt('boom',d.x,d.z,.9);P.shake=Math.max(P.shake,.35);noise(d.x,d.z,40);
  for(let i=0;i<7;i++)spawnPart(d.x+rnd(-1,1),rnd(.8,2.4),d.z+rnd(-1,1),rnd(-4,4),rnd(1,4),rnd(-4,4),rnd(.6,1.1),.14,0x5a5f66);
}
function bkItem(type,sub,x,z){
  const g=new THREE.Group();g.position.set(x,.55,z);
  if(type==='med'){mesh(geoBox,M(0xf2f2f2,{emissive:0x333333}),0,0,0,.5,.3,.5,g);mesh(geoBox,MB(0xd9402b),0,.16,0,.34,.03,.1,g);mesh(geoBox,MB(0xd9402b),0,.16,0,.1,.03,.34,g);}
  else if(type==='ammo'){   /* munizioni per pistola: scatola militare aperta con caricatori e cartucce in ottone */
    const OD=M(0x4d5a31,{emissive:0x10160a}),DK=M(0x2b3320),ST=M(0x2a2d31),BR=M(0xd2a93a,{emissive:0x4a3400}),CP=M(0xb87333,{emissive:0x2a1400});
    mesh(geoBox,OD,0,-.06,0,.62,.2,.4,g);mesh(geoBox,DK,0,.045,.19,.64,.05,.04,g);mesh(geoBox,DK,0,.045,-.19,.64,.05,.04,g);   /* corpo e bordo */
    mesh(geoBox,DK,-.31,-.06,0,.03,.22,.42,g);mesh(geoBox,DK,.31,-.06,0,.03,.22,.42,g);   /* rinforzi laterali */
    mesh(geoBox,MB(0xd9a21b),0,-.05,.205,.34,.09,.01,g);mesh(geoBox,M(0x1a1c1e),0,-.05,.212,.28,.015,.005,g);mesh(geoBox,M(0x1a1c1e),0,-.085,.212,.2,.012,.005,g);   /* etichetta */
    mesh(geoBox,ST,-.34,.0,0,.05,.05,.18,g);mesh(geoBox,ST,.34,.0,0,.05,.05,.18,g);   /* maniglie */
    for(const k of[-.17,.17]){mesh(geoBox,ST,k,.12,0,.11,.2,.2,g);mesh(geoBox,M(0x0d0e10),k,.23,0,.1,.03,.19,g);mesh(geoBox,MB(0xd9a21b),k,.14,.101,.05,.05,.005,g);}   /* due caricatori */
    for(let i=0;i<7;i++){const x=-.24+i*.08;mesh(geoCyl,BR,x,.075,.12,.026,.12,.026,g);mesh(geoSph,CP,x,.14,.12,.026,.04,.026,g);}   /* cartucce in fila davanti */
    for(let i=0;i<7;i++){const x=-.24+i*.08;mesh(geoCyl,BR,x,.075,-.12,.026,.12,.026,g);mesh(geoSph,CP,x,.14,-.12,.026,.04,.026,g);}
    const rg=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({toneMapped:false,color:0xffd25a,map:glowTex(),transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));rg.rotation.x=-Math.PI/2;rg.scale.set(1.5,1.5,1);rg.position.y=-.5;g.add(rg);   /* alone a terra */
    const bm=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0xffd25a,transparent:true,opacity:.07,depthWrite:false}));bm.scale.set(.16,2.2,.16);bm.position.y=1.1;g.add(bm);   /* raggio di luce */
  }
  else{const n=nadeMesh(sub);n.scale.setScalar(2.4);g.add(n);}
  world.add(g);items.push({type,sub,x,z,g,t:Math.random()*6});
}

/* ===== ELENA FISICA: modello 3D con viso, capelli, divisa e schermo olografico al polso; anello a terra e punto esclamativo ===== */
function bkElenaLook(m){
  const SK=0xcf9f84,SKD=0xb98466,HAIR=0x7a2f1c,HAIRD=0x5e2315,HAIRL=0x9a4624,CLOTH=0x3c4f5a,DK=0x15171a,AMB=0xffb84a,CY=0x33d4e4,inner=m.inner;
  const bx=(par,w,h,d,c,x,y,z,rx,ry,rz)=>{const o=mesh(geoBox,typeof c==='number'?M(c):c,x,y,z,w,h,d,par);if(rx||ry||rz)o.rotation.set(rx||0,ry||0,rz||0);return o;};
  /* via la testa "vuota" e il ciuffo generico di makeHuman: li rifaccio con tutti i dettagli */
  for(const c of inner.children.slice()){if(!c.isMesh)continue;
    if((Math.abs(c.position.y-1.68)<.002&&Math.abs(c.scale.x-.28)<.002)||(Math.abs(c.position.y-1.84)<.002&&Math.abs(c.scale.x-.3)<.002))inner.remove(c);}
  /* ---- testa: gruppo a parte, così può ruotare verso il giocatore ---- */
  const H=new THREE.Group();H.position.set(0,1.68,0);inner.add(H);
  bx(H,.28,.3,.28,SK,0,0,0);
  /* capelli: chioma a due livelli, nuca, lati, frangia sfilata e ciocche sul viso */
  bx(H,.31,.075,.31,HAIR,0,.178,0);bx(H,.25,.035,.25,0x8a3920,0,.2325,-.005);
  for(const sx of[-.07,0,.07])bx(H,.022,.006,.2,HAIRL,sx,.2515,-.005);
  bx(H,.31,.27,.075,HAIR,0,.04,-.15);
  for(const s of[-1,1])bx(H,.055,.2,.26,HAIR,s*.1575,.045,-.015);
  bx(H,.3,.045,.035,HAIR,0,.128,.152);bx(H,.16,.05,.035,HAIR,-.07,.098,.154,0,0,.3);
  bx(H,.045,.12,.035,HAIR,-.125,.07,.153);bx(H,.04,.07,.03,HAIR,.125,.09,.153);
  /* viso: sopracciglia, naso, guance, labbra, cicatrice e lentiggini */
  const eyes=[];
  for(const s of[-1,1]){
    bx(H,.085,.013,.014,HAIRD,s*.064,.083,.146,0,0,s*.05);
    const E=new THREE.Group();E.position.set(s*.062,.015,.145);H.add(E);eyes.push(E);   // occhio = gruppo a parte per l'ammiccamento
    bx(E,.07,.048,.012,M(0xeceff1,{emissive:0x2c2f31}),0,0,0);
    bx(E,.04,.046,.016,M(0x2a6b58,{emissive:0x06201a}),0,-.002,.006);
    bx(E,.018,.028,.016,M(0x0a0d0f),0,-.002,.01);
    bx(E,.009,.009,.012,MB(0xffffff),s*.008,.009,.0165);
    bx(E,.086,.014,.016,0x2a1410,0,.034,.004,0,0,s*.12);
  }
  bx(H,.028,.042,.026,0xc4947a,0,-.012,.151);bx(H,.042,.022,.03,0xc99a80,0,-.042,.152);
  bx(H,.068,.014,.014,0xa24c46,0,-.084,.145);bx(H,.052,.017,.014,0xb8615a,0,-.1,.145);for(const s of[-1,1])bx(H,.014,.012,.012,0x9a4540,s*.04,-.079,.145);
  bx(H,.01,.07,.012,0xa8574c,.097,-.034,.1455,0,0,-.2);bx(H,.026,.008,.01,0xa8574c,.097,-.016,.145);bx(H,.026,.008,.01,0xa8574c,.09,-.05,.145);
  for(const [fx,fy] of[[.03,-.02],[.052,-.032],[.07,-.018],[-.03,-.02],[-.052,-.032],[-.07,-.018]])bx(H,.01,.01,.008,0xb27a5c,fx,fy,.1435);
  /* auricolare con microfono (lato sinistro del viso) */
  bx(H,.045,.1,.1,0x1b1f22,-.192,0,-.005);bx(H,.012,.036,.036,MB(CY),-.218,0,-.005);
  const bm=bx(H,.011,.011,.172,0x1b1f22,-.1325,-.0425,.095);bm.rotation.order='YXZ';bm.rotation.set(.387,.808,0);
  bx(H,.02,.02,.016,0x1b1f22,-.078,-.074,.155);
  /* coda di cavallo (gruppo a parte: ondeggia) con fermaglio ambra */
  const PG=new THREE.Group();PG.position.set(0,.095,-.185);H.add(PG);
  bx(PG,.1,.055,.07,MB(AMB),0,0,0);bx(PG,.11,.15,.09,HAIR,0,-.105,-.01);bx(PG,.095,.15,.08,0x6e2a19,0,-.25,-.025);bx(PG,.066,.12,.06,HAIRD,0,-.375,-.04);
  PG.rotation.x=-.12;mergeParts(PG);mergeParts(H);
  /* ---- collo, colletto, divisa ---- */
  bx(inner,.12,.09,.12,SKD,0,1.535,0);
  bx(inner,.3,.065,.05,CLOTH,0,1.535,-.12);for(const s of[-1,1]){bx(inner,.05,.06,.22,CLOTH,s*.125,1.53,-.01);bx(inner,.085,.055,.035,CLOTH,s*.076,1.52,.118,0,-s*.4,0);}
  bx(inner,.1,.06,.02,0x1a1d1f,0,1.49,.17);
  bx(inner,.014,.44,.012,0x4a5258,0,1.27,.196);
  for(const s of[-1,1]){bx(inner,.14,.09,.025,0x2c3236,s*.17,1.12,.2);bx(inner,.02,.02,.012,MB(AMB),s*.17,1.105,.216);
    bx(inner,.19,.035,.22,0x20262a,s*.33,1.538,0);bx(inner,.1,.012,.05,MB(AMB),s*.33,1.558,.04);}
  bx(inner,.12,.05,.014,0xdfe3e5,-.2,1.4,.2);bx(inner,.07,.014,.006,0x20252a,-.2,1.4,.209);                 // targhetta col nome
  bx(inner,.09,.09,.03,MB(AMB),.21,1.4,.2);bx(inner,.05,.014,.032,0x15171a,.21,1.4,.2);                     // gradi
  bx(inner,.1,.2,.12,0x1d1f21,-.31,.78,.04);bx(inner,.04,.075,.09,0x2a2d30,-.31,.92,.04);bx(inner,.12,.03,.14,0x111214,-.31,.7,.04);   // fondina con pistola
  bx(inner,.08,.09,.06,0x2b3036,.22,.9,.2);bx(inner,.08,.09,.06,0x2b3036,.34,.9,.1);                         // marsupi
  bx(inner,.26,.24,.08,0x2a2f33,0,1.22,-.2);bx(inner,.014,.42,.014,0x111111,.1,1.56,-.22);bx(inner,.03,.03,.02,MB(CY),-.08,1.3,-.245);   // radio sulla schiena
  /* ---- braccia rifatte: spalla + gomito (avambraccio snodato), mani guantate ---- */
  const arms=[];
  for(const [A,s] of[[m.armL,-1],[m.armR,1]]){
    for(const c of A.children.slice())A.remove(c);
    bx(A,.16,.32,.16,CLOTH,0,-.16,0);bx(A,.185,.08,.185,DK,0,-.04,0);
    const E=new THREE.Group();E.position.set(0,-.32,0);E.rotation.order='YXZ';A.add(E);
    bx(E,.145,.2,.145,CLOTH,0,-.1,0);bx(E,.16,.045,.16,DK,0,-.205,0);bx(E,.14,.1,.14,SK,0,-.275,.005);bx(E,.15,.05,.15,DK,0,-.25,0);
    arms.push(E);
  }
  const eL=arms[0],eR=arms[1];
  /* sinistra del disegno (x<0): avambraccio alzato davanti al petto con il dispositivo da polso */
  m.armL.rotation.set(-.6,0,-.14);eL.rotation.set(-1.45,.2,0);
  bx(eL,.105,.09,.034,DK,0,-.165,.087);bx(eL,.07,.05,.012,MB(AMB),0,-.165,.108);bx(eL,.015,.015,.05,MB(CY),.03,-.2,.1);
  /* destra (x>0): mano sul fianco */
  m.armR.rotation.set(-.2,0,.55);eR.rotation.set(-.2,0,-1.2);
  mergeParts(eL);mergeParts(eR);
  /* ---- schermo olografico accanto al viso (si disegna in bkHoloDraw) ---- */
  const hc=document.createElement('canvas');hc.width=160;hc.height=100;
  const htex=new THREE.CanvasTexture(hc);
  const hm=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({map:htex,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,blending:THREE.AdditiveBlending}));
  hm.scale.set(.31,.194,1);hm.position.set(-.34,1.55,.52);hm.rotation.y=.3;hm.renderOrder=13;hm.visible=false;inner.add(hm);
  return{H,PG,eyes,hm,htex,hg:hc.getContext('2d'),t:0,ho:0,hq:0,hy:0,bt:2.5,bl:0,y0:0,bk:0};
}
function bkHoloDraw(L,pend){
  const g=L.hg,t=L.t,W=160,Hh=100;g.clearRect(0,0,W,Hh);
  const A='255,184,74',C='80,225,240';
  g.fillStyle='rgba('+A+',.13)';g.fillRect(0,0,W,Hh);
  g.strokeStyle='rgba('+A+',.95)';g.lineWidth=2;g.strokeRect(2,2,W-4,Hh-4);
  g.lineWidth=3;for(const [x,y,dx,dy] of[[2,2,1,1],[W-2,2,-1,1],[2,Hh-2,1,-1],[W-2,Hh-2,-1,-1]]){g.beginPath();g.moveTo(x+dx*16,y);g.lineTo(x,y);g.lineTo(x,y+dy*16);g.stroke();}
  g.fillStyle='rgba('+A+',.95)';g.fillRect(10,9,46,6);g.fillStyle='rgba('+A+',.45)';g.fillRect(60,9,30,6);g.fillStyle='rgba('+C+',.9)';g.fillRect(134,9,16,6);
  const cx=40,cy=58,r=27;
  g.strokeStyle='rgba('+C+',.9)';g.lineWidth=2;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
  g.lineWidth=1;g.beginPath();g.arc(cx,cy,r*.55,0,7);g.stroke();g.beginPath();g.moveTo(cx-r,cy);g.lineTo(cx+r,cy);g.moveTo(cx,cy-r);g.lineTo(cx,cy+r);g.stroke();
  const sw=t*2.2,ex=cx+Math.cos(sw)*r,ey=cy+Math.sin(sw)*r,gr=g.createLinearGradient(cx,cy,ex,ey);gr.addColorStop(0,'rgba('+C+',0)');gr.addColorStop(1,'rgba('+C+',.95)');
  g.strokeStyle=gr;g.lineWidth=3;g.beginPath();g.moveTo(cx,cy);g.lineTo(ex,ey);g.stroke();
  [[.5,.3],[-.35,.55],[.15,-.6]].forEach((q,i)=>{g.globalAlpha=.35+.65*(.5+.5*Math.sin(t*3+i*2));g.fillStyle='rgba('+A+',1)';g.fillRect(cx+q[0]*r-2,cy+q[1]*r-2,4,4);});g.globalAlpha=1;
  for(let i=0;i<5;i++){const y=30+i*13,w=24+46*(.5+.5*Math.sin(t*1.7+i*1.9));g.fillStyle='rgba('+A+',.22)';g.fillRect(78,y,72,6);g.fillStyle='rgba('+(i===1?C:A)+',.95)';g.fillRect(78,y,w,6);}
  if(pend){g.fillStyle='rgba('+A+',.95)';g.font='700 22px sans-serif';g.textAlign='right';g.fillText('!',150,Hh-8);g.textAlign='left';}
  L.htex.needsUpdate=true;
}
/* ogni frame: Elena si volta verso di te, la testa ti segue, ammicca, la coda ondeggia, lo schermo olografico si accende da vicino */
function bkElenaLive(dt){
  const X=BKX,a=X&&X.elena,L=a&&a.look;if(!L)return;
  const dx=P.x-a.x,dz=P.z-a.z,d=hyp(dx,dz),p=PRO;L.t+=dt;
  const act=p.st===0&&G.state==='play',near=act&&d<7.5,want=Math.atan2(dx,dz);
  let da=(near?want:L.y0)-a.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));a.yaw+=da*(1-Math.exp(-dt*2.2));
  const rel=Math.atan2(Math.sin(want-a.yaw),Math.cos(want-a.yaw)),th=(act&&d<14)?clamp(rel,-.95,.95):0;
  L.hy+=(th-L.hy)*(1-Math.exp(-dt*7));L.H.rotation.y=L.hy;
  L.H.rotation.x=lerp(L.H.rotation.x,near?.04:0,Math.min(1,dt*3));
  L.PG.rotation.x=-.12+Math.sin(L.t*1.7)*.035+Math.abs(th-L.hy)*.6;L.PG.rotation.z=Math.sin(L.t*1.1+1)*.045-clamp(th-L.hy,-.3,.3)*.5;
  L.bt-=dt;if(L.bt<=0){L.bl=.17;L.bt=rnd(2.6,6);}
  if(L.bl>0){L.bl=Math.max(0,L.bl-dt);const k=Math.sin((1-L.bl/.17)*Math.PI);for(const e of L.eyes)e.scale.y=Math.max(.08,1-k*.95);}
  else if(L.eyes[0].scale.y!==1)for(const e of L.eyes)e.scale.y=1;
  const on=act&&d<16;L.ho=lerp(L.ho,on?1:0,Math.min(1,dt*5));L.hm.visible=L.ho>.02;
  if(L.hm.visible){L.hm.material.opacity=.9*L.ho*(.88+.12*Math.sin(L.t*23));L.hq-=dt;if(L.hq<=0){L.hq=.17;bkHoloDraw(L,p.tagGot&&!p.gave);}}
}
function bkElenaHud(a){
  const ex=document.createElement('canvas');ex.width=ex.height=64;const eg=ex.getContext('2d');eg.fillStyle='#ffb84a';eg.shadowColor='#ffb84a';eg.shadowBlur=10;eg.beginPath();eg.moveTo(24,6);eg.lineTo(40,6);eg.lineTo(36,38);eg.lineTo(28,38);eg.closePath();eg.fill();eg.beginPath();eg.arc(32,50,5.5,0,7);eg.fill();
  const mk=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(ex),transparent:true,depthTest:false,toneMapped:false}));mk.scale.set(.5,.5,1);mk.renderOrder=14;mk.visible=false;world.add(mk);
  let ring=null;try{ring=new THREE.Mesh(new THREE.RingGeometry(.95,1.1,48),new THREE.MeshBasicMaterial({color:0xffb84a,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));ring.rotation.x=-Math.PI/2;ring.position.set(a.x,.05,a.z);world.add(ring);}catch(e){}
  BKX.eh={mk,ring,t:0};
}
function bkElenaHudUpdate(dt){
  const X=BKX,E=X.eh,a=X.elena,p=PRO;if(!E||!a)return;
  E.t+=dt;
  E.mk.visible=p.st===0&&p.tagGot&&!p.gave;E.mk.position.set(a.x,3.45+Math.sin(E.t*3)*.1,a.z);
  if(E.ring){E.ring.visible=p.st===0;const k=1+.07*Math.sin(E.t*3);E.ring.scale.set(k,k,1);E.ring.material.opacity=.35+.25*(.5+.5*Math.sin(E.t*3));}
}
function bkElena(x,z,yaw){
  const m=makeHuman({kind:'elena',pants:0x2a2f33,cloth:0x3c4f5a,vest:0x23282b,arm:0x3c4f5a,skin:0xcf9f84,hair:0x7a2f1c,helmet:null,boots:0x1a1c1b});
  m.gun.visible=false;
  const L=bkElenaLook(m);L.y0=yaw;
  const col=0xffb84a,a={kind:'ally',name:'Elena',role:'combat',x,z,yaw,hp:999,hpMax:999,stance:0,stV:0,m,walk:0,cd:0,burstLeft:0,pause:.5,tgt:null,perT:0,down:false,respT:0,cover:null,coverT:0,spd:0,acc:col,idx:1,hitT:0,caged:true,look:L};
  world.add(m.g);a.blob=makeBlob(1.25);world.add(a.blob);
  a.tag=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,map:plateFor('ELENA','COMANDANTE DELLA BASE','#ffb84a','rook'),depthTest:false,transparent:true}));a.tag.scale.set(1.9,.55,1);a.tag.renderOrder=12;world.add(a.tag);
  a.abg=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,map:barBgT,transparent:true,depthTest:false}));a.abg.visible=false;world.add(a.abg);
  a.afg=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,color:col,depthTest:false}));a.afg.visible=false;world.add(a.afg);
  a.dn=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,transparent:true,depthTest:false}));a.dn.visible=false;world.add(a.dn);a.dnS=-1;
  allies.push(a);return a;
}
function bkTurret(x,z){
  const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
  mesh(geoBox,M(0x2b2f33),0,.55,0,2.4,1.1,2.4,g);mesh(geoBox,MB(0xd9a21b),0,.12,1.21,2.2,.12,.02,g);mesh(geoCyl,M(0x3a3f44),0,1.25,0,.85,.4,.85,g);
  const head=new THREE.Group();head.position.set(0,1.75,0);g.add(head);
  mesh(geoBox,M(0x4a5056),0,0,0,1.2,.75,1.35,head);mesh(geoBox,M(0x1d2023),.3,-.02,1.1,.2,.2,1.1,head);mesh(geoBox,M(0x1d2023),-.3,-.02,1.1,.2,.2,1.1,head);
  mesh(geoBox,M(0x2b2f33),0,.48,-.1,.7,.22,.7,head);const eye=mesh(geoBox,MB(0xff2a1a),0,.12,.7,.5,.12,.04,head);
  const col=addBox(x,z,2.4,2.4,1.3,null,false);
  return{x,z,g,head,eye,col,hp:160,cd:1,burst:0,dead:false,ry:0,on:false};
}
/* esplosioni (granata/barile) che danneggiano la torretta */
function bkBlast(x,z,R,k){
  const t=BKX&&BKX.turret;if(!t||t.dead||!t.on)return;
  const d=hyp(t.x-x,t.z-z);if(d>=R)return;t.hp-=330*k*(1-d/R);t.eye.material.color.setHex(0xffb04a);
  if(t.hp<=0)bkTurretDie();
}
function bkTurretDie(){
  const t=BKX.turret;if(t.dead)return;t.dead=true;PRO.tur=1;
  explosionFx(t.x,1.6,t.z,9,0xffa040);sfxAt('boom',t.x,t.z,1.2);P.shake=Math.max(P.shake,.5);
  for(let i=0;i<4;i++)fxSmoke(t.x+rnd(-.8,.8),1.2+i*.3,t.z+rnd(-.8,.8),1.1,true,FXR(2.5,4));
  t.eye.material=MB(0x201010);t.head.rotation.x=.45;t.head.position.y=1.4;
  toast('Torretta distrutta!','ok');sfx('mission');
  if(PRO.st===5){PRO.st=6;BKX.board=true;}
}

function buildBunker(){
  const cp=G.proCP|0;bkUI();bkFx(0);SEED=977;DEC=true;clearWorld();
  HALF=BK.half;SPAWN.x=-68;SPAWN.z=-26;GATE.x=0;GATE.z=HALF-4;
  scene.background=RAWC(BK.sky);scene.fog=new THREE.FogExp2(0xffffff,.013);scene.fog.color.copy(scene.background);
  hemi.color.setHex(0xbfd6e0);hemi.groundColor.setHex(0x1a1c20);sun.color.setHex(0xcfe8ff);
  renderer.toneMappingExposure=1.15;hemi.intensity=.72;sun.intensity=.12;G.sunDir=SUNDEF;
  PRO={cp,st:0,logs:[0,0,0],lab:0,tagGot:0,gave:0,crate:0,w1:0,w1t:0,kb:0,br:0,tur:0,t:0,rst:0,hangT:0,alarm:0,sirT:0,debT:2,gT:0,ending:0,hints:{},wk:0,sp:0};
  BKX={doors:{},beams:[],deb:[],turret:null,board:false,ext:null,hl:[],beac:[],lights:{},fire:[],crate:null,tagG:null,elena:null,ca:null};
  BKI=[];G.unarmed=true;G.ext=null;
  addItemFn=(t,sub,x,z)=>bkItem(t,sub,x,z);
  const gm=new THREE.Mesh(geoPlane,groundMat(0,true,BK,null));gm.rotation.x=-Math.PI/2;gm.scale.set(520,520,1);gm.receiveShadow=true;world.add(gm);
  const D=(c,x,y,z,sx,sy,sz)=>BT.det.box(x,y,z,sx,sy,sz,c),GL=(c,x,y,z,sx,sy,sz)=>BT.glow.box(x,y,z,sx,sy,sz,c);
  const SOL=(x,z,w,d,h,c,low)=>addBox(x,z,w,d,h,{bt:'det',col:c},!!low);
  const PL=(c,i,r,x,y,z)=>{const l=new THREE.PointLight(c,i,r);l.position.set(x,y,z);world.add(l);return l;};
  const mon=(x,y,z,w,h,ry,seed,col)=>{const m=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({map:tcache('bkm'+seed+col,()=>paint(128,80,q=>{q.fillStyle='#02100a';q.fillRect(0,0,128,80);q.fillStyle=col;q.font='7px monospace';
     for(let i=0;i<9;i++){let s='';const n=6+((seed*7+i*13)%14);for(let k=0;k<n;k++)s+='0123456789ABCDEF'[(seed*31+i*17+k*5)%16];q.globalAlpha=.5+((i+seed)%3)*.18;q.fillText(s,6,10+i*8);}q.globalAlpha=1;q.strokeStyle=col;q.strokeRect(2,2,124,76);})),toneMapped:false}));
     m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.y=ry||0;world.add(m);const bk=new THREE.Mesh(geoBox,M(0x15181b));bk.scale.set(w+.14,h+.14,.06);bk.position.set(x-Math.sin(ry||0)*.04,y,z-Math.cos(ry||0)*.04);bk.rotation.y=ry||0;world.add(bk);return m;};
  const term=(x,z,ry,seed)=>{SOL(x,z,.9,.7,1.05,0x2a2f33,true);D(0x15181b,x,1.2,z,.95,.12,.75);mon(x+Math.sin(ry)*.34,1.62,z+Math.cos(ry)*.34,.82,.5,ry,seed,'#3dff7a');GL(0x3dff7a,x+Math.sin(ry)*.4,1.1,z+Math.cos(ry)*.4,.5,.02,.02);};
  /* --- pareti --- */
  bkWZ(-76,-44,22);bkWX(-44,-76,-12);bkWX(22,-76,-12);bkWZ(-12,-44,22,[[-5,5]]);bkWX(-14,-76,-12,[[-58,-54],[-34,-28]]);bkWZ(-48,-44,-14,[[-32,-28]]);
  bkWX(7,-12,38,[[8,16],[28,32]]);bkWX(-7,-12,38,[[6,10],[24,28]]);
  bkWZ(2,-22,-7);bkWZ(14,-22,-7);bkWX(-22,2,14);bkWZ(18,-22,-7);bkWZ(32,-22,-7);bkWX(-22,18,32);
  bkWZ(24,7,16);bkWZ(36,7,16);bkWX(16,24,36);bkWZ(-8,7,36);bkWZ(22,7,36);bkWX(36,-8,22);
  bkWZ(38,-30,30,[[-5,5]],BKHH);bkWX(6.2,38.6,43.4);bkWX(-6.2,38.6,43.4);   /* facciata del bunker + uscita coperta verso la pista */
  /* --- soffitti --- */
  const ct=tcache('ceil5',()=>ceilTex(BK));
  const ceil=(x0,x1,z0,z1,y)=>{const m=new THREE.Mesh(geoPlane,new THREE.MeshLambertMaterial({map:ct}));m.rotation.x=Math.PI/2;m.scale.set(x1-x0,z1-z0,1);m.position.set((x0+x1)/2,y,(z0+z1)/2);world.add(m);};
  ceil(-77,-11,-45,23,BKH);ceil(-12,38.6,-23,37,BKH);
  /* --- strisce al neon sul soffitto + zoccolo luminoso --- */
  for(let x=-72;x<=-16;x+=8){GL(0xdff6ff,x,BKH-.05,-29,3.2,.06,.24);GL(0xdff6ff,x,BKH-.05,4,3.2,.06,.24);}
  for(let x=-8;x<=34;x+=7)GL(0xdff6ff,x,BKH-.05,0,3.4,.06,.26);
  for(let z=10;z<=33;z+=7)GL(0xdff6ff,7,BKH-.05,z,.26,.06,3.2);
  for(const x of[-12,2,22])for(const z of[-3,3])D(0x2d3236,x+z*0,BKH-.4,z*2.2,.4,.5,.4);
  GL(0x33d4e4,-12.1,3.2,0,.04,.12,11);GL(0x33d4e4,-12.1,.5,0,.04,.12,11);
  /* ===== AREA 1: ALLOGGI ===== */
  const bunk=(x,z,bl)=>{SOL(x,z,2.1,.95,1.9,0x3a3f44);D(bl,x,.62,z,1.9,.14,.85);D(bl,x,1.5,z,1.9,.14,.85);D(0xcfd3d6,x-.8,.74,z,.4,.1,.5);D(0xcfd3d6,x-.8,1.62,z,.4,.1,.5);D(0x1d2023,x,1.9,z,2.1,.04,.95);};
  const BL=[0x4a5a4a,0x5a4a3a,0x3a4a5a,0x55524a,0x4c4f58];
  [-72,-68.5,-65,-61.5,-58].forEach((x,i)=>bunk(x,-41.6,i?BL[i%5]:0x33d4e4));[-72,-68.5,-65].forEach((x,i)=>bunk(x,-16.6,BL[(i+2)%5]));
  for(let z=-36;z<=-24;z+=2.2)SOL(-75.1,z,.6,.9,2.1,0x2b3236);
  SOL(-62,-30,3.2,1.2,.95,0x4a4f55,true);D(0x15181b,-62,1.05,-30,1.2,.1,.5);GL(0xffd9a0,-62,1.12,-30,.3,.03,.3);
  term(-70.5,-24,0,0);mon(-75.3,3.1,-30,3,1.6,Math.PI/2,1,'#3dff7a');
  PL(0xdfeaf2,.8,34,-62,4.4,-30);
  GL(0xd9402b,-75.4,2.6,-20,.04,.2,.4);
  /* piastrina di Kael sul suo letto */
  {const g=new THREE.Group();g.position.set(-72,1.05,-41.6);const pl=mesh(geoBox,MB(0xcfd6dc),0,.02,0,.22,.02,.14,g);mesh(geoBox,MB(0x33d4e4),0,.04,0,.12,.01,.03,g);
   const bm=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0x33d4e4,transparent:true,opacity:.22,depthWrite:false}));bm.scale.set(.16,2.6,.16);bm.position.y=1.3;g.add(bm);world.add(g);BKX.tagG=g;
   BKI.push({x:-71.4,z:-39.6,r:2.3,txt:()=>'Prendi la tua piastrina',on:()=>!PRO.tagGot,mk:[-72,1.9,-41.6],col:'#33d4e4',act:()=>{PRO.tagGot=1;BKX.tagG.visible=false;sfx('pick');toast('Piastrina di Kael raccolta: portala a Elena','ok');showNote('PIASTRINA','#cfd6dc','«KAEL · INGEGNERE CAPO · PROGETTO RESET». Un nome che quasi nessuno ricorda.');}});}
  BKI.push({mk:[-70.5,2.45,-24],x:-70.5,z:-22.4,r:2.4,txt:()=>PRO.logs[2]?'Rileggi il Log 03 · Lettere a me stesso':'Leggi il Log 03 · Lettere a me stesso',act:()=>bkLog(2),log:2,col:'#3dff7a'});
  /* ===== AREA 1: LABORATORIO ===== */
  SOL(-30,-41.2,5.4,1.4,1,0x4a4f55,true);D(0x2a2f33,-30,1.12,-41.2,5.6,.14,1.6);D(0x15181b,-30,1.5,-42.6,5.4,1.2,.12);mon(-30,1.6,-42.5,5,1,0,3,'#2a6a3a');GL(0xd9402b,-32.6,1.2,-40.4,.14,.06,.06);GL(0xd9402b,-27.4,1.2,-40.4,.14,.06,.06);
  BKI.push({mk:[-30,2.9,-41.2],col:'#ffb84a',x:-30,z:-39,r:3,txt:()=>PRO.lab?'Banco da lavoro (spento)':'Esamina il banco da lavoro',act:()=>{if(!PRO.lab){PRO.lab=1;sfx('click');}showNote('BANCO DA LAVORO','#ffb84a','Spento: sovraccarico del generatore. Quando la base sarà di nuovo alimentata, qui potrai sbloccare armi e abilità. Per ora, solo un led rosso.');}});
  for(let x=-44;x<=-18;x+=3.4)SOL(x,-15.8,2.6,.9,2.2,0x2b3236);
  SOL(-34,-28,6,1.3,.95,0x4a4f55,true);SOL(-24,-26,1.3,5,.95,0x4a4f55,true);mon(-34,1.6,-28.62,1.2,.7,0,4,'#3dff7a');mon(-24.64,1.6,-26,1.2,.7,-Math.PI/2,5,'#3dff7a');
  for(let x=-46;x<=-16;x+=6)mon(x,3.3,-43.55,2.6,1.4,0,6+(x|0),(x/6|0)%2?'#3dff7a':'#33d4e4');
  term(-16.6,-32,-Math.PI/2,7);
  BKI.push({mk:[-16.6,2.45,-32],x:-18.4,z:-32,r:2.5,txt:()=>PRO.logs[0]?'Rileggi il Log 01 · Il progetto Reset':'Leggi il Log 01 · Il progetto Reset',act:()=>bkLog(0),log:0,col:'#3dff7a'});
  PL(0xdfeaf2,.8,34,-30,4.4,-29);PL(0xbcd8ff,.55,26,-18,4.4,-38);
  /* ===== AREA 1: SALA COMANDO ===== */
  mesh(geoCyl,M(0x2a2f33),0,.45,0,2.6,.9,2.6,(()=>{const g=new THREE.Group();g.position.set(-44,0,6);world.add(g);BKX.holo=g;return g;})());
  {const g=BKX.holo;mesh(geoCyl,MB(0x33d4e4),0,.92,0,2.45,.02,2.45,g);
   const hm=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({toneMapped:false,transparent:true,opacity:.95,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,map:tcache('bkholo',()=>paint(256,256,q=>{
     q.strokeStyle='rgba(51,212,228,.28)';q.lineWidth=1;for(let i=0;i<=16;i++){q.beginPath();q.moveTo(i*16,0);q.lineTo(i*16,256);q.stroke();q.beginPath();q.moveTo(0,i*16);q.lineTo(256,i*16);q.stroke();}
     q.fillStyle='rgba(51,212,228,.16)';q.strokeStyle='#7fe9f5';q.lineWidth=3;q.beginPath();[[44,62],[206,50],[226,92],[216,150],[206,214],[122,226],[46,214],[34,142]].forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]));q.closePath();q.fill();q.stroke();
     q.fillStyle='#ff4a3a';for(const p of[[120,110],[88,150],[168,90],[150,176]]){q.beginPath();q.arc(p[0],p[1],5,0,6.3);q.fill();}
     q.fillStyle='#d6fbff';q.font='bold 22px monospace';q.textAlign='center';q.fillText('OREGON',128,36);}))}));
   hm.scale.set(4.2,4.2,1);hm.rotation.x=-Math.PI/2;hm.position.y=1.5;g.add(hm);BKX.holoP=hm;PL(0x33d4e4,.8,22,-44,2.4,6);
   addBox(-44,6,5.2,5.2,.95,null,true);}
  BKX.elena=bkElena(-38.5,7.5,-2.5);bkElenaHud(BKX.elena);
  BKI.push({x:-38.5,z:7.5,r:3,txt:()=>PRO.gave?'Elena':(PRO.tagGot?'Consegna la piastrina a Elena':'Parla con Elena'),on:()=>PRO.st===0,act:bkElenaOpen,col:'#ffb84a'});
  for(let x=-68;x<=-18;x+=8.5){mon(x,3.2,21.35,3.4,1.8,Math.PI,10+(x|0),'#3dff7a');}
  for(let z=-9;z<=18;z+=4)SOL(-75.2,z,.6,2.6,1.2,0x4a5a3a,true);
  term(-72.6,12,Math.PI/2,8);
  BKI.push({mk:[-72.6,2.45,12],x:-70.8,z:12,r:2.5,txt:()=>PRO.logs[1]?'Rileggi il Log 02 · Il tradimento':'Leggi il Log 02 · Il tradimento',act:()=>bkLog(1),log:1,col:'#3dff7a'});
  mon(-65,2.6,-13.3,6,3,0,20,'#33d4e4');PL(0xdfeaf2,.75,38,-62,4.4,4);PL(0xbcd8ff,.6,30,-24,4.4,6);
  BKX.doors.cmd=bkDoor(-12,0,10,false,0x3d4349);
  /* ===== AREA 2: CORRIDOIO ===== */
  for(const x of[-9,3,15,27,35]){D(0x2d3236,x,2.6,-6.7,.7,5.2,.5);D(0x2d3236,x,2.6,6.7,.7,5.2,.5);GL(0x33d4e4,x,.4,-6.4,.5,.05,.05);GL(0x33d4e4,x,.4,6.4,.5,.05,.05);addBox(x,-6.7,.7,.5,5.2,null,false);addBox(x,6.7,.7,.5,5.2,null,false);}   /* le colonne sono solide (quella all'ingresso della sala generatori era attraversabile) */
  for(let x=-10;x<36;x+=3){D(x%6?0xd9a21b:0x1c1c1c,x,.02,-5.6,1.4,.02,.3);D(x%6?0xd9a21b:0x1c1c1c,x,.02,5.6,1.4,.02,.3);}
  for(const z of[-5.5,5.5]){D(0x6b7076,13,BKH-.8,z,50,.24,.24);}
  /* travi crollate (si passa solo sdraiati, Z) e muri bassi (scavalcare, SPAZIO) */
  for(const x of[-1,21]){D(0x3a3d40,x,1.78,0,1.1,.95,15.2);D(0x1a1c1e,x,1.82,0,1.2,.1,15.2);D(0x4a4f54,x,1.3,0,.5,.12,15.2);
    for(const sz of[-1,1]){D(0x24272a,x,1.78,sz*6.45,1.5,1.5,.5);D(0xd9a21b,x,2.6,sz*6.3,1.5,.12,.12);}
    for(let k=-5;k<=5;k+=2.5)D(0x1a1c1e,x+.2,1.15,k,.05,.35,.05);
    const c=addBox(x,0,1.1,14.8,0,null,false);c.pOnly=true;BKX.beams.push({x,col:c});}
  lowWall(-3,0,13.6,false);lowWall(22,-2.4,3.4,false);lowWall(26,3.6,3.4,false);lowWall(30,-3,3,false);
  SOL(33,-5.2,1.15,1.15,1.05,0x7e5c37,true);SOL(34.3,-5.6,1.15,1.15,1.05,0x7e5c37,true);
  BKX.fire=[[-6,-6],[10,6.2],[20,6.2],[32,-6.2]];
  for(const f of BKX.fire){D(0x24272a,f[0],.12,f[1],1.4,.24,.7);}
  /* cassa d'armi iniziale */
  {const g=new THREE.Group();g.position.set(19.6,0,-4.9);world.add(g);BKX.crate=g;
   mesh(geoBox,M(0x4d5236),0,.45,0,1.6,.9,.9,g);mesh(geoBox,M(0x2f3622),0,.93,0,1.66,.1,.96,g);mesh(geoBox,MB(0xd9a21b),0,.5,.46,.8,.3,.02,g);
   const bm=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0xffd23a,transparent:true,opacity:.25,depthWrite:false}));bm.scale.set(.2,5,.2);bm.position.y=2.5;g.add(bm);
   addBox(19.6,-4.9,1.6,.9,.9,null,true);
   BKI.push({mk:[19.6,2.35,-4.9],x:19.6,z:-4.1,r:2.6,txt:()=>'Apri la cassa d\'armi',on:()=>!PRO.crate&&PRO.st>=1,act:bkCrate,col:'#ffd23a'});}
  /* porte blindate delle stanze laterali (verranno sfondate) e portellone dell'hangar */
  BKX.doors.s2=bkDoor(26,-7,4,true);BKX.doors.n2=bkDoor(30,7,4,true);BKX.doors.s1=bkDoor(8,-7,4,true);BKX.doors.hang=bkDoor(38,0,10,false,0x3d4349);
  /* alcove S1/S2/N2: casse e scaffali */
  for(const [x,z] of[[5,-18],[9,-18],[11.4,-14],[22,-19],[26,-19],[29.5,-12],[28,-19],[27,12.5],[31,12.5],[33.4,10.5]])SOL(x,z,1.5,1.5,1.4,0x6a5538);
  PL(0xdfeaf2,.7,36,-1,4.4,0);PL(0xff6a4a,.55,30,18,4.4,0);PL(0xdfeaf2,.65,34,34,4.4,0);PL(0xdfeaf2,.5,22,8,4.4,-14);PL(0xdfeaf2,.5,22,25,4.4,-14);PL(0xdfeaf2,.5,22,30,4.4,11);
  /* ===== AREA 2b: SALA GENERATORI ===== */
  for(const [x,z] of[[-4,14],[0,26],[18,12],[10,22],[17,29],[-4,30]]){SOL(x,z,2.6,2.6,2.8,0x3a3f44);D(0x1c1e20,x,3,z,2.8,.3,2.8);GL(0xffb84a,x,2.2,z-1.32,1.6,.08,.04);GL(0xffb84a,x,2.2,z+1.32,1.6,.08,.04);}
  for(const [x,z] of[[3,34.8],[14,34.8]])mon(x,2.7,z,3.4,1.8,Math.PI,30+(x|0),'#ffb84a');
  for(const [x,z,i] of[[-5.4,33,0],[6.5,33.5,1],[19.4,18,2]]){
    const g=new THREE.Group();g.position.set(x,0,z);world.add(g);mesh(geoBox,M(0x2a2f33),0,1.2,0,1.2,2.4,.5,g);const sw=mesh(geoBox,MB(0xd9402b),0,1.5,.27,.5,.9,.06,g);const ld=mesh(geoBox,MB(0xd9402b),0,2.2,.28,.3,.12,.04,g);
    g.rotation.y=i===0?0:i===1?0:-Math.PI/2;addBox(x,z,1.3,1.3,2.4,null,true);
    BKX['br'+i]={g,sw,ld};
    const px=x+(i===2?-1.6:0),pz=z+(i===2?0:-1.6);
    BKI.push({mk:[x,3.15,z],x:px,z:pz,r:2.3,hold:true,time:4,txt:()=>'per riattivare l\'interruttore '+(i+1)+'/3',txt2:'Riattivo l\'interruttore '+(i+1)+'/3...',on:()=>PRO.st===3&&!BKX['br'+i].done,act:()=>bkBreaker(i),col:'#ff5a4a'});}
  PL(0xffb84a,.7,36,7,4.4,22);PL(0xffb84a,.5,28,-2,4.4,32);
  /* ===== AREA 3: HANGAR ===== */
  {BKX.hli=[PL(0xdfeaf2,0,56,48,10,0),PL(0xdfeaf2,0,56,66,10,-18),PL(0xdfeaf2,0,56,66,10,18),PL(0xffb84a,0,40,44,6,0)];
   const pl=makePlane(true);pl.g.position.set(66,2.5,0);world.add(pl.g);BKX.plane=pl;
   addBox(63.7,0,27,3.6,5,null,false);addBox(66,0,18,29,1.6,null,false);
   for(const [x,z,w,d] of[[48,-12,1.15,3.2],[46,12,3,1.15],[52,-5.5,1.15,1.15],[53,6,1.15,1.15],[58,-14,3.2,1.15],[60,15,3.2,1.15]])lowWall(x,z,w>d?w:d,w>d);
   for(const [x,z] of[[44,-22],[44,-26],[48,-26]])SOL(x,z,1.6,1.6,1.4,0x6a5538);for(const [x,z] of[[44,22],[48,25]])SOL(x,z,1.6,1.6,1.4,0x6a5538);
   makeExpBarrel(56,-21);makeExpBarrel(61,-22.4);makeExpBarrel(52,14);makeExpBarrel(57,22);
   BKX.turret=bkTurret(59,-26.5);
   bkAirBuild(SOL,D,GL,PL);   /* ambiente esterno: piazzale, recinzione, torre, pista, foresta, montagne, cielo */
   BKX.ext={x:46,z:0};
   const rg=new THREE.Mesh(new THREE.RingGeometry(2.6,3.3,28),new THREE.MeshBasicMaterial({toneMapped:false,color:0x4cc24a,side:THREE.DoubleSide}));rg.rotation.x=-Math.PI/2;rg.position.set(46,.12,0);rg.visible=false;world.add(rg);BKX.ring=rg;
   BKI.push({mk:[46,3.6,0],x:46,z:0,r:4,txt:()=>BKX.board?'Sali a bordo dell\'aereo':'La torretta blocca l\'imbarco: distruggila',on:()=>PRO.st>=5,act:()=>{if(BKX.board)bkEnd();else toast('Distruggi la torretta con una granata (Q)','warn');},col:'#4cc24a'});}
  /* piccoli rifornimenti */
  bkItem('med',null,-26,-4);bkItem('ammo',null,-18,2);bkItem('med',null,2,5);bkItem('ammo',null,28,5.5);bkItem('med',null,6,-12);bkItem('gren','frag',24,-14);bkItem('ammo',null,10,18);bkItem('med',null,16,24);
  bkItem('gren','frag',43,-9);bkItem('gren','frag',43,9);bkItem('ammo',null,42,0);bkItem('med',null,44,12);
  /* luci d'emergenza rotanti */
  for(const [x,z] of[[-14,-3],[-14,3],[10,-6.2],[24,6.2],[36,-6]]){const m=mesh(geoBox,MB(0xff2a1a),x,BKH-.5,z,.3,.2,.3,world);m.visible=false;BKX.beac.push(m);}
  atmoBuild(0,true);spawnIntel(0,true);
  btFlush(0,true,BK);skySet(4);dustStyle(2);G.gfxDirty=false;worldFreeze();lightsSetup();
  /* il giocatore */
  P.x=SPAWN.x;P.z=SPAWN.z;P.y=0;P.yaw=Math.PI/2;P.bodyYaw=P.yaw;P.vy=P.yaw;P.pitch=.12;
  bkApplyCP(cp);bkAirUpdate();
}
/* ripristina lo stato dei checkpoint dopo la morte */
function bkApplyCP(cp){
  const p=PRO;if(cp<1){return;}
  p.logs=[1,1,1];p.lab=1;p.tagGot=1;p.gave=1;BKX.tagG.visible=false;bkOpen(BKX.doors.cmd,true);p.alarm=1;p.st=1;P.x=-9;P.z=0;P.yaw=Math.PI/2;P.vy=P.yaw;
  if(cp>=2){p.crate=1;p.w1=3;G.unarmed=false;bkGear();p.st=3;for(const k of['s1','s2','n2'])bkOpen(BKX.doors[k],true);P.x=16;P.z=0;}
  if(cp>=3){p.br=3;p.st=4;for(let i=0;i<3;i++){BKX['br'+i].done=true;BKX['br'+i].ld.material=MB(0x4cc24a);}bkPower(true);P.x=33;P.z=0;}
}
function bkGear(){P.sk.add('g_frag');P.med=Math.min(5,Math.max(P.med,2));P.gren.frag=Math.max(P.gren.frag||0,1);P.wi=0;P.w[0].own=true;P.w[0].mag=WEAPONS[0].mag;P.w[0].res=Math.max(P.w[0].res,WEAPONS[0].res);}

/* ---------- interazioni ---------- */
const bkTermOpen=()=>!!(BKUI&&BKUI.term.style.display==='block');
function bkTermClose(){if(BKUI)BKUI.term.style.display='none';}
function bkClean(){document.body.classList.remove('bkUn','bkEl');if(typeof bkNpcClose==='function')bkNpcClose();if(!BKUI)return;BKUI.term.style.display='none';BKUI.red.style.opacity=0;BKUI.black.style.display='none';BKUI.black.style.opacity=0;BKUI.skip.style.display='none';bkFx(0);const c=$('c');c.style.transform='';G.unarmed=false;}
function bkLog(i){
  const L=BKLOG[i],U=bkUI();PRO.logs[i]=1;sfx('term');setTimeout(()=>sfx('mission',.6),140);
  U.term.innerHTML='<h3>'+L.id+' · '+L.t.toUpperCase()+'</h3><small>'+L.sub+'</small>'+L.p.map(s=>'<p>'+s+'</p>').join('')+'<em>[E] per chiudere</em>';
  U.term.style.display='block';PRO.termT=Math.max(14,L.p.join('').length*.07);PRO.termIt=BKI.find(t=>t.log===i);
  if(PRO.logs[0]+PRO.logs[1]+PRO.logs[2]===3&&!PRO.hints.l3){PRO.hints.l3=1;setTimeout(()=>toast('Hai letto tutti i terminali','ok'),400);}
}
const bkNpcOpen=()=>!!(BKUI&&$('bkNpc').classList.contains('on'));
let bkNpcT=0;
function bkNpcClose(){const n=$('bkNpc');if(n&&n.classList.contains('on')){n.classList.remove('on');bkNpcT=performance.now();}}
function bkNpcSay(t){$('bkNpcT').textContent=t;}
function bkNpcMenu(){
  const p=PRO,logs=p.logs[0]+p.logs[1]+p.logs[2],can=p.tagGot&&!p.gave,o=$('bkNpcO');
  const opts=[['Consegna la piastrina',can],['Cos\'è l\'onda di Reset?',true],['Cosa devo fare adesso?',true],['Chiudi',true]];
  o.innerHTML='';opts.forEach((q,i)=>{const b=document.createElement('button');b.innerHTML='<b>'+(i+1)+'</b>'+q[0];b.disabled=!q[1];b.addEventListener('click',()=>bkNpcChoose(i));o.appendChild(b);});
}
function bkNpcChoose(i){
  const p=PRO;
  if(i===0){if(!(p.tagGot&&!p.gave))return;bkNpcClose();bkElenaTalk();return;}
  if(i===1){bkNpcSay('Il Comando di Reset cancella i ricordi di chiunque sia nel raggio dell\'impulso. Malakor lo usa per schiavizzare il mondo. Tu l\'hai progettato, Kael: per questo sai dove colpire, il nucleo centrale in Oregon. Ma l\'impulso azzererà anche te.');sfx('click');return;}
  if(i===2){const logs=p.logs[0]+p.logs[1]+p.logs[2];
    bkNpcSay(p.gave?'Raggiungi l\'uscita lungo il corridoio centrale: l\'aereo ti aspetta sulla pista.':!p.tagGot?(logs<3?'Leggi i tre terminali (laboratorio, sala comando, alloggio) e guarda il banco da lavoro. Poi recupera la tua piastrina nell\'alloggio.':'Hai letto tutto. Recupera la tua piastrina nell\'alloggio e portamela.'):'Hai la piastrina: consegnamela, poi parti.');sfx('click');return;}
  bkNpcClose();
}
function bkElenaOpen(){
  const p=PRO,n=$('bkNpc');if(!n||performance.now()-bkNpcT<450)return;bkTermClose();
  bkNpcSay(p.gave?'Ti aspettiamo sulla pista, Zero. Non fermarti: l\'onda arriva.':p.tagGot?'Hai ritrovato la tua piastrina. Dammela: dopo il Reset sarà l\'unica cosa a dirti chi eri.':'Kael... o devo già chiamarti Zero? L\'onda di Reset sta per colpire. Prima di partire leggi i log e riprenditi la piastrina dal tuo alloggio.');
  bkNpcMenu();n.classList.add('on');sfx('click');
}
function bkElenaTalk(){
  const p=PRO;
  if(p.tagGot&&!p.gave){p.gave=1;sfx('pick');toast('Piastrina consegnata a Elena','ok');playDialog(0,'p.1');p.alarmIn=Math.max(9,(DLG['p.1'].slice(0,3).reduce((a,l)=>a+Math.max(3300,l[2].length*65)+750,0)+1200)/1000);return;}
  if(!p.tagGot)showNote('ELENA','#ffb84a',(p.logs[0]+p.logs[1]+p.logs[2]<3?'Fai un giro: leggi i tre terminali (laboratorio, sala comando, il tuo alloggio) e guarda il banco da lavoro. ':'')+(p.tagGot?'':'Nel tuo alloggio hai lasciato la piastrina: portamela prima di partire.'));
}
function bkCrate(){
  const p=PRO;if(p.crate)return;p.crate=1;G.unarmed=false;bkGear();sfx('unlock');sfx('ammo');
  BKX.crate.children[1].position.y=1.2;BKX.crate.children[1].rotation.z=.5;BKX.crate.children[3].visible=false;
  toast('Pistola (10/60) · 2 bende · 1 granata  —  Q lancia la granata','ok',AICONS.wcrate);
  p.st=2;p.w1=1;p.w1t=2.6;p.kb=MS.kills;playDialog(0,'p.2');
}
function bkWave(list,elite,tag){
  for(const q of list){const e=spawnEnemy(q[0],q[1],Math.random()<(elite||0)?'elite':'grunt');e.state='alert';e.redT=1;e.lk={x:P.x,z:P.z};e.aimT=.4;e.bk=tag||1;}
}
function bkBreaker(i){
  const b=BKX['br'+i];if(b.done)return;b.done=true;b.ld.material=MB(0x4cc24a);b.sw.position.y=1.0;sfx('mission');sfx('term');PRO.br++;
  toast('Interruttore '+PRO.br+'/3 riattivato','ok');noise(b.g.position.x,b.g.position.z,40);P.shake=Math.max(P.shake,.2);
  const px=P.x,pz=P.z;
  if(PRO.br===1){toast('Soldati in arrivo dal corridoio!','warn');bkWave([[24,0],[28,3],[30,-3],[33,1]],0,2);}
  else if(PRO.br===2){toast('Un\'altra squadra sfonda dalle stanze laterali!','warn');bkBreach(BKX.doors.n2);bkWave([[30,11],[33,11],[34,2],[36,-2],[26,-3]],.2,3);bkWave([[35,0]],1,3);}
  else{bkPower();}
}
function bkPower(quiet){
  PRO.st=4;PRO.alarm=0;if(!quiet){G.proCP=3;sfx('gate');sfx('boom',.4);P.shake=Math.max(P.shake,.4);toast('Energia ripristinata: il portellone d\'uscita si apre','ok');playDialog(0,'p.4');}
  for(const m of BKX.hl)m.visible=true;for(const l of BKX.hli)l.intensity=.7;
  bkOpen(BKX.doors.hang,quiet);bkHangarSpawn();
}
function bkHangarSpawn(){
  if(PRO.hs)return;PRO.hs=1;
  bkWave([[52,-4],[54,5],[58,-9],[60,9],[63,-17]],0,4);bkWave([[56,0]],1,4);
  for(const e of enemies)if(e.bk===4){e.state='idle';e.redT=0;e.home={x:e.x,z:e.z};e.lk={x:e.x,z:e.z};}
}
function bkAlarm(){
  const p=PRO;p.alarm=1;p.st=1;G.proCP=1;sfx('alert');sfx('boom',.5);P.shake=Math.max(P.shake,.5);bkOpen(BKX.doors.cmd);
  toast('ALLARME: raggiungi la cassa d\'armi nel corridoio','bad');
}
function bkEnter5(){
  PRO.st=5;PRO.hangT=0;BKX.turret.on=true;G.proCP=3;
  BKX.ring.visible=true;G.ext=BKX.ext;playDialog(0,'p.5');
}
function bkEnd(skip){
  const p=PRO;if(!p||p.ending)return;p.ending=1;G.state='trans';mouse[0]=mouse[2]=false;dlgStop();BKX.turret&&(BKX.turret.on=false);
  const U=bkUI(),b=U.black;b.innerHTML='<span></span>';const sp=b.firstChild;b.style.display='flex';void b.offsetWidth;b.style.opacity=1;
  U.term.style.display='none';U.red.style.opacity=0;
  const L=skip?['']:['Il portellone si chiude.','L\'impulso del Reset attraversa la mente di Kael e porta via tutto.','Resta un solo nome: ZERO.'];
  let i=0;const next=()=>{
    if(i>=L.length){setTimeout(()=>{bkFx(0);resetPlayerFull();G.unarmed=false;BKI=[];G.ext=null;startAct(1);setTimeout(()=>{b.style.opacity=0;setTimeout(()=>{b.style.display='none';},1500);},300);},skip?200:900);return;}
    sp.className='';sp.textContent=L[i++];void sp.offsetWidth;sp.className='on';setTimeout(()=>{sp.className='';setTimeout(next,900);},skip?1:2900);};
  setTimeout(next,skip?10:1500);
}

/* ---------- aggiornamento per frame ---------- */
const bkAlive=()=>{let n=0;for(const e of enemies)if(e.state!=='dead')n++;return n;};
function updateBunker(dt){
  const p=PRO,X=BKX,U=BKUI;if(!p||!X||!U)return;p.t+=dt;
  /* porte che scorrono verso l'alto */
  for(const k in X.doors){const d=X.doors[k];if(d.open&&d.t<1){d.t=Math.min(1,d.t+dt/1.1);d.mesh.position.y=d.h/2+d.t*d.h;if(d.t>=1)d.mesh.visible=false;}}
  /* terminale a schermo: si chiude con E, con la distanza o col tempo */
  if(U.term.style.display==='block'){p.termT-=dt;const T=p.termIt;if(p.termT<=0||!T||hyp(T.x-P.x,T.z-P.z)>4.4)bkTermClose();}
  /* stato 0: tutto fatto e consegnata la piastrina -> parte l'allarme */
  if(p.st===0&&p.gave){p.alarmIn-=dt;if(p.alarmIn<=0)bkAlarm();}
  if(p.st===0&&G.unarmed&&mouse[0]&&!p.hints.arm){p.hints.arm=1;toast('Sei disarmato: l\'arma è nella cassa del corridoio','warn');}
  document.body.classList.toggle('bkUn',!!G.unarmed);
  try{bkElenaLive(dt);bkElenaHudUpdate(dt);}catch(e){window.__ehErr=String(e.stack||e);}
  if(bkNpcOpen()&&(!X.elena||hyp(X.elena.x-P.x,X.elena.z-P.z)>4.6||p.st!==0))bkNpcClose();
  if(G.unarmed&&typeof pm!=='undefined'&&pm&&pm.armL){const sp=clamp(hyp(P.vxs||0,P.vzs||0)/5,0,1),sw=sin(P.walk||0)*.45*sp;
    [pm.armR,pm.armL].forEach((A,k)=>{const sx=k?-1:1;A.scale.y=1;A.rotation.set(sw*(k?1:-1),0,sx*.07);if(A.userData&&A.userData.el)A.userData.el.rotation.set(0,0,0);});}
  /* travi: bloccano chi è in piedi o accovacciato; si passa solo sdraiati (Z) e strisciando */
  for(const e of enemies){let d=false;for(const b of X.beams)if(Math.abs(e.x-b.x)<1.15&&Math.abs(e.z)<7.6){d=true;break;}e.beamDuck=d;if(d&&e.stance===0)e.stance=1;}   /* i nemici passano sotto le travi chinati, non attraverso */
  for(const b of X.beams){const inside=Math.abs(P.x-b.x)<.8;
    if(inside&&!P.vault&&(P.stance!==2||P.slide>0)){P.stance=2;P.slide=0;}   /* già sotto la trave: resta sdraiato (non ci si rialza né ci si accovaccia) */
    b.col.h=(inside||P.stance===2)?0:3;
    if(!p.hints.beam&&p.st>=1&&Math.abs(P.x-b.x)<5&&Math.abs(P.z)<7){p.hints.beam=1;toast('Trave crollata: sdraiati ('+bkKey('pr')+') per strisciare sotto','warn');}}
  if(p.st===1&&!p.hints.wall&&P.x>-9&&P.x<0){p.hints.wall=1;toast('Muro basso: avvicinati e premi SPAZIO per scavalcarlo','warn');}
  /* allarme: luci rosse e sirena */
  const al=p.alarm&&p.st<4;
  U.red.style.opacity=al?(.45+.4*Math.sin(p.t*5.5)).toFixed(2):'0';
  for(const m of X.beac){m.visible=!!al&&Math.sin(p.t*7)>0;}
  if(al){p.sirT-=dt;if(p.sirT<=0){p.sirT=1.1;tone(640,.5,'sawtooth',.045,430);tone(320,.5,'square',.02,215);}}
  /* detriti che cadono nel corridoio (solo durante la corsa verso la cassa) e fumo */
  if(p.st===1&&P.x>-11&&P.x<36){p.debT-=dt;if(p.debT<=0){p.debT=rnd(1.8,3.2);const a=P.x+rnd(1,7),z=clamp(P.z+rnd(-4,4),-5.5,5.5);
      const mk=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0xff3a2a,transparent:true,opacity:.35,depthWrite:false}));mk.scale.set(1.2,.03,1.2);mk.position.set(a,.07,z);world.add(mk);
      const ch=mesh(geoBox,M(0x5a5f66),a,5.2,z,.7,.5,.6,world);X.deb.push({x:a,z,mk,ch,t:0,y:5.2});sfxAt('creak',a,z,.5);}}
  for(let i=X.deb.length-1;i>=0;i--){const d=X.deb[i];d.t+=dt;
    if(d.t<.9){d.mk.material.opacity=.25+.2*Math.sin(d.t*22);d.ch.rotation.y+=dt*2;}
    else{d.y-=dt*16;d.ch.position.y=Math.max(.3,d.y);d.ch.rotation.x+=dt*5;
      if(d.y<=.3){fxSmoke(d.x,.3,d.z,1.2,true,FXR(1.6,2.6));for(let k=0;k<6;k++)spawnPart(d.x,.4,d.z,rnd(-3,3),rnd(1,4),rnd(-3,3),rnd(.4,.8),.1,0x6a6f76);sfxAt('thud',d.x,d.z,.8);P.shake=Math.max(P.shake,hyp(P.x-d.x,P.z-d.z)<6?.25:0);
        if(hyp(P.x-d.x,P.z-d.z)<1.25&&P.y<.4)damagePlayer(10,null);world.remove(d.mk);world.remove(d.ch);X.deb.splice(i,1);}}}
  if(p.st>=1&&p.st<4){p.sp-=dt;if(p.sp<=0){p.sp=rnd(.5,1.2);const f=X.fire[(Math.random()*X.fire.length)|0];fxSmoke(f[0]+rnd(-.4,.4),.3,f[1]+rnd(-.3,.3),.9,true,FXR(2,3));if(Math.random()<.5)for(let k=0;k<4;k++)fxSpark(f[0],1.6,f[1],FXR(-2,2),FXR(.5,3),FXR(-2,2),FXR(.4,.8),.1);}}
  /* ondata 1 */
  if(p.w1===1){p.w1t-=dt;if(p.w1t<=0){p.w1=2;p.kb=MS.kills;toast('I soldati di Malakor sfondano le porte!','bad');
      bkBreach(X.doors.s2);bkBreach(X.doors.n2);bkWave([[26,-12],[24.5,-12],[30,12],[32,12]],0,1);}}
  else if(p.w1===2&&bkAlive()===0){p.w1=3;p.st=3;G.proCP=2;sfx('mission');toast('Assalto respinto','ok');playDialog(0,'p.3');bkOpen(X.doors.s1);}
  /* ingresso nell'hangar */
  if(p.st===4&&P.x>45)bkEnter5();
  bkAirUpdate();bkMarkers(dt);
  /* torretta */
  const t=X.turret;
  if(t&&t.on&&!t.dead){
    const dx=P.x-t.x,dz=P.z-t.z,d=hyp(dx,dz),ty=[1.5,1,.45][P.stance|0];
    const see=d<46&&!P.dead&&segCols(t.x,2,t.z,P.x,ty,P.z)>.995;
    const ta=Math.atan2(dx,dz);t.ry+=clamp(angDiff(ta,t.ry),-dt*2.2,dt*2.2)*(see?1:.35);t.head.rotation.y=t.ry;
    t.eye.material.color.setHex(see?0xff2a1a:0x7a1a12);
    if(see){t.cd-=dt;
      if(t.cd<=0){t.burst=5;t.cd=1.6;}
      if(t.burst>0){t.bt=(t.bt||0)-dt;if(t.bt<=0){t.bt=.1;t.burst--;
        const mx=t.x+sin(t.ry)*1.7,mz=t.z+cos(t.ry)*1.7,my=1.8,hit=Math.random()<.5*[1,.75,.5][P.stance|0]*(hyp(P.vxs,P.vzs)>1?.7:1);
        fireTracer(mx,my,mz,P.x+(hit?0:rnd(-1.2,1.2)),ty+(hit?0:rnd(-.4,.4)),P.z+(hit?0:rnd(-1.2,1.2)),0xff6a4a);muzzleFlash(mx,my,mz,0xffe0a0,0xff8a30);sfxAt('enemy',t.x,t.z,.9);noise(t.x,t.z,30);
        if(hit)damagePlayer(5,null);}}}
    else t.burst=0;
  }
  /* aereo: eliche e anello d'imbarco */
  if(X.plane&&p.st>=4)for(const pr of X.plane.props)pr.rotation.z+=dt*(p.st>=5?32:8);
  if(X.ring&&X.ring.visible)X.ring.material.color.setHex(X.board?0x4cc24a:0xd9402b);
  /* effetto Reset progressivo nell'hangar */
  if(p.st>=5){p.hangT+=dt;
    const near=X.board?clamp(1-hyp(P.x-46,P.z)/26,0,1)*.35:0;
    const target=clamp(p.hangT/110,0,1)*.62+near;p.rst+=(target-p.rst)*Math.min(1,dt*2);
    bkFx(p.rst);
    if(p.rst>.3&&!p.hints.r1){p.hints.r1=1;showNote('ZERO','#e8e2d0','...il codice del portone... non ricordo più il codice... Kael? Chi è Kael?');}
    if(p.rst>.55&&!p.hints.r2){p.hints.r2=1;showNote('ZERO','#e8e2d0','Elena... Tieni il nome. Tienilo tu, io non ce la faccio più.');}
    if(p.rst>.25){p.gT-=dt;if(p.gT<=0){p.gT=rnd(.8,2.4)*(1.3-p.rst);const c=$('c');c.style.transform='translate('+rnd(-6,6).toFixed(1)+'px,'+rnd(-3,3).toFixed(1)+'px) skewX('+rnd(-1.5,1.5).toFixed(1)+'deg)';setTimeout(()=>{c.style.transform='';},70+Math.random()*90);if(AC&&!muted)tone(rnd(60,120),.35,'sine',.05*p.rst,rnd(30,90));}}
    if(p.rst>.4){p.hb=(p.hb||0)-dt;if(p.hb<=0){p.hb=1.1-.5*p.rst;tone(52,.14,'sine',.16*p.rst,38);tone(48,.16,'sine',.12*p.rst,34,.2);}}
  }
  if(P.dead&&p.rst>0){bkFx(0);}
}
function bkRenderMis(force){
  const p=PRO;if(!p)return;let o=[],hint='';
  const L=(t,v,n)=>o.push({t,v:Math.min(n,v),n});
  if(p.st===0){L('Leggi i 3 terminali del Bastione',p.logs[0]+p.logs[1]+p.logs[2],3);L('Esamina il banco da lavoro (laboratorio)',p.lab,1);L('Recupera la tua piastrina (alloggio)',p.tagGot,1);L('Consegna la piastrina a Elena (sala comando)',p.gave,1);
    hint=p.gave?'Elena ha qualcosa da dirti...':'Punti gialli sulla minimappa: terminali e oggetti. Esplora alloggio, laboratorio e sala comando (tasto E per usare).';}
  else if(p.st===1){L('Raggiungi la cassa d\'armi nel corridoio',0,1);hint='Allarme! Sdraiati ('+bkKey('pr')+') per strisciare sotto le travi, scavalca i muri bassi (SPAZIO), evita i detriti. La cassa è segnata sulla minimappa.';}
  else if(p.st===2){L('Raggiungi la cassa d\'armi',1,1);L('Respingi l\'assalto: elimina i soldati',MS.kills-p.kb,4);hint='Soldati d\'assalto dalle porte blindate: ripàrati dietro i muri bassi e le casse.';}
  else if(p.st===3){L('Riattiva gli interruttori (sala generatori)',p.br,3);hint='Gli interruttori sono i punti rossi a nord del corridoio: tieni premuto E. Arrivano nuove ondate.';}
  else if(p.st===4){L('Esci verso la pista d\'imbarco',0,1);hint='Il portellone è aperto: prosegui verso est lungo il corridoio fino all\'uscita, poi raggiungi l\'aereo sulla pista.';}
  else if(p.st===5){L('Distruggi la torretta con la granata (Q)',p.tur,1);L('Sali a bordo dell\'aereo',0,1);hint='Lancia la granata vicino alla torretta (o fai esplodere i barili rossi). Ripàrati dietro le casse.';}
  else{L('Distruggi la torretta con la granata',1,1);L('Sali a bordo dell\'aereo',0,1);hint='Raggiungi la rampa dell\'aereo (anello verde) e premi E prima che il Reset ti cancelli la mente.';}
  const html=o.map(q=>'<li class="'+(q.v>=q.n?'d':'')+'">'+q.t+'<span>'+(q.v>=q.n?'fatto':q.v+'/'+q.n)+'</span></li>').join('');
  const sig=html+hint;if(hc.mis!==sig||force){hc.mis=sig;$('misList').innerHTML=html;$('misHint').textContent=hint;}
}

/* ============ OMBRA DI ZERO: silhouette proiettata sul pavimento, segue la posa e dipende dalla luce ============ */
const ZS={g:null,items:[],lights:[],lt:0,op:.3,a:0,c:0,F:null,ready:false,mat:null};
function zsInit(){
  ZS.mat=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.3,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,toneMapped:false});
  ZS.mat.stencilWrite=true;ZS.mat.stencilRef=1;ZS.mat.stencilFunc=THREE.NotEqualStencilFunc;ZS.mat.stencilZPass=THREE.ReplaceStencilOp;   /* niente alfa raddoppiato dove le parti si sovrappongono */
  ZS.g=new THREE.Group();ZS.F=new THREE.Matrix4();
  pm.g.traverse(o=>{if(o.isMesh){const s=new THREE.Mesh(o.geometry,ZS.mat);s.matrixAutoUpdate=false;s.frustumCulled=false;s.renderOrder=2;s.userData.src=o;ZS.items.push(s);ZS.g.add(s);}});
  scene.add(ZS.g);ZS.ready=true;
}
function zsVis(o){while(o){if(!o.visible)return false;if(o===pm.g)return true;o=o.parent;}return true;}
function zsLights(){ZS.lights.length=0;const w=o=>{if(o.isLight){ZS.lights.push(o);return;}if(o.isMesh||o.isSprite||o.isPoints)return;for(const c of o.children)w(c);};
  for(const c of scene.children)if(c!==pm.g&&c!==ZS.g)w(c);}
let _fpN=null,_fpA=null,_fpOn=0;
function fpBody(){   /* prima persona: testa sempre nascosta; busto e gambe compaiono solo guardando in basso; braccia e arma sono quelle della vista in prima persona (fpView) */
  if(!_fpN&&pm.neck){_fpN=new Set();pm.neck.traverse(o=>_fpN.add(o));_fpA=new Set();for(const a of[pm.armL,pm.armR,pm.gun].concat(pm.guns||[]))if(a)a.traverse(o=>_fpA.add(o));}
  if(!_fpN)return;
  const mode=(G.fp&&!G.dbg)?(P.pitch<-.42?2:1):0;
  if(mode===_fpOn)return;_fpOn=mode;
  pm.g.traverse(o=>{if(!(o.isMesh||o.isSprite))return;let hide=false;if(mode){if(_fpN.has(o)||_fpA.has(o)||mode===1)hide=true;}o.layers.set(hide?1:0);});
}
function zsUpdate(dt){
  if(typeof pm==='undefined'||!pm||!pm.g)return;
  if(!ZS.ready)zsInit();
  armGlowTick(dt);GU.value=performance.now()/1000;
  try{modTick();}catch(e){window.__modErr=String(e.stack||e);}
  fpBody();try{fpView(dt);}catch(e){window.__vmErr=String(e.stack||e);}
  const on=G.state!=='title'&&pm.g.visible&&!(G.dbg);
  ZS.g.visible=on;if(P.blob)P.blob.visible=false;
  if(!on)return;
  ZS.lt-=dt;if(ZS.lt<=0){ZS.lt=.5;zsLights();}
  const px=pm.g.position.x,py=pm.g.position.y,pz=pm.g.position.z;
  let tot=0,best=0,dx=0,dy=-1,dz=0;
  for(const l of ZS.lights){if(!l.visible||!(l.intensity>0))continue;let w,vx,vy,vz;
    if(l.isDirectionalLight){w=l.intensity*.9;vx=l.target.position.x-l.position.x;vy=l.target.position.y-l.position.y;vz=l.target.position.z-l.position.z;}
    else if(l.isPointLight){const lx=l.position.x,ly=l.position.y,lz=l.position.z;vx=px-lx;vy=py+1-ly;vz=pz-lz;const d=Math.hypot(vx,vy,vz),r=l.distance||40;if(d>r||ly<py+.8)continue;const f=1-d/r;w=l.intensity*f*f*1.5;}
    else continue;
    tot+=w;if(w>best){best=w;dx=vx;dy=vy;dz=vz;}}
  const L=Math.hypot(dx,dy,dz)||1;dx/=L;dy/=L;dz/=L;if(dy>-.3){dy=-.3;}
  const ta=clamp(dx/-dy*-1,-2.2,2.2),tc=clamp(dz/-dy*-1,-2.2,2.2);   /* a=dx/dy, c=dz/dy */
  const k=Math.min(1,dt*6),top=.1+.52*(1-Math.exp(-tot*.8));
  ZS.a=lerp(ZS.a,ta,k);ZS.c=lerp(ZS.c,tc,k);ZS.op=lerp(ZS.op,top,k);const gy=(P.vault||P.dodge>0)?0:(P.y||0),air=clamp((py-gy-(P.sy||0))/1.2,0,1);ZS.mat.opacity=ZS.op*(1-.55*air);   /* il piano dell'ombra resta a terra anche durante scavalco, capriola e salti */
  const h=gy+.03;ZS.F.set(1,-ZS.a,0,ZS.a*h, 0,0,0,h, 0,-ZS.c,1,ZS.c*h, 0,0,0,1);
  pm.g.updateMatrixWorld(true);
  for(const s of ZS.items){const o=s.userData.src;s.visible=zsVis(o);if(s.visible){s.matrix.multiplyMatrices(ZS.F,o.matrixWorld);s.matrixWorldNeedsUpdate=true;}}
}

/* ===== VISTA IN PRIMA PERSONA: arma e mani agganciate alla camera, come negli sparatutto classici ===== */
const VM={root:null,w:[],armR:null,armL:null,sp:0,kick:0,rel:0,ok:false,tmp:null,t2:null};
function vmLimb(sd,fist){   /* stesso braccio robotico della terza persona (armBuild): il gruppo e' ruotato in modo che il dorso guardi la camera e la mano sia verso +z; sd e' il lato con cui e' costruito (la rotazione specchia l'asse x) */
  const L=new THREE.Group(),W=new THREE.Group(),A=new THREE.Group();
  W.rotation.set(-Math.PI/2,0,Math.PI,'ZYX');W.add(A);L.add(W);L.userData.W=W;
  armBuild(A,sd,true,fist===undefined?1:fist);
  return L;}

/* ===== MIRINI della vista in prima persona: ogni arma ha il suo (tacche di mira, punto rosso olografico, anello fantasma, cannocchiale) ===== */
const VMS={eye:[.109,.232,.096,.2],sc:[1.75,1.5,1.5,1.45],ms:[.82,.5,.5,.5],mat:null};
function vmSights(i,c){
  if(!VMS.mat){const ov=(col,op)=>new THREE.MeshBasicMaterial({color:col,transparent:op<1,opacity:op,depthTest:false,depthWrite:false,toneMapped:false});
    VMS.mat={dk:M(0x15181a),red:ov(0xff2a2a,1),grn:ov(0x7dff6a,1),wht:ov(0xf2f2e8,1),org:ov(0xff8a1a,1),glass:new THREE.MeshBasicMaterial({color:0x8fd8ee,transparent:true,opacity:.16,depthWrite:false}),blk:ov(0x050607,.9)};}
  const m=VMS.mat,sb=(w,h,d,mt,x,y,z,ro)=>{const q=new THREE.Mesh(geoBox,mt);q.castShadow=false;q.frustumCulled=false;q.scale.set(w,h,d);q.position.set(x,y,z);q.renderOrder=ro||21;c.add(q);return q;};
  if(i===0){   /* pistola: tre punti (due posteriori bianchi + anteriore verde) sul carrello */
    for(const sx of[-1,1]){sb(.014,.024,.022,m.dk,sx*.02,.1,.012);sb(.008,.008,.004,m.wht,sx*.02,.108,.0005);}
    sb(.012,.026,.02,m.dk,0,.106,.268);sb(.009,.009,.004,m.grn,0,.114,.2575);
  }else if(i===1){   /* fucile con mirino olografico: puntino rosso sul retro della finestra; in mira compare il reticolo (overlay #acog) */
    sb(.008,.008,.002,m.red,0,.232,.2495,23);   /* il puntino sta sul vetro della finestra, non staccato dietro */
  }else if(i===2){   /* fucile a pompa: anello fantasma dietro + lama con punto arancio davanti */
    sb(.012,.06,.014,m.dk,-.026,.096,.07);sb(.012,.06,.014,m.dk,.026,.096,.07);sb(.064,.012,.014,m.dk,0,.126,.07);sb(.064,.012,.014,m.dk,0,.066,.07);sb(.04,.03,.04,m.dk,0,.05,.07);   /* base che regge l'anello al castello */
    sb(.012,.05,.014,m.dk,0,.065,1.02);sb(.015,.015,.014,m.org,0,.098,1.02);
  }else{   /* cecchino: reticolo nel cannocchiale (visibile anche prima di inquadrare) + torrette di regolazione */
    sb(.04,.04,.04,m.dk,0,.268,.28);sb(.04,.04,.04,m.dk,.062,.2,.28);
    sb(.09,.0035,.002,m.blk,0,.2,.062,23);sb(.0035,.09,.002,m.blk,0,.2,.062,23);sb(.007,.007,.002,m.red,0,.2,.0615,24);
  }
}
function vmInit(){
  VM.root=new THREE.Group();VM.root.renderOrder=20;
  if(!camera.parent)scene.add(camera);camera.add(VM.root);
  for(let i=0;i<pm.guns.length;i++){const vm=new THREE.Group(),ho=new THREE.Group();ho.rotation.y=Math.PI;const c=pm.guns[i].clone(true);c.position.set(0,0,0);c.rotation.set(0,0,0);c.visible=true;c.traverse(o=>{o.castShadow=false;o.layers.set(0);o.frustumCulled=false;});vmSights(i,c);ho.add(c);vm.add(ho);vm.visible=false;VM.root.add(vm);VM.w.push({vm,ho,c});}
  VM.armR=vmLimb(-1);VM.armL=vmLimb(1);VM.root.add(VM.armR);VM.root.add(VM.armL);
  VM.fR=vmLimb(-1,3);VM.fL=vmLimb(1,3);   /* pugno con il pollice in vista */VM.fR.visible=VM.fL.visible=false;VM.root.add(VM.fR);VM.root.add(VM.fL);   /* braccia a pugno chiuso per la corsa */
  VM.tmp=new THREE.Vector3();VM.t2=new THREE.Vector3();VM.q=new THREE.Quaternion();VM.ok=true;
}
function vmRot(v,r){let x=v.x,y=v.y,z=v.z,c=Math.cos(r.z),s=Math.sin(r.z),t;t=x*c-y*s;y=x*s+y*c;x=t;   /* Euler XYZ: prima Z, poi Y, poi X */
  c=Math.cos(r.y);s=Math.sin(r.y);t=x*c+z*s;z=-x*s+z*c;x=t;c=Math.cos(r.x);s=Math.sin(r.x);t=y*c-z*s;z=y*s+z*c;y=t;return v.set(x,y,z);}
var RLL=.6;
function vmLimbSet(L,hx,hy,hz,sx,k,roll){   /* il braccio parte da sotto lo schermo e arriva alla mano; la mano meccanica afferra l'arma */
  const ex=hx+sx*.2,ey=hy-.5,ez=hz+.12,dx=hx-ex,dy=hy-ey,dz=hz-ez,l=Math.hypot(dx,dy,dz);
  L.position.set(ex,ey,ez);VM.q.setFromUnitVectors(VM.t2.set(0,0,1),VM.tmp.set(dx,dy,dz).normalize());L.quaternion.copy(VM.q);if(roll){L.rotateZ(roll*sx);}
  L.userData.W.scale.set(.56,l/.84,.56);   /* snellito di lato, allungato fino alla presa (il punto di presa dell'IK e' a .84 dalla spalla) */
}
/* pose di corsa in prima persona per arma: [x,y,z,rot x,rot y,rot z] */
const SPF=[[-.03,-.04,-.05,.5,.1,0],[0,-.03,.02,-.35,.45,-.15],[0,0,0,.5,.5,-.2],[.02,-.03,-.1,0,.95,-.05]];
/* ondeggiamento di corsa per categoria: [frequenza, ampiezza verticale, ampiezza laterale, ampiezza rotazione] — pistola rapida e leggera, fucili medi, cecchino lento, pesante e ampio */
const SPB=[[1.3,.012,.012,.03],[1,.02,.02,.06],[1,.022,.022,.065],[.78,.038,.04,.1]];   /* pistola: pronta in alto · fucile: basso di traverso · pompa: in diagonale al petto · cecchino: portato basso */
window.__SPF=SPF;
function fpView(dt){
  const on=!!G.fp&&!G.dbg&&G.state!=='title'&&!P.dead&&pm.g.visible;
  if(!VM.ok){if(!on||!pm.guns)return;vmInit();}
  VM.root.visible=on;if(!on){if(VM.cr){VM.cr=false;const cr=document.getElementById('cross');if(cr)cr.style.opacity='';}return;}
  const w=WEAPONS[P.wi],id=HID[P.wi]||'pistol',hold=HOLD[id]||HOLD.pistol,un=!!G.unarmed;
  const mv=clamp(hyp(P.vxs||0,P.vzs||0)/6,0,1),aim=P.aimT||0,k=Math.min(1,dt*10);
  const acg=w.id==='rifle'&&!un;   /* ACOG: zoom 2,5x; l'arma 3D resta com'era finche' non si guarda nel cannocchiale */
  {let rs=1;if(acg){const f1=camera.fov,f0=f1+(lerp(68,68/1.5,aim)-lerp(68,68/1.4,aim));rs=Math.tan(f1*Math.PI/360)/Math.tan(f0*Math.PI/360);}VM.rs=rs;VM.root.scale.setScalar(rs);}
  VM.sp=lerp(VM.sp,P.sprint&&aim<.2?1:0,Math.min(1,dt*7));
  {const yw=P.yaw||0,pt=P.pitch||0;let dy=yw-(VM.py===undefined?yw:VM.py);if(dy>Math.PI)dy-=6.2832;if(dy<-Math.PI)dy+=6.2832;const dp=pt-(VM.pp===undefined?pt:VM.pp);VM.py=yw;VM.pp=pt;
   const q=Math.min(1,dt*9),dd=Math.max(dt,.001);VM.lx=lerp(VM.lx||0,clamp(dy/dd*.006,-.05,.05)*(1-aim*.8),q);VM.ly=lerp(VM.ly||0,clamp(-dp/dd*.006,-.04,.04)*(1-aim*.8),q);}   /* l'arma e le braccia "ritardano" quando giri la visuale */
  VM.kick=lerp(VM.kick,P.muzT>0?1:0,Math.min(1,dt*(P.muzT>0?40:12)));
  const rl=P.reload>0&&P.reloadMax?Math.sin(Math.PI*clamp(1-P.reload/P.reloadMax,0,1)):0;VM.rel=lerp(VM.rel,rl,k);
  const bw=Math.sin((P.walk||0)*2)*mv*(1-aim*.8),bx=Math.cos((P.walk||0))*.01*mv*(1-aim*.8);
  const dr=clamp(P.drawT||0,0,1),vt=(P.vault||P.dodge>0)?.22:0;
  const long=id!=='pistol';
  const wk=P.wk||0;   /* arma vicino a un muro: ritirata e canna alzata */
  const x=lerp(long?.17:.2,0,aim)+bx,y=lerp(long?-.15:-.17,-VMS.eye[P.wi]*VMS.sc[P.wi]*VMS.ms[P.wi],aim)+bw*.012-VM.rel*.2-dr*.25-vt-wk*.07,z=lerp(long?-.5:-.4,long?-.42:-.3,aim)+VM.kick*.07+wk*.5;
  for(let i=0;i<VM.w.length;i++){const e=VM.w[i];e.vm.visible=!un&&i===P.wi&&!(w.id==='sniper'&&aim>.6); 
    e.c.visible=e.vm.visible;if(e.vm.visible){{const q=SPF[i],sp=VM.sp,B=SPB[i],ph=(P.walk||0)*B[0],sb=Math.sin(ph)*sp,sb2=Math.sin(ph*2)*sp;   /* posa di corsa per arma + ondeggiamento */
    const ft=Math.abs(Math.sin(ph)),ft2=ft*ft*(3-2*ft)-.5,lg=Math.sin(ph+.5)*.5+.5;   /* ft: impatto del piede (picco ad ogni passo), lg: slancio in avanti */
    e.vm.position.set(x+q[0]*sp+Math.cos(ph)*B[2]*sp*1.3+(VM.lx||0),y+q[1]*sp+ft2*B[1]*1.7*sp+(VM.ly||0),z+q[2]*sp-ft*B[1]*.9*sp+lg*B[1]*.5*sp);
    e.vm.rotation.set(wk*1.3+VM.kick*.1+q[3]*sp+VM.rel*.25-ft2*B[3]*1.1*sp,q[4]*sp+sb*B[3]*1.3+(VM.lx||0)*1.6,VM.rel*.55+q[5]*sp+sb*B[3]*1.8);}e.vm.scale.setScalar(long?.5:.82);}}
  {const hc=!un&&aim>.4;if(VM.cr!==hc){VM.cr=hc;const cr=document.getElementById('cross');if(cr)cr.style.opacity=hc?'0':'';}}   /* con il mirino dell'arma si nasconde il mirino a schermo */
  const hide=((w.id==='sniper'&&aim>.6))&&!un;
  const fs=un&&!hide;   /* pugni chiusi solo a mani vuote; con un'arma si usa la posa di corsa dell'arma */   /* in corsa: pugni chiusi ai lati che pompano a ritmo di passo, arma abbassata fuori vista */
  VM.armR.visible=VM.armL.visible=!hide&&!fs;VM.fR.visible=VM.fL.visible=fs;
  if(fs){const ph=P.walk||0,sw=Math.sin(ph),k2=VM.sp,ab=Math.abs(Math.cos(ph))*.03*k2;   /* mani vuote: pugni chiusi col pollice in vista; da fermo in guardia, in corsa ai lati e pompano */
    const rl=RLL*(1-k2*.5);const cw=Math.cos(ph);vmLimbSet(VM.fR,lerp(.17,.34,k2)-cw*.012*k2+(VM.lx||0),lerp(-.18+bw*.01,-.2,k2)+ab+sw*.055*k2+(VM.ly||0),lerp(-.5,-.42,k2)-sw*.13*k2,1,0,rl);vmLimbSet(VM.fL,lerp(-.17,-.34,k2)+cw*.012*k2+(VM.lx||0),lerp(-.18+bw*.01,-.2,k2)+ab-sw*.055*k2+(VM.ly||0),lerp(-.5,-.42,k2)+sw*.13*k2,-1,0,rl);}
  if(un){}
  else{const e=VM.w[P.wi],vm=e.vm;vm.updateMatrix();const s=long?.5:.82;
    const hp=(lp,out)=>vmRot(out.set(-lp[0]*s,lp[1]*s,-lp[2]*s),vm.rotation).add(vm.position);
    const a=hp(hold[0],VM.tmp),ax=a.x,ay=a.y,az=a.z,b=hp(hold[1],VM.t2);
    const bx2=b.x,by2=b.y,bz2=b.z;   /* b e' VM.t2, che vmLimbSet riusa: va copiato prima, altrimenti la mano sinistra finiva dietro la camera */
    const sp2=VM.sp,hph=(P.walk||0)*SPB[P.wi][0],hf=Math.abs(Math.sin(hph));   /* in corsa le mani non sono rigide: la destra pompa, la sinistra risponde sfasata */
    vmLimbSet(VM.armR,ax,ay+Math.sin(hph+.9)*.013*sp2+hf*.006*sp2,az+Math.cos(hph)*.012*sp2,1);vmLimbSet(VM.armL,bx2,by2+Math.sin(hph+4)*.011*sp2-hf*.005*sp2,bz2-Math.cos(hph+.4)*.014*sp2,-1);}
  /* il lampo di bocca segue la canna della vista in prima persona */
  if(P.muzT>0&&!un&&muzzle.visible){camera.updateMatrixWorld(true);pm.g.updateMatrixWorld(true);const e=VM.w[P.wi];vmRot(VM.tmp.set(0,0,-(.35+w.len)*(long?.5:.82)),e.vm.rotation).add(e.vm.position);VM.tmp.multiplyScalar(VM.rs||1).applyMatrix4(camera.matrixWorld);pm.inner.worldToLocal(VM.tmp);muzzle.position.copy(VM.tmp);}
}

/* posizione reale della bocca della canna (mondo): vista in prima persona = canna del viewmodel, terza persona = canna dell'arma sul modello */
const MZW=new THREE.Vector3();
function muzzleWorld(){
  const w=WEAPONS[P.wi];camera.updateMatrixWorld(true);pm.g.updateMatrixWorld(true);
  const e=VM.ok&&VM.w&&VM.w[P.wi];
  if(G.fp&&!G.dbg&&!G.unarmed&&e&&pm.g.visible){const long=(HID[P.wi]||'pistol')!=='pistol';e.vm.updateMatrix();vmRot(MZW.set(0,0,-(.35+w.len)*(long?.5:.82)),e.vm.rotation).add(e.vm.position);MZW.multiplyScalar(VM.rs||1).applyMatrix4(camera.matrixWorld);}
  else{MZW.set(.08,1.3,.55+w.len);pm.inner.localToWorld(MZW);}
  return MZW;
}
window.__G={update,get cols(){return cols;},get VM(){return VM},get PM(){return pm},updateCamera,camera,zsUpdate:(d)=>zsUpdate(d),get ZS(){return ZS},get PRO(){return PRO;},get BKX(){return BKX;},get BKI(){return BKI;},bkEnd,bkAlarm,bkCrate,bkApplyCP,renderer,gfxApply,explosionFx,addSmoke,addFire,fxSpawn,fxFlame,muzzle,FXL,get GFX(){return GFX;},get GFXQ(){return GFXQ;},startEscape,startOutro,nextFloor,get cf(){return carFires;},scene,pm,G,P,get enemies(){return enemies;},get allies(){return allies;},get boss(){return boss;},get cols(){return cols;},get items(){return items;},get terminals(){return terminals;},get benches(){return benches;},get gate(){return gate;},get codeTerm(){return codeTerm;},
  keys,mouse,startAct,unlock,checkMissions,throwNade,detonate,MS,get mdone(){return mdone;},spawnEnemy,goAlert,damageEnemy,damageBoss,noise,pickupItem,nextAct,closeBench,openBench,die,winGame,tryVault,buildScenario,updateGate,snapshot,fireWeapon,doDodge,startReload};
addEventListener('pointerdown',()=>{if(G.state==='cut'&&G.cutT>1.5)endCut();});
