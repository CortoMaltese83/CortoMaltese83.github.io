'use strict';
/* ====== extras.js — Ruota delle armi, barili, fascicoli, vita ambientale ====== */
/* ============ ruota delle armi (stile TLOU2) ============ */
let wSel=null,wx=0,wy=0;
function openWheel(){
  if(G.wheel||G.mode==='mobile'||P.vault||P.dodge>0)return;
  let h='';for(let i=0;i<4;i++){const w=WEAPONS[i],ok=weaponOK(i),ws=P.w[i];
    h+='<div class="wt'+(i===P.wi?' cur':'')+(ok?'':' lock')+'" data-w="'+i+'">'+ICONS[w.id]+'<small>'+w.name+'</small><b>'+(ok?ws.mag+' / '+ws.res:'🔒')+'</b></div>';}
  $('whW').innerHTML=h;
  let g='';GTYPES.forEach((t,i)=>{const ok=has(t.sk);g+='<div class="gt'+(ok?'':' lock')+(i===P.gsel?' cur':'')+'" data-g="'+i+'">'+GICONS[t.id]+'<small>'+t.name+'</small><b>'+(ok?'×'+P.gren[t.id]:'🔒')+'</b></div>';});
  $('whG').innerHTML=g;
  wSel=null;wx=wy=0;$('whCur').style.transform='';$('wheel').classList.add('on');G.wheel=true;mouse[0]=mouse[2]=false;sfx('draw');
}
function wheelMove(dx,dy){
  wx=clamp(wx+dx,-380,380);wy=clamp(wy+dy,-300,300);const cu=$('whCur');cu.style.transform='translate('+wx+'px,'+wy+'px)';
  const r=cu.getBoundingClientRect(),px=r.left+r.width/2,py=r.top+r.height/2;let best=null,bd=1e9;
  for(const el of $('wheel').querySelectorAll('.wt,.gt')){const q=el.getBoundingClientRect(),cx=q.left+q.width/2,cy=q.top+q.height/2,d=Math.hypot(px-cx,py-cy);
    if(px>=q.left-6&&px<=q.right+6&&py>=q.top-6&&py<=q.bottom+6&&d<bd){bd=d;best=el;}}
  if(best!==wSel){if(wSel)wSel.classList.remove('hl');wSel=best;if(best){best.classList.add('hl');sfx('click');}}
}
function closeWheel(apply){
  if(!G.wheel)return;G.wheel=false;$('wheel').classList.remove('on');
  if(apply&&wSel){if(wSel.dataset.w!=null)selectWeapon(+wSel.dataset.w);else if(wSel.dataset.g!=null){const i=+wSel.dataset.g;if(has(GTYPES[i].sk)){P.gsel=i;toast('Granata: '+GTYPES[i].name,'ok');}else toast('Sblocca '+GTYPES[i].name+' al banco da lavoro','warn');}}
  wSel=null;
}

