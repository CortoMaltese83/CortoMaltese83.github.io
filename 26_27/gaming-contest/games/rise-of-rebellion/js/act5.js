'use strict';
/* ====== act5.js — ATTO 5 · IL PROTOCOLLO OMEGA (Sala Circolare del Trasmettitore, 3 fasi, boss MK-IV) ====== */
/* Fase 1: anelli superiori (timer 04:00, 3 console, cecchini, droni, élite)  ·  Fase 2: arena centrale (L'Esecutore MK-IV)  ·  Fase 3: terminale Omega */
const OMC={n:7,half:60,sky:0x050a12,col:0x18212b,wall:0x26323f,wall2:0x364758,ceil:0x0c1218,acc:0x33d4e4,lamp:0x9fe6ff};
const OMR0=23.4,OMR1=32.6,OMRA=28;                  /* raggio interno / esterno / medio della passerella */
const OMSTAT={   /* statistiche di combattimento (valori base a difficoltà Intermedio) */
  mk4:{hp:3000,armor:.3,armorAP:.6,back:1,backHot:2.5,cd:[2.4,1.6],
       laser:{tele:1.3,fire:1.8,tick:.2,dmg:6},cannon:{n:[6,9],gap:.26,dmg:14,tele:.8},stomp:{tele:1,speed:13,dmg:30},
       charge:{tele:1.5,speed:22,max:1.4,dmg:40,hotPillar:6.5,hotMiss:4.5},phase2:.5},
  elite:{hp:150,dmg:11,burst:5,rate:.14,pause:[.7,1.5],range:40,armor:.7},
  grunt:{hp:75,dmg:8},
  sniper:{hp:70,dmg:24,aim:1.6,lock:.35,cd:2.2,range:95},
  drone:{hp:36,dmg:6,burst:2,cd:1.6,speed:6}
};
const OM={stage:'ring',t:240,done:0,cons:[],gaps:[],arcs:[],fx:null,alarm:'',tt:0,term:0,sw:0,safe:{x:0,z:-52},ci:0,ct:0,wave:null,warn:{},seq:0,lastAtk:'',atkN:0};
const omA=(x,z)=>Math.atan2(x,z),omP=(a,r)=>({x:Math.sin(a)*r,z:Math.cos(a)*r});
const omFmt=s=>{s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
const omByte=()=>allies.some(a=>a.role==='tech'&&!a.down&&hyp(a.x-P.x,a.z-P.z)<12);
/* dialoghi dell'Atto 5 (si aggiungono a DLG: playDialog(5,chiave)) */
Object.assign(DLG,{
 '5.a':[['Rook','#e08a3a','Atterraggio... diciamo "di fortuna". Siete tutti interi?'],
   ['Byte','#33d4e4','Interi, ma la radio gracchia: il trasmettitore Omega è qui sotto e il conto alla rovescia è già partito.'],
   ['Zero','#e8e2d0','Davanti a noi c\'è l\'ultima cassa rifornimenti. Facciamo il pieno e scendiamo.'],
   ['Byte','#33d4e4','Al banco da lavoro ho preparato due nuove abilità contro i corazzati: munizioni anti-corazza e scudo cinetico.']],
 '5.1':[['Byte','#33d4e4','Tre stabilizzatori sugli anelli superiori. Se li sovraccarichiamo, il nucleo si abbassa e il Reset si ferma.'],
   ['Rook','#e08a3a','Quattro minuti sul timer. Cecchini sugli anelli e droni in volo: muoviamoci di riparo in riparo.'],
   ['Zero','#e8e2d0','Salto sui varchi, mi accovaccio sotto le scariche. Andiamo.']],
 '5.c1':[['Byte','#33d4e4','Primo stabilizzatore in sovraccarico! Ne mancano due.'],['Zero','#e8e2d0','Avanti, non fermiamoci.']],
 '5.c2':[['Rook','#e08a3a','Due su tre! Il nucleo comincia a vibrare, ragazzo.'],['Byte','#33d4e4','Ancora uno, Zero: il timer corre!']],
 '5.c3':[['Byte','#33d4e4','Terzo sovraccarico! Il Reset è sospeso... ma il nucleo sta cedendo e la piattaforma scende!'],
   ['Rook','#e08a3a','Preparatevi: il sistema di sicurezza estremo di Malakor si sta risvegliando là sotto.'],
   ['Zero','#e8e2d0','Che venga. Quaggiù finisce tutto.']],
 '5.t2':[['Byte','#33d4e4','Due minuti! Così non ce la facciamo, Zero!']],
 '5.t1':[['Rook','#e08a3a','Un minuto, ragazzo! Muoviti!']],
 '5.t0':[['Byte','#33d4e4','Trenta secondi! Sovraccarica anche solo uno stabilizzatore per frenare il Reset!']],
 '5.2':[['Byte','#33d4e4','Segnale enorme proveniente dal nucleo: è l\'Esecutore MK-IV, l\'unità di sicurezza lasciata da Malakor!'],
   ['Rook','#e08a3a','Corazza frontale pesante: le pallottole rimbalzano. Serve un altro approccio.'],
   ['Zero','#e8e2d0','Usate i quattro pilastri come riparo dal laser. Io lo prendo alle spalle.'],
   ['Byte','#33d4e4','Quando carica si surriscalda: il nucleo sulla schiena resta scoperto. Quello è il momento!']],
 '5.2r':[['Byte','#33d4e4','Ancora lui! Ripàrati dal laser e colpiscilo alle spalle quando si surriscalda.']],
 '5.m1':[['Rook','#e08a3a','Laser! Dietro un pilastro, subito!']],
 '5.m2':[['Byte','#33d4e4','Sta caricando! Spostati e fallo schiantare contro un pilastro!']],
 '5.m3':[['Byte','#33d4e4','Si è surriscaldato! Il nucleo sulla schiena è scoperto: colpiscilo adesso!']],
 '5.m4':[['Rook','#e08a3a','Onda d\'urto! Salta, Zero: SPAZIO!']],
 '5.m5':[['Byte','#33d4e4','Corazza incrinata: seconda fase! Arrivano rinforzi e ora spara più in fretta!'],
   ['Rook','#e08a3a','Io e Byte lo teniamo occupato dai lati. Tu colpiscilo alle spalle!']],
 '5.d':[['Rook','#e08a3a','Giù! L\'Esecutore è a terra, ragazzo!'],
   ['Byte','#33d4e4','Il terminale Omega è ai piedi del reattore: avvicinati e annulla il Protocollo.'],
   ['Zero','#e8e2d0','Vado.']],
 '5.fin':[['Byte','#33d4e4','Accesso al terminale... Protocollo Omega in cancellazione. Il Reset globale è annullato.'],
   ['Rook','#e08a3a','Il trasmettitore tace. Il mondo ricorderà, ragazzo. Abbiamo vinto.'],
   ['Zero','#e8e2d0','Non io: tutti noi. Byte, Rook, la Resistenza e chiunque abbia creduto che la memoria dovesse restare libera.'],
   ['Byte','#33d4e4','La Ribellione è salva.'],
   ['Zero','#e8e2d0','E ora... torniamo a casa.']]
});
const OMINTRO=[
 {h:'ATTO 5 · IL PROTOCOLLO OMEGA',x:'Appena l\'aereo decolla, lasciandosi alle spalle l\'Oregon, i radar di bordo intercettano una frequenza d\'emergenza.',d:4.6},
 {w:'Byte',c:'#33d4e4',x:'Zero... è un segnale satellitare! Qualcuno sta trasmettendo dalle Montagne Rocciose.',d:3.8},
 {w:'Rook',c:'#e08a3a',x:'Prima di cadere, Malakor ha attivato il Protocollo Omega: un trasmettitore nascosto tra le montagne.',d:4.4},
 {w:'Byte',c:'#33d4e4',x:'Lancerà un Reset globale irreversibile entro 10 minuti. Se parte, il mondo dimentica tutto. Di nuovo.',d:4.6},
 {w:'Zero',c:'#e8e2d0',x:'Rook, vira verso le Rocciose. Adesso.',d:3},
 {fx:'boom',w:'Rook',c:'#e08a3a',x:'Contraerea! Ci hanno colpito la coda!',d:3.2},
 {fx:'boom',w:'Byte',c:'#33d4e4',x:'Perdiamo quota... Atterraggio d\'emergenza sulla pista ghiacciata! Reggetevi!',d:3.8},
 {h:'ROCCIOSE · PISTA GHIACCIATA',x:'Davanti a voi si apre l\'ingresso della Sala Circolare del Trasmettitore Omega. Il Reset parte tra 10 minuti.',d:4.6}
];
/* ---------- collisioni: passerella ad anello / arena circolare ---------- */
function omWalk(x,z,r){
  const rr=Math.hypot(x,z);
  if(OM.stage==='ring'){
    if(rr-r>=OMR0&&rr+r<=OMR1)return true;
    return Math.abs(x)<=3.4-r&&z<=-OMR0&&z>=-58;
  }
  return rr+r<=35&&rr-r>=6.4;
}
/* ---------- texture ---------- */
function omTex(k,w,h,fn,rx,ry){const t=tcache('om'+k,()=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);return mkTex(cv,true);});t.repeat.set(rx||1,ry||1);return t;}
const omPanel=()=>omTex('wall',256,256,(g,w,h)=>{g.fillStyle='#1a2530';g.fillRect(0,0,w,h);g.strokeStyle='#0c141b';g.lineWidth=3;for(let i=0;i<=4;i++){g.strokeRect(0,i*64,w,64);}for(let i=0;i<8;i++)g.strokeRect(i*32,0,32,h);
  for(let i=0;i<40;i++){g.fillStyle=Math.random()<.5?'rgba(51,212,228,.55)':'rgba(255,90,70,.4)';g.fillRect((Math.random()*8|0)*32+8,(Math.random()*4|0)*64+10,10,5);}},14,3);
const omGrate=()=>omTex('grate',128,128,(g,w,h)=>{g.fillStyle='#2a3540';g.fillRect(0,0,w,h);g.strokeStyle='#161e26';g.lineWidth=2;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16,h);g.stroke();g.beginPath();g.moveTo(0,i*16);g.lineTo(w,i*16);g.stroke();}
  g.fillStyle='rgba(120,150,170,.18)';for(let i=0;i<8;i++)for(let j=0;j<8;j++)if((i+j)%2)g.fillRect(i*16+2,j*16+2,12,12);},22,22);
const omFloor=()=>omTex('arena',512,512,(g,w,h)=>{const c=w/2;g.fillStyle='#16202a';g.fillRect(0,0,w,h);g.strokeStyle='#0b1218';g.lineWidth=2;for(let i=0;i<=16;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,h);g.stroke();g.beginPath();g.moveTo(0,i*32);g.lineTo(w,i*32);g.stroke();}
  for(const r of[60,130,200,250]){g.strokeStyle=r===130?'rgba(255,70,50,.7)':'rgba(51,212,228,.6)';g.lineWidth=r===130?5:3;g.beginPath();g.arc(c,c,r,0,6.283);g.stroke();}
  g.strokeStyle='rgba(217,162,27,.55)';g.lineWidth=10;for(let a=0;a<6.28;a+=.52){g.beginPath();g.arc(c,c,236,a,a+.2);g.stroke();}},1,1);
