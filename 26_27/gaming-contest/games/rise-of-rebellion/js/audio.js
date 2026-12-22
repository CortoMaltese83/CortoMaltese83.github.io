'use strict';
/* ====== audio.js — Motore audio, effetti, ambienti sonori, musica adattiva ====== */
/* ============ audio ============ */
let AC=null,master=null,wet=null,noiseBuf=null,pinkBuf=null,muted=false,_bus=null,mfilt=null,revSend=null;
function audioInit(){
  if(AC)return;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    /* catena: master → (secco + riverbero) → filtro di attutimento → compressore → uscita */
    master=AC.createGain();master.gain.value=.55;
    mfilt=AC.createBiquadFilter();mfilt.type='lowpass';mfilt.frequency.value=20000;mfilt.Q.value=.5;
    const comp=AC.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=18;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.22;
    master.connect(mfilt);mfilt.connect(comp);comp.connect(AC.destination);
    /* riverbero a convoluzione con risposta all'impulso procedurale; quanto ne arriva dipende dall'ambiente (setAmbience) */
    const rv=AC.createConvolver(),len=Math.floor(AC.sampleRate*2.4),ir=AC.createBuffer(2,len,AC.sampleRate);
    for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++){const t=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-t,2.6)*(i<AC.sampleRate*.012?.4:1);}}
    rv.buffer=ir;revSend=AC.createGain();revSend.gain.value=.1;const rvLp=AC.createBiquadFilter();rvLp.type='lowpass';rvLp.frequency.value=3800;
    master.connect(revSend);revSend.connect(rv);rv.connect(rvLp);rvLp.connect(mfilt);
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
    const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    pinkBuf=AC.createBuffer(1,AC.sampleRate*6,AC.sampleRate);
    {const p=pinkBuf.getChannelData(0);let lo=0;for(let i=0;i<p.length;i++){lo=(lo+.02*(Math.random()*2-1))/1.02;p[i]=lo*3.4;}}   // rumore bruno per il vento
    wet=AC.createGain();wet.gain.value=.55;const dl=AC.createDelay(1);dl.delayTime.value=.19;const fb=AC.createGain();fb.gain.value=.38;
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;wet.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(master);
    startAmbient();
  }catch(e){AC=null;}
}
function tone(f,dur,type,vol,slideTo,delay,dest){
  if(!AC)return;const t=AC.currentTime+(delay||0);const o=AC.createOscillator(),g=AC.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slideTo)o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t+dur);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(dest||_bus||master);o.start(t);o.stop(t+dur+0.05);
}
function nz(dur,vol,freq,kind,delay,slideTo,dest){
  if(!AC)return;const t=AC.currentTime+(delay||0);const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;
  const f=AC.createBiquadFilter();f.type=kind||'lowpass';f.frequency.setValueAtTime(freq,t);if(slideTo)f.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(dest||_bus||master);s.start(t);s.stop(t+dur+0.05);
}
/* suono nello spazio: volume per distanza, panning stereo rispetto alla camera, filtro passa-basso con la distanza e attutimento dietro i muri */
const SFXCD={step:.09,enemy:.045,ally:.045,whiz:.08,ric:.05,casing:.06,thump:.05,crackle:.08,spark:.1,whir:.4};const _sfxCd={};let _sfxN=0;
function sfxAt(n,x,z,v){
  if(!AC||muted)return;v=v==null?1:v;
  const cx=typeof camPos!=='undefined'?camPos.x:P.x,cz=typeof camPos!=='undefined'?camPos.z:P.z;
  const dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz),g=Math.pow(Math.max(0,1-d/95),1.25)*v;
  if(g<.035||_sfxN>36)return;
  const now=AC.currentTime,cd=SFXCD[n]||0;if(cd&&now-(_sfxCd[n]||0)<cd)return;_sfxCd[n]=now;
  const gn=AC.createGain(),lp=AC.createBiquadFilter();lp.type='lowpass';
  let cut=12000-Math.min(1,d/85)*9500,occ=1;
  try{if(d>3&&typeof segCols==='function'&&segCols(cx,1.6,cz,x,1.4,z)<.97){occ=.62;cut=Math.min(cut,900+(1-Math.min(1,d/60))*600);}}catch(_){}
  lp.frequency.value=cut;let pan=null;
  if(AC.createStereoPanner&&d>.5){pan=AC.createStereoPanner();pan.pan.value=clamp((-dx*Math.cos(P.yaw)+dz*Math.sin(P.yaw))/d*.85,-.85,.85);lp.connect(pan);pan.connect(gn);}else lp.connect(gn);
  gn.connect(master);
  const prev=_bus;_bus=lp;_sfxN++;
  try{sfx(n,g*occ);}finally{_bus=prev;}
  setTimeout(()=>{_sfxN--;try{lp.disconnect();if(pan)pan.disconnect();gn.disconnect();}catch(_){}},3200);
}
/* attutimento + fischio nelle orecchie dopo esplosioni e flash vicini */
function stun(sec,amt){
  if(!AC||muted||!mfilt)return;const t=AC.currentTime;
  mfilt.frequency.cancelScheduledValues(t);mfilt.frequency.setValueAtTime(Math.max(500,900/(amt||1)),t);mfilt.frequency.exponentialRampToValueAtTime(20000,t+sec);
  sfx('ring',Math.min(1,amt||1));
}
function sfx(n,v){
  if(!AC||muted)return;v=v==null?1:v;if(v<=0.02)return;
  switch(n){
    case 'pistol':nz(.05,.7*v,5200,'highpass',0,1800);nz(.13,.4*v,2400,'bandpass',0,700);tone(240,.07,'square',.16*v,90);nz(.22,.18*v,2200,'bandpass',0,500,wet);break;
    case 'rifle':nz(.05,.55*v,6000,'highpass',0,2000);nz(.1,.75*v,2800,'lowpass',0,450);tone(100,.13,'sawtooth',.3*v,44);nz(.3,.22*v,1800,'lowpass',0,300,wet);break;
    case 'shotgun':nz(.06,.8*v,5000,'highpass',0,1500);nz(.4,1*v,1300,'lowpass',0,130);tone(68,.45,'sine',.7*v,26);tone(150,.15,'square',.2*v,50);nz(.7,.5*v,1500,'lowpass',0,200,wet);tone(520,.04,'square',.13*v,0,.5);tone(360,.05,'square',.13*v,0,.66);nz(.05,.2*v,3000,'highpass',.5);break;
    case 'sniper':nz(.035,1*v,8000,'highpass',0,3000);nz(.55,.9*v,1700,'lowpass',0,110);tone(52,.7,'sine',.8*v,22);nz(1.4,.7*v,2200,'lowpass',0,160,wet);tone(60,1.2,'sine',.25*v,30,0,wet);tone(640,.03,'square',.14*v,0,.7);tone(420,.04,'square',.14*v,0,.9);nz(.04,.3*v,3500,'highpass',.85);break;
    case 'enemy':nz(.05,.35*v,3500,'bandpass',0,1200);nz(.1,.28*v,1800,'lowpass',0,400);tone(170,.07,'square',.1*v,70);break;
    case 'ally':nz(.05,.3*v,4200,'bandpass',0,1500);nz(.09,.24*v,2400,'lowpass',0,500);tone(210,.06,'triangle',.1*v,90);break;
    case 'step':{const k=.85+Math.random()*.3;if(G.act===2||G.act===3){nz(.06,.2*v,950*k,'lowpass',0,220);tone(2300*k,.022,'triangle',.045*v);}else{nz(.08,.22*v,520*k,'lowpass',0,150);nz(.03,.07*v,2400*k,'bandpass');}break;}
    case 'thud':nz(.18,.5*v,350,'lowpass',0,80);tone(70,.15,'sine',.3*v,35);break;
    case 'draw':nz(.05,.25,2500,'highpass');tone(300,.05,'square',.08,0,.06);break;
    case 'rl_pistol':nz(.04,.3,3000,'highpass');tone(260,.05,'square',.1,0,.45);nz(.04,.25,2500,'highpass',.6);tone(420,.05,'square',.1,0,.65);break;
    case 'rl_rifle':nz(.05,.3,3000,'highpass');tone(220,.06,'square',.1,0,.12);nz(.05,.3,2800,'highpass',.9);tone(300,.06,'square',.12,0,.95);nz(.05,.35,2500,'highpass',1.55);tone(480,.05,'square',.12,0,1.6);break;
    case 'rl_shotgun':for(let i=0;i<4;i++){nz(.05,.28,2600,'highpass',.2+i*.45);tone(340+i*30,.05,'square',.1,0,.22+i*.45);}tone(520,.05,'square',.13,0,2.1);tone(380,.06,'square',.13,0,2.25);break;
    case 'rl_sniper':nz(.05,.3,3000,'highpass');tone(300,.06,'square',.12,0,.2);tone(460,.05,'square',.12,0,.35);nz(.06,.3,2800,'highpass',1.2);tone(260,.06,'square',.12,0,1.3);tone(520,.06,'square',.13,0,2.0);tone(380,.06,'square',.13,0,2.2);break;
    case 'boom':nz(.05,.7*v,7000,'highpass',0,2500);nz(1.1,1*v,900,'lowpass',0,60);tone(60,.9,'sine',.6*v,24);nz(1.9,.45*v,520,'lowpass',.05,50,wet);break;
    case 'flash':nz(.5,.6*v,6000,'highpass',0,2000);tone(2400,.4,'sine',.1*v,1200);break;
    case 'pop':nz(.25,.4*v,1200,'bandpass',0,300);break;
    case 'pick':tone(660,.07,'triangle',.18,990);tone(990,.09,'triangle',.18,1320,.07);break;
    case 'ammo':nz(.04,.3,3500,'highpass');tone(1200,.05,'square',.07,0,.03);nz(.05,.3,2500,'highpass',.07);tone(760,.04,'square',.06,0,.1);break;
    case 'token':tone(880,.1,'sine',.22,1320);tone(1320,.18,'sine',.22,1760,.09);tone(1760,.25,'sine',.18,2200,.18);break;
    case 'mission':tone(523,.14,'triangle',.25);tone(659,.14,'triangle',.25,0,.12);tone(784,.3,'triangle',.28,0,.24);break;
    case 'hurt':tone(110,.18,'sawtooth',.3,60);nz(.1,.25,500,'lowpass');break;
    case 'hit':tone(1500,.04,'square',.1);nz(.07,.35*v,320,'lowpass',0,90);break;
    case 'head':tone(1900,.07,'square',.16,2600);nz(.04,.35*v,5200,'highpass');nz(.08,.4*v,300,'lowpass',0,90);break;
    case 'reload':nz(.05,.3,3000,'highpass');tone(300,.06,'square',.1,0,.5);nz(.07,.35,2500,'highpass',.7);break;
    case 'click':tone(900,.03,'square',.08);break;
    case 'alert':tone(700,.12,'square',.1,500);break;
    case 'heal':tone(440,.2,'sine',.2,880);break;
    case 'dodge':nz(.25,.25,1200,'bandpass',0,3000);break;
    case 'unlock':tone(392,.12,'sawtooth',.14);tone(587,.12,'sawtooth',.14,0,.1);tone(784,.35,'sawtooth',.16,0,.2);break;
    case 'reset':tone(900,.8,'sawtooth',.28,60);nz(.8,.5,3000,'bandpass',0,200);break;
    case 'gate':tone(220,.6,'sine',.3,440);tone(330,.6,'sine',.3,660,.1);break;
    case 'shield':tone(300,.4,'triangle',.3,1200);nz(.4,.4,4000,'highpass');break;
    case 'whiz':nz(.15,.4*v,5200,'bandpass',0,1100);tone(2800,.12,'sine',.05*v,900);break;
    case 'ric':tone(1900+Math.random()*500,.2,'sine',.1*v,520);nz(.05,.3*v,6500,'highpass');break;
    case 'thump':nz(.08,.5*v,300,'lowpass',0,90);tone(130,.09,'sine',.3*v,60);break;
    case 'bolt':tone(500,.03,'square',.1*v);nz(.03,.3*v,4000,'highpass');tone(340,.045,'square',.12*v,0,.16);nz(.04,.3*v,3000,'highpass',.17);break;
    case 'casing':tone(3300+Math.random()*700,.05,'triangle',.07*v,2700);tone(5200,.03,'sine',.035*v,0,.07);break;
    case 'bench':tone(180,.12,'square',.1);tone(240,.1,'square',.1,0,.1);tone(420,.2,'triangle',.12,0,.2);nz(.15,.2,1500,'bandpass',0,400);break;
    case 'term':tone(1400,.04,'square',.08);tone(1800,.04,'square',.08,0,.07);tone(2200,.06,'square',.08,0,.14);break;
    case 'heart':tone(62,.13,'sine',.55*v,38);tone(55,.15,'sine',.4*v,34,.17);break;
    case 'ring':tone(6800,2.4,'sine',.045*v,6400);break;
    case 'gust':nz(2.8,.1*v,700,'bandpass',0,240);break;
    case 'distboom':nz(1.9,.55*v,420,'lowpass',0,55);tone(46,1.5,'sine',.45*v,20);nz(2.4,.3*v,300,'lowpass',.1,45,wet);break;
    case 'whir':nz(.55,.06*v,900,'bandpass',0,1300);tone(150,.55,'sawtooth',.016*v,175);break;
    case 'crackle':nz(.03,.16*v,3200,'highpass');if(Math.random()<.5)nz(.02,.12*v,4200,'highpass',.05);break;
    case 'spark':nz(.12,.3*v,6000,'highpass',0,2500);tone(3200,.06,'sawtooth',.04*v,900);break;
    case 'creak':tone(110+Math.random()*60,.5,'sawtooth',.02*v,70+Math.random()*30);nz(.4,.04*v,700,'bandpass',0,300);break;
    case 'hiss':nz(1.5,.16*v,3800,'highpass',0,1600);break;
    case 'pop2':nz(.18,.3*v,1500,'bandpass',0,400);tone(300,.1,'sine',.18*v,120);break;
  }
}