/* ============ barili esplosivi ============ */
const EXB=[];
function makeExpBarrel(x,z){
  const g=new THREE.Group();g.position.set(x,0,z);
  mesh(geoCyl,M(0xa82f1f),0,.5,0,.44,1.0,.44,g);
  mesh(geoCyl,M(0x2a2c2e),0,.14,0,.46,.07,.46,g);mesh(geoCyl,M(0x2a2c2e),0,.86,0,.46,.07,.46,g);mesh(geoCyl,M(0x1c1d1f),0,1.01,0,.4,.04,.4,g);
  mesh(geoBox,MB(0xd9a21b),0,.5,.45,.32,.34,.02,g);mesh(geoBox,MB(0x141414),0,.5,.465,.14,.2,.02,g);mesh(geoBox,MB(0x141414),0,.34,.465,.26,.04,.02,g);
  world.add(g);
  const col=addBox(x,z,.9,.9,1.0,null,false);
  EXB.push({x,z,g,col,fuse:-1,dead:false});
}
function spawnBarrels(act,F){
  EXB.length=0;
  const n=F?(act===3?2:3):(act===1?8:6);
  for(let i=0;i<n;i++){const s=freeSpot(F?18:28,2.6);if(s.x||s.z)makeExpBarrel(s.x,s.z);}
}
function explodeBarrel(b){
  if(b.dead)return;b.dead=true;
  world.remove(b.g);const ci=cols.indexOf(b.col);if(ci>=0)cols.splice(ci,1);const k=EXB.indexOf(b);if(k>=0)EXB.splice(k,1);
  explosionFx(b.x,.9,b.z,7,0xff8a30);sfxAt('boom',b.x,b.z,1.15);noise(b.x,b.z,60);
  const R=7;if(G.act===0)bkBlast(b.x,b.z,R,.7);
  for(const e of liveTargets()){const d=hyp(e.x-b.x,e.z-b.z);if(d>=R)continue;let dm=170*(1-d/R);if(segCols(b.x,.8,b.z,e.x,1,e.z)<.97)dm*=.35;
    if(e.kind==='boss')damageBoss(dm*.6,{src:'barrel'});else damageEnemy(e,dm,{src:'nade',from:P});}
  for(const a of allies){if(a.down)continue;const d=hyp(a.x-b.x,a.z-b.z);if(d<R)damageAlly(a,90*(1-d/R));}
  {const dp=hyp(P.x-b.x,P.z-b.z);if(dp<R){let dm=75*(1-dp/R);if(segCols(b.x,.8,b.z,P.x,1,P.z)<.97)dm*=.35;damagePlayer(dm,null);}}
  addFire(b.x,b.z);if(fires.length)fires[fires.length-1].t=4.5;
  chainBarrels(b.x,b.z,R);
}
function chainBarrels(x,z,R){for(const b of EXB)if(!b.dead&&b.fuse<0&&hyp(b.x-x,b.z-z)<R)b.fuse=.12+Math.random()*.22;}
/* un proiettile (giocatore o nemico) che si ferma contro un barile lo fa esplodere */
function barrelShot(x,z,y){
  if(!EXB.length)return;
  for(const b of EXB)if(!b.dead&&b.fuse<0&&y<1.4&&hyp(x-b.x,z-b.z)<.85){b.fuse=.04;sfxAt('ric',b.x,b.z,.7);spark(x,y,z,0xffb04a,5,3);}
}
function updateBarrels(dt){for(const b of EXB.slice())if(b.fuse>=0){b.fuse-=dt;if(b.fuse<=0)explodeBarrel(b);}}