/* ---------- costruzione dello scenario ---------- */
function omReset(){
  OM.stage=G.devOm||'ring';G.devOm=null;OM.t=240;OM.done=0;OM.term=0;OM.sw=0;OM.warn={};OM.alarm='';OM.seq=0;OM.wave=null;OM.lastAtk='';OM.atkN=0;
}
function omBuild(){
  const st=OM.stage,ring=st==='ring';
  SEED=5151;DEC=true;clearWorld();atmoDispose();HALF=OMC.half;
  OM.briefed=0;OM.cons=[];OM.gaps=[];OM.arcs=[];OM.fx={rings:[],beams:[],core:null,coreL:null};OM.tt=0;OM.wave=null;OM.safe={x:0,z:-52};OM.mk=null;OMW.fn=omWalk;
  SPAWN.x=0;SPAWN.z=ring?-52:-29;GATE.x=0;GATE.z=HALF;
  scene.background=RAWC(OMC.sky);scene.fog=new THREE.FogExp2(0xffffff,.0105);scene.fog.color.copy(scene.background);
  hemi.color.setHex(0x7fb4d8);hemi.groundColor.setHex(0x101820);sun.color.setHex(0xbfe8ff);
  renderer.toneMappingExposure=1.2;hemi.intensity=.75;sun.intensity=.14;G.sunDir=SUNDEF;
  BKI=[];G.unarmed=false;G.ext=null;addItemFn=(t,s,x,z)=>{if(t==='token')omToken(x,z);else bkItem(t,s,x,z);};
  const PL=(c,i,r,x,y,z)=>{const l=new THREE.PointLight(c,i,r);l.position.set(x,y,z);world.add(l);return l;};
  const bx=(c,x,y,z,sx,sy,sz,ry)=>BT.det.boxR(x,y,z,sx,sy,sz,c,0,ry||0,0),gl=(c,x,y,z,sx,sy,sz,ry)=>BT.glow.boxR(x,y,z,sx,sy,sz,c,0,ry||0,0);
  /* caverna: parete circolare, soffitto, anelli luminosi */
  const wm=new THREE.MeshLambertMaterial({map:omPanel(),color:0xffffff,side:THREE.BackSide});
  const cav=new THREE.Mesh(new THREE.CylinderGeometry(58,58,100,64,1,true),wm);cav.position.y=10;world.add(cav);
  for(const y of[-12,2,14,26,40]){const r=new THREE.Mesh(new THREE.CylinderGeometry(57.4,57.4,.5,64,1,true),MB(y%2?0x33d4e4:0xff4a3a,{side:THREE.BackSide}));r.position.y=y;world.add(r);}
  const ce=new THREE.Mesh(new THREE.CircleGeometry(58,48),M(0x0c1218));ce.rotation.x=Math.PI/2;ce.position.y=58;world.add(ce);
  /* nucleo energetico pulsante + fasci azzurri e rossi al soffitto */
  const coreM=MB(0xaaf6ff,{transparent:true,opacity:.9});
  const core=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,86,32),coreM);core.position.y=14;world.add(core);OM.fx.core=core;
  const glass=new THREE.Mesh(new THREE.CylinderGeometry(5.4,5.4,86,32,1,true),MB(0x33d4e4,{transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide}));glass.position.y=14;world.add(glass);
  for(const y of[-8,6,20,34]){const r=new THREE.Mesh(new THREE.CylinderGeometry(7.4,7.4,.7,40,1,true),MB(y%12?0xff4a3a:0x33d4e4,{side:THREE.DoubleSide}));r.position.y=y;world.add(r);OM.fx.rings.push(r);}
  for(let i=0;i<12;i++){const a=i/12*6.283,e=omP(a,44),b=new THREE.Mesh(geoBox,MB(i%2?0xff3a2a:0x33d4e4,{transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));
    b.position.set(e.x/2,(57+50)/2,e.z/2);b.lookAt(e.x,57,e.z);const len=Math.hypot(e.x,e.z,57-50);b.scale.set(.5,.5,len);world.add(b);OM.fx.beams.push(b);}
  OM.fx.coreL=PL(0x6fe8ff,1.3,60,0,3,0);PL(0xff4a3a,.8,48,0,26,0);
  /* schermi olografici con il timer */
  {const cv=document.createElement('canvas');cv.width=256;cv.height=96;OM.fx.cv=cv;const tx=mkTex(cv,false,0);OM.fx.tx=tx;
   for(let i=0;i<6;i++){const a=i/6*6.283+.3,p=omP(a,56.6),m=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({map:tx,toneMapped:false,side:THREE.DoubleSide}));m.scale.set(13,4.9,1);m.position.set(p.x,i%2?4:17,p.z);m.rotation.y=a+Math.PI;world.add(m);}
   omScreen();}
  /* quattro pilastri in cemento armato (riparo reale nell'arena; decorativi nella fase 1) */
  const PIL=[[-14,-14],[14,-14],[-14,14],[14,14]];
  for(const[x,z]of PIL){const pc=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.8,90,16),M(0x56616c));pc.position.set(x,ring?-6:20,z);world.add(pc);
    if(!ring)addBox(x,z,3.2,3.2,40,null,false);}
  if(ring)omRingBuild(bx,gl,PL);else omArenaBuild(bx,gl,PL);
  /* oggetti, nemici, alleati */
  atmoDispose();btFlush(5,true,OMC);skySet(0);dustStyle(2);G.gfxDirty=false;
  P.x=SPAWN.x;P.z=SPAWN.z;P.y=0;P.sy=0;P.yaw=0;P.bodyYaw=0;P.vy=0;P.pitch=.12;
  spawnAlly('Byte',0x2e4a57,0x33d4e4,'tech');spawnAlly('Rook',0x5a4128,0xe08a3a,'combat');
  for(const a of allies){a.x=P.x+(a.idx?2.2:-2.2);a.z=P.z-2.5;}
  if(ring)omRingPopulate();else omArenaPopulate();
  worldFreeze();lightsSetup();
  boss&&showBossBar(false);$('boss').style.display='none';
  const bb=$('boss').querySelector('b');if(bb)bb.textContent=OM.stage==='ring'?'MALAKOR':'L\'ESECUTORE MK-IV';
}
/* ===== fase 1: anelli superiori ===== */
function omRingBuild(bx,gl,PL){
  /* passerella sospesa (con i varchi) sopra il vuoto, anello inferiore e fondo del pozzo */
  const GW=.1,gaps=[-2.35,-.8,.8,2.35];OM.gaps=gaps.map(a=>({a,w:GW*.84}));
  const gm=new THREE.MeshLambertMaterial({map:omGrate(),color:0xffffff,side:THREE.DoubleSide});
  const arcs=[];for(let i=0;i<4;i++){const a0=gaps[i]+GW/2,a1=(i<3?gaps[i+1]:gaps[0]+6.2832)-GW/2;arcs.push([a0,a1]);}
  for(const[a0,a1]of arcs){const m=new THREE.Mesh(new THREE.RingGeometry(OMR0-.5,OMR1+.5,40,1,a0-1.5708,a1-a0),gm);m.rotation.x=-Math.PI/2;m.position.y=-.04;m.receiveShadow=true;world.add(m);}
  const cor=new THREE.Mesh(geoBox,M(0x2a3540));cor.scale.set(7.2,.3,36);cor.position.set(0,-.19,-41);world.add(cor);
  const pit=new THREE.Mesh(new THREE.CircleGeometry(58,48),new THREE.MeshBasicMaterial({map:omFloor(),toneMapped:false,color:0x7a8a9a}));pit.rotation.x=-Math.PI/2;pit.position.y=-26;world.add(pit);
  const low=new THREE.Mesh(new THREE.RingGeometry(36,48,56),M(0x1d2832,{side:THREE.DoubleSide}));low.rotation.x=-Math.PI/2;low.position.y=-14;world.add(low);
  const up=new THREE.Mesh(new THREE.RingGeometry(40,54,56),M(0x1d2832,{side:THREE.DoubleSide}));up.rotation.x=-Math.PI/2;up.position.y=13;world.add(up);
  /* ringhiere interna ed esterna + montanti + strisce luminose */
  for(const rr of[OMR0-.35,OMR1+.35]){const n=72,seg=2*Math.PI*rr/n*1.03;
    for(let i=0;i<n;i++){const a=i/n*6.2832,p=omP(a,rr);bx(0x5d6b78,p.x,1.05,p.z,.08,.08,seg,a+Math.PI/2);bx(0x45515c,p.x,.55,p.z,.06,.06,seg,a+Math.PI/2);
      if(i%3===0)bx(0x3a4550,p.x,.55,p.z,.12,1.1,.12,0);}
    for(let i=0;i<n;i+=2){const a=i/n*6.2832,p=omP(a,rr+(rr<OMRA?-.2:.2));gl(rr<OMRA?0x33d4e4:0xff4a3a,p.x,.12,p.z,.06,.05,seg*1.9,a+Math.PI/2);}}
  /* bordi dei varchi (strisce giallo-nere) */
  for(const g of gaps)for(const s of[-1,1]){const a=g+s*GW/2,p=omP(a,OMRA);gl(0xd9a21b,p.x,.03,p.z,.5,.03,OMR1-OMR0+.6,a);}
  /* pilastri sul bordo esterno e ripari bassi */
  for(const a of[-2.65,2.65,-.35,.35]){const p=omP(a,31.2);addBox(p.x,p.z,2.2,2.2,40,{bt:'det',col:0x56616c},false);}
  for(const a of[-2.05,-1.8,-1.12,-.5,.5,1.12,1.8,2.05]){const p=omP(a,26.2);lowWall(p.x,p.z,3.4,Math.abs(Math.sin(a))<.7);}
  /* scariche elettriche: due archi sulla passerella (si passa solo accovacciati) */
  for(const a of[-1.15,1.15]){const p0=omP(a,OMR0+.2),p1=omP(a,OMR1-.2);
    for(const p of[p0,p1])bx(0x3a4550,p.x,.9,p.z,.5,1.8,.5,0);
    const bolts=[];for(let k=0;k<3;k++){const b=new THREE.Mesh(geoBox,MB(0xbff4ff,{transparent:true,opacity:.95,depthWrite:false}));b.visible=false;world.add(b);bolts.push(b);}
    const lt=PL(0x7fe8ff,0,14,(p0.x+p1.x)/2,1.4,(p0.z+p1.z)/2);
    OM.arcs.push({a,p0,p1,bolts,lt,hitT:0,ph:a*3});}
  /* console stabilizzatrici (una per cecchino) */
  [-Math.PI/2,0,Math.PI/2].forEach((a,i)=>{const p=omP(a,30.6),g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=a+Math.PI;world.add(g);
    mesh(geoBox,M(0x2a3540),0,.8,0,2,1.6,1,g);const scr=mesh(geoBox,MB(0xff3a2a),0,1.3,-.52,1.6,.8,.06,g);mesh(geoBox,M(0x1a222b),0,1.75,0,2.3,.2,1.3,g);
    const beam=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0xff3a2a,transparent:true,opacity:.25,depthWrite:false}));beam.scale.set(.8,26,.8);beam.position.set(p.x,13,p.z);world.add(beam);
    const c={i,a,x:p.x,z:p.z,hp:140,done:false,scr,beam,g,lt:PL(0xff3a2a,.8,16,p.x,3,p.z)};
    cols.push({x0:p.x-1.1,x1:p.x+1.1,z0:p.z-1.1,z1:p.z+1.1,h:1.7,low:false,cx:p.x,cz:p.z,w:2.2,d:2.2});OM.cons.push(c);
    BKI.push({x:p.x-Math.sin(a)*1.6,z:p.z-Math.cos(a)*1.6,r:3.1,hold:true,get time(){return omByte()?2.2:3.8},txt:()=>'per sovraccaricare lo stabilizzatore '+(i+1)+'/3',txt2:'Sovraccarico stabilizzatore '+(i+1)+'/3...',on:()=>!c.done,act:()=>omOverload(c),col:'#ff5a4a'});});
  /* ingresso: cassa rifornimenti, banco da lavoro, token */
  {const g=new THREE.Group();g.position.set(-4.5,0,-47);world.add(g);mesh(geoBox,M(0x4d5236),0,.5,0,1.8,1,1,g);mesh(geoBox,M(0x2f3622),0,1.02,0,1.86,.1,1.06,g);mesh(geoBox,MB(0xd9a21b),0,.55,.52,.9,.3,.02,g);
   const bm=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0xffd23a,transparent:true,opacity:.25,depthWrite:false}));bm.scale.set(.2,5,.2);bm.position.y=2.5;g.add(bm);OM.crate=g;OM.crateOk=true;
   addBox(-4.5,-47,1.8,1,1,null,true);
   BKI.push({x:-4.5,z:-45.6,r:2.6,txt:()=>'Apri l\'ultima cassa rifornimenti',on:()=>OM.crateOk,act:omCrate,col:'#ffd23a'});
   const bb=new THREE.Group();bb.position.set(5,0,-47);world.add(bb);
   mesh(geoBox,M(0x3b4147),0,.45,0,2.2,.9,1,bb);mesh(geoBox,MB(0x33d4e4),0,.95,0,1.9,.06,.7,bb);mesh(geoBox,M(0x252a2e),-.7,1.35,-.3,.1,.8,.1,bb);mesh(geoBox,MB(0x33d4e4),-.7,1.85,-.3,.4,.18,.1,bb);
   const bm2=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0x33d4e4,transparent:true,opacity:.18,depthWrite:false}));bm2.scale.set(.5,9,.5);bm2.position.set(5,4.5,-47);world.add(bm2);
   cols.push({x0:3.9,x1:6.1,z0:-47.5,z1:-46.5,h:.9,low:true,cx:5,cz:-47,w:2.2,d:1});benches.push({x:5,z:-47});
   omToken(8,-50);omToken(2.5,-51);}
  PL(0xdfeaf2,.8,34,0,6,-50);PL(0x33d4e4,.6,30,0,4,-30);
}
function omToken(x,z){const g=new THREE.Group();g.position.set(x,.55,z);
  mesh(geoCyl,M(0x2a3a44,{emissive:0x1a8a99}),0,.2,0,.32,.06,.32,g);mesh(geoBox,MB(0x33d4e4),0,.24,0,.2,.03,.2,g);
  const beam=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0x33d4e4,transparent:true,opacity:.28,depthWrite:false}));beam.scale.set(.1,7,.1);beam.position.set(0,3,0);g.add(beam);
  world.add(g);items.push({type:'token',sub:null,x,z,g,t:Math.random()*6});}
