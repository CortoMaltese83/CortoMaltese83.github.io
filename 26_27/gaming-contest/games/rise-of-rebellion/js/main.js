'use strict';
/* ====== main.js — Ciclo principale e prestazioni (FPS, risoluzione dinamica) ====== */
/* ============ ciclo principale ============ */
let lastT=performance.now();
/* ---- prestazioni: contatore FPS + risoluzione dinamica ---- */
const PF={n:0,t:0,fps:0,bad:0,good:0,prev:0,undo:0,hold:0,fail:0,frame:0};
G.rs=1;
function perfReset(){PF.bad=PF.good=PF.undo=PF.hold=PF.fail=0;if(G.rs!==1){G.rs=1;applyRes();}}
function perfTick(now,real){
  if(real>300){PF.n=0;PF.t=0;return;}   // caricamenti, cambio scheda: non sono FPS veri
  PF.n++;PF.t+=real;
  if(PF.t<500)return;
  const fps=PF.n*1000/PF.t,ms=PF.t/PF.n;PF.n=0;PF.t=0;PF.fps=fps;
  if(G.fps){const el=$('fps'),tx=Math.round(fps)+' FPS · '+ms.toFixed(1)+' ms'+(G.rs<.99?' · '+Math.round(G.rs*100)+'%':'');
    if(el.textContent!==tx){el.textContent=tx;el.className='on'+(fps<30?' bad':fps<50?' mid':'');}}
  if(!G.dyn||G.state!=='play'||document.hidden){PF.bad=PF.good=0;return;}
  if(PF.hold>0){PF.hold--;return;}
  if(PF.undo&&PF.prev>0){                       // dopo un taglio: se gli FPS non migliorano, il collo di bottiglia è la CPU → ripristina e smetti per un po'
    PF.undo=0;if(fps<PF.prev*1.06&&G.rs<1){G.rs=Math.min(1,G.rs+.1);applyRes();PF.hold=Math.min(240,40*(++PF.fail));PF.bad=PF.good=0;return;}PF.fail=0;}
  const tg=G.cap&&G.cap<60?G.cap:60,lo=tg*.83,hi=tg*.95,rmin=GFXQ==='min'?.4:.5;   // soglie relative al limite FPS scelto
  if(fps<lo){PF.good=0;if(++PF.bad>=3&&G.rs>rmin){PF.bad=0;PF.prev=fps;PF.undo=1;G.rs=Math.max(rmin,G.rs-.1);applyRes();}}
  else if(fps>=hi){PF.bad=0;if(++PF.good>=8&&G.rs<1){PF.good=0;G.rs=Math.min(1,G.rs+.05);applyRes();}}
  else{PF.bad=0;PF.good=0;}
}
let capNext=0,idleRT=0;
function loop(now){
  requestAnimationFrame(loop);
  if(G.capMs){if(now<capNext-1.5)return;capNext+=G.capMs;if(capNext<now)capNext=now+G.capMs*.5;}   // limite FPS: i frame in eccesso vengono saltati
  const real=now-lastT;perfTick(now,real);audioUpdate(Math.min(.1,real/1000));
  const rdt=Math.min(.05,Math.max(0,real/1000));lastT=now;G.time+=rdt;
  if(G.wheel&&G.state!=='play')closeWheel(false);
  let dt=G.wheel?rdt*.1:rdt;if(G.hitStop>0){G.hitStop-=rdt;dt*=.12;}   // hit-stop: un attimo di rallentamento sull'headshot letale
  if(G.state==='play'){update(dt);updateFlyover(dt);atmoUpdate(dt);}else if(G.state==='cut')updateCut(dt);else if(G.state==='win'&&typeof OH!=='undefined'&&OH)omHomeUpdate(dt);
  if(world&&G.state!=='title'){
    updateCamera(dt);updateFx(dt);gfxUpdate(rdt);
    if(G.state==='play'||G.state==='pause'||G.state==='bench'||G.state==='keypad')updateHUD(dt);
    /* ombre: sui preset medio/basso si ridisegnano un frame su N (il sole segue già la griglia dei texel, quindi niente sfarfallio) */
    {const sm=renderer.shadowMap,ev=GFX.shE||1;if(ev>1){sm.autoUpdate=false;sm.needsUpdate=(++PF.frame%ev)===0;}else sm.autoUpdate=true;}
    try{zsUpdate(rdt);}catch(e){}
    /* con pausa / banco / schermata di morte la scena è ferma: si ridisegna a ~11 fps invece che a pieno ritmo */
    const idle=G.state==='pause'||G.state==='bench'||G.state==='dead'||G.state==='win';
    if(!idle||now-idleRT>90){idleRT=now;renderer.render(scene,camera);}
  }
}
requestAnimationFrame(loop);
