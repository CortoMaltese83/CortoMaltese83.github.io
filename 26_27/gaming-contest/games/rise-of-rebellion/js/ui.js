'use strict';
/* ====== ui.js — Camera, HUD, aggiornamento per frame ====== */
/* ============ camera ============ */
const NEARC=[];
function updateCamera(dt){
  NEARC.length=0;for(let i=0;i<cols.length;i++){const c=cols[i];if(c.x1>P.x-9&&c.x0<P.x+9&&c.z1>P.z-9&&c.z0<P.z+9)NEARC.push(c);}
  const w=WEAPONS[P.wi],k=P.aimT,snip=w.id==='sniper';
  const fov=lerp(68,68/(((G.fp&&w.id==='rifle'&&!G.unarmed)?1.4:w.zoom)*MODF.zoom[wm(P.wi,'sg')]),k)+(P.sprint?4:0)+(P.dodge>0?7:0)-(P.rp||0)*1.6;if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix();}
  const dist=lerp(3.9,snip?.5:2.2,k),side=lerp(.95,snip?0:.6,k);
  P.eyeS=lerp(P.eyeS||1.55,eyeY(),Math.min(1,dt*8));
  const sY=sin(P.yaw),cY=cos(P.yaw),cp=cos(P.pitch),sp=sin(P.pitch),dx=sY*cp,dy=sp,dz=cY*cp;
  const py=P.y+(P.sy||0)+P.eyeS,sx=P.x-cY*side,sz=P.z+sY*side;
  let tx=sx-dx*dist,ty=py-dy*dist+.1,tz=sz-dz*dist;
  const t=segCols(sx,py,sz,tx,ty,tz);if(t<1){const f=Math.max(.04,t-.08);tx=sx+(tx-sx)*f;ty=py+(ty-py)*f;tz=sz+(tz-sz)*f;}
  /* la camera non entra mai dentro ripari, pali o casse: altrimenti da dentro sembrano trasparenti */
  for(let it=0;it<14;it++){let inside=false;
    for(const c of NEARC){if(tx>c.x0-.22&&tx<c.x1+.22&&tz>c.z0-.22&&tz<c.z1+.22&&ty<c.h+.22){inside=true;break;}}
    if(!inside)break;tx=sx+(tx-sx)*.86;ty=py+(ty-py)*.86;tz=sz+(tz-sz)*.86;}
  {let still=false;for(const c of NEARC){if(tx>c.x0-.1&&tx<c.x1+.1&&tz>c.z0-.1&&tz<c.z1+.1&&ty<c.h){still=true;break;}}if(still){tx=P.x-dx*.35;ty=py+.05;tz=P.z-dz*.35;}}
  if(P.dodge<=0&&!P.aim)ty+=sin(P.walk*2)*.028*clamp(hyp(P.vxs,P.vzs)/6,0,1);
  ty=Math.max(ty,.3);
  if(G.fp&&!G.dbg){const fo=.34+.3*clamp((-P.pitch-.3)/.6,0,1)+(P.sprint?.08:0);tx=P.x+Math.sin(P.yaw)*fo;tz=P.z+Math.cos(P.yaw)*fo;ty=py+(P.dodge<=0&&!P.aim?sin(P.walk*2)*.03*clamp(hyp(P.vxs,P.vzs)/6,0,1):0);
    {   /* la camera in prima persona non attraversa mai i muri: contro una parete (o girando vicino a un angolo) resta dentro la stanza */
      const tf=segCols(P.x,py,P.z,tx,ty,tz);if(tf<1){const f=Math.max(0,tf-.2);tx=P.x+(tx-P.x)*f;ty=py+(ty-py)*f;tz=P.z+(tz-P.z)*f;}
      for(const c of NEARC){if(tx>c.x0-.06&&tx<c.x1+.06&&tz>c.z0-.06&&tz<c.z1+.06&&ty<c.h){tx=P.x;tz=P.z;break;}}
    }if(camera.near>.06){camera.near=.05;camera.updateProjectionMatrix();}}else if(camera.near<.06){camera.near=.1;camera.updateProjectionMatrix();}
  const sh=P.shake*.09;tx+=rnd(-sh,sh);ty+=rnd(-sh,sh);tz+=rnd(-sh,sh);
  camPos={x:tx,y:ty,z:tz};camDir={x:dx,y:dy,z:dz};
  camera.position.set(tx,ty,tz);camera.lookAt(tx+dx*50,ty+dy*50,tz+dz*50);
  if(G.dbg){camera.position.set(G.dbg.x,G.dbg.y,G.dbg.z);camera.lookAt(G.dbg.tx,G.dbg.ty,G.dbg.tz);}
  pm.g.visible=!(snip&&k>.6)&&!P.dead;
  sunPlace(P.x,P.z);
}