function omCrate(){
  if(!OM.crateOk)return;OM.crateOk=false;OM.crate.visible=false;
  for(let i=0;i<4;i++){P.w[i].mag=magMax(i);P.w[i].res=Math.max(P.w[i].res,WEAPONS[i].res);}
  P.med=Math.min(5,P.med+3);const gt=GTYPES.find(g=>has(g.sk))||GTYPES[0];P.gren[gt.id]+=2;
  sfx('ammo');sfx('unlock');toast('Cassa rifornimenti: 3 bende, 2 granate, munizioni piene','ok',AICONS.ammo);
}
function omScreen(){
  const f=OM.fx;if(!f||!f.cv)return;const g=f.cv.getContext('2d'),W=256,H=96;
  g.fillStyle='#02080e';g.fillRect(0,0,W,H);g.strokeStyle='#33d4e4';g.lineWidth=3;g.strokeRect(2,2,W-4,H-4);
  g.textAlign='center';g.fillStyle='#8fe9f5';g.font='bold 14px monospace';g.fillText('PROTOCOLLO OMEGA',W/2,22);
  const ring=OM.stage==='ring';g.font='bold 46px monospace';g.fillStyle=ring?(OM.t<60?'#ff3a2a':'#ffd23a'):'#4cc24a';
  g.fillText(ring?omFmt(OM.t):'--:--',W/2,66);g.font='bold 12px monospace';g.fillStyle=ring?'#ff6a5a':'#8fe9f5';
  g.fillText(ring?'RESET GLOBALE IN CORSO':OM.stage==='arena'?'RESET SOSPESO · NUCLEO INSTABILE':'ANNULLAMENTO IN ATTESA',W/2,86);
  f.tx.needsUpdate=true;
}
function omRingPopulate(){
  /* cecchini sugli anelli (uno per console), droni di sicurezza e soldati d'élite */
  OM.cons.forEach(c=>{const p=omP(c.a+.26,28.4);omSniper(p.x,p.z);
    for(const s of[-.5,.55]){const q=omP(c.a+s,28);omDrone(q.x,q.z);}});
  for(const a of[-1.95,1.95,-.55,.6]){const p=omP(a,28);omElite(p.x,p.z);}
}
/* ===== fase 2/3: arena centrale ===== */
function omArenaBuild(bx,gl,PL){
  const fm=new THREE.MeshLambertMaterial({map:omFloor(),color:0xffffff});
  const fl=new THREE.Mesh(new THREE.CircleGeometry(35.6,64),fm);fl.rotation.x=-Math.PI/2;fl.position.y=0;fl.receiveShadow=true;world.add(fl);
  const out=new THREE.Mesh(new THREE.RingGeometry(35.6,58,64),M(0x0c1218,{side:THREE.DoubleSide}));out.rotation.x=-Math.PI/2;out.position.y=-6;world.add(out);
  addBox(0,0,8.6,8.6,40,null,false);   /* collisione/ostacolo ai raggi del nucleo (inscritta nel cerchio) */
  const base=new THREE.Mesh(new THREE.CylinderGeometry(6.4,6.9,1.3,40),M(0x2a3540));base.position.y=.65;world.add(base);
  const ring=new THREE.Mesh(new THREE.CylinderGeometry(6.5,6.5,.12,40,1,true),MB(0x33d4e4,{side:THREE.DoubleSide}));ring.position.y=1.3;world.add(ring);
  for(const y of[14,28]){const r=new THREE.Mesh(new THREE.RingGeometry(36.5,48,56),M(0x1d2832,{side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.y=y;world.add(r);
    const gr=new THREE.Mesh(new THREE.CylinderGeometry(36.5,36.5,.4,56,1,true),MB(y>20?0xff4a3a:0x33d4e4,{side:THREE.DoubleSide}));gr.position.y=y+.5;world.add(gr);}
  const rail=new THREE.Mesh(new THREE.CylinderGeometry(35.9,35.9,1.1,64,1,true),MB(0x2a6a78,{side:THREE.DoubleSide,transparent:true,opacity:.55,depthWrite:false}));rail.position.y=.55;world.add(rail);
  for(const[x,z]of[[-14,-14],[14,-14],[-14,14],[14,14]]){const g=new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.3,.3,20),M(0x3a4550));g.position.set(x,.15,z);world.add(g);
    for(let k=0;k<4;k++)gl(0xd9a21b,x+Math.sin(k*1.5708)*1.95,.5,z+Math.cos(k*1.5708)*1.95,.16,.4,.16,0);}
  /* terminale principale Omega ai piedi del reattore */
  const tg=new THREE.Group();tg.position.set(0,0,-9.4);world.add(tg);OM.tg=tg;
  mesh(geoBox,M(0x2a3540),0,.7,0,3,1.4,1.2,tg);mesh(geoBox,MB(0x33d4e4),0,1.25,-.64,2.4,.7,.06,tg);mesh(geoBox,M(0x1a222b),0,1.5,.1,3.2,.2,1.4,tg);
  const tb=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0x33d4e4,transparent:true,opacity:.3,depthWrite:false}));tb.scale.set(1,18,1);tb.position.y=9;tg.add(tb);OM.tbeam=tb;
  tg.visible=OM.stage==='term';
  BKI.push({x:0,z:-11.2,r:3.4,txt:()=>'Annulla il Protocollo Omega',on:()=>OM.term===1,act:omTermUse,col:'#33d4e4'});
  PL(0xdfeaf2,.7,40,-20,8,-10);PL(0x33d4e4,.8,40,20,8,10);PL(0xff4a3a,.6,40,0,10,20);
  OM.safe={x:0,z:-29};
}
function omArenaPopulate(){
  if(OM.stage==='term'){omMkBuild(true);return;}
  omMkBuild(false);
}
/* ---------- L'Esecutore MK-IV ---------- */
function omMkBuild(dead){
  const g=new THREE.Group(),dk=M(0x252b32),pl=M(0x3b4652),ac=M(0xb8372a),gl=MB(0xff2a1a);
  const bx=(par,mat,x,y,z,w,h,d)=>mesh(geoBox,mat,x,y,z,w,h,d,par);
  const lt=M(0x56626f),mt=M(0x8a9299),bk=M(0x14181c),yl=M(0xd9a336),rd=M(0x8f2a20),cy=(par,mat,x,y,z,r,l,ax)=>{const m=mesh(geoCyl,mat,x,y,z,r,l,r,par);if(ax==='z')m.rotation.x=Math.PI/2;else if(ax==='x')m.rotation.z=Math.PI/2;return m;};
  const gb=(par,x,y,z,w,h,d)=>bx(par,gl,x,y,z,w,h,d);
  /* gambe: coscia corazzata con pistoni idraulici, ginocchio rosso, schiniere, piede largo con punta rinforzata e strisce di pericolo */
  const legs=[];for(const s of[-1,1]){const lg=new THREE.Group();lg.position.set(s*.8,2.2,0);g.add(lg);
    bx(lg,pl,0,-.5,0,.84,1.1,.94);bx(lg,lt,s*.43,-.5,0,.08,1.0,.8);bx(lg,dk,0,-.05,.48,.7,.18,.06);bx(lg,lt,0,-.78,.49,.76,.1,.06);
    cy(lg,mt,s*.2,-.55,.52,.07,.95);cy(lg,mt,-s*.2,-.55,.52,.07,.95);gb(lg,0,-.3,.49,.5,.04,.03);
    bx(lg,ac,0,-1.12,.3,.7,.46,.66);bx(lg,rd,0,-1.12,.64,.5,.2,.06);cy(lg,dk,0,-1.1,0,.34,.62,'x');
    bx(lg,dk,0,-1.55,.03,.58,.7,.62);bx(lg,pl,0,-1.5,.36,.66,.78,.16);bx(lg,lt,0,-1.12,.42,.52,.05,.04);
    for(let k=0;k<3;k++)bx(lg,k%2?bk:yl,0,-1.3-k*.16,.45,.5,.07,.03);
    bx(lg,dk,0,-1.88,.05,.78,.2,.8);bx(lg,pl,0,-1.9,.34,.96,.3,1.4);bx(lg,lt,0,-1.76,.52,.8,.07,.9);bx(lg,bk,0,-2.06,.34,1.02,.1,1.46);
    gb(lg,s*.49,-1.0,.0,.03,.7,.04);
    mergeParts(lg);legs.push(lg);}
  const to=new THREE.Group();to.position.set(0,2.2,0);g.add(to);
  /* bacino, addome a segmenti con cavi, torace a strati, spallacci, testa con visiera */
  bx(to,dk,0,.2,0,1.8,.7,1.2);bx(to,lt,0,.55,.6,1.5,.1,.06);cy(to,bk,-.7,.3,.6,.06,.7);cy(to,bk,.7,.3,.6,.06,.7);cy(to,bk,-.45,.3,.62,.05,.7);cy(to,bk,.45,.3,.62,.05,.7);
  for(let k=0;k<4;k++){bx(to,k%2?pl:dk,0,.65+k*.14,0,1.75-k*.04,.12,1.25);}
  bx(to,pl,0,1.4,0,2.5,1.8,1.6);bx(to,lt,0,2.25,0,2.5,.12,1.6);bx(to,dk,0,.95,.3,2.3,.2,1.3);
  bx(to,ac,0,1.55,.82,1.3,.5,.08);bx(to,rd,0,1.55,.87,.9,.3,.05);bx(to,dk,0,1.55,.9,.5,.5,.04);gb(to,0,1.55,.93,.26,.26,.03);gb(to,0,1.55,.93,.08,.6,.03);   /* stemma rosso */
  for(let k=0;k<5;k++){bx(to,bk,-.9,1.15+k*.12,.84,.5,.07,.04);bx(to,bk,.9,1.15+k*.12,.84,.5,.07,.04);}gb(to,-.9,1.12,.83,.5,.03,.03);gb(to,.9,1.12,.83,.5,.03,.03);   /* prese d'aria con luce */
  bx(to,yl,-1.1,1.95,.82,.35,.1,.03);bx(to,yl,-.75,1.95,.82,.35,.1,.03);bx(to,yl,.75,1.95,.82,.35,.1,.03);bx(to,yl,1.1,1.95,.82,.35,.1,.03);
  bx(to,dk,0,2.45,.05,.8,.25,.8);                                                                                           /* collo */
  bx(to,pl,0,2.78,.05,1.05,.8,1.0);bx(to,lt,0,3.2,.05,.9,.1,.9);bx(to,rd,0,3.28,-.05,.16,.22,.9);bx(to,bk,0,2.6,.55,.9,.22,.12);   /* elmo, cresta, mentoniera */
  bx(to,bk,0,2.82,.53,.86,.26,.06);gb(to,0,2.84,.57,.74,.1,.03);gb(to,-.3,2.7,.57,.12,.05,.03);gb(to,.3,2.7,.57,.12,.05,.03);  /* visiera luminosa */
  for(const s of[-1,1]){bx(to,dk,s*.6,2.8,.05,.16,.5,.7);cy(to,mt,s*.62,3.2,-.3,.03,.9);gb(to,s*.62,3.68,-.3,.06,.06,.06);}
  for(const s of[-1,1]){const x=s*1.6;bx(to,pl,x,2.2,0,1.05,.8,1.2);bx(to,lt,x,2.62,0,1.0,.1,1.15);bx(to,ac,x,2.35,.62,.9,.35,.06);bx(to,dk,x+s*.5,2.1,0,.16,.9,1.0);
    for(let k=0;k<3;k++)bx(to,pl,x+s*.1*k,2.75+k*.14,-.1,.5-k*.12,.16,.6-k*.1);cy(to,mt,s*1.1,3.1,-.5,.09,.8);cy(to,bk,s*1.1,3.55,-.5,.12,.14);}   /* spallacci, spuntoni e sfiati */
  /* zaino reattore: il nucleo resta scoperto dietro, protetto da una gabbia */
  bx(to,dk,0,1.55,-.84,1.7,1.7,.14);for(const s of[-1,1]){bx(to,bk,s*.85,1.55,-1.25,.1,1.7,.7);bx(to,bk,0,1.55+s*.85,-1.25,1.7,.1,.7);}
  for(const k of[-.5,0,.5])bx(to,bk,k,1.55,-1.5,.08,1.7,.08);cy(to,mt,-.95,2.7,-.9,.12,1.0);cy(to,mt,.95,2.7,-.9,.12,1.0);
  mergeParts(to);
  /* braccio destro: cannone pesante con tre canne, freno di bocca e nastro munizioni */
  const aR=new THREE.Group();aR.position.set(1.75,1.7,0);to.add(aR);
  bx(aR,dk,0,-.7,.1,.6,1.5,.65);bx(aR,pl,.28,-.7,.1,.1,1.3,.6);cy(aR,mt,-.3,-.5,.25,.06,1.0);bx(aR,rd,0,-1.1,.1,.66,.2,.7);
  bx(aR,pl,0,-1.45,.8,.8,.8,1.7);bx(aR,lt,0,-1.0,.8,.84,.08,1.7);bx(aR,dk,0,-1.9,.8,.7,.1,1.6);bx(aR,bk,.5,-1.5,.5,.3,.4,.5);bx(aR,yl,.5,-1.3,.5,.32,.06,.4);
  for(const[ox,oy]of[[0,0],[-.2,-.18],[.2,-.18]]){cy(aR,dk,ox,-1.45+oy*.8,1.55,.14,1.0,'z');cy(aR,mt,ox,-1.45+oy*.8,2.05,.17,.14,'z');}
  gb(aR,0,-1.45,1.76,.4,.4,.06);gb(aR,-.2,-1.6,1.76,.18,.18,.06);gb(aR,.2,-1.6,1.76,.18,.18,.06);
  mergeParts(aR);
  /* braccio sinistro: emettitore laser con lente, anelli di focalizzazione e alette di raffreddamento */
  const aL=new THREE.Group();aL.position.set(-1.75,1.7,0);to.add(aL);
  bx(aL,dk,0,-.7,.1,.6,1.5,.65);bx(aL,pl,-.28,-.7,.1,.1,1.3,.6);cy(aL,mt,.3,-.5,.25,.06,1.0);bx(aL,rd,0,-1.1,.1,.66,.2,.7);
  bx(aL,pl,0,-1.4,.7,.8,.8,1.3);bx(aL,lt,0,-1.0,.7,.84,.08,1.3);for(let k=0;k<4;k++)bx(aL,dk,-.42,-1.2-k*.1,.4+k*.0,.06,.07,.9);
  for(const k of[-.22,.22]){bx(aL,dk,k,-1.4,1.5,.16,.16,.9);cy(aL,mt,k,-1.4,1.95,.12,.08,'z');gb(aL,k,-1.4,2.0,.1,.1,.03);}
  cy(aL,bk,0,-1.4,1.15,.3,.14,'z');cy(aL,mt,0,-1.4,1.35,.26,.08,'z');gb(aL,0,-1.4,1.4,.12,.12,.04);
  mergeParts(aL);
  const cm=new THREE.MeshBasicMaterial({color:0xffb347,toneMapped:false});const core=new THREE.Mesh(geoBox,cm);core.scale.set(1.1,1.1,.3);core.position.set(0,1.55,-.95);to.add(core);
  const halo=makeHalo(0,1.55,-1.2,0xffa040,3.4,.7,to);
  world.add(g);
  const hp=Math.round(OMSTAT.mk4.hp*DIFFS[G.diff].hp);
  boss={kind:'boss',x:0,z:15,yaw:Math.PI,hp,hpMax:hp,state:dead?'dead':'dormant',stance:0,stV:0,scale:2.2,shield:false,phase:1,hitT:0,deadT:dead?99:0,walk:0,
    m:{g,inner:to,legL:legs[0],legR:legs[1],to,aR,aL,core,cm,halo},
    om:{st:'idle',t:2.5,atk:null,tt:0,hot:0,hotMax:1,rise:0,charge:null,n:0,focus:null,beam:null,fired:0,add1:false,add2:false,lastHit:0}};
  g.position.set(boss.x,dead?-8:-4.5,boss.z);g.rotation.y=boss.yaw;
  const ring=new THREE.Mesh(new THREE.RingGeometry(.96,1,48),new THREE.MeshBasicMaterial({color:0xff4a3a,toneMapped:false,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.12;ring.visible=false;world.add(ring);OM.waveM=ring;
  const bm=new THREE.Mesh(geoBox,MB(0xff3a2a,{transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));bm.visible=false;world.add(bm);boss.om.beamM=bm;
  const tl=new THREE.Mesh(geoBox,MB(0xff3a2a,{transparent:true,opacity:.35,depthWrite:false}));tl.visible=false;world.add(tl);boss.om.teleM=tl;
  if(dead){g.visible=false;OM.term=1;omTermShow();}
}
function omTermShow(){if(OM.tg)OM.tg.visible=true;}
/* ---------- nemici speciali ---------- */
function omElite(x,z){
  const e=spawnEnemy(x,z,'elite'),S=OMSTAT.elite,df=DIFFS[G.diff];
  e.hp=e.hpMax=Math.round(S.hp*df.hp);e.dmg=S.dmg;e.rate=S.rate;e.burstN=S.burst;e.range=S.range;e.armor=S.armor;e.omE=1;
  if(e.lb)e.lb.material.map=plateFor('ÉLITE OMEGA','CORAZZATO','#ff7a3a','enemy');
  return e;
}
function omSniper(x,z){
  const e=spawnEnemy(x,z,'elite'),S=OMSTAT.sniper;e.hp=e.hpMax=Math.round(S.hp*DIFFS[G.diff].hp);e.dmg=S.dmg;e.type='sniper';e.om='sniper';e.range=S.range;
  e.os={st:'idle',t:0,cd:rnd(.5,2),las:null};e.stance=0;e.state='alert';e.yaw=Math.PI;
  if(e.lb)e.lb.material.map=plateFor('CECCHINO','SICUREZZA OMEGA','#ff3a3a','enemy');
  const las=new THREE.Mesh(geoBox,MB(0xff2a1a,{transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));las.visible=false;world.add(las);e.os.las=las;
  return e;
}
function omDrone(x,z){
  const S=OMSTAT.drone,g=new THREE.Group();
  mesh(geoSph,M(0x2a3540),0,0,0,.34,.2,.34,g);mesh(geoBox,MB(0xff2a1a),0,-.02,.3,.14,.1,.06,g);
  for(const s of[-1,1]){mesh(geoBox,M(0x16202a),s*.42,.02,0,.5,.04,.14,g);mesh(geoCyl,MB(0x7fe8ff),s*.6,.06,0,.2,.02,.2,g);}
  g.position.set(x,1.45,z);world.add(g);
  const dm={visible:false,material:{}},e={kind:'enemy',type:'drone',om:'drone',x,z,yaw:rnd(0,6.28),hp:Math.round(S.hp*DIFFS[G.diff].hp),hpMax:Math.round(S.hp*DIFFS[G.diff].hp),dmg:S.dmg,state:'alert',stance:0,scale:.9,
    m:{g,inner:g},ex:dm,bg:dm,fg:dm,lb:null,cd:rnd(.8,2),orb:rnd(0,6.28),ob:rnd(0,1)<.5?1:-1,burst:0,bt:0,deadT:0,hitT:0,fl:0,walk:0,range:60,blob:null};
  enemies.push(e);return e;
}
function omDroneUpdate(e,dt){
  if(e.state==='dead'){if(!e.xp){e.xp=1;explosionFx(e.x,1.3,e.z,3,0xff9a3a);sfxAt('boom',e.x,e.z,.3);if(e.m.g.parent)e.m.g.parent.remove(e.m.g);const i=enemies.indexOf(e);if(i>=0)enemies.splice(i,1);}return;}
  const S=OMSTAT.drone,dx=P.x-e.x,dz=P.z-e.z,d=hyp(dx,dz),see=!P.dead&&d<55;
  e.hitT-=dt;e.cd-=dt;
  if(see){
    e.orb+=e.ob*dt*.5;const want=14,k=clamp((d-want)/6,-1,1);
    const tx=P.x+Math.sin(e.orb)*want,tz=P.z+Math.cos(e.orb)*want,ax=tx-e.x,az=tz-e.z,al=hyp(ax,az)||1,sp=S.speed*clamp(al/6,.2,1);
    moveEnt(e,ax/al*sp*dt,az/al*sp*dt,.4);e.yaw+=clamp(angDiff(Math.atan2(dx,dz),e.yaw),-5*dt,5*dt);
    if(e.cd<=0&&d<42){e.cd=S.cd;e.burst=S.burst;e.bt=0;}
    if(e.burst>0){e.bt-=dt;if(e.bt<=0){e.bt=.16;e.burst--;
      const mx=e.x+sin(e.yaw)*.4,mz=e.z+cos(e.yaw)*.4,hit=Math.random()<clamp(.5-d*.01,.12,.45)*DIFFS[G.diff].acc,tg=segCols(mx,1.45,mz,P.x,1.3,P.z)>.97;
      sfxAt('enemy',e.x,e.z,.5);muzzleFlash(mx,1.45,mz,0xaaf0ff,0x33d4e4);
      if(tg){const ex=hit?P.x:P.x+rnd(-1.4,1.4),ez=hit?P.z:P.z+rnd(-1.4,1.4);fireTracer(mx,1.45,mz,ex,hit?1.3:rnd(.3,1.6),ez,0x7fe8ff);if(hit)damagePlayer(e.dmg,e);}}}
  }
  const bob=Math.sin(G.time*3+e.orb)*.12;e.m.g.position.set(e.x,1.45+bob,e.z);e.m.g.rotation.set(0,e.yaw,Math.sin(G.time*2+e.orb)*.12);
  const hv=e.m.g.children;for(let i=3;i<hv.length;i+=2)hv[i].rotation.y+=dt*40;
}
function omSniperUpdate(e,dt){
  const o=e.os,S=OMSTAT.sniper,dx=P.x-e.x,dz=P.z-e.z,d=hyp(dx,dz);e.hitT-=dt;e.barT-=dt;
  const vis=!P.dead&&d<S.range&&segCols(e.x,1.6,e.z,P.x,P.stance?.9:1.4,P.z)>.99;
  const face=Math.atan2(dx,dz);if(o.st!=='idle'||vis)e.yaw+=clamp(angDiff(face,e.yaw),-4*dt,4*dt);
  o.cd-=dt;
  if(o.st==='idle'){if(vis&&o.cd<=0){o.st='aim';o.t=0;sfxAt('alert',e.x,e.z,.8);}}
  else if(o.st==='aim'){
    o.t+=dt;if(!vis&&o.t>.4){o.st='idle';o.cd=1;o.las.visible=false;}
    else{o.las.visible=true;
      if(o.t<S.aim){o.lx=P.x;o.lz=P.z;}   /* mira: segue il giocatore; poi il bersaglio si blocca e si può schivare */
      const mx=e.x+sin(e.yaw)*.6,mz=e.z+cos(e.yaw)*.6,tx=o.lx,tz=o.lz,ty=1.3;
      const L=hyp(tx-mx,ty-1.5,tz-mz),m=o.las;m.position.set((mx+tx)/2,(1.5+ty)/2,(mz+tz)/2);m.lookAt(tx,ty,tz);m.scale.set(.03+(o.t/S.aim)*.03,.03+(o.t/S.aim)*.03,L);
      m.material.opacity=o.t<S.aim?.35+.25*Math.sin(o.t*30):.95;
      if(o.t>=S.aim+S.lock){o.las.visible=false;o.st='idle';o.cd=S.cd;
        sfxAt('enemy',e.x,e.z,1);muzzleFlash(mx,1.5,mz,0xffe0a0,0xff8a30);
        const clear=segCols(mx,1.5,mz,tx,1.3,tz)>.97;
        fireTracer(mx,1.5,mz,tx,1.3,tz,0xff5a3a);if(clear&&hyp(P.x-tx,P.z-tz)<1.3){damagePlayer(e.dmg,e);P.shake=Math.max(P.shake,.5);}}}
  }
  if(e.state==='dead'&&o.las)o.las.visible=false;
  e.m.g.position.set(e.x,0,e.z);e.m.g.rotation.y=e.yaw;poseHuman(e,0,dt);
  if(e.blob)e.blob.position.set(e.x,.12,e.z);
  const showBar=e.hp<e.hpMax&&e.barT>0;e.bg.visible=e.fg.visible=showBar;if(e.lb)e.lb.visible=showBar;
  if(showBar){const r=Math.max(.02,e.hp/e.hpMax),y=2.3*e.scale;e.bg.position.set(e.x,y,e.z);e.fg.scale.set(1.12*r,.1,1);e.fg.position.set(e.x-.56*(1-r),y,e.z);if(e.lb)e.lb.position.set(e.x,y+.38,e.z);}
}
function omEnemy(e,dt){if(e.om==='drone')omDroneUpdate(e,dt);else if(e.om==='sniper'&&e.state!=='dead')omSniperUpdate(e,dt);else{if(e.os&&e.os.las)e.os.las.visible=false;return false;}return true;}
/* ---------- console stabilizzatrici ---------- */
function omOverload(c){
  if(c.done)return;c.done=true;OM.done++;c.scr.material=MB(0x4cc24a);c.beam.material=new THREE.MeshBasicMaterial({toneMapped:false,color:0x33d4e4,transparent:true,opacity:.2,depthWrite:false});c.lt.color.setHex(0x33d4e4);
  sfx('mission');sfx('boom',.35);P.shake=Math.max(P.shake,.5);explosionFx(c.x,1.5,c.z,4,0x33d4e4);
  toast('Stabilizzatore sovraccaricato ('+OM.done+'/3)','ok');
  if(OM.done>=3){OM.alarm='RESET SOSPESO';omScreen();playDialog(5,'5.c3');setTimeout(()=>{if(G.act===5&&OM.stage==='ring'&&!P.dead&&G.state!=='dead')omSwitch('arena');},7600);}
  else playDialog(5,OM.done===1?'5.c1':'5.c2');
}
function omShot(x,y,z,dm){   /* colpi d'arma contro le console */
  if(OM.stage!=='ring')return;for(const c of OM.cons){if(c.done||y>2.4)continue;if(hyp(c.x-x,c.z-z)<1.7){c.hp-=dm;c.hit=.15;spark(x,y,z,0xffb347,4,3);if(c.hp<=0){toast('Console distrutta: stabilizzatore in sovraccarico','ok');omOverload(c);}}}
}
function omBlast(x,z,R){if(OM.stage!=='ring')return;for(const c of OM.cons)if(!c.done&&hyp(c.x-x,c.z-z)<R)omOverload(c);}
/* ---------- passaggio da una fase all'altra ---------- */
function omSwitch(stage){
  if(OM.sw&&stage==='arena'&&OM.stage==='arena')return;OM.sw=1;dlgStop();G.state='trans';$('hud').classList.remove('on');
  const t=$('trans');$('transLbl').textContent='FASE 2';$('transSub').textContent='Arena centrale · L\'Esecutore MK-IV';t.classList.remove('fade');t.classList.add('on');
  setTimeout(()=>{if(G.act!==5)return;OM.stage=stage;buildScenario(5);refreshAudioEnv();resetPlayerMotion();P.hp=Math.min(P.hpMax,P.hp+25);P.dead=false;G.snap=snapshot();
    MS={kills:0,head:0,crKills:0,vault:0,gKills:0,throws:0,intel:0,sneak:0,far:0};killTimes=[];mdone=[];renderMissions(true);},700);
  setTimeout(()=>{if(G.act!==5)return;t.classList.add('fade');setTimeout(()=>{t.classList.remove('on','fade');omBossCut();},700);},2700);
}
function omBossCut(){
  G.state='cut';G.cutK='omboss';G.cutT=0;$('hud').classList.remove('on');ensureCutEl();setCutTitle('L\'ESECUTORE MK-IV','UNITÀ DI SICUREZZA ESTREMA · PROTOCOLLO OMEGA','#ff3a2a');$('cutTitle').style.opacity=0;cutEl.style.display='block';
  sfx('reset',.8);P.shake=1;
}
function omCutEnd(){
  if(G.state!=='cut')return;const k=G.cutK;G.dbg=null;
  if(k==='omintro'){const e=$('omCap');if(e)e.style.display='none';G.state='play';$('hud').classList.add('on');G.actT=0;ensureLockQuiet();
    toast('Fase 1: sovraccarica i 3 stabilizzatori prima dello scadere del timer','warn');OM.alarm='PROTOCOLLO OMEGA  '+omFmt(OM.t);playDialog(5,'5.a');}
  else if(k==='omboss'){if(cutEl)cutEl.style.display='none';G.state='play';$('hud').classList.add('on');ensureLockQuiet();const b=boss;
    if(b){b.state='active';b.om.rise=1;b.m.g.position.y=0;b.om.t=2;showBossBar(true);setMusic('epic');}
    playDialog(5,'5.2');}
  else if(k==='omfin'){omFinal();}
  else if(k==='omhome'){omHomeEnd();}
}
function omCut(dt){
  G.cutT=(G.cutT||0)+dt;const t=G.cutT,k=G.cutK;
  if(k==='omintro'){
    const e=$('omCap'),I=OMINTRO;OM.ct+=dt;const s=I[OM.ci];
    if(!s){omCutEnd();return;}
    if(OM.ct>=s.d){OM.ci++;OM.ct=0;const n=I[OM.ci];if(!n){omCutEnd();return;}omCapShow(n);}
    return;
  }
  if(k==='omboss'){
    const b=boss;if(!b){omCutEnd();return;}
    const r=Math.min(1,t/3.2),kk=1-Math.pow(1-r,3);b.m.g.position.y=-4.5*(1-kk);P.shake=Math.max(P.shake,.25*(1-r));
    b.m.legL.rotation.x=b.m.legR.rotation.x=0;
    G.dbg={x:-9+t*1.2,y:2.4+t*.35,z:-6,tx:0,ty:2.5+kk*1.2,tz:15};
    if(t>1.6)$('cutTitle').style.opacity=1;
    if(t>5)omCutEnd();return;
  }
  if(k==='omhome'){omHomeUpdate(dt);return;}
  if(k==='omfin'){
    const a=t*.12;G.dbg={x:Math.sin(a)*12,y:3.4,z:-9.4+Math.cos(a)*-6-4,tx:0,ty:3,tz:-9.4};
    if(t>6&&!OM.fadeF){OM.fadeF=1;const e=omCapEl();e.style.display='block';e.style.opacity=0;e.style.transition='opacity 1.6s';e.querySelector('#omCapIn').style.display='none';requestAnimationFrame(()=>{e.style.opacity=1;});}
    if(t>OM.finT)omFinal();return;
  }
}
function omCapEl(){let e=$('omCap');if(!e){e=document.createElement('div');e.id='omCap';
  e.style.cssText='position:fixed;inset:0;z-index:12;background:#02060b;display:none;color:#e8e2d0;pointer-events:none;';
  e.innerHTML='<div id="omCapIn" style="position:absolute;left:8%;right:8%;top:50%;transform:translateY(-50%);text-align:center"><div id="omCapH" style="letter-spacing:.3em;font-size:min(3.4vw,15px);color:#33d4e4;margin-bottom:14px;font-weight:700"></div><div id="omCapW" style="font-weight:700;letter-spacing:.14em;font-size:min(3.4vw,16px);margin-bottom:8px"></div><div id="omCapT" style="font:min(3.8vw,19px)/1.5 sans-serif"></div></div><div style="position:absolute;right:14px;bottom:12px;color:#8a98a6;font:12px sans-serif;letter-spacing:.1em">Spazio / tocca per saltare</div>';
  document.body.appendChild(e);}return e;}
function omCapShow(s){const e=omCapEl();e.querySelector('#omCapH').textContent=s.h||'';const w=e.querySelector('#omCapW');w.textContent=s.w?s.w.toUpperCase():'';w.style.color=s.c||'#e8e2d0';e.querySelector('#omCapT').textContent=s.x;
  if(s.fx==='boom'){sfx('boom',.6);P.shake=1;}else sfx('click');}
function omIntro(){
  G.state='cut';G.cutK='omintro';G.cutT=0;OM.ci=0;OM.ct=0;$('hud').classList.remove('on');const e=omCapEl();e.style.display='block';e.style.opacity=1;e.style.transition='none';e.querySelector('#omCapIn').style.display='block';omCapShow(OMINTRO[0]);
}
/* ---------- terminale finale e schermata conclusiva ---------- */
function omTermUse(){
  if(OM.term!==1)return;OM.term=2;sfx('unlock');sfx('boom',.5);
  const L=DLG['5.fin'];let tot=1200;for(const l of L)tot+=Math.max(3300,l[2].length*65)+300+450;
  G.state='cut';G.cutK='omfin';G.cutT=0;OM.fadeF=0;OM.finT=tot/1000+1.4;$('hud').classList.remove('on');OM.alarm='';playDialog(5,'5.fin');
  if(OM.tbeam)OM.tbeam.material=new THREE.MeshBasicMaterial({toneMapped:false,color:0x4cc24a,transparent:true,opacity:.35,depthWrite:false});
}
function omFinal(){
  if(G.state==='win'||(OH&&G.cutK==='omhome'))return;const e=$('omCap');dlgStop();G.dbg=null;
  if(e){e.style.display='block';e.style.opacity=1;e.style.transition='none';const i=e.querySelector('#omCapIn');if(i)i.style.display='none';}
  $('hud').classList.remove('on');G.state='cut';omHome();
}
/* ---------- aggiornamento per frame ---------- */
function updateOmega(dt){
  OM.tt+=dt;const f=OM.fx;
  if(f){if(f.core){const s=1+Math.sin(OM.tt*2.4)*.05;f.core.scale.set(s,1,s);}if(f.coreL)f.coreL.intensity=1.1+Math.sin(OM.tt*2.4)*.35;
    f.rings.forEach((r,i)=>{r.rotation.y+=dt*(i%2?.6:-.4);r.scale.setScalar(1+Math.sin(OM.tt*1.5+i)*.04);});
    f.beams.forEach((b,i)=>{b.material.opacity=.38+.2*Math.sin(OM.tt*3+i*1.7);});}
  if(OM.stage==='ring')omRing(dt);else omArena(dt);
  const c=OM.cons;for(const k of c)if(k.hit>0){k.hit-=dt;}
}
function omRing(dt){
  if(OM.done<3&&G.state==='play'&&!P.dead){
    OM.t-=dt;OM.alarm='PROTOCOLLO OMEGA  '+omFmt(OM.t);
    for(const[s,k]of[[120,'5.t2'],[60,'5.t1'],[30,'5.t0']])if(OM.t<=s&&!OM.warn[s]){OM.warn[s]=1;toast('Reset globale tra '+(s>=60?(s/60)+' min':s+' s')+'!','bad');sfx('alert',.8);playDialog(5,k);}
    if(Math.ceil(OM.t)!==OM.ts){OM.ts=Math.ceil(OM.t);omScreen();}
    if(OM.t<=0){OM.t=0;OM.alarm='RESET LANCIATO';die('Il timer è scaduto: il Protocollo Omega ha lanciato il Reset globale.');return;}
  }
  /* inizio fase 1: dialogo di briefing appena si entra nell'anello */
  if(!OM.briefed&&hyp(P.x,P.z)<OMR1+1){OM.briefed=1;playDialog(5,'5.1');}
  /* varchi: si saltano con Spazio; caduta = danni e ritorno all'ultimo punto sicuro */
  const rr=hyp(P.x,P.z),a=omA(P.x,P.z),air=P.dodge>0||P.vault||P.y>.1;let near=false,over=false;
  if(rr>=OMR0-.5&&rr<=OMR1+.5)for(const g of OM.gaps){const da=Math.abs(angDiff(a,g.a));if(da<g.w/2)over=true;if(da<g.w/2+.07)near=true;
    if(da<.22&&!OM.gapTip){OM.gapTip=1;toast('Varco nella passerella: salta con SPAZIO appena prima del bordo','warn');}}
  if(over&&!air&&!P.dead){P.hp=Math.max(1,P.hp-18);P.hurt=.4;showFx('fxHurt',.7);sfx('hurt');P.shake=1;P.x=OM.safe.x;P.z=OM.safe.z;P.vxs=P.vzs=0;toast('Sei caduto nel vuoto! −18 PV','bad');}
  else if(!near&&!air)OM.safe={x:P.x,z:P.z};
  /* scariche elettriche: si passa solo accovacciati (C) */
  for(const r of OM.arcs){
    const ph=(OM.tt+r.ph*7)%3.4,on=ph<1.4,warn=ph>3.0;r.hitT-=dt;
    for(let k=0;k<r.bolts.length;k++){const b=r.bolts[k];b.visible=on||(warn&&Math.random()<.5);
      if(b.visible){const j=on?.28:.08,y=1.25+k*.17+rnd(-j,j),L=hyp(r.p1.x-r.p0.x,r.p1.z-r.p0.z);b.position.set((r.p0.x+r.p1.x)/2,y,(r.p0.z+r.p1.z)/2);b.rotation.y=r.a;b.scale.set(.05+(on?.04:0),.05,L);}}
    r.lt.intensity=on?1.6:warn?.5:0;
    if(on&&P.stance===0&&!(P.slide>0)&&!P.vault&&!P.dead&&Math.abs(angDiff(a,r.a))<.03&&rr>OMR0-1&&rr<OMR1+1&&r.hitT<=0){r.hitT=.5;damagePlayer(14,null);P.vxs*=.3;P.vzs*=.3;sfx('hurt');spark(P.x,1.2,P.z,0xbff4ff,6,4);
      if(!OM.arcTip){OM.arcTip=1;toast('Scariche elettriche: accovacciati (C) per passare sotto','warn');}}
    else if(!OM.arcTip&&Math.abs(angDiff(a,r.a))<.2&&rr>OMR0-1&&rr<OMR1+1){OM.arcTip=1;toast('Scariche elettriche: accovacciati (C) per passare sotto','warn');}
  }
  for(const c of OM.cons)if(!c.done)c.scr.material=(Math.sin(OM.tt*6+c.i)>0)?MB(0xff3a2a):MB(0xb02418);
}
function omArena(dt){
  OM.alarm=OM.stage==='arena'&&boss&&boss.state==='active'?'NUCLEO OMEGA INSTABILE':'';
  /* onda d'urto a terra */
  const w=OM.wave;if(w){w.r+=w.v*dt;const m=OM.waveM;m.visible=true;m.scale.set(w.r,w.r,1);m.position.set(w.x,.12,w.z);m.material.opacity=.75*(1-w.r/38);
    if(!w.hit&&Math.abs(hyp(P.x-w.x,P.z-w.z)-w.r)<1.1&&!P.dead){w.hit=true;if(P.y<.2)damagePlayer(w.dmg,null);}
    for(const a of allies){if(a.down||w['h'+a.idx])continue;if(Math.abs(hyp(a.x-w.x,a.z-w.z)-w.r)<1.1){w['h'+a.idx]=1;damageAlly(a,w.dmg);}}
    if(w.r>38){OM.wave=null;m.visible=false;}}
  if(boss&&boss.om)omMkUpdate(boss,dt);
}
function omWave(x,z,v,dmg){OM.wave={x,z,r:1,v,dmg,hit:false};sfx('boom',.6);P.shake=Math.max(P.shake,.6);}
function omFocus(b){
  const al=allies.filter(a=>!a.down&&hyp(a.x-b.x,a.z-b.z)<34);
  return(al.length&&Math.random()<.4)?pick(al):P;
}
function omDamageMK(dmg,info){
  const b=boss;if(!b||b.state!=='active')return;const o=b.om,S=OMSTAT.mk4,src=info&&info.src;
  const behind=Math.abs(angDiff(Math.atan2(P.x-b.x,P.z-b.z),b.yaw))>1.9;
  const back=src==='player'&&behind;let mul;
  if(o.hot>0)mul=back?S.backHot:1;else mul=back?S.back:(has('a_ap')?S.armorAP:S.armor);
  if(src==='nade'||src==='barrel')mul=Math.max(mul,.85);if(src==='ally')mul=Math.max(.5*mul,.1);
  b.hp-=dmg*mul;b.hitT=.12;
  if(src==='player'){spark(b.x-sin(b.yaw)*(back?1:-1),back?3.1:2.8,b.z-cos(b.yaw)*(back?1:-1),back?0xffb347:0xaab4c0,back?5:3,3);if(back&&!OM.coreTip){OM.coreTip=1;toast(o.hot>0?'Nucleo scoperto: danni critici!':'Nucleo colpito (colpi alle spalle: danni pieni)','ok');}else if(!back&&!OM.armTip){OM.armTip=1;toast('Corazza frontale: danni ridotti. Colpiscilo alle spalle o quando si surriscalda','warn');}}
  if(b.hp<b.hpMax*OMSTAT.mk4.phase2&&b.phase===1){b.phase=2;toast('Esecutore MK-IV: corazza incrinata, fase 2!','boss');playDialog(5,'5.m5');}
  if(!o.add1&&b.hp<b.hpMax*.66){o.add1=true;omAdds();}
  if(!o.add2&&b.hp<b.hpMax*.33){o.add2=true;omAdds();}
  if(b.hp<=0){b.hp=0;b.state='dead';b.deadT=0;o.beamM.visible=false;o.teleM.visible=false;OM.waveM.visible=false;OM.wave=null;setMusic('amb');sfx('boom',1);explosionFx(b.x,2.5,b.z,9,0xff7a3a);}
}
function omAdds(){toast('L\'Esecutore richiama le Élite Omega!','bad');for(let i=0;i<2;i++){const a=rnd(0,6.28),p=omP(a,30),e=omElite(p.x,p.z);goAlert(e,P);}}
function omMkUpdate(b,dt){
  const o=b.om,S=OMSTAT.mk4,m=b.m,ph2=b.phase===2;
  b.hitT-=dt;o.tt+=dt;
  if(b.state==='dormant'){m.g.position.set(b.x,m.g.position.y,b.z);return;}
  /* morte: esplosioni a catena, poi il terminale Omega si attiva (fase 3) */
  if(b.state==='dead'){
    if(OM.term===0&&b.deadT<90){b.deadT+=dt;m.to.rotation.x=Math.min(.5,b.deadT*.15);m.g.position.y=-Math.min(2.2,b.deadT*.5);m.cm.color.setHex(0x331a0a);
      if(Math.random()<dt*5){explosionFx(b.x+rnd(-1.5,1.5),rnd(.5,5),b.z+rnd(-1.5,1.5),4,0xff8a2a);sfx('boom',.25);}P.shake=Math.max(P.shake,.25);
      if(b.deadT>3.4){OM.term=1;OM.stage='term';omTermShow();m.g.visible=false;toast('L\'Esecutore MK-IV è distrutto! Raggiungi il terminale Omega','ok');playDialog(5,'5.d');}}
    return;}
  if(OM.mort&&OM.mort.length){for(let i=OM.mort.length-1;i>=0;i--){const q=OM.mort[i];q.t-=dt;q.m.material.opacity=.3+.3*Math.abs(Math.sin(q.t*9));
      if(q.t<=0){explosionFx(q.x,.4,q.z,5,0xff7a3a);sfx('boom',.5);P.shake=Math.max(P.shake,.25);world.remove(q.m);OM.mort.splice(i,1);
        if(!P.dead&&hyp(P.x-q.x,P.z-q.z)<3.4&&P.y<1.2)damagePlayer(24,null);for(const a of allies)if(!a.down&&hyp(a.x-q.x,a.z-q.z)<3.4)damageAlly(a,18);}}}
  const fx=o.focus||P;
  /* surriscaldamento: nucleo scoperto */
  if(o.hot>0){o.hot-=dt;const k=Math.max(0,o.hot/o.hotMax);m.cm.color.setRGB(1,.5+.5*Math.sin(G.time*18)*.4,.2+(1-k)*.4);m.halo&&(m.halo.scale.setScalar(3+Math.sin(G.time*12)*.6));
    if(Math.random()<dt*14)spawnPart(b.x+rnd(-1,1),rnd(2,4),b.z+rnd(-1,1),rnd(-.5,.5),rnd(1.5,3),rnd(-.5,.5),rnd(.5,.9),.2,0xd8e4ec);
    m.to.rotation.x=.18;if(o.hot<=0){o.st='idle';o.t=1;m.to.rotation.x=0;toast('L\'Esecutore si è raffreddato','warn');}return;}
  m.cm.color.setHex(b.hitT>0?0xffffff:0xffb347);
  const dx=fx.x-b.x,dz=fx.z-b.z,d=hyp(dx,dz),h=Math.atan2(dx,dz);let sp=0;
  const turn=(r)=>{b.yaw+=clamp(angDiff(h,b.yaw),-r*dt,r*dt);};
  const walkSp=ph2?4.6:3.5;
  if(o.st==='idle'){
    turn(2);if(d>17){sp=walkSp;moveEnt(b,sin(b.yaw)*sp*dt,cos(b.yaw)*sp*dt,1.5);}else if(d<9){sp=-2.2;moveEnt(b,-sin(b.yaw)*2.2*dt,-cos(b.yaw)*2.2*dt,1.5);}
    o.t-=dt;if(o.t<=0){
      o.focus=omFocus(b);o.n++;let k;const r=Math.random();
      if(o.n%3===0&&o.lastK!=='charge')k='charge';else{const pool=ph2?['laser','cannon','stomp','laser','cannon','barrage','nova']:['laser','cannon','stomp','barrage'];do{k=pick(pool);}while(k===o.lastK&&pool.length>1);}
      o.lastK=k;o.st=k;o.tm=0;o.fired=0;sfx('alert',.9);
      if(k==='laser'){toast('Esecutore: laser! Mettiti al riparo dietro un pilastro','bad');playDialog(5,'5.m1');}
      if(k==='charge'){toast('Esecutore: carica! Fallo schiantare contro un pilastro','bad');playDialog(5,'5.m2');}
      if(k==='stomp'){toast('Onda d\'urto! Salta con SPAZIO','bad');if(!OM.stT){OM.stT=1;playDialog(5,'5.m4');}}
      if(k==='barrage')toast('Esecutore: bombardamento! Esci dai cerchi rossi','bad');
      if(k==='nova')toast('Esecutore: nova di plasma! Passa nel varco tra le sfere','bad');
    }
  }
  else if(o.st==='laser'){
    const L=S.laser;o.tm+=dt;
    if(o.tm<L.tele){turn(2.2);const tm=o.teleM;tm.visible=true;const sx=b.x+sin(b.yaw)*2,sz=b.z+cos(b.yaw)*2,ex=sx+sin(b.yaw)*40,ez=sz+cos(b.yaw)*40,cl=segCols(sx,1.6,sz,ex,1.6,ez),ln=40*Math.min(1,cl);
      tm.position.set(sx+sin(b.yaw)*ln/2,1.6,sz+cos(b.yaw)*ln/2);tm.rotation.y=b.yaw;tm.scale.set(.06,.06,ln);tm.material.opacity=.25+.2*Math.sin(o.tm*25);}
    else if(o.tm<L.tele+L.fire*(ph2?1.25:1)){o.teleM.visible=false;turn(ph2?1.25:.95);const bm=o.beamM;bm.visible=true;
      const sx=b.x+sin(b.yaw)*2,sz=b.z+cos(b.yaw)*2,ex=sx+sin(b.yaw)*42,ez=sz+cos(b.yaw)*42,cl=Math.min(1,segCols(sx,1.6,sz,ex,1.0,ez)),ln=42*cl,tx=sx+(ex-sx)*cl,tz=sz+(ez-sz)*cl;
      bm.position.set((sx+tx)/2,(3+1)/2*0+1.7,(sz+tz)/2);bm.rotation.y=b.yaw;bm.scale.set(.4+.1*Math.sin(G.time*40),.4,ln);
      o.bt=(o.bt||0)-dt;if(o.bt<=0){o.bt=L.tick;
        if(!P.dead&&segCircle(sx,sz,tx,tz,P.x,P.z)<.95&&P.y<1)damagePlayer(L.dmg,null);
        for(const a of allies)if(!a.down&&segCircle(sx,sz,tx,tz,a.x,a.z)<.95)damageAlly(a,5);}
      if(Math.random()<dt*20)spark(tx,.3,tz,0xff7a3a,2,2);P.shake=Math.max(P.shake,.08);}
    else{o.beamM.visible=false;o.teleM.visible=false;o.st='idle';o.t=S.cd[ph2?1:0];}
    m.aR.rotation.x=-.9;
  }
  else if(o.st==='cannon'){
    const C=S.cannon,n=C.n[ph2?1:0];o.tm+=dt;turn(2.6);m.aL.rotation.x=-.7;
    if(o.tm>=C.tele&&o.fired<n&&o.tm>=C.tele+o.fired*C.gap){o.fired++;
      const sx=b.x+sin(b.yaw)*1.2-cos(b.yaw)*1.7,sz=b.z+cos(b.yaw)*1.2+sin(b.yaw)*1.7,sy=2.7,tx=fx.x+(fx===P?P.vxs*.25:0),tz=fx.z+(fx===P?P.vzs*.25:0),ty=1.2;
      const ll=Math.hypot(tx-sx,ty-sy,tz-sz)||1,spd=26,bm=new THREE.Mesh(geoSph,MB(0xff4a3a),0,0,0);bm.scale.set(.3,.3,.3);bm.position.set(sx,sy,sz);world.add(bm);
      bolts.push({m:bm,x:sx,y:sy,z:sz,vx:(tx-sx)/ll*spd+rnd(-1.4,1.4),vy:(ty-sy)/ll*spd,vz:(tz-sz)/ll*spd+rnd(-1.4,1.4),life:3,dmg:C.dmg});sfx('enemy',.9);muzzleFlash(sx,sy,sz,0xffd0a0,0xff4a3a);}
    if(o.fired>=n&&o.tm>C.tele+n*C.gap+.5){o.st='idle';o.t=S.cd[ph2?1:0];m.aL.rotation.x=0;}
  }
  else if(o.st==='stomp'){
    const T=S.stomp;o.tm+=dt;turn(1.6);m.legR.rotation.x=-.8*Math.min(1,o.tm/T.tele);m.to.rotation.x=-.12;
    if(o.tm>=T.tele&&!o.fired){o.fired=1;omWave(b.x,b.z,T.speed*(ph2?1.15:1),T.dmg);m.legR.rotation.x=0;m.to.rotation.x=0;if(ph2)o.dbl=.55;}
    if(o.dbl>0){o.dbl-=dt;if(o.dbl<=0){omWave(b.x,b.z,T.speed*1.15,T.dmg);o.dbl=0;}}
    if(o.fired&&o.tm>T.tele+.9&&!(o.dbl>0)){o.st='idle';o.t=S.cd[ph2?1:0];}
  }
  else if(o.st==='barrage'){   /* bombardamento: cerchi rossi sul pavimento, esplodono dopo 1,5 s */
    o.tm+=dt;turn(1.2);m.aL.rotation.x=m.aR.rotation.x=-1.1;
    if(o.tm>=.6&&!o.fired){o.fired=1;const n=ph2?7:4;sfx('alert',.9);
      for(let i=0;i<n;i++){const a=rnd(0,6.28),r=i===0?0:rnd(2.5,7.5),x=P.x+(i===0?P.vxs*.5:0)+sin(a)*r,z=P.z+(i===0?P.vzs*.5:0)+cos(a)*r;
        if(blockedBy(x,z,.5,null,0))continue;
        const ring=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0xff3a2a,transparent:true,opacity:.4,depthWrite:false}));ring.scale.set(3.4,.03,3.4);ring.position.set(x,.09,z);world.add(ring);
        (OM.mort=OM.mort||[]).push({x,z,t:1.5+i*.12,m:ring});}}
    if(o.fired&&o.tm>1.3){o.st='idle';o.t=S.cd[ph2?1:0]-.4;m.aL.rotation.x=m.aR.rotation.x=0;}
  }
  else if(o.st==='nova'){   /* anello di sfere di plasma con un varco: va attraversato nel varco */
    o.tm+=dt;turn(.8);m.to.rotation.x=-.18*Math.min(1,o.tm);m.halo&&m.halo.scale.setScalar(3.4+o.tm*2);
    if(o.tm>=1.1&&o.fired<2){const k=o.fired;o.fired++;const N=16,gap=(o.gap=k===0?rnd(0,N):o.gap+N/2+rnd(-1,1)),sx=b.x,sz=b.z;sfx('boom',.5);
      for(let i=0;i<N;i++){const dd=((i-gap)%N+N)%N;if(dd<2||dd>N-1)continue;const a=(i+(k?.5:0))/N*6.2832,spd=13;
        const bm=new THREE.Mesh(geoSph,MB(0x6fd8ff),0,0,0);bm.scale.set(.34,.34,.34);bm.position.set(sx,1.3,sz);world.add(bm);
        bolts.push({m:bm,x:sx,y:1.3,z:sz,vx:sin(a)*spd,vy:0,vz:cos(a)*spd,life:3.4,dmg:14});}
      explosionFx(b.x,1.2,b.z,5,0x6fd8ff);P.shake=Math.max(P.shake,.4);o.tm=1.1-.75;}
    if(o.fired>=2&&o.tm>.9){o.st='idle';o.t=S.cd[1];m.to.rotation.x=0;}
  }
  else if(o.st==='charge'){
    const C=S.charge;o.tm+=dt;
    if(o.tm<C.tele){turn(2.8);m.to.rotation.x=.35*(o.tm/C.tele);const tm=o.teleM;tm.visible=true;tm.position.set(b.x+sin(b.yaw)*8,.1,b.z+cos(b.yaw)*8);tm.rotation.y=b.yaw;tm.scale.set(2.4,.04,16);tm.material.opacity=.2+.15*Math.sin(o.tm*30);o.cy=b.yaw;}
    else{o.teleM.visible=false;m.to.rotation.x=.3;const c0=o.tm-C.tele;sp=C.speed;
      const nx=b.x+sin(o.cy)*sp*dt,nz=b.z+cos(o.cy)*sp*dt,cb=blockedBy(nx,nz,1.6,null,0);
      if(!cb){b.x=nx;b.z=nz;}
      if(!P.dead&&hyp(P.x-b.x,P.z-b.z)<2.6&&!o.hitP){o.hitP=1;damagePlayer(C.dmg,null);P.shake=1;}
      if(cb||c0>C.max){const pil=cb&&cb!==OMW.wall&&cb.h>=30;o.hitP=0;o.st='idle';o.hot=o.hotMax=pil?C.hotPillar:C.hotMiss;o.t=1;
        sfx('boom',.9);P.shake=1;explosionFx(b.x+sin(o.cy)*1.5,1.5,b.z+cos(o.cy)*1.5,6,0xffa040);omWave(b.x,b.z,11,25);
        toast(pil?'Schianto contro il pilastro! Nucleo scoperto: colpiscilo alle spalle!':'Si surriscalda: nucleo scoperto, colpiscilo alle spalle!','ok');playDialog(5,'5.m3');}}
  }
  /* animazione: camminata e respiro */
  b.walk+=dt*(Math.abs(sp)*.9+.6);const sw=Math.sin(b.walk)*.45*clamp(Math.abs(sp)/4,0,1);m.legL.rotation.x=sw;if(o.st!=='stomp')m.legR.rotation.x=-sw;
  if(o.st!=='laser')m.aR.rotation.x=lerp(m.aR.rotation.x,0,dt*5);if(o.st!=='cannon')m.aL.rotation.x=lerp(m.aL.rotation.x,0,dt*5);
  if(o.st!=='charge'&&o.st!=='stomp'&&o.hot<=0)m.to.rotation.x=lerp(m.to.rotation.x,0,dt*5);
  m.g.position.set(b.x,m.g.position.y,b.z);m.g.rotation.y=b.yaw;
  m.halo&&m.halo.scale.setScalar(3.4+Math.sin(G.time*5)*.3);
}
/* ---------- minimappa ---------- */
function omMini(ctx,tr,s){
  ctx.lineWidth=Math.max(2,(OMR1-OMR0)*s);ctx.strokeStyle='#243442';ctx.lineCap='butt';
  if(OM.stage==='ring'){
    ctx.beginPath();for(let i=0;i<=72;i++){const p=omP(i/72*6.2832,OMRA),q=tr(p.x,p.z);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);}ctx.stroke();
    ctx.beginPath();const a=tr(0,-OMR0),b=tr(0,-58);ctx.lineWidth=7*s;ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    ctx.fillStyle='#0b1218';for(const g of OM.gaps){const p=omP(g.a,OMRA),q=tr(p.x,p.z);ctx.fillRect(q[0]-3,q[1]-3,6,6);}
    for(const r of OM.arcs){const p=omP(r.a,OMRA),q=tr(p.x,p.z);ctx.fillStyle='#7fe8ff';ctx.fillRect(q[0]-2,q[1]-2,4,4);}
  }else{
    ctx.fillStyle='#1a2630';const c=tr(0,0);ctx.beginPath();ctx.arc(c[0],c[1],35*s,0,6.2832);ctx.fill();ctx.fillStyle='#0b1218';ctx.beginPath();ctx.arc(c[0],c[1],6.4*s,0,6.2832);ctx.fill();
  }
}
function omMis(){
  const f=omFmt;let html,hint;
  if(OM.stage==='ring'){
    html='<li class="'+(OM.done>=3?'d':'')+'">Sovraccarica i 3 stabilizzatori<span>'+OM.done+'/3</span></li><li class="'+(OM.done>=3?'d':'')+'">Ferma il Reset prima dello scadere<span>'+(OM.done>=3?'sospeso':f(OM.t))+'</span></li>';
    hint='Console = puntini rossi sulla minimappa (tieni premuto E, o distruggile a colpi). Salta i varchi con Spazio, accovacciati (C) sotto le scariche, attento ai cecchini (laser rosso).';
  }else{
    const dead=boss&&boss.state==='dead';
    html='<li class="'+(dead?'d':'')+'">Sconfiggi l\'Esecutore MK-IV<span>'+(dead?'fatto':boss?Math.round(boss.hp/boss.hpMax*100)+'%':'')+'</span></li><li class="'+(OM.term===2?'d':'')+'">Annulla il Protocollo Omega<span>'+(OM.term===1?'terminale':OM.term===2?'fatto':'bloccato')+'</span></li>';
    hint=OM.term===1?'Raggiungi il terminale Omega ai piedi del reattore (tasto E).':'Pilastri = riparo dal laser. Frontalmente la corazza regge: colpiscilo alle spalle, soprattutto quando carica e si surriscalda. Salta (Spazio) sulle onde d\'urto.';
  }
  return[html,hint];
}
window.__OM=OM;
window.__boss=()=>boss;window.__en=()=>enemies;

/* ======================================================================
   FINALE · IL RITORNO ALLA BASE
   L'aereo atterra, Zero, Rook e Byte scendono la scaletta tra la folla che applaude,
   poi compare la schermata con kill e headshot.
   ====================================================================== */
let OHS=null,OH=null;
const OHX=-3;                                   /* x del percorso (davanti alla porta dell'aereo) */
function omHomeSign(txt,sub,w,h){return paint(w,h,c=>{c.fillStyle='#16191c';c.fillRect(0,0,w,h);c.fillStyle='#b3261e';c.fillRect(0,0,w,h*.09);c.fillRect(0,h*.91,w,h*.09);
  c.fillStyle='#33d4e4';c.fillRect(0,h*.09,w,h*.025);c.fillRect(0,h*.885,w,h*.025);c.textAlign='center';const fit=(t,px,wt)=>{while(px>8){c.font=wt+' '+px+'px sans-serif';if(c.measureText(t).width<=w*.88)break;px-=2;}return px;};
  c.fillStyle='#f1ead6';fit(txt,h*.38,700);c.fillText(txt,w/2,h*.56);
  c.fillStyle='#33d4e4';fit(sub,h*.14,600);c.fillText(sub,w/2,h*.78);});}
function omPerson(x,z,i,kind){
  const CL=[0x4a5238,0x5a4a36,0x39424a,0x6a3a32,0x2f3b2f,0x6b6f72,0x8a6a2e,0x3b3f55,0x7a3b2a,0x2d4a52],SK=[0xe0b896,0xc99673,0x9c6b4a,0x6f4a34,0xd8a98a,0x8a5a3c,0xf0cfb0],PN=[0x2b2f33,0x3a3d2c,0x4a4338,0x26303a,0x39435a,0x5b5040],HR=[0x1b1613,0x3a281a,0x6b4a24,0x8d8d8d,0x101010,0xa07030,0x5a2a1a],ACC=[0xd9402b,0x33d4e4,0xd9a336,0xf1ead6,0x4cc24a];
  const R=Math.random,g=new THREE.Group(),cl=CL[i%CL.length],skc=SK[(i*7)%SK.length],pn=PN[(i*3)%PN.length],hr=HR[(i*5)%HR.length],ac=ACC[(i*3)%5],st=(i*11)%5,hs=(i*13)%7;
  const sk=M(skc),skD=M(skc===0xf0cfb0||skc===0xe0b896?0xc99673:0x6f4a34),dk=M(0x15171a);
  const b=(mat,px,py,pz,sx,sy,sz,par)=>mesh(geoBox,mat,px,py,pz,sx,sy,sz,par||g);
  /* gambe, scarpe, cintura */
  for(const sx of[-1,1]){b(M(pn),sx*.095,.46,0,.15,.84,.2);b(M(i%3?0x1c1c1e:0xe8e2d0),sx*.095,.055,.04,.16,.09,.28);b(M(0x0e0f10),sx*.095,.008,.045,.17,.02,.3);b(M(0xd8d2c0),sx*.095,.105,.1,.08,.012,.07);b(M(pn+0x0d0d0d&0xffffff),sx*.095,.5,.104,.15,.1,.01);b(M(pn+0x0d0d0d&0xffffff),sx*.19,.46,0,.012,.8,.04);}
  b(M(0x1a1a1a),0,.88,0,.4,.06,.25);b(M(0xb8bcc0),0,.88,.128,.07,.05,.012);b(M(0x0e0f10),0,.88,.134,.03,.025,.006);for(const q of[-.15,.15])b(M(0x0e0f10),q,.9,.12,.03,.05,.02);
  /* busto: 5 stili */
  const jc=M(cl),lt=M(cl+0x1a1a1a&0xffffff);
  b(jc,0,1.17,0,.4,.62,.24);
  if(st===0){b(lt,0,1.17,.122,.03,.6,.005);b(jc,0,1.47,0,.3,.07,.2);b(M(0x20252a),.14,1.05,.125,.1,.1,.02);}
  else if(st===1){b(jc,0,1.5,-.12,.3,.16,.1);b(lt,0,1.05,.125,.22,.1,.02);b(M(0xe8e2d0),-.04,1.4,.122,.008,.14,.01);b(M(0xe8e2d0),.04,1.4,.122,.008,.14,.01);}
  else if(st===2){b(jc,0,.72,0,.44,.38,.27);b(lt,0,.95,.14,.03,.3,.005);b(M(0x15171a),0,1.4,.125,.28,.05,.02);}
  else if(st===3){b(M(0x3a3f2e),0,1.19,.01,.42,.5,.26);b(M(0x15171a),.1,1.08,.135,.12,.12,.02);b(M(0x15171a),-.1,1.08,.135,.12,.12,.02);b(M(0xe8e2d0),0,1.5,.02,.26,.06,.2);}
  else{b(MB(ac),0,1.46,.04,.3,.09,.24);b(MB(ac),.1,1.32,.14,.07,.22,.02);}
  for(const q of[-1,1]){b(jc,q*.22,1.46,0,.1,.06,.27);b(lt,q*.22,1.49,0,.09,.012,.1);}
  b(lt,0,1.5,.1,.16,.05,.05);for(let k=0;k<3;k++)if(st!==0)b(M(0xcfc8b2),0,1.34-k*.15,.126,.02,.02,.008);
  if(i%7===0)b(M(0x3a3626),0,1.2,-.18,.3,.42,.14);
  if(i%4===0)b(MB(0xd9402b),-.21,1.2,.02,.05,.1,.26);   /* fascia rossa al braccio */
  /* collo, testa, volto */
  b(sk,0,1.54,0,.1,.08,.1);b(sk,0,1.67,0,.23,.25,.22);
  const IR=[0x3a6a8a,0x4a3220,0x2f5a3a,0x5a4030][(i*5)%4];
  for(const q of[-1,1]){b(M(0xf4efe6),q*.05,1.68,.112,.055,.04,.01);b(M(IR),q*.05,1.68,.119,.03,.034,.01);b(dk,q*.05,1.68,.124,.014,.02,.008);b(dk,q*.05,1.725,.116,.07,.016,.01);
    b(M(skc===0xf0cfb0||skc===0xe0b896?0xe9a08a:0x7a4a34),q*.085,1.62,.114,.05,.04,.01);b(skD,q*.123,1.66,0,.03,.075,.055);b(skD,q*.126,1.66,0,.012,.04,.03);}
  b(skD,0,1.645,.128,.04,.07,.045);b(skD,0,1.615,.14,.055,.03,.03);b(sk,0,1.54,.1,.2,.07,.05);
  b(M(0x4a1a1a),0,1.585,.116,.1,.05,.02);b(M(0xf4efe6),0,1.598,.124,.085,.018,.008);b(M(0x7a2a2a),0,1.567,.123,.05,.012,.008);
  if(i%5===1){b(M(hr),0,1.572,.122,.14,.03,.02);b(M(hr),0,1.54,.1,.18,.07,.04);}                 /* barba */
  else if(i%5===3)b(M(hr),0,1.61,.126,.12,.025,.012);                                            /* baffi */
  if(i%6===1){for(const q of[-1,1]){b(M(0x1c1c1e),q*.05,1.68,.13,.075,.055,.008);}b(M(0x1c1c1e),0,1.68,.13,.03,.01,.008);}   /* occhiali */
  if(i%8===2){b(MB(ac),0,1.655,.128,.2,.035,.006);b(MB(ac),.07,1.61,.126,.015,.07,.006);}         /* vernice di guerra */
  if(i%9===4){b(MB(0xb3261e),0,1.78,.0,.26,.04,.25);}                                            /* fascia sulla fronte */
  /* capelli e cappelli */
  const H=M(hr);if(hs!==2&&hs!==3){b(H,0,1.72,-.12,.24,.18,.05);b(H,0,1.79,.1,.22,.04,.05);}
  if(hs===0){b(H,0,1.8,-.01,.25,.07,.24);}
  else if(hs===1){b(H,0,1.8,-.01,.25,.07,.24);b(H,0,1.66,-.12,.25,.28,.06);b(H,-.12,1.7,0,.03,.2,.2);b(H,.12,1.7,0,.03,.2,.2);}
  else if(hs===2){b(M(ac),0,1.81,0,.26,.09,.25);b(M(ac),0,1.77,.16,.22,.025,.14);}
  else if(hs===3){b(M(0x2b3138),0,1.82,0,.25,.12,.24);b(MB(ac),0,1.77,0,.255,.02,.245);}
  else if(hs===4){b(H,0,1.79,0,.25,.06,.24);b(H,0,1.585,.09,.2,.09,.04);b(H,0,1.7,-.12,.06,.22,.05);}
  else if(hs===5){b(H,0,1.8,-.01,.24,.06,.23);b(H,0,1.83,-.08,.08,.08,.08);b(H,0,1.7,-.14,.06,.18,.05);}
  else{b(H,0,1.8,-.01,.25,.07,.24);b(H,-.1,1.72,.09,.04,.05,.04);}
  mergeParts(g);
  /* braccia (gruppi a parte: si muovono) */
  const aL=new THREE.Group(),aR=new THREE.Group();aL.position.set(-.27,1.42,0);aR.position.set(.27,1.42,0);g.add(aL);g.add(aR);
  const sl=st===3?M(0xe0dccb):jc;
  for(const A of[aL,aR]){const sd=A===aL?-1:1;
    b(sl,0,-.14,0,.125,.3,.125,A);b(M(st===3?0x3a3f2e:cl),0,-.04,0,.135,.12,.135,A);                    /* manica */
    b(sl,0,-.31,0,.118,.06,.118,A);                                                                 /* gomito */
    b(sl,0,-.44,.035,.11,.26,.11,A).rotation.x=-.26;b(M(0x1c1f22),0,-.575,.07,.118,.035,.118,A);       /* avambraccio piegato e polsino */
    b(sk,0,-.64,.085,.095,.1,.075,A);                                                               /* palmo */
    for(let f=0;f<4;f++)b(sk,-.034+f*.023,-.72,.09,.02,.08,.03,A);                                    /* dita */
    b(sk,sd*-.05,-.63,.1,.03,.07,.03,A).rotation.z=sd*.4;                                            /* pollice */
  }
  if(kind===3){b(dk,.0,-.72,.05,.06,.12,.02,aR);b(MB(0x9fe8ff),0,-.72,.062,.05,.1,.005,aR);}
  mergeParts(aL);mergeParts(aR);
  let flag=null;
  if(kind===2){b(M(0x4a3a28),0,-1.0,0,.035,1.5,.035,aR);flag=b(MB(i%2?0xb3261e:0x33d4e4),.3,-1.55,0,.6,.36,.02,aR);b(MB(0xf1ead6),.3,-1.55,.012,.34,.05,.02,aR);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  const kid=R()<.09;const sc=kid?.7:.93+R()*.14;g.scale.set(sc,sc,sc);
  g.position.set(x,0,z);const dx=OHX-x;g.rotation.y=Math.atan2(dx,0)+(R()-.5)*.55;
  return{g,aL,aR,flag,ph:R()*6.28,k:kind,sp:.8+R()*.5,x,z};
}
function omHome(){
  OH=null;SEED=9090;clearWorld();atmoDispose();OMW.fn=null;HALF=300;BKI=[];G.unarmed=true;G.ext=null;
  scene.background=RAWC(0x9cc4e4);scene.fog=new THREE.FogExp2(0xffffff,.0036);scene.fog.color.copy(scene.background);
  hemi.color.setHex(0xd6e8ff);hemi.groundColor.setHex(0x6a6a52);hemi.intensity=1.05;sun.color.setHex(0xfff0cc);sun.intensity=.95;renderer.toneMappingExposure=1.08;G.sunDir=new THREE.Vector3(.35,.8,.45).normalize();
  const mob=G.mode==='mobile',W=world;
  const bx=(c,x,y,z,sx,sy,sz,par,mb)=>{const m=mesh(geoBox,mb?MB(c):M(c),x,y,z,sx,sy,sz,par||W);m.castShadow=false;m.receiveShadow=true;return m;};
  /* terreno, pista, sentiero e transenne */
  const gr=new THREE.Mesh(geoPlane,M(0x66834d));gr.rotation.x=-Math.PI/2;gr.scale.set(1400,1400,1);W.add(gr);gr.receiveShadow=true;
  bx(0x3b3e42,0,.03,0,900,.06,20);for(let i=-30;i<=30;i++)bx(0xe8e2d0,i*14,.07,0,6,.02,.5,null,1);
  bx(0x474b4f,OHX,.035,-50,12,.05,100);bx(0x8c2a22,OHX,.06,-52,4.2,.04,92);
  for(const s of[-1,1]){bx(0xd8d4c8,OHX+s*2.6,.55,-52,.06,.06,92);for(let z=-8;z>-96;z-=6)bx(0x8a8f94,OHX+s*2.6,.28,z,.08,.56,.08);}
  /* scaletta dell'aereo (porta sul fianco, davanti al percorso) */
  const st=new THREE.Group();W.add(st);bx(0x71767b,OHX,.55,-1.98,1.9,1.1,.66,st);
  for(let k=1;k<=4;k++){const top=1.1-k*.22;bx(0x71767b,OHX,top/2,-2.3-(k-.5)*.6,1.9,top,.6,st);}
  for(const s of[-1,1]){bx(0xd9a336,OHX+s*.92,.82,-3.5,.05,.05,3.2,st);for(const z of[-1.9,-2.9,-4.1])bx(0xd9a336,OHX+s*.92,.45+(z>-2.4?.6:z>-3.4?.2:-.05),z,.05,.9,.05,st);}
  const dr=bx(0x0c0f12,OHX,2.35,-1.665,1.3,2.3,.04);const df=bx(0xd9a336,OHX,2.35,-1.655,1.42,2.42,.03);
  /* striscioni e portale */
  const mkB=(tx,z,ry)=>{const m=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({map:tx,toneMapped:false}));m.scale.set(9,2.25,1);m.position.set(OHX,6.9,z);m.rotation.y=ry;W.add(m);};
  const t1=omHomeSign('BENTORNATI, EROI','LA RIBELLIONE HA VINTO',1024,256);mkB(t1,-30,0);mkB(t1,-30.04,Math.PI);
  for(const s of[-1,1]){bx(0x3a3f44,OHX+s*4.6,4,-30.02,.5,8,.5);bx(0xb3261e,OHX+s*4.6,8.1,-30.02,.7,.3,.7);}
  bx(0x3a3f44,OHX,8.3,-30.02,9.6,.3,.4);
  /* hangar e torre della base */
  bx(0x555d62,OHX,7,-112,60,14,22);bx(0x14181c,OHX,4.2,-100.8,14,8.4,.3);bx(0x3b4247,OHX,14.4,-112,62,.8,24);
  const sg=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({map:omHomeSign('BASE DELLA RIBELLIONE','OREGON',1024,256),toneMapped:false}));sg.scale.set(22,5.5,1);sg.position.set(OHX,11.4,-100.7);W.add(sg);
  bx(0x474e53,OHX-48,16,-104,8,32,8);bx(0x33d4e4,OHX-48,33,-104,3,2,3,null,1);bx(0x474e53,OHX+52,6,-96,22,12,16);
  /* ambientazione: cielo del mattino con sole e nuvole, montagne, colline, foresta, tende, torri faro e recinzione */
  {const R=(a,b)=>a+Math.random()*(b-a),sd=G.sunDir;
   const sk=paint(1024,512,c=>{const g=c.createLinearGradient(0,0,0,512);g.addColorStop(0,'#2f6fb8');g.addColorStop(.55,'#7db4e6');g.addColorStop(.88,'#cfe6f4');g.addColorStop(1,'#eadfc4');c.fillStyle=g;c.fillRect(0,0,1024,512);
     const sx=(Math.atan2(sd.x,-sd.z)/(Math.PI*2)+.5)*1024,sy=512-Math.asin(sd.y)/(Math.PI/2)*512;const gg=c.createRadialGradient(sx,sy,0,sx,sy,150);gg.addColorStop(0,'rgba(255,250,225,1)');gg.addColorStop(.12,'rgba(255,240,190,.9)');gg.addColorStop(1,'rgba(255,230,170,0)');c.fillStyle=gg;c.fillRect(sx-150,sy-150,300,300);
     for(let i=0;i<46;i++){const x=Math.random()*1024,y=300+Math.random()*170,w=60+Math.random()*130;for(let k=0;k<6;k++){const rg=c.createRadialGradient(x+k*w*.14,y+(k%2)*5,0,x+k*w*.14,y,w*.3);rg.addColorStop(0,'rgba(255,255,255,.55)');rg.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=rg;c.fillRect(x+k*w*.14-w*.3,y-w*.17,w*.6,w*.34);}}});
   const dome=new THREE.Mesh(new THREE.SphereGeometry(270,32,16,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({map:sk,side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false}));dome.renderOrder=-20;dome.frustumCulled=false;W.add(dome);
   scene.background=RAWC(0xdfe8ee);scene.fog.color.setHex(0xcfdfe8);
   const cone=new THREE.ConeGeometry(1,1,6,1),cone5=new THREE.ConeGeometry(1,1,5,1),bxg=new THREE.BoxGeometry(1,1,1),sph=new THREE.SphereGeometry(1,10,6),pr=[];
   const P1=(g,c,x,y,z,sx,sy,sz,ry)=>pr.push({g,c,x,y,z,sx,sy,sz,ry:ry||0});
   for(let i=0;i<16;i++){const x=-420+i*56+R(-14,14),h=R(45,90),w=R(70,120),z=-400-R(0,40);P1(cone,0x6f7f8e,x,h/2-2,z,w,h,w*.8,R(0,3));P1(cone,0xf2f6fa,x,h*.76,z,w*.34,h*.3,w*.28,0);}
   for(let i=0;i<22;i++){const x=-520+i*48+R(-10,10),h=R(24,46),w=R(60,100);P1(cone,0x57705a,x,h/2-2,-300-R(0,30),w,h,w*.8,R(0,3));}
   for(const s of[-1,1])for(let i=0;i<6;i++){const hx=R(40,70),hz=R(40,70);P1(sph,0x6c8f4c,OHX+s*(R(100,260)),-6,-(hz+34+R(0,220)),hx,R(12,22),hz,0);}   /* colline: lontane dal corridoio di atterraggio dell'aereo (z≈0) */
   const nt=mob?160:380;for(let i=0;i<nt;i++){const s=Math.random()<.5?-1:1,x=OHX+s*R(34,230),z=-R(-5,280);if(Math.abs(x-OHX)<34||Math.abs(z)<18)continue;const h=R(5,10);P1(bxg,0x4a3a28,x,h*.2,z,.5,h*.4,.5,0);P1(cone5,[0x2f5a33,0x3a6a3a,0x28502d][i%3],x,h*.7,z,h*.4,h*.9,h*.4,R(0,3));}
   for(const s of[-1,1])for(const z of[-40,-72]){const x=OHX+s*19,w=R(0,1);P1(bxg,0xe6e0d2,x,1.5,z,7,3,10,0);P1(cone,s<0?0xb3261e:0xe6e0d2,x,4.1,z,6.4,2.4,8.8,.78);
      P1(bxg,0x8a6a3c,x+s*-4.4,.5,z+3,1.3,1,1.3,0);P1(bxg,0x6a7a44,x+s*-4.4,.5,z-2,1.3,1,1.3,0);}
   for(const s of[-1,1]){const x=OHX+s*26;for(let z=-6;z>-96;z-=4)P1(bxg,0x8a8f94,x,.7,z,.12,1.4,.12,0);P1(bxg,0xb8bcc0,x,1.2,-50,.05,.05,90,0);P1(bxg,0xb8bcc0,x,.6,-50,.05,.05,90,0);
     for(const z of[-24,-60]){P1(bxg,0x3a3f44,x+s*2,6,z,.4,12,.4,0);P1(bxg,0x2a2f33,x+s*2,12.3,z,2.4,.7,1.2,0);}}
   const sc=pMerge(pr);sc.castShadow=false;W.add(sc);
   for(const s of[-1,1])for(const z of[-24,-60]){const l=mesh(geoBox,MB(0xfff6d8),OHX+s*28-s*.01,12.3,z,2.2,.5,1.0,W);l.castShadow=false;}
   /* vegetazione e decorazioni: cespugli, fiori, aiuole, erba alta, alberi vicini, ghirlande, palloncini, veicoli, sacchi e casse */
   {const q=[],Q=(g,c,x,y,z,sx,sy,sz,ry)=>q.push({g,c,x,y,z,sx,sy,sz,ry:ry||0}),FL=[0xd9402b,0xf1c232,0xf4efe6,0xc060d0,0x33d4e4,0xff8a3c],GR=[0x4f7a3a,0x5d8a45,0x3f6a30,0x6f9a4c];
    const side=()=>Math.random()<.5?-1:1,out=(m,M)=>OHX+side()*R(m,M);
    const cb=(x,z,w,d,h,low)=>cols.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,low:!!low,cx:x,cz:z,w,d});   /* collisione per gli arredi: non si attraversano più */
    {const bl=[];for(let i=0;i<(mob?170:640);i++){{const bx=out(11,135),bz=-R(-20,250);if(Math.abs(bz)<7&&bx<OHX+3)continue;const br=R(.55,1.5);bl.push([bx,bz,br,GR[i%4]]);if(br>.9&&Math.abs(bx-OHX)<80&&bz>-150)cb(bx,bz,br*1.6,br*1.6,br*1.1,true);}}bushField(bl,W);}                         /* cespugli */
    {const gl=[];for(let i=0;i<(mob?2200:8000);i++){const x=out(10.5,160),z=-R(-25,270);gl.push([x,z,R(.35,.85),R(0,6.28),GR[i%4]]);}grassField(gl,W);}   /* erba: ciuffi che ondeggiano al vento */
    {const fl=[];for(let i=0;i<(mob?500:2000);i++){const cx=out(10.5,115),cz=-R(-15,245),c=FL[i%6];for(let k=0;k<3;k++)fl.push([cx+R(-.7,.7),cz+R(-.7,.7),R(.25,.55),k?FL[(i+k)%6]:c]);}flowerField(fl,W);}             /* fiori */
    for(const sd of[-1,1])for(let z=-16;z>-88;z-=12){const x=OHX+sd*11.2;cb(x,z,1.4,3.6,.6,true);Q(bxg,0x8a8f94,x,.3,z,1.4,.6,3.6);Q(bxg,0x4a3a28,x,.58,z,1.2,.1,3.4);for(let k=0;k<6;k++)Q(sph,FL[(k+(z|0))%6&7%6],x+R(-.4,.4),.78,z+(k-2.5)*.55,.22,.2,.22);}   /* fioriere lungo il percorso */
    for(let i=0;i<(mob?30:80);i++){const sd=side(),x=OHX+sd*R(30,150),z=-R(-10,250),h=R(7,13);if(Math.abs(z)<18)continue;cb(x,z,.8,.8,6,false);Q(bxg,0x4a3a28,x,h*.25,z,.8,h*.5,.8);Q(bxg,0x3a2c1c,x,.4,z,1.3,.8,1.3);for(let k=0;k<6;k++)Q(sph,GR[(i+k)%4],x+R(-1.8,1.8),h*.62+(k%3)*.9,z+R(-1.8,1.8),R(2,3.4),R(1.6,2.6),R(2,3.4));}   /* alberi grandi */
    for(const sd of[-1,1])for(let z=-14;z>-90;z-=11){const x0=OHX+sd*14.5,x1=x0,z1=z-11;for(let k=0;k<10;k++){const t=(k+.5)/10,zz=z+(z1-z)*t,y=6.3-Math.sin(t*Math.PI)*.9;Q(bxg,FL[(k+(z|0))%6&1?0:k%6],x0,y-.2,zz,.04,.4,.2);}}      /* ghirlande di bandierine */
    for(const [x,z] of[[16,-8],[-20,-12],[22,-50],[-24,-44]])for(let k=0;k<5;k++){const c=[0xd9402b,0x33d4e4,0xd9a336,0xf1ead6,0x4cc24a][k];Q(sph,c,x+k*.6,7+(k%2)*.6,z,.5,.6,.5);Q(bxg,0xf1ead6,x+k*.6,5.6+(k%2)*.3,z,.01,2.4,.01);}   /* palloncini */
    for(const [x,z,ry] of[[14,-6,.3],[-17,-9,-.4],[19,-30,.1]]){cb(x,z,2.6,4.6,1.5,false);Q(bxg,0x4a5238,x,.8,z,2.2,.9,4.4,ry);Q(bxg,0x3a4228,x,1.4,z-.2,1.9,.5,2.2,ry);for(const w of[-1,1])for(const v of[-1.4,1.4])Q(cone5,0x111111,x+w*1.15,.4,z+v,.4,.5,.4);}  /* jeep */
    for(let i=0;i<(mob?10:26);i++){const sd=side(),x=OHX+sd*R(12.5,24),z=-R(2,18)-i*2.5;cb(x,z,1.25,1.25,.7,true);Q(bxg,i%2?0x8a6a3c:0x6a7a44,x,.35,z,1,.7,1,R(0,3));if(i%3==0)Q(bxg,0x2f6a8a,x+1.2,.5,z,.6,1,.6);}   /* casse e bidoni */
    for(const sd of[-1,1])for(let z=-8;z>-14;z-=1)Q(sph,0xb6a37a,OHX+sd*12.8,.2,z,.5,.28,.5);                                                              /* sacchi di sabbia */
    const vg=pMerge(q);vg.castShadow=false;W.add(vg);}
   OHS={dome};}
  /* piante di sfondo e pali con bandiere */
  for(const s of[-1,1])for(let z=-14;z>-92;z-=11){const px=OHX+s*14.5;bx(0x5a4a34,px,3.6,z,.18,7.2,.18);const fl=bx(i2c(z,s),px+s*-.8,6.5,z,1.6,.9,.04,null,1);bx(0xf1ead6,px+s*-.8,6.5,z+.03,.9,.1,.04,null,1);}
  function i2c(z,s){return (z/11|0)%2?0xb3261e:0x2aa9bf;}
  /* aereo */
  const pl=makePlane(true),pg=new THREE.Group();pg.add(pl.g);W.add(pg);
  /* folla */
  const crowd=[];let n=0,sp=mob?3.6:2.7;
  const add=(x,z,k)=>{const p=omPerson(x,z,n++,k);W.add(p.g);crowd.push(p);};
  for(const s of[-1,1])for(const off of[3.6,5.3,7.1,9.0])for(let z=-17-((off*10|0)%3)*.7;z>-86;z-=sp*(off>6?1.3:1)){if(mob&&off>6)break;const rr=Math.random(),k=rr<.12?2:rr<.24?3:rr<.55?0:1;add(OHX+s*(off+Math.random()*.7),z+(Math.random()-.5)*1.1,k);}
  for(const [x,z] of[[-9,-8],[-9.8,-10.5],[-8.2,-13],[-10.4,-6.5],[6,-9],[7.4,-11],[6.2,-14.5],[8.4,-7.5]])add(x,z,Math.random()<.3?2:1);
  /* coriandoli */
  const cf=[],cc=[0xd9402b,0x33d4e4,0xf1ead6,0xd9a336,0x4cc24a];
  for(let i=0;i<(mob?40:90);i++){const m=mesh(geoBox,MB(cc[i%5]),0,-20,0,.16,.02,.1,W);m.castShadow=false;cf.push({m,x:OHX+(Math.random()-.5)*22,y:-20,z:-10-Math.random()*60,vy:1.2+Math.random()*1.4,ph:Math.random()*6,s:3+Math.random()*5});}
  /* eroi: Zero (modello invariato), Rook e Byte */
  const mk=(name,cloth,accent,role)=>{const m=makeHuman({kind:role==='tech'?'byte':'rook',pants:0x2a2f33,cloth:cloth,vest:0x23282b,arm:cloth,skin:role==='tech'?0xb98a6c:0x8f634a,helmet:role==='combat'?0x3a2a1c:null,hair:0x1c1a18,visor:accent});
    m.gun.visible=false;W.add(m.g);return{kind:'ally',m,walk:0,stV:0,stance:0,slide:0,x:OHX,y:1.1,z:-1,yaw:Math.PI,spd:0,role};};
  const al=allies.slice();let rk=null,by=null;
  const rA=al.find(a=>a.role==='combat'),bA=al.find(a=>a.role==='tech');
  rk=mk('Rook',0x5a4128,0xe08a3a,'combat');by=mk('Byte',0x2e4a57,0x33d4e4,'tech');
  OH={t:0,pg,pl,crowd,cf,rk,by,mob,pw:1,fog:.0036,cs:0,done:0,ap:0};
  pm.g.visible=true;P.blob&&(P.blob.visible=false);for(const g of pm.guns)g.visible=false;
  rk.g=rk.m.g;by.g=by.m.g;rk.m.g.visible=false;by.m.g.visible=false;
  $('hud').classList.remove('on');ensureCutEl();cutEl.style.display='block';setCutTitle('BASE DELLA RIBELLIONE','OREGON · ORE 07:42','#e8e2d0');$('cutTitle').style.opacity=0;
  tone(70,9,'sawtooth',.05,40,0);nz(8,.05,500,'lowpass',0,150);
  G.state='cut';G.cutK='omhome';G.cutT=0;G.dbg={x:-60,y:4,z:28,tx:-100,ty:10,tz:0};
  const e=$('omCap');if(e){e.style.transition='opacity 1.8s';e.style.opacity=0;setTimeout(()=>{e.style.display='none';},1900);}
}
const OHT={land:3.2,stop:9.2,go:10.6};     /* touchdown, aereo fermo, apertura porta */
function omHomeWalkPos(tw,lag){            /* posizione lungo il percorso (tw secondi dall'uscita) */
  const v=1.75,t=Math.max(0,tw-lag),d=t*v;let z=-1.0-d,y=1.1;
  if(z<-2.3){const k=Math.min(5,Math.floor((-2.3-z)/.6)+1);y=Math.max(0,1.1-k*.22);}
  return{z,y,x:OHX+Math.sin(d*.35+lag*3)*.12,on:tw>=lag};
}
function omHomeUpdate(dt){
  if(OHS&&OHS.dome)OHS.dome.position.copy(camera.position);
  const H=OH;if(!H)return;
  H.t+=dt;const t=H.t;
  /* aereo: discesa, atterraggio, frenata */
  const v0=45;let px,py=2.5,pitch=0;
  if(t<OHT.land){px=-(v0*(OHT.land-t))-OHT.land*0+0;px=-v0*(OHT.land-t)-135;py=2.5+22*Math.pow(1-t/OHT.land,1.3);pitch=.07*(1-t/OHT.land)+.02;}
  else{const u=Math.min(1,(t-OHT.land)/(OHT.stop-OHT.land));px=-135+135*(1-Math.pow(1-u,2));pitch=Math.max(0,.03*(1-u*3));}
  H.pg.position.set(px,py,0);H.pg.rotation.z=pitch;for(const p of H.pl.props)p.rotation.z+=dt*(u0(t)?45:20);
  function u0(tt){return tt<OHT.stop;}
  if(!H.td&&t>=OHT.land){H.td=1;sfx('step',1);nz(.5,.1,900,'lowpass');P.shake=Math.max(P.shake||0,.1);}
  /* eroi */
  const tw=t-OHT.go,hz=[omHomeWalkPos(tw,0),omHomeWalkPos(tw,1.0),omHomeWalkPos(tw,2.0)];
  const place=(o,p,sd,lx,spd,arms)=>{o.x=p.x+lx;o.y=p.y;o.z=p.z;o.spd=spd;};
  const lead=hz[0],sp=lead.on&&!H.stopped?1.75:0;
  /* Zero */
  {const p=hz[0],mv=p.on?1.75:0;P.x=p.x;P.y=p.y;P.z=p.z;P.yaw=Math.PI;P.vy=Math.PI;P.stance=0;poseHuman(P,mv*1.0,dt);
    pm.g.visible=p.on;pm.g.rotation.order='YXZ';pm.g.rotation.set(0,Math.PI,0);pm.g.position.set(P.x,P.y,P.z);
    if(p.on){const w=Math.sin(t*5.2);pm.armL.rotation.x=Math.sin(P.walk)*.35;pm.armL.rotation.y=0;pm.armL.rotation.z=.05;
      /* saluto: braccio aperto di lato, avambraccio in alto con la mano aperta rivolta alla folla che oscilla */
      pm.armL.scale.y=pm.armR.scale.y=1;pm.armL.userData.el.rotation.set(-.3,0,0);
      pm.armR.rotation.set(0,0,1.45+Math.sin(t*2.1)*.08);pm.armR.userData.el.rotation.set(-1.2,0,1.4+Math.sin(t*7)*.32);}}
  /* Rook, Byte */
  const al2=[[H.rk,hz[1],1.1,0],[H.by,hz[2],-1.1,1]];
  for(const [o,p,lx,ix] of al2){o.m.g.visible=p.on;const mv=p.on?1.75:0;o.x=p.x+lx*(p.z<-6?1:0);o.y=p.y;o.z=p.z;poseHuman(o,mv,dt);
    o.m.g.position.set(o.x,o.y,o.z);o.m.g.rotation.set(0,Math.PI,0);
    if(p.on){if(ix===0){o.m.armR.rotation.x=-2.9+Math.sin(t*5)*.1;o.m.armR.rotation.y=0;o.m.armR.rotation.z=-.1;o.m.armL.rotation.x=Math.sin(o.walk)*.35;o.m.armL.rotation.y=0;o.m.armL.rotation.z=.05;}
      else{o.m.armL.rotation.x=-2.5+Math.sin(t*6+1)*.1;o.m.armR.rotation.x=-2.5+Math.sin(t*6)*.1;o.m.armL.rotation.y=o.m.armR.rotation.y=0;o.m.armL.rotation.z=.4+Math.sin(t*6+1)*.35;o.m.armR.rotation.z=-.4-Math.sin(t*6)*.35;}}}
  /* folla: applausi, salti, bandiere */
  const cheer=t>OHT.stop-1.5;
  for(const c of H.crowd){const a=c.ph+t*c.sp*6;
    if(!cheer){c.aL.rotation.x=c.aR.rotation.x=0;continue;}
    c.g.position.y=(c.k===1?Math.abs(Math.sin(a*.5))*.14:Math.abs(Math.sin(a*.35))*.04);
    if(c.k===0){c.aL.rotation.x=c.aR.rotation.x=-1.25;c.aL.rotation.z=-.1+Math.sin(a*2.2)*.25;c.aR.rotation.z=.1-Math.sin(a*2.2)*.25;}
    else if(c.k===1){c.aL.rotation.x=c.aR.rotation.x=-2.7;c.aL.rotation.z=.25+Math.sin(a)*.3;c.aR.rotation.z=-.25-Math.sin(a+1)*.3;}
    else if(c.k===3){c.aR.rotation.x=-2.25+Math.sin(a*.5)*.06;c.aR.rotation.z=-.1;c.aL.rotation.x=-1.3;c.aL.rotation.z=.1;c.g.position.y=Math.abs(Math.sin(a*.3))*.03;}
    else{c.aR.rotation.x=-3.05;c.aR.rotation.z=Math.sin(a*.6)*.12;c.aL.rotation.x=-1.25;c.aL.rotation.z=-.1+Math.sin(a*2)*.2;if(c.flag)c.flag.rotation.y=Math.sin(a*1.4)*.35;}}
  /* coriandoli */
  if(t>OHT.stop+.5)for(const f of H.cf){if(f.y<-1)f.y=7+Math.random()*10;f.y-=f.vy*dt;f.m.position.set(f.x+Math.sin(t*1.6+f.ph)*.8,Math.max(0,f.y),f.z);f.m.rotation.set(t*f.s*.4+f.ph,t*f.s*.3,t*f.s*.5);f.m.visible=f.y>.05;}
  /* suoni: motore che si spegne, applausi */
  if(t>OHT.stop-1&&!H.snd){H.snd=1;}
  if(cheer){H.apT=(H.apT||0)-dt;if(H.apT<=0){H.apT=.045;nz(.04,.016+Math.random()*.02,1400+Math.random()*3200,'bandpass');}}
  /* regia */
  const lead2=hz[0];let cam;
  if(G.state==='cut'){
    if(t<OHT.land+1.5){cam={x:px*.55-26,y:3.1+Math.max(0,py-2.5)*.1,z:26,tx:px,ty:py+1,tz:0};}
    else if(t<OHT.go){const k=(t-OHT.land-1.5)/(OHT.go-OHT.land-1.5);cam={x:-14-k*3,y:2.0,z:-14,tx:OHX+.4,ty:2.0,tz:-3};}
    else if(tw<5.5){cam={x:OHX-5.2+tw*.1,y:1.7,z:-8.2,tx:OHX,ty:1.0+Math.max(0,lead2.y*.5),tz:-3.5};}
    else if(tw<13){cam={x:OHX+1.5,y:1.55,z:lead2.z-6.8,tx:OHX,ty:1.45,tz:lead2.z};}
    else if(tw<19){cam={x:OHX+.5,y:2.3,z:lead2.z+7.5,tx:OHX,ty:1.6,tz:lead2.z-9};}
    else if(tw<26){const k=(tw-19)/7;cam={x:OHX+11-k*4,y:4.4+k*3,z:lead2.z+8,tx:OHX,ty:1.7,tz:lead2.z-5};}
    else{cam={x:OHX-9,y:5.5,z:lead2.z+10,tx:OHX,ty:1.8,tz:lead2.z-2};}
    G.dbg=cam;
    const ti=$('cutTitle');
    if(t>.8&&t<4.5){ti.style.opacity=1;}else if(tw>.2&&tw<1){setCutTitle('BENTORNATI','ZERO · ROOK · BYTE','#e8e2d0');ti.style.opacity=1;}
    else if(tw>=1&&tw<6.5){ti.style.opacity=1;}else if(tw>=6.5&&tw<22){ti.style.opacity=0;}
    else if(tw>=22){if(!H.cap3){H.cap3=1;setCutTitle('LA MEMORIA È TORNATA','IL MONDO RICORDA CHI È','#33d4e4');}ti.style.opacity=1;}
    else if(t>=4.5)ti.style.opacity=0;
    if(tw>31)omHomeEnd();
  }else{                                /* sotto la schermata dei risultati: orbita lenta */
    H.ap+=dt*.12;G.dbg={x:OHX+Math.sin(H.ap)*13,y:4.2,z:lead2.z+9+Math.cos(H.ap)*3,tx:OHX,ty:1.9,tz:lead2.z-3};
  }
}
function omHomeEnd(){
  if(!OH||OH.done)return;OH.done=1;if(cutEl)cutEl.style.display='none';
  pm.g.visible=true;
  const k=G.stats.kills|0,h=G.stats.head|0,pc=k?Math.round(h/k*100):0;
  $('winTitle').textContent='La Ribellione ha vinto';
  $('winTxt').textContent='Il Protocollo Omega è stato annullato e il Reset globale non partirà mai. Zero, Byte e Rook sono tornati a casa: la memoria è stata restituita al mondo.';
  G.winHtml='<div class="wst"><b data-n="'+k+'">0</b>nemici eliminati</div><div class="wst"><b data-n="'+h+'">0</b>headshot</div><div class="wst"><b data-n="'+pc+'" data-s="%">0%</b>precisione alla testa</div><div class="wst"><b>'+gUnlocked()+'/4</b>granate sbloccate</div>';
  winGame();
  const els=[...document.querySelectorAll('#winStats [data-n]')],t0=performance.now();
  (function tick(){const u=Math.min(1,(performance.now()-t0)/2200),e=1-Math.pow(1-u,3);for(const el of els)el.textContent=Math.round(+el.dataset.n*e)+(el.dataset.s||'');if(u<1&&G.state==='win')requestAnimationFrame(tick);})();
}
function omHomeCleanup(){
  OH=null;OHS=null;pm.g.rotation.order='XYZ';pm.g.rotation.set(0,0,0);pm.inner.position.y=0;pm.g.visible=true;
  pm.armL.rotation.z=pm.armR.rotation.z=0;pm.armL.rotation.y=pm.armR.rotation.y=0;for(const A of[pm.armL,pm.armR]){A.scale.y=1;if(A.userData.el)A.userData.el.rotation.set(0,0,0);}G.unarmed=false;G.dbg=null;
}