/* ---- ambienti sonori a strati: bordone, vento a raffiche, rombo lontano, ronzio elettrico ---- */
const AMB={};
function startAmbient(){
  const mk=()=>{const g=AC.createGain();g.gain.value=0;g.connect(master);return g;};
  const loop=(buf,fn)=>{const s=AC.createBufferSource();s.buffer=buf;s.loop=true;fn(s);s.start();return s;};
  const gD=mk(),f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=380;f.connect(gD);
  const o1=AC.createOscillator(),o2=AC.createOscillator();o1.type='sawtooth';o2.type='sawtooth';o1.frequency.value=55;o2.frequency.value=55.7;
  o1.connect(f);o2.connect(f);o1.start();o2.start();
  const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.08;lg.gain.value=140;lfo.connect(lg);lg.connect(f.frequency);lfo.start();
  const gW=mk(),gust=AC.createGain(),wf=AC.createBiquadFilter();wf.type='bandpass';wf.frequency.value=420;wf.Q.value=.7;gust.gain.value=.55;
  loop(pinkBuf,s=>{s.connect(wf);});wf.connect(gust);gust.connect(gW);
  const wl=AC.createOscillator(),wlg=AC.createGain();wl.frequency.value=.07;wlg.gain.value=240;wl.connect(wlg);wlg.connect(wf.frequency);wl.start();
  const wl2=AC.createOscillator(),wlg2=AC.createGain();wl2.frequency.value=.11;wlg2.gain.value=.4;wl2.connect(wlg2);wlg2.connect(gust.gain);wl2.start();
  const gR=mk(),rf=AC.createBiquadFilter();rf.type='lowpass';rf.frequency.value=110;loop(pinkBuf,s=>{s.playbackRate.value=.6;s.connect(rf);});rf.connect(gR);
  const gH=mk(),h1=AC.createOscillator(),h2=AC.createOscillator(),hh=AC.createGain();h1.frequency.value=100;h2.frequency.value=150.4;hh.gain.value=.5;
  h1.connect(hh);h2.connect(hh);hh.connect(gH);h1.start();h2.start();
  const hs=AC.createBiquadFilter();hs.type='highpass';hs.frequency.value=5500;const hg=AC.createGain();hg.gain.value=.05;loop(noiseBuf,s=>{s.connect(hs);});hs.connect(hg);hg.connect(gH);
  Object.assign(AMB,{gD,gW,gR,gH,env:'city'});
  setAmbience('city');
}
/* livelli [bordone, vento, rombo, ronzio] e quantità di riverbero per ambiente */
const AMBP={city:[.05,.10,.05,0,.1],ruin:[.06,.15,.09,0,.12],lab:[.045,0,.02,.07,.3],throne:[.07,0,.045,.045,.42],title:[.06,.05,.02,0,.1]};
function setAmbience(k){
  if(!AMBP[k])k='city';AMB.env=k;if(!AC||!AMB.gD)return;
  const p=AMBP[k],t=AC.currentTime;
  [AMB.gD,AMB.gW,AMB.gR,AMB.gH].forEach((g,i)=>g.gain.setTargetAtTime(p[i]*(musicMode==='epic'&&i===0?.35:1),t,1.2));
  if(revSend)revSend.gain.setTargetAtTime(p[4],t,.8);
}
const envFor=()=>G.state==='title'?'title':G.act===1?'city':G.act===4?'ruin':(G.act===3||G.floor===4)?'throne':'lab';
function refreshAudioEnv(){setAmbience(envFor());}