/* ============ HUD ============ */
const hc={};
function setTxt(id,v){if(hc[id]!==v){hc[id]=v;$(id).textContent=v;}}
let coverNear=false,coverT=0,misT=0,mmT=0;
function updateHUD(dt){
  setTxt('hpTxt',Math.ceil(P.hp)+'/'+P.hpMax);
  const hp=clamp(P.hp/P.hpMax,0,1),bar=$('hpBar');const pw=Math.round(hp*100)+'%';if(hc.hpw!==pw){hc.hpw=pw;bar.style.width=pw;bar.style.background=hp<.3?'#d9402b':'#4cc24a';}
  coverT-=dt;if(coverT<=0){coverT=.3;coverNear=false;P.cover=false;if(P.stance>0)for(const c of cols){if(!c.low||c.h<1)continue;const dx=P.x-clamp(P.x,c.x0,c.x1),dz=P.z-clamp(P.z,c.z0,c.z1);if(dx*dx+dz*dz<2.6){coverNear=true;P.cover=true;break;}}}
  setTxt('stTxt',['In piedi','Accovacciato','Prono'][P.stance]+(coverNear?' · al riparo':'')+(P.slide>0?' · scivolata':P.sprint?' · corsa':'')+(has('a_shield')?' · scudo '+Math.round(P.shd):''));
  const w=WEAPONS[P.wi],ws=P.w[P.wi];
  if(hc.wi!==P.wi){hc.wi=P.wi;$('wIcon').innerHTML=ICONS[w.id];setTxt('wName',w.name);}
  setTxt('amMag',P.reload>0?'···':String(ws.mag));setTxt('amRes',String(ws.res));
  const mm=magMax(P.wi),tk=P.reload>0?-1:ws.mag;
  if(hc.tk!==tk+'/'+mm){hc.tk=tk+'/'+mm;let h='';if(mm<=30)for(let i=0;i<mm;i++)h+='<i'+(i<tk?'':' class="e"')+'></i>';$('ticks').innerHTML=h;}
  const gt=GTYPES[P.gsel];
  const gk=gt.id+(has(gt.sk)?1:0);if(hc.gk!==gk){hc.gk=gk;$('itGi').innerHTML=GICONS[gt.id];$('itG').classList.toggle('lk',!has(gt.sk));}
  if(!hc.mi){hc.mi=1;$('itMi').innerHTML=GICONS.med;$('itGk').textContent=G.mode==='mobile'?'':'G';}
  setTxt('itGn',has(gt.sk)?'×'+P.gren[gt.id]:'🔒');$('itG').classList.toggle('z',has(gt.sk)&&P.gren[gt.id]<=0);
  setTxt('itMn','×'+P.med);$('itM').classList.toggle('z',P.med<=0);
  const ex=G.mode==='mobile'?'':'<b>Q</b> granata · <b>Tab</b> ruota armi';
  if(hc.ex!==ex){hc.ex=ex;$('exTxt').innerHTML=ex;}
  setTxt('tokN',String(P.tokens));
  const sp=(w.spread*(P.aim?.45:1)*[1,.8,.55][P.stance]*(hyp(P.vxs,P.vzs)>1?1.7:1)*(P.sprint?2:1))*420+5;
  const gap=Math.round(sp)+'px';if(hc.gap!==gap){hc.gap=gap;$('cross').style.setProperty('--g',gap);}
  const am=G.mode==='mobile'&&!!mouse[2];if(hc.am!==am){hc.am=am;$('tbAim').classList.toggle('p',am);}
  const scOn=w.id==='sniper'&&P.aimT>.75;if(hc.sc!==scOn){hc.sc=scOn;$('scope').classList.toggle('on',scOn);$('cross').style.display=scOn?'none':'block';}
  {const ao=(G.fp&&w.id==='rifle'&&!G.unarmed&&!P.dead)?Math.round(clamp((P.aimT-.35)/.25,0,1)*20)/20:0;if(hc.ao!==ao){hc.ao=ao;const a=$('acog');a.classList.toggle('on',ao>0);a.style.opacity=ao;}}   /* mirino olografico: reticolo in mira, zoom 1,4x */
  if(scOn){hc.scn=(hc.scn||0)+1;if(hc.scn%5===1){const z=(w.zoom*MODF.zoom[wm(P.wi,'sg')]).toFixed(1)+'×';if(hc.scz!==z){hc.scz=z;$('scZoom').textContent=z;}
    let rg='— m';try{const r=traceRay(camPos.x,camPos.y,camPos.z,camDir.x,camDir.y,camDir.z,400,true,false);if(r&&r.d<399)rg=Math.round(r.d)+' m';}catch(_){}
    if(hc.scr!==rg){hc.scr=rg;$('scRng').textContent=rg;}}}
  if(scOn){const pr=P.fireCd>0?Math.round(clamp(1-P.fireCd/w.rate,0,1)*50)*2:100;if(hc.scd!==pr){hc.scd=pr;$('scopeCd').style.strokeDasharray=pr+' '+(100-pr);$('scope').classList.toggle('cyc',pr<100);}}
  // boss e allarme
  if(boss&&boss.state!=='dormant'&&boss.state!=='dead'){const v=Math.round(boss.hp/boss.hpMax*100)+'%',sh=boss.shield;if(hc.bb!==v+sh){hc.bb=v+sh;const b=$('bossBar');b.style.width=sh?'100%':v;b.className=sh?'sh':'';}}
  const al=$('alarm');
  if(G.escape&&G.act===3){al.style.display='block';const s=Math.max(0,Math.ceil(G.escT));setTxt('alarm','FUGGI!  '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'));}else if(G.sab&&G.sab.t!=null&&bossLvl()){al.style.display='block';const s=Math.max(0,Math.ceil(G.sab.t));setTxt('alarm','SABOTAGGIO  '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'));}else if(G.act===5&&OM.alarm){al.style.display='block';setTxt('alarm',OM.alarm);}else al.style.display='none';
  misT-=dt;if(misT<=0){misT=.25;renderMissions();}
  mmT-=dt;if(mmT<=0){mmT=.05;if(G.state==='play')drawMini();}
}
function renderMissions(force){
  if(G.act===0){bkRenderMis(force);return;}
  const defs=curDefs();let html='';
  if(bossLvl()){
    const sd=G.sab?G.sab.done:0;
    html+='<li class="'+(sd>=3?'d':'')+'">Sabota i terminali di Reset<span>'+sd+'/3</span></li>';
    html+='<li class="'+(boss&&boss.state==='dead'?'d':'')+'">Sconfiggi Malakor<span>'+(boss?(boss.shield?'scudo attivo':'vulnerabile'):'')+'</span></li>';
  }
  defs.forEach((d,i)=>{const v=Math.min(d.n,missionVal(d));html+='<li class="'+(mdone[i]?'d':'')+'">'+d.t+'<span>'+(mdone[i]?'fatto':v+'/'+d.n)+'</span></li>';});
  if(G.act===1&&!bossLvl()){const gu=Math.min(3,gUnlocked());
    html+='<li class="'+(gu>=3?'d':'')+'">Sblocca 3 granate al banco da lavoro<span>'+(gu>=3?'fatto':gu+'/3')+'</span></li>';
    html+='<li class="k">Entra nel palazzo di Malakor<span>'+(gate&&gate.unlocked?'avanti!':'da sbloccare')+'</span></li>';}
  let hint='';
  if(G.act===5){const o=omMis();html=o[0];hint=o[1];}
  else if(G.act===4){hint='Raggiungi l\'aereo di evacuazione (puntino verde sulla minimappa) prima che il palazzo ti seppellisca.';html='<li>Raggiungi l\'aereo di evacuazione<span>corri!</span></li>';}
  else if(G.act>=2){hint=G.floor===1&&G.cell&&!G.cell.open?(G.hasKey?'Hai la chiave: portala alla cella di Byte e Rook (in basso a destra dell\'ingresso).':'Byte e Rook sono in cella. Un soldato con la chiave è segnato in giallo sulla minimappa.'):G.floor===4?(boss&&boss.state==='dead'?(G.escape?'FUGGI! Raggiungi l\'ascensore di servizio (porta verde, puntino verde sulla minimappa).':'Malakor è sconfitto!'):boss&&boss.shield?'Sabota i terminali rossi (puntini rossi sulla minimappa), poi sconfiggi Malakor.':'Lo scudo è caduto: sconfiggi Malakor!'):(G.exit&&G.exit.open?'Sali le scale: porta verde in fondo al piano (puntino verde sulla minimappa).':'Completa le missioni per sbloccare le scale. Banchi da lavoro: quadrati blu.');}
  else if(G.act===1){const all=mdone.length>=5&&mdone.every(Boolean);
    if(gate&&gate.open)hint=gate.unlocked?'Entra nel palazzo di Malakor.':G.codeFound?'Codice '+gate.code+': inseriscilo al portone del palazzo di Malakor.':'Trova il terminale viola con il codice (puntino viola sulla minimappa).';
    else if(all)hint='Sblocca almeno 3 granate al banco da lavoro ('+Math.min(3,gUnlocked())+'/3).';
    else hint='Banchi da lavoro: quadrati blu sulla mappa.';}
  else hint='Gli obiettivi extra danno token.';
  const sig=html+hint;if(hc.mis!==sig||force){hc.mis=sig;$('misList').innerHTML=html;$('misHint').textContent=hint;}
}
const mmc=$('mm').getContext('2d');
const _mmB=[],_mmL=[];let _mmT=-9,_mmC=null;
function drawMini(){
  const c=150,R=48,s=c/R,ctx=mmc;
  if(_mmC!==cols||G.time-_mmT>.3){_mmC=cols;_mmT=G.time;_mmB.length=0;_mmL.length=0;for(const o of cols){const d=hyp(o.cx-P.x,o.cz-P.z);if(o.h>=3&&d<=R*1.7+o.w+8)_mmB.push(o);if(o.low&&d<=R*1.3+8)_mmL.push(o);}}ctx.clearRect(0,0,300,300);ctx.save();ctx.beginPath();ctx.arc(c,c,c-2,0,6.2832);ctx.clip();
  ctx.fillStyle='rgba(10,16,18,.75)';ctx.fillRect(0,0,300,300);
  const fx=sin(P.yaw),fz=cos(P.yaw),rx=-cos(P.yaw),rz=sin(P.yaw);
  const tr=(x,z)=>{const dx=x-P.x,dz=z-P.z;return[c+(dx*rx+dz*rz)*s,c-(dx*fx+dz*fz)*s];};
  if(G.act===5)omMini(ctx,tr,s);
  ctx.fillStyle='#34414a';
  for(const o of _mmB){const a=tr(o.x0,o.z0),b=tr(o.x1,o.z0),d=tr(o.x1,o.z1),e=tr(o.x0,o.z1);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(d[0],d[1]);ctx.lineTo(e[0],e[1]);ctx.closePath();ctx.fill();}
  ctx.fillStyle='#6b7479';for(const o of _mmL){const p=tr(o.cx,o.cz);ctx.fillRect(p[0]-2,p[1]-2,4,4);}
  const dot=(x,z,col,r,sq)=>{const p=tr(x,z);const dx=p[0]-c,dy=p[1]-c;if(dx*dx+dy*dy>(c-8)*(c-8))return;ctx.fillStyle=col;if(sq)ctx.fillRect(p[0]-r,p[1]-r,r*2,r*2);else{ctx.beginPath();ctx.arc(p[0],p[1],r,0,6.2832);ctx.fill();}};
  for(const b of benches)dot(b.x,b.z,'#3aa0ff',5,true);
  for(const t of terminals)dot(t.x,t.z,t.done?'#4cc24a':'#d9402b',5,true);
  if(G.ext)dot(G.ext.x,G.ext.z,'#4cc24a',6,true);
  if(G.act===0||G.act===5)for(const t of BKI)if(!t.on||t.on())dot(t.x,t.z,t.col||'#ffd23a',4);
  if(G.exit&&(G.act===2||G.escape))dot(GATE.x,GATE.z,G.exit.open?'#4cc24a':'#e0452b',6,true);
  if(gate&&gate.open){dot(GATE.x,GATE.z,'#e0452b',6,true);if(codeTerm&&!G.codeFound)dot(codeTerm.x,codeTerm.z,'#b06aff',5);}
  for(const it of items)if(it.type==='token')dot(it.x,it.z,'#33d4e4',3);
  for(const e of enemies)if(e.state!=='dead')dot(e.x,e.z,e.state==='alert'?'#ff4a3a':e.state==='sus'?'#f5c518':'#8a2a22',3.4);
  for(const e of enemies)if(e.key&&e.state!=='dead')dot(e.x,e.z,'#ffd23a',5.5);
  for(const a of allies)if(!a.down)dot(a.x,a.z,'#33d4e4',3.6);
  if(boss&&boss.state!=='dead')dot(boss.x,boss.z,'#ff2a1a',6);
  ctx.restore();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(c,c-9);ctx.lineTo(c+6,c+7);ctx.lineTo(c,c+3);ctx.lineTo(c-6,c+7);ctx.closePath();ctx.fill();
}