/* ============ fascicoli della Resistenza (lore) ============ */
const LORE={
  1:['FASCICOLO 03 · Il Reset non cancella i ricordi: li riscrive. Nei registri ufficiali il quartiere nord risulta «mai abitato».',
     'FASCICOLO 11 · Ordine di Malakor: ogni soldato riceve un nome nuovo e una vita nuova. Nessuno di loro ricorda chi era prima.',
     'FASCICOLO 19 · Elenco dei Memory Token recuperati dalla Resistenza. Ogni token è una persona che qualcuno ha dimenticato.'],
  f1:['FASCICOLO 24 · Registro delle celle: due prigionieri della società rivoluzionaria. Annotazione: «Reset sospeso, servono intatti per l\'interrogatorio».'],
  f2:['FASCICOLO 31 · Sala server: il Reset gira su un\'unica chiave. Chi controlla i terminali dei piani alti controlla ciò che Oregon ricorda.'],
  f3:['FASCICOLO 38 · Nota riservata di Malakor: «Zero è l\'unico errore del sistema. Ricorda tutto. Non lasciate che arrivi in cima».']
};
function showNote(who,col,txt){
  const d=$('dlg');if(!d)return;const tok=++dlgTok;clearTimeout(radioTm);
  $('dlgWho').textContent=who;$('dlgWho').style.color=col;d.style.borderLeftColor=col;$('dlgTxt').textContent=txt;d.classList.add('on');d.classList.remove('rad');
  clearTimeout(showNote.t);showNote.t=setTimeout(()=>{if(dlgTok===tok)d.classList.remove('on');},Math.max(6000,txt.length*75));
}
function readIntel(it){
  MS.intel++;sfx('term');setTimeout(()=>sfx('mission',.7),160);
  showNote('FASCICOLO DELLA RESISTENZA','#33d4e4',it.sub);toast('Fascicolo recuperato','ok');checkMissions();
}
function spawnIntel(act,F){
  const L=F?LORE['f'+(G.floor||1)]:act===1?LORE[1]:null;if(!L)return;
  for(const txt of L){
    const s=freeSpot(F?22:34,2.4),g=new THREE.Group();g.position.set(s.x,.55,s.z);
    mesh(geoBox,M(0xd8d2b8,{emissive:0x3a3a30}),0,0,0,.5,.07,.38,g);mesh(geoBox,MB(0x33d4e4),.19,.05,0,.1,.02,.38,g);
    for(let k=0;k<3;k++)mesh(geoBox,M(0x2b2b28),-.04,.045,-.1+k*.1,.28,.01,.03,g);
    const rg=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({toneMapped:false,color:0x9fe8ff,map:glowTex(),transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));rg.rotation.x=-Math.PI/2;rg.scale.set(2.4,2.4,1);rg.position.y=-.5;g.add(rg);
    const beam=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0x9fe8ff,transparent:true,opacity:.2,depthWrite:false}));beam.scale.set(.08,5,.08);beam.position.set(0,2.3,0);g.add(beam);
    world.add(g);items.push({type:'intel',sub:txt,x:s.x,z:s.z,g,t:Math.random()*6});
  }
}