/* ---- musica adattiva: ambiente per atto · tensione (nemici in allarme) · fuga (atto 4 e crollo) · epica (Malakor) ---- */
let musicMode='amb',musicBase='amb',musicDyn='amb',nextT=0,mstep=0,_mAl=0;
const TEMPO={amb:60,tense:84,escape:140,epic:112};
function musicApply(m){if(m===musicMode)return;musicMode=m;mstep=0;nextT=AC?AC.currentTime+.1:0;if(AC&&AMB.gD)setAmbience(AMB.env);}
function setMusic(m){musicBase=m;musicApply(m==='epic'?'epic':musicDyn);}
function musicUpdate(dt){
  if(!AC||musicBase==='epic')return;
  let want='amb';
  if(G.state==='play'||G.state==='pause'){
    if(G.act===4||G.escape)want='escape';
    else{let al=false;for(const e of enemies)if(e.state==='alert'&&Math.hypot(e.x-P.x,e.z-P.z)<55){al=true;break;}
      _mAl=al?7:Math.max(0,_mAl-dt);if(_mAl>0)want='tense';}
  }
  if(want!==musicDyn){musicDyn=want;musicApply(want);}
}
let _hbT=0;
function audioUpdate(dt){
  if(!AC||muted)return;
  musicUpdate(dt);
  if(G.state==='play'&&!P.dead&&P.hp<P.hpMax*.3){_hbT-=dt;if(_hbT<=0){_hbT=.55+P.hp/P.hpMax*1.6;sfx('heart',1-P.hp/(P.hpMax*.3)*.5);}}else _hbT=0;
}
const mtof=m=>440*Math.pow(2,(m-69)/12);
const CHORDS=[[50,53,57],[46,50,53],[41,45,48],[48,52,55]];
const AMBCH={city:[[50,53,57],[46,50,53],[43,46,50],[45,49,52]],ruin:[[50,53,57],[46,50,53],[43,46,50],[45,49,52]],lab:[[45,48,52],[41,45,48],[43,47,50],[40,43,47]],throne:[[38,41,45],[39,43,46],[38,41,45],[36,40,43]],title:[[50,53,57],[46,50,53],[43,46,50],[45,49,52]]};
/* nota lunga con attacco lento (pad) e nota pizzicata con coda */
function padNote(f,dur,vol,dt,type){
  if(!AC)return;const t=AC.currentTime+dt,o=AC.createOscillator(),g=AC.createGain();o.type=type||'triangle';o.frequency.value=f;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(3,dur*.35));g.gain.linearRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(_bus||master);o.start(t);o.stop(t+dur+.05);
}
function mplayAmb(s,dt){
  const set=AMBCH[AMB.env]||AMBCH.city,bar=((s/32)|0)%4,ch=set[bar];
  if(s%32===0){for(const n of ch)padNote(mtof(n),15,.016,dt,AMB.env==='throne'?'sawtooth':'triangle');padNote(mtof(ch[0]-12),15,.03,dt,'sine');}
  if(s%8===4&&Math.random()<.55){const n=ch[(Math.random()*3)|0]+(Math.random()<.5?12:24);tone(mtof(n),2.4,'triangle',.028,0,dt);}
  if(AMB.env==='lab'&&s%2===0)tone(mtof(ch[(s>>1)%3]+24),.12,'square',.008,0,dt);
}
const ESC_ROOT=[40,36,43,38];
function mplayEscape(s,dt){
  const bar=((s/16)|0)%4,r=ESC_ROOT[bar],st=s%8;
  if(s%4===0)tone(120,.2,'sine',.5,40,dt);
  tone(mtof(r-12+(st===3||st===6?7:0)),.16,'sawtooth',.06,0,dt);
  if(s%8===4){nz(.18,.35,3500,'bandpass',dt);tone(200,.1,'triangle',.18,100,dt);}
  if(s%2===1)nz(.03,.09,9000,'highpass',dt);
  tone(mtof(r+12+[0,3,7,10,12,10,7,3][st]),.1,'square',.018,0,dt);
}
function mplayTense(s,dt){
  if(s%4===0)tone(70,.22,'sine',.4,38,dt);
  if(s%8===6)tone(60,.16,'sine',.26,34,dt);
  if(s%16===0){padNote(mtof(50),5.4,.02,dt,'sawtooth');padNote(mtof(56),5.4,.012,dt,'sawtooth');}
  if(s%2===1)nz(.03,.07,9000,'highpass',dt);
}
function mplayEpic(s,t0){
  const dt=t0,bar=((s/16)|0)%4,ch=CHORDS[bar],beat=60/112;
  if(s%16===0){for(const n of ch){tone(mtof(n),beat*7.5,'sawtooth',.045,0,dt);tone(mtof(n+12),beat*7.5,'sawtooth',.03,0,dt);}tone(mtof(ch[0]-24),beat*7.5,'sine',.22,0,dt);}
  if(s%8===0)tone(mtof(ch[0]-12),beat*.9,'square',.06,0,dt);
  if(s%4===0){tone(120,.25,'sine',.55,38,dt);}
  if(s%8===4){nz(.22,.4,3000,'bandpass',dt);tone(190,.14,'triangle',.2,100,dt);}
  if(s%2===1)nz(.04,.1,8000,'highpass',dt);
  if(s%16===12||s%16===14){tone(mtof(ch[2]+12),beat*.45,'sawtooth',.07,0,dt);}
}
function mplay(s,t){const dt=t-AC.currentTime;if(musicMode==='epic')mplayEpic(s,dt);else if(musicMode==='tense')mplayTense(s,dt);else if(musicMode==='escape')mplayEscape(s,dt);else mplayAmb(s,dt);}
setInterval(()=>{if(!AC||muted)return;if(nextT<AC.currentTime)nextT=AC.currentTime+.05;while(nextT<AC.currentTime+.35){mplay(mstep,nextT);nextT+=60/(TEMPO[musicMode]||60)/2;mstep++;}},120);