/* ============ aggiornamento ============ */
function manageSpawns(){
  if(G.act===5)return;
  const fl=G.act===2||G.act===3,cfg=fl?FL[G.floor||1]:ACTS[G.act],md=fl?30:48;let n=0;for(const e of enemies)if(e.state!=='dead')n++;if(n>=cfg.cap)return;
  for(let k=0;k<6;k++){const s=freeSpot(md,2.5);if(hyp(s.x-P.x,s.z-P.z)<md)continue;
    const e=spawnEnemy(s.x,s.z,Math.random()<cfg.elite?'elite':'grunt');e.state='sus';e.invest={x:P.x+rnd(-14,14),z:P.z+rnd(-14,14)};e.susT=0;break;}
}
function update(dt){
  G.actT+=dt;updateLamps(dt);updateFires(dt);
  applyLook();updatePlayer(dt);if(G.act===0)updateBunker(dt);
  for(const e of enemies.slice())updateEnemy(e,dt);
  for(const a of allies)updateAlly(a,dt);
  if(G.act===5)updateOmega(dt);else updateBoss(dt);
  updateNades(dt);updateSmokesFires(dt);updateBolts(dt);
  for(const it of items){it.t+=dt;it.g.position.y=.55+sin(it.t*2)*.08;it.g.rotation.y+=dt;}
  spawnT-=dt;if(spawnT<=0){spawnT=5;manageSpawns();}
  if(G.sab&&G.sab.t!=null&&!P.dead){G.sab.t-=dt;if(G.sab.t<=0){G.sab.t=null;die("Sabotaggio fallito: gli allarmi hanno richiamato l'intero esercito di Malakor.");}}
  updateFxDom(dt);
}