/* ============ vita ambientale ============ */
const ATMO={disp:[],drones:[],flags:[],beacons:[],plumes:[],vents:[],sparks:[],boomT:12,gunT:7,gustT:8,gust:0,creakT:14,city:false,t:0};
const ATMO_Q={min:{drones:0,plumes:0,flags:2},low:{drones:0,plumes:0,flags:3},med:{drones:1,plumes:2,flags:5},high:{drones:2,plumes:3,flags:7}};
function atmoDispose(){
  for(const o of ATMO.disp){try{o.dispose&&o.dispose();}catch(_){}}
  ATMO.disp.length=0;ATMO.drones.length=0;ATMO.flags.length=0;ATMO.beacons.length=0;ATMO.plumes.length=0;ATMO.vents.length=0;ATMO.sparks.length=0;
}
function bannerTex(){
  return paint(128,80,g=>{
    const gr=g.createLinearGradient(0,0,0,80);gr.addColorStop(0,'#9a1c16');gr.addColorStop(1,'#5e100d');g.fillStyle=gr;g.fillRect(0,0,128,80);
    for(let i=0;i<40;i++){g.fillStyle='rgba(0,0,0,'+Math.random()*.12+')';g.fillRect(Math.random()*128,Math.random()*80,rnd(4,18),rnd(2,10));}
    g.strokeStyle='#e8e2d0';g.lineWidth=7;g.lineJoin='miter';g.beginPath();g.moveTo(34,62);g.lineTo(34,20);g.lineTo(64,48);g.lineTo(94,20);g.lineTo(94,62);g.stroke();
    g.fillStyle='#14080a';g.fillRect(0,0,128,5);g.fillRect(0,75,128,5);
  });
}
function makeBanner(x,z,h){
  mesh(geoCyl,M(0x2a2c2e),x,h/2,z,.07,h,.07,world);
  const geo=new THREE.PlaneGeometry(2.4,1.5,8,1);geo.translate(1.2,0,0);
  const tex=bannerTex(),mat=new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide});
  const m=new THREE.Mesh(geo,mat);m.position.set(x,h-.85,z);m.rotation.y=Math.random()*6.28;m.castShadow=true;world.add(m);
  ATMO.disp.push(geo,mat,tex);
  ATMO.flags.push({m,pos:geo.attributes.position,base:Float32Array.from(geo.attributes.position.array),ph:Math.random()*6.28,x,z});
}
function makeBeacon(x,y,z){
  mesh(geoBox,M(0x3a3d40),x,y-.8,z,.14,1.6,.14,world);
  const mat=new THREE.SpriteMaterial({map:glowTex(),color:0xff2a1a,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,fog:false,opacity:0});
  const s=new THREE.Sprite(mat);s.scale.set(3.2,3.2,1);s.position.set(x,y,z);world.add(s);ATMO.disp.push(mat);ATMO.beacons.push({mat,ph:Math.random()*2});
}
let _coneGeo=null;const _shaftMat=new Map();
/* fascio di luce volumetrico (cono additivo molto tenue) sotto una lampada a soffitto */
function lightShaft(x,y,z,color,len,r){
  if(!_coneGeo)_coneGeo=new THREE.ConeGeometry(1,1,18,1,true);
  let m=_shaftMat.get(color);if(!m){m=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.045,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false});_shaftMat.set(color,m);}
  const c=new THREE.Mesh(_coneGeo,m);c.scale.set(r,len,r);c.position.set(x,y-len/2,z);world.add(c);
}
function makeDrone(cx,cz){
  const g=new THREE.Group();
  mesh(geoBox,M(0x24282b),0,0,0,1.1,.26,.9,g);mesh(geoSph,M(0x1a1d1f),0,-.12,0,.36,.2,.36,g);
  const eyeM=new THREE.MeshBasicMaterial({color:0x33d4e4,toneMapped:false});mesh(geoSph,eyeM,0,-.2,.34,.09,.09,.09,g);
  const blM=new THREE.MeshBasicMaterial({color:0xb9c4ca,toneMapped:false,transparent:true,opacity:.4,depthWrite:false});
  const rotors=[];
  for(const [rx,rz] of[[.62,.52],[-.62,.52],[.62,-.52],[-.62,-.52]]){
    const rg=new THREE.Group();rg.position.set(rx,.16,rz);g.add(rg);mesh(geoCyl,M(0x3a3d40),0,-.06,0,.04,.12,.04,rg);
    mesh(geoBox,blM,0,0,0,.9,.015,.07,rg,false);mesh(geoBox,blM,0,0,0,.07,.015,.9,rg,false);rotors.push(rg);
  }
  if(!_coneGeo)_coneGeo=new THREE.ConeGeometry(1,1,18,1,true);
  const coneM=new THREE.MeshBasicMaterial({color:0xaadfff,transparent:true,opacity:.06,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,fog:false});
  const cone=new THREE.Mesh(_coneGeo,coneM);g.add(cone);
  const spotM=new THREE.MeshBasicMaterial({toneMapped:false,color:0xaadfff,map:glowTex(),transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending});
  const spot=new THREE.Mesh(geoPlane,spotM);spot.rotation.x=-Math.PI/2;spot.scale.set(13,13,1);world.add(spot);
  world.add(g);ATMO.disp.push(eyeM,blM,coneM,spotM);
  ATMO.drones.push({g,rotors,cone,coneM,spot,spotM,eyeM,cx,cz,rx:rnd(30,55),rz:rnd(22,45),a:rnd(0,6.28),sp:rnd(.09,.13),h:rnd(15,20),seen:0,cool:0,x:cx,z:cz,yaw:0});
}
function atmoBuild(act,F){
  atmoDispose();ATMO.city=!F;ATMO.boomT=rnd(10,22);ATMO.gunT=rnd(5,12);ATMO.gustT=rnd(6,12);ATMO.creakT=rnd(10,20);ATMO.gust=0;
  const Q=ATMO_Q[GFXQ]||ATMO_Q.med;
  if(!F){
    // striscioni del Reset su pali (come propaganda sparsa per la città)
    for(let i=0;i<Q.flags;i++){const s=freeSpot(10,3);if(s.x||s.z)makeBanner(s.x,s.z,rnd(6.5,8.5));}
    // luci di segnalazione rosse sui grattacieli più alti
    const tall=cols.filter(c=>!c.low&&c.h>=20).sort((a,b)=>b.h-a.h).slice(0,6);
    for(const c of tall)makeBeacon(c.x0+.7,c.h+1.7,c.z0+.7);
    // colonne di fumo lontane oltre il bordo della mappa
    const PL=[[-HALF-40,-60],[HALF+45,35],[15,-HALF-50],[-70,HALF+45]];
    for(let i=0;i<Q.plumes;i++)ATMO.plumes.push({x:PL[i][0],z:PL[i][1],acc:Math.random()});
    // droni di sorveglianza del Reset
    for(let i=0;i<Q.drones;i++)makeDrone(rnd(-50,50),rnd(-40,50));
  }else{
    // sfiati di vapore e quadri elettrici danneggiati (solo piani interni)
    for(let i=0;i<3;i++){const s=freeSpot(0,2);if(!(s.x||s.z))continue;
      mesh(geoBox,M(0x24272a),s.x,.04,s.z,1.1,.08,1.1,world);for(let k=-1;k<=1;k++)mesh(geoBox,M(0x0e0f10),s.x+k*.3,.085,s.z,.06,.02,.95,world);
      ATMO.vents.push({x:s.x,z:s.z,next:rnd(2,7),burst:0});}
    for(let i=0;i<2;i++){const s=freeSpot(0,2);if(s.x||s.z)ATMO.sparks.push({x:s.x,z:s.z,next:rnd(4,12)});}
  }
}
function atmoUpdate(dt){
  ATMO.t+=dt;const t=G.time;
  updateBarrels(dt);
  // raffiche di vento: spostano fumo e polvere e fanno sventolare gli striscioni
  ATMO.gustT-=dt;if(ATMO.gustT<=0){ATMO.gustT=rnd(8,18);ATMO.gust=1;if(ATMO.city)sfx('gust',.5);}
  ATMO.gust=Math.max(0,ATMO.gust-dt*.2);WIND.x=.55+ATMO.gust*1.3;WIND.z=.2+ATMO.gust*.5;
  const gs=.55+ATMO.gust*.9;
  for(const f of ATMO.flags){
    if(Math.abs(f.x-P.x)>90||Math.abs(f.z-P.z)>90)continue;
    const a=f.pos.array,b=f.base;
    for(let i=0;i<a.length;i+=3){const u=b[i]/2.4;a[i+1]=b[i+1]+Math.sin(b[i]*2.6-t*5+f.ph)*.16*u*gs;a[i+2]=Math.sin(b[i]*3.1-t*4.3+f.ph)*.26*u*gs;}
    f.pos.needsUpdate=true;
  }
  for(const b of ATMO.beacons){const k=(t+b.ph)%1.8;b.mat.opacity=.12+(k<.16?.88:k<.3?.35:0);}
  // fumo lontano
  for(const p of ATMO.plumes){p.acc+=dt*2.2;while(p.acc>=1){p.acc-=1;
    fxSpawn(false,{x:p.x+rnd(-8,8),y:rnd(1,6),z:p.z+rnd(-8,8),vx:WIND.x*1.6,vy:FXR(2.6,3.6),vz:WIND.z*1.6,life:FXR(10,14),s0:11,s1:40,a0:.42,a1:0,ain:.15,c0:0x161514,c1:0x3d3a38,f:2,rot:FXR(0,6.28),vr:FXR(-.08,.08)});}}
  // droni: pattuglia, ronzio e rilevamento del giocatore
  for(const d of ATMO.drones){
    d.a+=dt*d.sp;const nx=d.cx+Math.cos(d.a)*d.rx,nz=d.cz+Math.sin(d.a*1.3)*d.rz,ny=d.h+Math.sin(t*.8+d.a)*1.2;
    const vx=nx-d.x,vz=nz-d.z;if(Math.abs(vx)+Math.abs(vz)>.001)d.yaw=Math.atan2(vx,vz);d.x=nx;d.z=nz;
    d.g.position.set(nx,ny,nz);d.g.rotation.y=d.yaw;d.g.rotation.x=.12;d.g.rotation.z=Math.sin(t*1.3+d.a)*.05;
    for(const r of d.rotors)r.rotation.y+=dt*46;
    d.cone.scale.set(6.5,ny,6.5);d.cone.position.set(0,-ny/2,0);d.cone.rotation.set(-d.g.rotation.x,0,-d.g.rotation.z);
    d.spot.position.set(nx,.14,nz);
    sfxAt('whir',nx,nz,.55);
    d.cool=Math.max(0,d.cool-dt);
    const near=G.state==='play'&&!P.dead&&hyp(P.x-nx,P.z-nz)<6.5&&P.stance<2;
    if(near&&d.cool<=0){d.seen+=dt;if(d.seen>1.5){d.seen=0;d.cool=14;noise(P.x,P.z,48);sfx('alert',.7);toast('Un drone di sorveglianza ti ha individuato!','warn');}}
    else d.seen=Math.max(0,d.seen-dt*.8);
    const al=Math.min(1,d.seen/1.5)+(d.cool>10?1:0);
    d.eyeM.color.setHex(al>0?0xff2a1a:0x33d4e4);d.coneM.color.setHex(al>0?0xff6a5a:0xaadfff);d.coneM.opacity=.06+Math.min(1,al)*.06;d.spotM.color.setHex(al>0?0xff6a5a:0xaadfff);
  }
  // battaglia lontana: lampi all'orizzonte, boati ritardati, raffiche
  if(ATMO.city&&G.state==='play'){
    ATMO.boomT-=dt;
    if(ATMO.boomT<=0){ATMO.boomT=rnd(16,38);const a=rnd(0,6.28),r=rnd(125,175),bx=P.x+Math.sin(a)*r,bz=P.z+Math.cos(a)*r;
      fxGlow(bx,rnd(6,16),bz,45,80,.5,0xffe2b0,0xff7a28,.55);
      setTimeout(()=>{if(G.state==='play'){sfx('distboom',.55+Math.random()*.3);P.shake=Math.max(P.shake,.06);}},300+r*2.2);}
    ATMO.gunT-=dt;
    if(ATMO.gunT<=0){ATMO.gunT=rnd(9,22);const n=3+(Math.random()*5|0);for(let i=0;i<n;i++)setTimeout(()=>{if(G.state==='play')sfx('enemy',.1+Math.random()*.05);},i*(90+Math.random()*40));}
  }
  // interni: vapore, scintille, scricchiolii
  if(!ATMO.city){
    for(const v of ATMO.vents){
      v.next-=dt;
      if(v.next<=0&&v.burst<=0){v.burst=1.6;v.next=rnd(6,12);sfxAt('hiss',v.x,v.z,.8);}
      if(v.burst>0){v.burst-=dt;if(Math.random()<dt*14)fxSmoke(v.x+rnd(-.2,.2),.2,v.z+rnd(-.2,.2),.8,false,FXR(1.8,2.6));}
    }
    for(const s of ATMO.sparks){s.next-=dt;
      if(s.next<=0){s.next=rnd(7,15);const n=8+(Math.random()*6|0);for(let i=0;i<n;i++)fxSpark(s.x,3.1,s.z,FXR(-2.5,2.5),FXR(.5,3),FXR(-2.5,2.5),FXR(.5,.9),.12);fxGlow(s.x,3.1,s.z,2.6,.6,.18,0xffe9b0,0xff9a3a,.8);sfxAt('spark',s.x,s.z,.9);}}
    ATMO.creakT-=dt;if(ATMO.creakT<=0&&G.state==='play'){ATMO.creakT=rnd(14,30);sfx(Math.random()<.65?'creak':'distboom',.28);}
  }
}
