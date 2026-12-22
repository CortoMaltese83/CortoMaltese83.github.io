'use strict';
/* ====== gfx.js — Qualità grafica, cielo, texture procedurali, batch, particelle, collisioni ====== */
/* ============ grafica: qualità, cielo, texture procedurali, batch, particelle ============ */
const GQ={
  min :{pr:.6,  sh:0,    tex:256, rd:256,  an:1, dust:0,   sky:256,  fr:36, halo:0, lights:1, shE:1},
  low :{pr:.8,  sh:0,    tex:256, rd:512,  an:1, dust:0,   sky:512,  fr:36, halo:0, lights:2, shE:1},
  med :{pr:1,   sh:1024, tex:512, rd:1024, an:4, dust:140, sky:512,  fr:40, halo:1, lights:4, shE:2},
  high:{pr:1.5, sh:2048, tex:1024,rd:1024, an:8, dust:260, sky:1024, fr:44, halo:1, lights:6, shE:1}
};
let GFX=Object.assign({},GQ.high),GFXQ='high',dustPts=null;
/* aspetto per atto: esposizione e intensità delle luci (pipeline lineare + ACES) */
const GLOOK={
  1:{exp:1.0,hemi:.55,sun:.75},
  4:{exp:1.05,hemi:.5,sun:1.0},
  f1:{exp:1.15,hemi:.7,sun:.18},f2:{exp:1.15,hemi:.7,sun:.18},f3:{exp:1.15,hemi:.7,sun:.18},f4:{exp:1.15,hemi:.6,sun:.18}
};
const PH=(o,spec,sh)=>(GFXQ==='low'||GFXQ==='min')?new THREE.MeshLambertMaterial(o):new THREE.MeshPhongMaterial(Object.assign({specular:spec,shininess:sh},o));
function gfxApply(q){
  if(!GQ[q])q='high';GFXQ=q;GFX=Object.assign({},GQ[q]);
  document.body.classList.toggle('lowfx',q==='low'||q==='min');document.body.classList.toggle('minfx',q==='min');
  const ma=renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():1;GFX.an=Math.min(GFX.an,ma||1);
  applyRes();
  const on=GFX.sh>0;sun.castShadow=on;
  if(on){if(sun.shadow.mapSize.x!==GFX.sh){sun.shadow.mapSize.set(GFX.sh,GFX.sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
    sc.left=sc.bottom=-GFX.fr;sc.right=sc.top=GFX.fr;sc.near=1;sc.far=300;sc.updateProjectionMatrix();}
  G.gfxDirty=true;
  if(typeof dustBuild==='function')dustBuild();
  if(typeof world!=='undefined'&&world)lightsSetup();
}
/* risoluzione di rendering = qualità × scala dinamica (G.rs, regolata da perfTick) */
function applyRes(){renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,GFX.pr)*(G.rs||1));resize();}
function mkTex(cv,rep,aniso){const t=new THREE.CanvasTexture(cv);t.encoding=THREE.sRGBEncoding;t.anisotropy=aniso===0?1:GFX.an;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
const rngS=seed=>{let s=(seed*2654435761)%2147483647;if(s<=0)s+=2147483646;return()=>(s=(s*16807)%2147483647)/2147483647;};
/* rumore a valori (per nuvole e texture) */
function _h2(x,y,s){let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul((s|0)+1,1442695041))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;}
function vnz(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=_h2(xi,yi,s),b=_h2(xi+1,yi,s),c=_h2(xi,yi+1,s),d=_h2(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm2(x,y,o,s){let t=0,a=.5;for(let i=0;i<o;i++){t+=a*vnz(x,y,s+i);x=x*2.03+11.3;y=y*2.03+7.1;a*=.5;}return t;}
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const cv2=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h||w;return c;};
const hex2rgb=h=>[(h>>16)&255,(h>>8)&255,h&255];
const rgbs=(c,a)=>a==null?`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`:`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

/* ---- cielo: cupola con gradiente + sole, strato di nuvole che scorre lentamente ---- */
const SUND={1:[44,58,30],4:[-34,26,-70],def:[36,70,24]};
const SKYC={
  1:{zen:[84,98,110],hor:[106,116,121],sun:[255,240,214],sa:.45,cl:[196,204,208],cd:[78,88,98],cov:.78,thr:.38,sc:1.35},
  4:{zen:[40,30,56],hor:[106,58,42],sun:[255,166,92],sa:1.1,cl:[255,170,112],cd:[62,34,46],cov:.8,thr:.4,sc:1.25}
};
let skyM=null;const _skyCache={};
function skySunV(act){const d=SUND[act]||SUND.def;return new THREE.Vector3(d[0],d[1],d[2]).normalize();}
function skyBuild(act){
  const key=act+':'+GFX.sky;if(_skyCache[key])return _skyCache[key];
  const C=SKYC[act]||SKYC[1],sd=skySunV(act),W=GFX.sky,H=W/2,Wb=256,Hb=128;
  const cb=cv2(Wb,Hb),cc=cv2(W,H),gb=cb.getContext('2d'),gc=cc.getContext('2d');
  const ib=gb.createImageData(Wb,Hb),ic=gc.createImageData(W,H);
  const hl=Math.hypot(sd.x,sd.z)||1,sdx=sd.x/hl,sdz=sd.z/hl;
  const cph=new Float32Array(W),sph=new Float32Array(W);for(let x=0;x<W;x++){const ph=(x+.5)/W*Math.PI*2;cph[x]=-Math.cos(ph);sph[x]=Math.sin(ph);}
  const lerpc=(a,b,t)=>a+(b-a)*t;
  // strato base (liscio): gradiente + bagliore del sole
  for(let y=0;y<Hb;y++){const th=(y+.5)/Hb*Math.PI,ct=Math.cos(th),st=Math.sin(th);
    for(let x=0;x<Wb;x++){const ph=(x+.5)/Wb*Math.PI*2,dx=-Math.cos(ph)*st,dz=Math.sin(ph)*st;
      const t=Math.max(0,ct),k=Math.pow(t,.5);let r=lerpc(C.hor[0],C.zen[0],k),g=lerpc(C.hor[1],C.zen[1],k),b=lerpc(C.hor[2],C.zen[2],k);
      const dot=Math.max(0,dx*sd.x+ct*sd.y+dz*sd.z),gl=(Math.pow(dot,6)*.34+Math.pow(dot,40)*.6+(dot>.9985?1.2:0))*C.sa;
      r+=C.sun[0]*gl;g+=C.sun[1]*gl;b+=C.sun[2]*gl;
      const i=(y*Wb+x)*4;ib.data[i]=Math.min(255,r);ib.data[i+1]=Math.min(255,g);ib.data[i+2]=Math.min(255,b);ib.data[i+3]=255;}}
  gb.putImageData(ib,0,0);
  // nuvole (alfa): rumore frattale proiettato su un piano alto
  for(let y=0;y<H;y++){const th=(y+.5)/H*Math.PI,ct=Math.cos(th),st=Math.sin(th);
    if(ct<.03){for(let x=0;x<W;x++)ic.data[(y*W+x)*4+3]=0;continue;}
    const inv=1/(ct+.2),hf=sstep(.03,.24,ct);
    for(let x=0;x<W;x++){const dx=cph[x]*st,dz=sph[x]*st,px=dx*inv*C.sc,pz=dz*inv*C.sc;
      const d0=fbm2(px+3.1,pz+7.7,5,11),d1=fbm2(px+sdx*.4+3.1,pz+sdz*.4+7.7,4,11);
      const cov=sstep(C.thr,C.thr+.3,d0)*C.cov*hf,i=(y*W+x)*4;
      if(cov<=.004){ic.data[i+3]=0;continue;}
      const lit=Math.min(1,Math.max(0,.45+(d0-d1)*4.2+(d0-C.thr)*.6)),dot=Math.max(0,dx*sd.x+ct*sd.y+dz*sd.z),rim=Math.pow(dot,5)*C.sa*.55;
      ic.data[i]=Math.min(255,lerpc(C.cd[0],C.cl[0],lit)+C.sun[0]*rim*.5);ic.data[i+1]=Math.min(255,lerpc(C.cd[1],C.cl[1],lit)+C.sun[1]*rim*.5);ic.data[i+2]=Math.min(255,lerpc(C.cd[2],C.cl[2],lit)+C.sun[2]*rim*.5);ic.data[i+3]=Math.min(255,cov*255);}}
  gc.putImageData(ic,0,0);
  const tb=mkTex(cb,false,0),tc=mkTex(cc,false,0);tb.wrapS=tc.wrapS=THREE.RepeatWrapping;
  return _skyCache[key]={b:tb,c:tc};
}
function skySet(act){
  if(!skyM){
    const g=new THREE.SphereGeometry(250,36,18);
    skyM={b:new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false})),
          c:new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,depthWrite:false,transparent:true,toneMapped:false}))};
    skyM.c.scale.setScalar(.99);skyM.b.renderOrder=-20;skyM.c.renderOrder=-19;
    for(const m of[skyM.b,skyM.c]){m.frustumCulled=false;scene.add(m);}
  }
  if(act!==1&&act!==4){skyM.b.visible=skyM.c.visible=false;return;}
  const s=skyBuild(act);skyM.b.material.map=s.b;skyM.c.material.map=s.c;skyM.b.material.needsUpdate=skyM.c.material.needsUpdate=true;
  skyM.b.visible=skyM.c.visible=true;
}
function skyUpdate(dt){if(!skyM||!skyM.b.visible)return;skyM.b.position.copy(camera.position);skyM.c.position.copy(camera.position);skyM.c.rotation.y+=dt*.004;}

/* ---- texture procedurali (cache per atto/qualità) ---- */
const _tc={};
function tcache(k,fn){if(_tc[k]&&!G.gfxDirty)return _tc[k];return _tc[k]=fn();}
function wrapDraw(S,x,y,r,fn){for(const ox of[-S,0,S]){if(ox<0&&x-r>0)continue;if(ox>0&&x+r<S)continue;for(const oy of[-S,0,S]){if(oy<0&&y-r>0)continue;if(oy>0&&y+r<S)continue;fn(x+ox,y+oy);}}}
/* facciata: tile di 12.8 m (8 colonne x 4 piani), mappa colore + mappa emissiva (finestre accese) */
function facadeTex(lit,seed){
  const S=GFX.tex,k=S/12.8,R=rngS(seed||5),cm=cv2(S),ce=cv2(S),g=cm.getContext('2d'),e=ce.getContext('2d');
  g.fillStyle='#d6d4ce';g.fillRect(0,0,S,S);e.fillStyle='#000';e.fillRect(0,0,S,S);
  for(let i=0;i<34;i++){const x=R()*S,y=R()*S,r=(.5+R()*1.8)*k,a=.05+R()*.07,dk=R()<.62;
    wrapDraw(S,x,y,r,(px,py)=>{const gr=g.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,dk?`rgba(58,56,50,${a})`:`rgba(255,255,250,${a})`);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(px-r,py-r,2*r,2*r);});}
  for(let i=0;i<S*S/70;i++){const v=R();g.fillStyle=v<.5?`rgba(0,0,0,${.03+R()*.05})`:`rgba(255,255,255,${.03+R()*.05})`;g.fillRect(R()*S,R()*S,1+R()*1.5,1+R()*1.5);}
  for(let f=0;f<4;f++){const y0=f*3.2*k;                                                   // fasce dei solai
    g.fillStyle='#aaa79f';g.fillRect(0,y0+2.78*k,S,.42*k);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(0,y0+2.78*k,S,Math.max(1,.03*k));g.fillStyle='rgba(0,0,0,.32)';g.fillRect(0,y0+3.2*k,S,Math.max(1,.06*k));}
  for(let c=0;c<8;c++){const x=c*1.6*k;g.fillStyle='rgba(0,0,0,.07)';g.fillRect(x-.02*k,0,Math.max(1,.04*k),S);}   // giunti dei pannelli
  const kinds=[];
  for(let f=0;f<4;f++)for(let c=0;c<8;c++){
    const x0=c*1.6*k,y0=f*3.2*k,wx=x0+.3*k,ww=1.0*k,wy=y0+.42*k,wh=1.9*k,r=R();let kind='dark';
    if(r<lit)kind='lit';else if(r<lit+.035)kind='blue';else if(r<lit+.105)kind='broken';else if(r<lit+.155)kind='board';else if(r<lit+.24)kind='curtain';
    g.fillStyle='rgba(0,0,0,.30)';g.fillRect(wx-.1*k,wy-.07*k,ww+.2*k,wh+.14*k);g.fillStyle='#c8c5bd';g.fillRect(wx-.065*k,wy-.05*k,ww+.13*k,wh+.1*k);
    let gr=g.createLinearGradient(0,wy,0,wy+wh);
    if(kind==='lit'){gr.addColorStop(0,'#ffe9b4');gr.addColorStop(1,'#e2a050');}
    else if(kind==='blue'){gr.addColorStop(0,'#b2e2f8');gr.addColorStop(1,'#4a90b6');}
    else if(kind==='board'){gr.addColorStop(0,'#7c6648');gr.addColorStop(1,'#5e4b34');}
    else{gr.addColorStop(0,'#4a5b65');gr.addColorStop(.5,'#1e282e');gr.addColorStop(1,'#0f161a');}
    g.fillStyle=gr;g.fillRect(wx,wy,ww,wh);
    if(kind==='lit'||kind==='blue'){const eg=e.createLinearGradient(0,wy,0,wy+wh);if(kind==='lit'){eg.addColorStop(0,'#ffe0a0');eg.addColorStop(1,'#d88a38');}else{eg.addColorStop(0,'#9ad4f0');eg.addColorStop(1,'#3a7ea0');}e.fillStyle=eg;e.fillRect(wx,wy,ww,wh);
      g.fillStyle='rgba(60,32,10,.5)';const fx=wx+R()*ww*.5,fy=wy+wh*(.5+R()*.2);g.fillRect(fx,fy,ww*.32,wh-(fy-wy));e.fillStyle='#000';e.fillRect(fx,fy,ww*.32,wh-(fy-wy)); }
    else if(kind==='dark'||kind==='broken'||kind==='curtain'){g.fillStyle='rgba(255,255,255,.075)';g.beginPath();g.moveTo(wx+ww*.08,wy+wh);g.lineTo(wx+ww*.52,wy+wh);g.lineTo(wx+ww*.96,wy);g.lineTo(wx+ww*.5,wy);g.fill();}
    if(kind==='broken'){g.strokeStyle='rgba(225,238,245,.6)';g.lineWidth=Math.max(1,.018*k);const cx=wx+ww*(.3+R()*.4),cy=wy+wh*(.25+R()*.4);
      for(let i=0;i<7;i++){const a=R()*6.283,l=.35+R()*.9;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*l*k*.55,cy+Math.sin(a)*l*k*.95);g.stroke();}
      g.fillStyle='#04070a';g.beginPath();g.moveTo(cx-.1*k,cy-.2*k);g.lineTo(cx+.3*k,cy-.05*k);g.lineTo(cx+.1*k,cy+.35*k);g.lineTo(cx-.25*k,cy+.2*k);g.fill();}
    if(kind==='board'){g.fillStyle='#8a7050';for(let i=0;i<3;i++){g.save();g.translate(wx+ww/2,wy+wh*(.2+i*.3));g.rotate((R()-.5)*.5);g.fillRect(-ww*.6,-.09*k,ww*1.2,.18*k);g.restore();}
      g.fillStyle='#2a2218';for(let i=0;i<6;i++)g.fillRect(wx+R()*ww,wy+R()*wh,Math.max(1,.03*k),Math.max(1,.03*k));}
    if(kind==='curtain'){const cols=['#7a4a3a','#4a5a6a','#6a6a4a','#5a3a5a'],cc=cols[(R()*4)|0];g.fillStyle=cc;const cw=ww*(.25+R()*.3);g.fillRect(wx,wy,cw,wh*(.6+R()*.4));if(R()<.6)g.fillRect(wx+ww-cw*.8,wy,cw*.8,wh*(.5+R()*.5));}
    g.fillStyle='#55524c';g.fillRect(wx+ww/2-.02*k,wy,.04*k,wh);g.fillRect(wx,wy+wh*.42,ww,.04*k);
    if(kind==='lit'||kind==='blue'){e.fillStyle='#000';e.fillRect(wx+ww/2-.02*k,wy,.04*k,wh);e.fillRect(wx,wy+wh*.42,ww,.04*k);}
    g.fillStyle='#e2dfd7';g.fillRect(wx-.12*k,wy+wh+.02*k,ww+.24*k,.07*k);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(wx-.12*k,wy+wh+.09*k,ww+.24*k,.05*k);
    const sg=g.createLinearGradient(0,wy+wh+.09*k,0,wy+wh+(1+R()*.6)*k);sg.addColorStop(0,'rgba(48,42,34,.30)');sg.addColorStop(1,'rgba(48,42,34,0)');g.fillStyle=sg;g.fillRect(wx+R()*.2*k,wy+wh+.09*k,ww*(.35+R()*.55),1.6*k);
    if(R()<.07&&kind!=='board'){g.fillStyle='#a2a09a';g.fillRect(wx+.12*k,wy+wh+.16*k,ww-.24*k,.3*k);g.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<4;i++)g.fillRect(wx+.16*k,wy+wh+.2*k+i*.06*k,ww-.32*k,Math.max(1,.015*k));}
  }
  for(let i=0;i<34;i++){const x=R()*S,y=R()*S,l=(1+R()*2.6)*k,w=(.05+R()*.12)*k;wrapDraw(S,x,y+l/2,l,(px,py)=>{const sg=g.createLinearGradient(0,py-l/2,0,py+l/2);sg.addColorStop(0,'rgba(40,36,30,0)');sg.addColorStop(.3,`rgba(40,36,30,${.05+R()*.05})`);sg.addColorStop(1,'rgba(40,36,30,0)');g.fillStyle=sg;g.fillRect(px-w/2,py-l/2,w,l);});}
  return{map:mkTex(cm,true),emi:mkTex(ce,true)};
}
/* piano terra: vetrine, porte, serrande, insegne (tile 12.8 x 3.2 m) */
function shopTex(lit,seed){
  const S=GFX.tex,Hh=S/4,k=S/12.8,R=rngS(seed||9),cm=cv2(S,Hh),ce=cv2(S,Hh),g=cm.getContext('2d'),e=ce.getContext('2d');
  g.fillStyle='#bcb7ad';g.fillRect(0,0,S,Hh);e.fillStyle='#000';e.fillRect(0,0,S,Hh);
  for(let i=0;i<S*Hh/60;i++){const v=R();g.fillStyle=v<.5?`rgba(0,0,0,${.03+R()*.06})`:`rgba(255,255,255,${.03+R()*.05})`;g.fillRect(R()*S,R()*Hh,1+R()*1.5,1+R()*1.5);}
  const names=['BAR','CAFÉ','PHARMACY','MARKET','HOTEL','DINER','BANK','PAWN','LIQUOR','LAUNDRY','NEWS','BOOKS'],sc=['#b8322a','#2a6a9a','#2f7a4a','#c98a1a','#6a3a8a','#222','#d9d4c8'];
  for(let s=0;s<4;s++){const x0=s*3.2*k,t=(R()*4)|0,tw=3.2*k;
    g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x0,0,Math.max(1,.04*k),Hh);
    if(t===0||t===1){ // vetrina con insegna
      const sc2=sc[(R()*sc.length)|0],nm=names[(R()*names.length)|0];
      g.fillStyle=sc2;g.fillRect(x0+.15*k,.12*k,tw-.3*k,.5*k);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x0+.15*k,.62*k,tw-.3*k,.05*k);
      g.fillStyle='#f4efe2';g.font=`bold ${Math.round(.36*k)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(nm,x0+tw/2,.38*k);
      const L=R()<lit*3.5;
      let gr=g.createLinearGradient(0,.8*k,0,3*k);if(L){gr.addColorStop(0,'#ffe2a0');gr.addColorStop(1,'#c9843a');}else{gr.addColorStop(0,'#46565f');gr.addColorStop(1,'#10171b');}
      g.fillStyle='#8f8b82';g.fillRect(x0+.2*k,.74*k,tw-.4*k,2.25*k);g.fillStyle=gr;g.fillRect(x0+.28*k,.82*k,tw-.56*k,2.09*k);
      if(L){const eg=e.createLinearGradient(0,.8*k,0,3*k);eg.addColorStop(0,'#ffd890');eg.addColorStop(1,'#b8742e');e.fillStyle=eg;e.fillRect(x0+.28*k,.82*k,tw-.56*k,2.09*k);e.fillStyle='#f4efe2';e.font=g.font;e.textAlign='center';e.textBaseline='middle';e.fillText(nm,x0+tw/2,.38*k);}
      else{g.fillStyle='rgba(255,255,255,.07)';g.beginPath();g.moveTo(x0+.4*k,2.9*k);g.lineTo(x0+1.2*k,2.9*k);g.lineTo(x0+2.3*k,.85*k);g.lineTo(x0+1.5*k,.85*k);g.fill();}
      g.fillStyle='#6d6a62';g.fillRect(x0+tw/2-.02*k,.82*k,.04*k,2.09*k);
      if(t===1){g.fillStyle='#5a5750';g.fillRect(x0+tw*.55,.9*k,tw*.38,2.0*k);g.fillStyle=L?'#d8a050':'#1a2227';g.fillRect(x0+tw*.58,.95*k,tw*.32,1.9*k);}   // porta
    }else if(t===2){ // serranda abbassata con graffiti
      g.fillStyle='#7d8084';g.fillRect(x0+.15*k,.5*k,tw-.3*k,2.5*k);
      for(let y=.5*k;y<3*k;y+=.1*k){g.fillStyle='rgba(0,0,0,.20)';g.fillRect(x0+.15*k,y,tw-.3*k,Math.max(1,.02*k));}
      g.strokeStyle=['#e0453a','#e8c53a','#3aa0e0','#3ad07a'][(R()*4)|0];g.lineWidth=.1*k;g.lineCap='round';g.beginPath();g.moveTo(x0+.4*k,2.2*k);g.bezierCurveTo(x0+1*k,.9*k,x0+1.6*k,2.8*k,x0+2.8*k,1.4*k);g.stroke();
      g.fillStyle='#4a4d52';g.fillRect(x0+.1*k,.4*k,tw-.2*k,.14*k);
    }else{ // vetrina sbarrata
      g.fillStyle='#8f8b82';g.fillRect(x0+.2*k,.74*k,tw-.4*k,2.25*k);g.fillStyle='#6c5a40';g.fillRect(x0+.28*k,.82*k,tw-.56*k,2.09*k);
      g.fillStyle='#86704e';for(let i=0;i<4;i++){g.save();g.translate(x0+tw/2,.9*k+i*.55*k);g.rotate((R()-.5)*.18);g.fillRect(-tw*.46,-.1*k,tw*.92,.2*k);g.restore();}
      if(R()<.7){g.fillStyle=['#c0392b','#e8e2d0','#2e6bd0'][(R()*3)|0];g.fillRect(x0+.6*k+R()*1.2*k,1.0*k+R()*.8*k,.6*k,.8*k);g.fillStyle='#14080c';g.font=`bold ${Math.round(.13*k)}px sans-serif`;g.textAlign='center';g.fillText(['RESET','WANTED','REBEL'][(R()*3)|0],x0+.9*k+R()*1.2*k,1.55*k+R()*.5*k);}
    }
  }
  g.fillStyle='#4d4a44';g.fillRect(0,Hh-.22*k,S,.22*k);
  return{map:mkTex(cm,true),emi:mkTex(ce,true)};
}
function roofTex(){
  const S=256,R=rngS(31),c=cv2(S),g=c.getContext('2d');g.fillStyle='#55585a';g.fillRect(0,0,S,S);
  for(let i=0;i<10;i++){g.fillStyle=R()<.5?'rgba(30,32,34,.28)':'rgba(120,124,126,.16)';g.fillRect(R()*S,R()*S,20+R()*90,12+R()*60);}
  for(let i=0;i<4200;i++){g.fillStyle=R()<.5?`rgba(0,0,0,${.1+R()*.2})`:`rgba(255,255,255,${.06+R()*.14})`;g.fillRect(R()*S,R()*S,1+(R()<.2?1:0),1+(R()<.2?1:0));}
  g.strokeStyle='rgba(20,22,24,.5)';g.lineWidth=2;for(let x=0;x<S;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,S);g.stroke();}
  return mkTex(c,true);
}
function paveTex(){
  const S=256,R=rngS(47),c=cv2(S),g=c.getContext('2d');g.fillStyle='#9a9c98';g.fillRect(0,0,S,S);
  for(let a=0;a<2;a++)for(let b=0;b<2;b++){const v=(R()-.5)*26;g.fillStyle=`rgba(${v>0?255:0},${v>0?255:0},${v>0?255:0},${Math.abs(v)/255})`;g.fillRect(a*128,b*128,128,128);}
  for(let i=0;i<2600;i++){g.fillStyle=R()<.5?`rgba(0,0,0,${.05+R()*.1})`:`rgba(255,255,255,${.04+R()*.08})`;g.fillRect(R()*S,R()*S,1+(R()<.25?1:0),1);}
  g.strokeStyle='rgba(30,32,30,.55)';g.lineWidth=3;for(const p of[0,128]){g.beginPath();g.moveTo(p,0);g.lineTo(p,S);g.stroke();g.beginPath();g.moveTo(0,p);g.lineTo(S,p);g.stroke();}
  g.strokeStyle='rgba(30,32,30,.4)';g.lineWidth=1.4;for(let i=0;i<4;i++){g.beginPath();let x=R()*S,y=R()*S;g.moveTo(x,y);for(let j=0;j<5;j++){x+=(R()-.5)*50;y+=(R()-.5)*50;g.lineTo(x,y);}g.stroke();}
  return mkTex(c,true);
}
/* asfalto con segnaletica: tile di 36 m con incrocio al centro */
function asphaltTex(base){
  const S=GFX.rd,k=S/36,R=rngS(77),c=cv2(S),g=c.getContext('2d');
  g.fillStyle=rgbs(base);g.fillRect(0,0,S,S);
  for(let i=0;i<60;i++){const x=R()*S,y=R()*S,w=(1+R()*5)*k,h=(1+R()*4)*k;g.fillStyle=R()<.55?'rgba(0,0,0,.10)':'rgba(255,255,255,.045)';g.fillRect(x,y,w,h);}
  for(let i=0;i<S*S/11;i++){const v=R();g.fillStyle=v<.55?`rgba(0,0,0,${.06+R()*.1})`:`rgba(255,255,255,${.05+R()*.09})`;g.fillRect(R()*S,R()*S,1+(R()<.18?1:0),1);}
  g.save();g.translate(S/2,S/2);g.scale(k,k);
  const bar=(x,y,w,h,col,a)=>{g.fillStyle=col;g.globalAlpha=a==null?1:a;g.fillRect(x,y,w,h);g.globalAlpha=1;};
  // strisce di usura (traccia delle ruote)
  for(const o of[-3.2,-1.6,1.6,3.2]){bar(-18,o-.3,36,.6,'rgba(0,0,0,.10)');bar(o-.3,-18,.6,36,'rgba(0,0,0,.10)');}
  for(const ax of[0,1]){g.save();if(ax)g.rotate(Math.PI/2);
    for(const sg of[-1,1]){const a0=sg>0?10.4:-18,a1=sg>0?18:-10.4;
      bar(a0,-.2,a1-a0,.09,'#d8b32a',.92);bar(a0,.11,a1-a0,.09,'#d8b32a',.92);                         // doppia linea gialla
      bar(a0,-5.1,a1-a0,.16,'#d9d9d2',.85);bar(a0,4.95,a1-a0,.16,'#d9d9d2',.85);                       // bordi carreggiata
      for(let x=a0;x<a1;x+=7){if(Math.abs(x+1.25)>10.4){bar(x,-2.6,2.5,.12,'#d9d9d2',.8);bar(x,2.5,2.5,.12,'#d9d9d2',.8);}}   // tratteggio corsie
      // strisce pedonali + linea di arresto
      const z0=sg>0?7.1:-10.1;for(let y=-4.5;y<=4.0;y+=.95)bar(z0,y,3,.5,'#dedfd8',.88);
      bar(sg>0?11.1:-11.5,sg>0?-4.8:.2,.4,4.6,'#dedfd8',.88);
    }
    g.restore();}
  g.restore();
  // consumo: ricopro a chiazze la segnaletica con il colore dell'asfalto
  for(let i=0;i<S*S/5;i++){g.fillStyle=rgbs(base,.25+R()*.55);g.fillRect(R()*S,R()*S,1+(R()<.3?1:0),1+(R()<.3?1:0));}
  for(let i=0;i<18;i++){const x=R()*S,y=R()*S,r=(.6+R()*2.2)*k;wrapDraw(S,x,y,r,(px,py)=>{const gr=g.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,`rgba(8,8,10,${.16+R()*.14})`);gr.addColorStop(1,'rgba(8,8,10,0)');g.fillStyle=gr;g.fillRect(px-r,py-r,2*r,2*r);});}   // macchie d'olio
  g.strokeStyle='rgba(10,10,12,.55)';for(let i=0;i<16;i++){g.lineWidth=Math.max(1,(.03+R()*.05)*k);g.beginPath();let x=R()*S,y=R()*S;g.moveTo(x,y);for(let j=0;j<7;j++){x+=(R()-.5)*3*k;y+=(R()-.5)*3*k;g.lineTo(x,y);}g.stroke();}   // crepe
  for(const[mx,my]of[[-6.2,1.2],[5.7,-1.8],[1.3,-8.6],[-1.1,9.3]]){g.fillStyle='rgba(14,14,16,.8)';g.beginPath();g.arc(S/2+mx*k,S/2+my*k,.42*k,0,6.283);g.fill();g.strokeStyle='rgba(90,92,94,.7)';g.lineWidth=Math.max(1,.05*k);g.beginPath();g.arc(S/2+mx*k,S/2+my*k,.36*k,0,6.283);g.stroke();}  // tombini
  const t=mkTex(c,true);t.repeat.set(520/36,520/36);const o=((.5-(260/36)%1)+1)%1;t.offset.set(o,o);return t;
}

/* ---- texture degli interni ---- */
function floorTex(FC,f){
  const S=GFX.tex>=512?512:256,k=S/8,R=rngS(91+f),c=cv2(S),g=c.getContext('2d'),b=hex2rgb(FC.col),lg=mixc(b,[255,255,255],.22);
  g.fillStyle=rgbs(mixc(b,[255,255,255],.10));g.fillRect(0,0,S,S);
  const n=f===4?8:4,ts=S/n;
  for(let a=0;a<n;a++)for(let d=0;d<n;d++){
    const chk=f===4?((a+d)%2?[26,12,16]:[70,22,30]):mixc(lg,[0,0,0],R()*.28);g.fillStyle=rgbs(chk);g.fillRect(a*ts,d*ts,ts,ts);
    const gr=g.createLinearGradient(a*ts,d*ts,(a+1)*ts,(d+1)*ts);gr.addColorStop(0,'rgba(255,255,255,.09)');gr.addColorStop(1,'rgba(0,0,0,.12)');g.fillStyle=gr;g.fillRect(a*ts,d*ts,ts,ts);}
  g.lineCap='round';for(let i=0;i<22;i++){g.strokeStyle=R()<.5?'rgba(255,255,255,.07)':'rgba(0,0,0,.10)';g.lineWidth=1+R()*1.5;g.beginPath();let x=R()*S,y=R()*S;g.moveTo(x,y);g.bezierCurveTo(x+R()*S*.4,y+R()*S*.2,x+R()*S*.4,y+R()*S*.4,x+R()*S*.5,y+R()*S*.5);g.stroke();}   // venature
  for(let i=0;i<S*S/40;i++){g.fillStyle=R()<.5?`rgba(0,0,0,${.03+R()*.05})`:`rgba(255,255,255,${.02+R()*.04})`;g.fillRect(R()*S,R()*S,1+(R()<.2?1:0),1);}
  g.strokeStyle='rgba(8,8,10,.75)';g.lineWidth=Math.max(1.5,.025*k);for(let i=0;i<=n;i++){g.beginPath();g.moveTo(i*ts,0);g.lineTo(i*ts,S);g.stroke();g.beginPath();g.moveTo(0,i*ts);g.lineTo(S,i*ts);g.stroke();}
  const t=mkTex(c,true);t.repeat.set(520/8,520/8);return t;
}
function wallTex(FC,f){
  const W=256,Hh=512,R=rngS(53+f),c=cv2(W,Hh),g=c.getContext('2d'),b=hex2rgb(FC.wall),pl=mixc(b,[255,255,255],.14),ac=hex2rgb(FC.acc),kx=W/4,ky=Hh/7;
  g.fillStyle=rgbs(pl);g.fillRect(0,0,W,Hh);
  for(let i=0;i<W*Hh/50;i++){g.fillStyle=R()<.5?`rgba(0,0,0,${.025+R()*.04})`:`rgba(255,255,255,${.02+R()*.035})`;g.fillRect(R()*W,R()*Hh,1+(R()<.3?1:0),1+(R()<.3?1:0));}
  if(f===1||f===4){g.fillStyle='rgba(255,255,255,.045)';for(let x=0;x<W;x+=kx*.5)g.fillRect(x,0,kx*.25,Hh);}                         // damascato a righe
  if(f===2){g.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<Hh;y+=ky*1.17)g.fillRect(0,y,W,Math.max(1,ky*.04));for(let x=0;x<W;x+=kx*.5)g.fillRect(x,0,Math.max(1,kx*.025),Hh);}   // pannelli tecnici
  if(f===3){g.fillStyle='rgba(0,0,0,.12)';for(let y=0;y<Hh;y+=ky*1.4)g.fillRect(0,y,W,Math.max(1,ky*.05));}
  const wy=Hh-1.15*ky;                                                              // boiserie in basso (v=0 è il pavimento)
  g.fillStyle=rgbs(mixc(b,[0,0,0],.28));g.fillRect(0,wy,W,Hh-wy);
  for(let i=0;i<2;i++){const px=(i*2+.28)*kx;g.fillStyle='rgba(255,255,255,.07)';g.fillRect(px,wy+.14*ky,1.44*kx,.9*ky);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(px+.06*kx,wy+.2*ky,1.32*kx,.78*ky);}
  g.fillStyle=rgbs(mixc(ac,[255,255,255],.1),.85);g.fillRect(0,wy-.045*ky,W,.07*ky);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,wy+.025*ky,W,.04*ky);   // corrimano
  g.fillStyle='#0f0f12';g.fillRect(0,Hh-.16*ky,W,.16*ky);                                                              // battiscopa
  const cg=g.createLinearGradient(0,0,0,.5*ky);cg.addColorStop(0,'rgba(0,0,0,.45)');cg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=cg;g.fillRect(0,0,W,.5*ky);   // ombra del soffitto
  const sg=g.createLinearGradient(0,wy-2.5*ky,0,wy);sg.addColorStop(0,'rgba(0,0,0,0)');sg.addColorStop(1,'rgba(0,0,0,.18)');g.fillStyle=sg;g.fillRect(0,wy-2.5*ky,W,2.5*ky);
  return mkTex(c,true);
}
function ceilTex(FC){
  const S=128,c=cv2(S),g=c.getContext('2d'),b=hex2rgb(FC.ceil),lg=mixc(b,[255,255,255],.2);
  g.fillStyle=rgbs(lg);g.fillRect(0,0,S,S);g.fillStyle=rgbs(mixc(lg,[0,0,0],.35));g.fillRect(8,8,S-16,S-16);
  g.fillStyle='rgba(255,255,255,.10)';g.fillRect(0,0,S,5);g.fillRect(0,0,5,S);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,S-5,S,5);g.fillRect(S-5,0,5,S);
  const t=mkTex(c,true);t.repeat.set(30,30);return t;
}

/* ---- batch di geometrie statiche: una sola draw call per materiale (colore per vertice, UV in metri) ---- */
function Batch(){this.P=[];this.N=[];this.U=[];this.C=[];this.I=[];this.n=0;}
Batch.prototype.face=function(cx,cy,cz,nx,ny,nz,rx,ry,rz,ux,uy,uz,sw,sh,tu,tv,u0,v0,col){
  const hw=sw/2,hh=sh/2,b=this.n;
  for(const q of[[-1,-1],[1,-1],[1,1],[-1,1]]){const a=q[0],d=q[1];
    this.P.push(cx+rx*hw*a+ux*hh*d,cy+ry*hw*a+uy*hh*d,cz+rz*hw*a+uz*hh*d);this.N.push(nx,ny,nz);
    this.U.push(u0+(a<0?0:sw)/tu,v0+(d<0?0:sh)/tv);this.C.push(col.r,col.g,col.b);}
  this.I.push(b,b+1,b+2,b,b+2,b+3);this.n+=4;
};
// y = centro del box; o: {tu,tv (metri per tile), ou,ov (offset uv in tile), top:false, tt:{tu,tv,ou,ov}, ry (rotazione)}
Batch.prototype.box=function(x,y,z,sx,sy,sz,color,o){
  o=o||{};const c=color&&color.isColor?color:new THREE.Color(color==null?0xffffff:color),tu=o.tu||4,tv=o.tv||4,ou=o.ou||0,ov=o.ov||0;
  const a=o.ry||0,cs=Math.cos(a),sn=Math.sin(a),R2=(p,q)=>[p*cs+q*sn,-p*sn+q*cs];
  const F=(dx,dy,dz,nx,ny,nz,rx,ry,rz,ux,uy,uz,sw,sh,tU,tV,u0,v0)=>{
    const c2=R2(dx,dz),n2=R2(nx,nz),r2=R2(rx,rz),u2=R2(ux,uz);
    this.face(x+c2[0],y+dy,z+c2[1],n2[0],ny,n2[1],r2[0],ry,r2[1],u2[0],uy,u2[1],sw,sh,tU,tV,u0,v0,c);};
  F( sx/2,0,0, 1,0,0, 0,0,-1, 0,1,0, sz,sy,tu,tv,ou,ov);
  F(-sx/2,0,0,-1,0,0, 0,0, 1, 0,1,0, sz,sy,tu,tv,ou,ov);
  F(0,0, sz/2, 0,0,1, 1,0,0, 0,1,0, sx,sy,tu,tv,ou,ov);
  F(0,0,-sz/2, 0,0,-1,-1,0,0, 0,1,0, sx,sy,tu,tv,ou,ov);
  if(o.top!==false){const t=o.tt||{};F(0,sy/2,0, 0,1,0, 1,0,0, 0,0,-1, sx,sz,t.tu||tu,t.tv||tv,t.ou||0,t.ov||0);}
};
const _bcol=c=>c&&c.isColor?c:new THREE.Color(c==null?0xffffff:c);
// quadrilatero con winding corretto rispetto alla normale n
Batch.prototype.quadW=function(p,n,c,u0,v0,u1,v1){
  const ax=p[1][0]-p[0][0],ay=p[1][1]-p[0][1],az=p[1][2]-p[0][2],bx=p[2][0]-p[0][0],by=p[2][1]-p[0][1],bz=p[2][2]-p[0][2];
  const gx=ay*bz-az*by,gy=az*bx-ax*bz,gz=ax*by-ay*bx,flip=(gx*n[0]+gy*n[1]+gz*n[2])<0;
  const uv=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],ord=flip?[0,3,2,1]:[0,1,2,3],b=this.n;
  for(const k of ord){const q=p[k];this.P.push(q[0],q[1],q[2]);this.N.push(n[0],n[1],n[2]);this.U.push(uv[k][0],uv[k][1]);this.C.push(c.r,c.g,c.b);}
  this.I.push(b,b+1,b+2,b,b+2,b+3);this.n+=4;
};
Batch.prototype.triW=function(a,b,c3,n,c){
  const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c3[0]-a[0],by=c3[1]-a[1],bz=c3[2]-a[2];
  const gx=ay*bz-az*by,gy=az*bx-ax*bz,gz=ax*by-ay*bx,flip=(gx*n[0]+gy*n[1]+gz*n[2])<0,pts=flip?[a,c3,b]:[a,b,c3],i=this.n,uv=flip?[0,0,.5,1,1,0]:[0,0,1,0,.5,1];
  for(const q of pts){this.P.push(q[0],q[1],q[2]);this.N.push(n[0],n[1],n[2]);this.C.push(c.r,c.g,c.b);}
  this.U.push(uv[0],uv[1],uv[2],uv[3],uv[4],uv[5]);this.I.push(i,i+1,i+2);this.n+=3;
};
// cilindro/prisma tra due punti (asse qualsiasi), seg lati
Batch.prototype.cylP=function(x1,y1,z1,x2,y2,z2,r,color,seg,caps,r2){
  seg=seg||8;r2=r2==null?r:r2;const c=_bcol(color);let ax=x2-x1,ay=y2-y1,az=z2-z1;const L=Math.hypot(ax,ay,az)||1e-6;ax/=L;ay/=L;az/=L;
  let ux,uy,uz;if(Math.abs(ay)<.9){ux=-az;uy=0;uz=ax;}else{ux=0;uy=az;uz=-ay;}
  const ul=Math.hypot(ux,uy,uz)||1;ux/=ul;uy/=ul;uz/=ul;const vx=ay*uz-az*uy,vy=az*ux-ax*uz,vz=ax*uy-ay*ux;
  const ring=i=>{const a=i/seg*Math.PI*2,cs=Math.cos(a),sn=Math.sin(a);return[ux*cs+vx*sn,uy*cs+vy*sn,uz*cs+vz*sn];};
  for(let i=0;i<seg;i++){const d0=ring(i),d1=ring(i+1),dm=ring(i+.5);
    const p0=[x1+d0[0]*r,y1+d0[1]*r,z1+d0[2]*r],p1=[x1+d1[0]*r,y1+d1[1]*r,z1+d1[2]*r],p2=[x2+d1[0]*r2,y2+d1[1]*r2,z2+d1[2]*r2],p3=[x2+d0[0]*r2,y2+d0[1]*r2,z2+d0[2]*r2];
    this.quadW([p0,p1,p2,p3],dm,c,i/seg,0,(i+1)/seg,1);
    if(caps!==false){this.triW([x2,y2,z2],p3,p2,[ax,ay,az],c);this.triW([x1,y1,z1],p0,p1,[-ax,-ay,-az],c);}}
};
// cilindro con asse 'y'|'x'|'z' centrato in (x,y,z): raggio r, lunghezza h
Batch.prototype.prism=function(x,y,z,r,h,axis,color,seg){
  const k=h/2;if(axis==='x')this.cylP(x-k,y,z,x+k,y,z,r,color,seg);else if(axis==='z')this.cylP(x,y,z-k,x,y,z+k,r,color,seg);else this.cylP(x,y-k,z,x,y+k,z,r,color,seg);
};
// ellissoide con normali morbide
Batch.prototype.ell=function(x,y,z,rx,ry,rz,color,sl,st,ao){
  sl=sl||9;st=st||6;ao=ao||0;const c=_bcol(color),b=this.n;
  for(let j=0;j<=st;j++){const th=j/st*Math.PI,cy=Math.cos(th),sy=Math.sin(th);
    for(let i=0;i<=sl;i++){const ph=i/sl*Math.PI*2,px=sy*Math.cos(ph),pz=sy*Math.sin(ph);
      this.P.push(x+px*rx,y+cy*ry,z+pz*rz);const nx=px/rx,ny=cy/ry,nz=pz/rz,nl=Math.hypot(nx,ny,nz)||1;this.N.push(nx/nl,ny/nl,nz/nl);this.U.push(i/sl,1-j/st);const k=1-ao*(1-(cy*.5+.5));this.C.push(c.r*k,c.g*k,c.b*k);}}
  for(let j=0;j<st;j++)for(let i=0;i<sl;i++){const a=b+j*(sl+1)+i,d=a+sl+1;this.I.push(a,a+1,d,a+1,d+1,d);}
  this.n+=(st+1)*(sl+1);
};
// box con rotazione completa (ordine Euler XYZ come three.js); UV in metri
Batch.prototype.boxR=function(x,y,z,sx,sy,sz,color,rx,ry,rz,o){
  o=o||{};const c=_bcol(color),tu=o.tu||4,tv=o.tv||4;
  const cX=Math.cos(rx||0),sX=Math.sin(rx||0),cY=Math.cos(ry||0),sY=Math.sin(ry||0),cZ=Math.cos(rz||0),sZ=Math.sin(rz||0);
  const R=(a,b,c3)=>{const x1=a*cZ-b*sZ,y1=a*sZ+b*cZ,x2=x1*cY+c3*sY,z2=-x1*sY+c3*cY;return[x2,y1*cX-z2*sX,y1*sX+z2*cX];};
  const FS=[[sx/2,0,0,1,0,0,0,0,-1,0,1,0,sz,sy],[-sx/2,0,0,-1,0,0,0,0,1,0,1,0,sz,sy],[0,0,sz/2,0,0,1,1,0,0,0,1,0,sx,sy],[0,0,-sz/2,0,0,-1,-1,0,0,0,1,0,sx,sy],[0,sy/2,0,0,1,0,1,0,0,0,0,-1,sx,sz],[0,-sy/2,0,0,-1,0,1,0,0,0,0,1,sx,sz]];
  for(const f of FS){const p=R(f[0],f[1],f[2]),n=R(f[3],f[4],f[5]),r=R(f[6],f[7],f[8]),u=R(f[9],f[10],f[11]);
    this.face(x+p[0],y+p[1],z+p[2],n[0],n[1],n[2],r[0],r[1],r[2],u[0],u[1],u[2],f[12],f[13],tu,tv,0,0,c);}
};
Batch.prototype.build=function(mat,shadows,recv){
  if(!this.n)return null;const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(this.U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.C,3));
  g.setIndex(this.n>65000?new THREE.Uint32BufferAttribute(this.I,1):new THREE.Uint16BufferAttribute(this.I,1));
  g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=!!shadows;m.receiveShadow=!!recv;m.userData.batch=true;world.add(m);return m;
};
/* insieme di batch per celle spaziali (frustum culling per cella) */
function BatchSet(cs){this.cs=cs||64;this.m=new Map();}
BatchSet.prototype.at=function(x,z){const k=Math.floor((x+384)/this.cs)*256+Math.floor((z+384)/this.cs);let b=this.m.get(k);if(!b){b=new Batch();this.m.set(k,b);}return b;};
for(const fn of['box','boxR','prism','ell'])BatchSet.prototype[fn]=function(x,y,z){return this.at(x,z)[fn].apply(this.at(x,z),arguments);};
BatchSet.prototype.cylP=function(x1,y1,z1,x2,y2,z2){const b=this.at((x1+x2)/2,(z1+z2)/2);return b.cylP.apply(b,arguments);};
BatchSet.prototype.build=function(mat,sh,rc){for(const b of this.m.values())b.build(mat,sh,rc);};
let BT={};
function btReset(){const S=()=>new BatchSet(64);BT={fac:S(),shop:S(),roof:S(),pave:S(),det:S(),wall:S(),per:S(),perRoof:S(),glow:S()};}

/* ---- integrazione nello scenario ---- */
let GR=rngS(1);
const mulc=(h,r,g,b)=>{const c=hex2rgb(h);return new THREE.Color().setRGB(Math.min(1,c[0]/255*r),Math.min(1,c[1]/255*g),Math.min(1,c[2]/255*b)).convertSRGBToLinear();};
function bldGfx(x,z,w,d,h,cfg,per,A1){
  const B=per?BT.per:BT.fac,RB=per?BT.perRoof:BT.roof,D=BT.det,jt=.88+GR()*.24,tint=mulc(cfg.bld,jt*(.96+GR()*.08),jt,jt*(.96+GR()*.08));
  B.box(x,h/2,z,w,h,d,tint,{tu:12.8,tv:12.8,ou:((GR()*8)|0)/8,top:false});
  RB.box(x,h+.25,z,w+.5,.5,d+.5,mulc(0x8a8d8f,jt,jt,jt),{tu:8,tv:8,tt:{tu:8,tv:8,ou:GR(),ov:GR()}});
  if(per)return;
  const pc=new THREE.Color(0x9b9e9b);
  D.box(x,h+.5+.27,z-d/2-.1,w+.5,.55,.3,pc);D.box(x,h+.5+.27,z+d/2+.1,w+.5,.55,.3,pc);D.box(x-w/2-.1,h+.5+.27,z,.3,.55,d-.1,pc);D.box(x+w/2+.1,h+.5+.27,z,.3,.55,d-.1,pc);   // parapetto
  const rx=()=>x+(GR()-.5)*w*.55,rz=()=>z+(GR()-.5)*d*.55,top=h+.5,n=2+((GR()*4)|0);
  for(let i=0;i<n;i++){const t=GR();
    if(t<.34){const px=rx(),pz=rz();D.box(px,top+.45,pz,1.7,.9,1.2,0x9fa29f);D.box(px,top+.93,pz,1.0,.06,.8,0x2c2f31);}
    else if(t<.55){const px=rx(),pz=rz();D.box(px,top+1.25,pz,3,2.5,3,0x8b8d89);D.box(px,top+.95,pz+1.52,.9,1.9,.05,0x1e2226);}
    else if(t<.78){const px=rx(),pz=rz();D.box(px,top+2.1,pz,2.2,2,2.2,0x6b4a32);D.box(px,top+3.2,pz,2.5,.22,2.5,0x3a2c20);for(const a of[-.9,.9])for(const b of[-.9,.9])D.box(px+a,top+.55,pz+b,.14,1.1,.14,0x2a2c2e);}
    else {const px=rx(),pz=rz(),hh=4+GR()*8;D.box(px,top+hh/2,pz,.14,hh,.14,0x2a2c2e);D.box(px,top+hh*.72,pz,1.3,.08,.08,0x2a2c2e);if(GR()<.7)BT.glow.box(px,top+hh+.12,pz,.34,.34,.34,0xff2a1a);}
  }
  if(A1){ // piano terra: vetrine e insegne; pensilina
    BT.shop.box(x,1.6,z,w+.3,3.2,d+.3,0xffffff,{tu:12.8,tv:3.2,ou:((GR()*8)|0)/8,top:false});
    D.box(x,3.3,z,w+.9,.2,d+.9,0x4a4742);
  }
}
const GOLDC=new THREE.Color(0xc9a227);
function btFlush(act,F,FC){
  if(!F){
    const lit=act===4?.2:.13,fa=tcache('fac'+act+':'+GFX.tex,()=>facadeTex(lit,5+act)),sh=tcache('shop'+act+':'+GFX.tex,()=>shopTex(lit,9+act)),emI=act===4?1.15:.8;
    const facM=new THREE.MeshLambertMaterial({map:fa.map,vertexColors:true,emissive:0xffffff,emissiveMap:fa.emi,emissiveIntensity:emI});
    const shopM=new THREE.MeshLambertMaterial({map:sh.map,vertexColors:true,emissive:0xffffff,emissiveMap:sh.emi,emissiveIntensity:emI});
    const roofM=new THREE.MeshLambertMaterial({map:tcache('roof',roofTex),vertexColors:true}),paveM=PH({map:tcache('pave',paveTex),vertexColors:true},0x101010,8);
    const detM=new THREE.MeshLambertMaterial({vertexColors:true}),glowM=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    BT.fac.build(facM,true,true);BT.shop.build(shopM,false,true);BT.roof.build(roofM,true,true);BT.pave.build(paveM,false,true);BT.det.build(detM,true,true);BT.glow.build(glowM,false,false);
    BT.per.build(facM,false,false);BT.perRoof.build(roofM,false,false);
  }else{
    const wt=tcache('wall'+(FC.n||0),()=>wallTex(FC,FC.n||0));
    BT.wall.build(PH({map:wt,vertexColors:true},0x1c1c1c,14),true,true);
    BT.det.build(new THREE.MeshLambertMaterial({vertexColors:true}),true,true);BT.glow.build(new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),false,false);
  }
}
function groundMat(act,F,FC,cfg){
  if(F){const t=tcache('floor'+FC.n+':'+GFX.tex,()=>floorTex(FC,FC.n));return PH({color:0xffffff,map:t},0x555555,50);}
  const gb=hex2rgb(cfg.ground),base=mixc(gb,[255,255,255],.1),t=tcache('asph'+act+':'+GFX.rd,()=>asphaltTex(base));
  return PH({color:0xffffff,map:t},0x181818,12);
}
/* alone luminoso (sprite additivo) */
function makeHalo(x,y,z,color,size,op,parent){
  if(!GFX.halo)return null;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color,transparent:true,opacity:op==null?.8:op,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
  s.scale.set(size,size,1);s.position.set(x,y,z);(parent||world).add(s);return s;
}
/* ---- polvere / cenere / braci nell'aria ---- */
function dustBuild(){
  if(dustPts){scene.remove(dustPts.p);dustPts.p.geometry.dispose();dustPts.p.material.dispose();dustPts=null;}
  const n=GFX.dust;if(!n)return;
  const R=24,pos=new Float32Array(n*3),vel=new Float32Array(n*3);
  for(let i=0;i<n;i++){pos[i*3]=(Math.random()*2-1)*R;pos[i*3+1]=Math.random()*12;pos[i*3+2]=(Math.random()*2-1)*R;vel[i*3]=(Math.random()-.5)*.35;vel[i*3+1]=(Math.random()-.5)*.2;vel[i*3+2]=(Math.random()-.5)*.35;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const m=new THREE.PointsMaterial({map:glowTex(),size:.2,transparent:true,opacity:.5,depthWrite:false,sizeAttenuation:true,toneMapped:false});
  const p=new THREE.Points(g,m);p.frustumCulled=false;scene.add(p);
  dustPts={p,pos,vel,n,R,wx:0,wz:0,rise:0,top:12};dustStyle(G.act);
}
function dustStyle(act){
  const d=dustPts;if(!d)return;const m=d.p.material,F=act===2||act===3;
  if(F){m.color.setHex(act===3?0xff9a7a:0xffe6bc);m.size=.1;m.opacity=.6;m.blending=THREE.AdditiveBlending;d.wx=.05;d.wz=.03;d.rise=0;d.top=6.6;}
  else if(act===4){m.color.setHex(0xff9a4a);m.size=.17;m.opacity=.75;m.blending=THREE.AdditiveBlending;d.wx=-.7;d.wz=.2;d.rise=.8;d.top=22;}
  else{m.color.setHex(0xd9dde0);m.size=.16;m.opacity=.4;m.blending=THREE.NormalBlending;d.wx=.6;d.wz=.25;d.rise=-.14;d.top=13;}
  m.needsUpdate=true;
}
function dustUpdate(dt){
  const d=dustPts;if(!d)return;const cx=camera.position.x,cz=camera.position.z,R=d.R,pos=d.pos,vel=d.vel,top=d.top;
  for(let i=0;i<d.n;i++){const j=i*3;
    pos[j]+=(vel[j]+d.wx)*dt;pos[j+1]+=(vel[j+1]+d.rise)*dt;pos[j+2]+=(vel[j+2]+d.wz)*dt;
    const dx=pos[j]-cx,dz=pos[j+2]-cz;
    if(dx>R)pos[j]-=2*R;else if(dx<-R)pos[j]+=2*R;if(dz>R)pos[j+2]-=2*R;else if(dz<-R)pos[j+2]+=2*R;
    if(pos[j+1]>top)pos[j+1]-=top;else if(pos[j+1]<0)pos[j+1]+=top;}
  d.p.geometry.attributes.position.needsUpdate=true;
}
/* sole: ombre con campionamento allineato ai texel (niente "nuoto" delle ombre) */
const _sd=new THREE.Vector3(),_sr=new THREE.Vector3(),_su=new THREE.Vector3(),_UP=new THREE.Vector3(0,1,0);
function sunPlace(px,pz){
  const d=_sd,r=_sr,u=_su;d.copy(G.sunDir||SUNDEF);
  r.crossVectors(_UP,d).normalize();u.crossVectors(d,r).normalize();   // assi del piano luce
  let tx=px,ty=0,tz=pz;
  if(GFX.sh>0){const ts=2*GFX.fr/GFX.sh,a=r.x*tx+r.z*tz,b=u.x*tx+u.z*tz,da=((a%ts)+ts)%ts,db=((b%ts)+ts)%ts;tx-=r.x*da+u.x*db;ty-=r.y*da+u.y*db;tz-=r.z*da+u.z*db;}
  sun.target.position.set(tx,ty,tz);sun.position.set(tx+d.x*110,ty+d.y*110,tz+d.z*110);sun.target.updateMatrixWorld();
}
const SUNDEF=new THREE.Vector3(36,70,24).normalize();
/* ---- luci puntiformi: in three.js ogni luce costa su OGNI pixel/vertice, così ne restano accese solo le K migliori vicino alla camera ---- */
const LP={src:[],pool:[],t:0};const _lv=new THREE.Vector3();
function lightsSetup(){
  for(const p of LP.pool)scene.remove(p.l);
  for(const s of LP.src)s.o.visible=true;
  LP.pool=[];LP.src=[];LP.t=0;
  if(!world)return;
  world.updateMatrixWorld(true);
  world.traverse(o=>{if(o.isPointLight)LP.src.push({o,x:0,y:0,z:0,sc:0,cur:false});});
  const K=GFX.lights||4;
  if(LP.src.length<=K)return;               // poche luci: restano tutte com'erano
  for(let i=0;i<K;i++){const l=new THREE.PointLight(0xffffff,0,30,1.5);scene.add(l);LP.pool.push({l,s:null,fade:0});}
  for(const s of LP.src)s.o.visible=false;
  LP.t=0;lightsUpdate(1);
}
function lightsUpdate(dt){
  const pool=LP.pool;if(!pool.length)return;
  LP.t-=dt;
  if(LP.t<=0){
    LP.t=.2;const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z;
    for(const s of LP.src){const o=s.o;o.getWorldPosition(_lv);s.x=_lv.x;s.y=_lv.y;s.z=_lv.z;
      const dx=s.x-cx,dy=s.y-cy,dz=s.z-cz,d2=dx*dx+dy*dy+dz*dz,r=o.distance||50;
      s.sc=d2>r*r*1.5?0:(o.intensity+.05)*r*r/(d2+r*r*.25)*(s.cur?1.3:1);}
    const top=LP.src.slice().sort((a,b)=>b.sc-a.sc).slice(0,pool.length).filter(s=>s.sc>0);
    for(const p of pool)if(p.s&&top.indexOf(p.s)<0){p.s.cur=false;p.s=null;}
    for(const s of top){if(s.cur)continue;
      const p=pool.find(q=>!q.s);if(!p)break;
      p.s=s;s.cur=true;p.fade=0;const o=s.o;p.l.color.copy(o.color);p.l.distance=o.distance;p.l.decay=o.decay;}
  }
  for(const p of pool){const s=p.s;
    if(s){p.fade=Math.min(1,p.fade+dt*5);p.l.position.set(s.x,s.y,s.z);p.l.intensity=s.o.intensity*p.fade;}
    else p.l.intensity=0;}
}
/* oggetti del mondo che non si muovono mai: niente ricalcolo delle matrici a ogni frame */
function worldFreeze(){if(!world)return;world.traverse(o=>{if(o.userData&&o.userData.batch){o.matrixAutoUpdate=false;o.updateMatrix();}});}
function gfxUpdate(dt){skyUpdate(dt);dustUpdate(dt);fxUpdate(dt);lightsUpdate(dt);}
/* vignettatura cinematografica */
(function(){const d=document.createElement('div');d.id='vig';d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(ellipse 78% 74% at 50% 47%,rgba(0,0,0,0) 56%,rgba(0,0,0,.30) 88%,rgba(0,0,0,.52) 100%)';document.body.appendChild(d);})();

/* ============ particelle a billboard: due strati (additivo / alpha), una draw call ciascuno ============ */
let _fxAt=null,_flT=null;
/* atlante 2x2: 0 bagliore, 1 fiamma, 2 sbuffo di fumo, 3 stella (lampo di bocca) */
function fxAtlas(){
  if(_fxAt)return _fxAt;
  const S=256,c=cv2(S),g=c.getContext('2d'),C=128,img=g.createImageData(S,S),d=img.data;
  const put=(cx,cy,x,y,r,gg,b,a)=>{const i=((cy*C+y)*S+cx*C+x)*4;d[i]=r;d[i+1]=gg;d[i+2]=b;d[i+3]=a*255;};
  for(let y=0;y<C;y++)for(let x=0;x<C;x++){
    const u=(x+.5)/C*2-1,v=(y+.5)/C*2-1,rr=Math.hypot(u,v);
    // 0: bagliore
    {const a=Math.pow(Math.max(0,1-rr),2.2);put(0,0,x,y,255,255,255,Math.min(1,a*1.15));}
    // 1: fiamma (goccia verticale, larga alla base, punta in alto)
    {const yb=1-(y+.5)/C,wd=.5*Math.pow(Math.max(0,1-yb*.93),.7),dx=Math.abs(u)/(wd+1e-3);
      const n=fbm2(x*.085+3.1,y*.04,3,17),sh=Math.max(0,1-dx*dx)*Math.min(1,(1-yb)*4)*Math.min(1,yb*9);
      const heat=Math.max(0,Math.min(1,sh*(.5+1.0*n)*1.08));
      let r,gg,b;
      if(heat>.72){r=255;gg=244;b=200;}else if(heat>.5){const k=(heat-.5)/.22;r=255;gg=Math.round(170+74*k);b=Math.round(60+140*k);}
      else if(heat>.24){const k=(heat-.24)/.26;r=255;gg=Math.round(70+100*k);b=Math.round(20+40*k);}else{const k=heat/.24;r=Math.round(150+105*k);gg=Math.round(30+40*k);b=20;}
      put(1,0,x,y,r,gg,b,Math.min(1,Math.pow(heat,.75)*1.5));}
    // 2: sbuffo di fumo (rumore morbido)
    {const n=fbm2(x*.045+9.2,y*.045+4.4,4,31),m=Math.max(0,1-rr*rr),a=Math.max(0,Math.min(1,(n*1.35-.28)*m*1.25));const v2=Math.round(200+55*n);put(0,1,x,y,v2,v2,v2,a*a*.4+a*.6);}
    // 3: stella
    {const ang=Math.atan2(v,u),sp=Math.pow(Math.abs(Math.cos(ang*3)),14)*Math.pow(Math.max(0,1-rr),1.2)*1.1,core=Math.pow(Math.max(0,1-rr*1.55),2),a=Math.min(1,sp+core*1.1);put(1,1,x,y,255,Math.round(236-30*rr),Math.round(180-60*rr),a);}
  }
  g.putImageData(img,0,0);
  _fxAt=mkTex(c,false,0);_fxAt.generateMipmaps=true;return _fxAt;
}
const _pcC={};const pcol=h=>_pcC[h]||(_pcC[h]=new THREE.Color(h));
const FXL={add:null,alp:null};
function fxLayer(additive,N){
  const pos=new Float32Array(N*12),col=new Float32Array(N*16),uv=new Float32Array(N*8),g=new THREE.BufferGeometry();
  const pa=new THREE.BufferAttribute(pos,3),ca=new THREE.BufferAttribute(col,4),ua=new THREE.BufferAttribute(uv,2);
  pa.setUsage(THREE.DynamicDrawUsage);ca.setUsage(THREE.DynamicDrawUsage);ua.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',pa);g.setAttribute('color',ca);g.setAttribute('uv',ua);
  const idx=new Uint16Array(N*6);for(let i=0;i<N;i++){const b=i*4,o=i*6;idx[o]=b;idx[o+1]=b+1;idx[o+2]=b+2;idx[o+3]=b;idx[o+4]=b+2;idx[o+5]=b+3;}
  g.setIndex(new THREE.BufferAttribute(idx,1));g.setDrawRange(0,0);
  const mat=new THREE.MeshBasicMaterial({map:fxAtlas(),vertexColors:true,transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,toneMapped:false,fog:!additive});
  const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=additive?7:6;scene.add(m);
  return{m,g,pos,col,uv,pa,ca,ua,N,list:[]};
}
function fxInit(){if(!FXL.add){FXL.add=fxLayer(true,640);FXL.alp=fxLayer(false,720);}}
function fxClear(){if(FXL.add){FXL.add.list.length=0;FXL.alp.list.length=0;FXL.add.g.setDrawRange(0,0);FXL.alp.g.setDrawRange(0,0);}}
/* o: x,y,z, vx,vy,vz, life, s0,s1 (dimensione), asp (altezza/larghezza), a0,a1 (alpha), ain (frazione di dissolvenza in entrata),
      c0,c1 (colori hex), f (frame), rot,vr, g (gravità), dr (attrito/s) */
function fxSpawn(additive,o){
  if(!FXL.add)fxInit();const L=additive?FXL.add:FXL.alp;if(L.list.length>=L.N)return null;
  o.t=0;o.rot=o.rot||0;o.vr=o.vr||0;o.g=o.g||0;o.dr=o.dr||0;o.asp=o.asp||1;o.ain=o.ain||0;o.vx=o.vx||0;o.vy=o.vy||0;o.vz=o.vz||0;
  o.C0=pcol(o.c0==null?0xffffff:o.c0);o.C1=pcol(o.c1==null?o.c0==null?0xffffff:o.c0:o.c1);o.f=o.f|0;
  L.list.push(o);return o;
}
const _cq=new THREE.Vector3();
function fxUpdate(dt){
  if(!FXL.add)return;dt=Math.min(dt,.1);
  const q=camera.quaternion;_cq.set(1,0,0).applyQuaternion(q);const rx=_cq.x,ry=_cq.y,rz=_cq.z;_cq.set(0,1,0).applyQuaternion(q);const ux=_cq.x,uy=_cq.y,uz=_cq.z;
  for(const L of[FXL.add,FXL.alp]){
    const a=L.list,pos=L.pos,col=L.col,uv=L.uv;let n=0;
    for(let i=0;i<a.length;i++){const p=a[i];p.t+=dt;if(p.t>=p.life)continue;
      a[n]=p;const k=p.t/p.life;
      if(p.dr){const f=Math.max(0,1-p.dr*dt);p.vx*=f;p.vy*=f;p.vz*=f;}
      p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.rot+=p.vr*dt;
      if(p.y<.04&&p.g>0){p.y=.04;p.vy*=-.3;p.vx*=.6;p.vz*=.6;}
      const sz=(p.s0+(p.s1-p.s0)*Math.sqrt(k))*.5,al=(p.a0+(p.a1-p.a0)*k)*(p.ain>0?Math.min(1,k/p.ain):1);
      const cr=p.C0.r+(p.C1.r-p.C0.r)*k,cg=p.C0.g+(p.C1.g-p.C0.g)*k,cb=p.C0.b+(p.C1.b-p.C0.b)*k;
      const cs=Math.cos(p.rot),sn=Math.sin(p.rot);
      const ax=(rx*cs+ux*sn)*sz,ay=(ry*cs+uy*sn)*sz,az=(rz*cs+uz*sn)*sz,bx=(-rx*sn+ux*cs)*sz*p.asp,by=(-ry*sn+uy*cs)*sz*p.asp,bz=(-rz*sn+uz*cs)*sz*p.asp;
      const o=n*12;
      pos[o]=p.x-ax-bx;pos[o+1]=p.y-ay-by;pos[o+2]=p.z-az-bz;
      pos[o+3]=p.x+ax-bx;pos[o+4]=p.y+ay-by;pos[o+5]=p.z+az-bz;
      pos[o+6]=p.x+ax+bx;pos[o+7]=p.y+ay+by;pos[o+8]=p.z+az+bz;
      pos[o+9]=p.x-ax+bx;pos[o+10]=p.y-ay+by;pos[o+11]=p.z-az+bz;
      const c=n*16;for(let j=0;j<4;j++){col[c+j*4]=cr;col[c+j*4+1]=cg;col[c+j*4+2]=cb;col[c+j*4+3]=al;}
      const fu=(p.f&1)*.5,fv=1-((p.f>>1)+1)*.5,u=n*8;
      uv[u]=fu;uv[u+1]=fv;uv[u+2]=fu+.5;uv[u+3]=fv;uv[u+4]=fu+.5;uv[u+5]=fv+.5;uv[u+6]=fu;uv[u+7]=fv+.5;
      n++;}
    a.length=n;L.g.setDrawRange(0,n*6);L.pa.needsUpdate=true;L.ca.needsUpdate=true;L.ua.needsUpdate=true;
  }
}
const FXR=(a,b)=>a+Math.random()*(b-a);
const WIND={x:.55,z:.2};
/* ---- emettitori ---- */
function fxFlame(x,y,z,s){
  fxSpawn(true,{x,y,z,vx:FXR(-.2,.2),vy:FXR(1.2,2.4),vz:FXR(-.2,.2),life:FXR(.5,.95),s0:s*.9,s1:s*.4,asp:1.75,a0:.95,a1:0,c0:0xffffff,c1:0xff6a28,f:1,rot:FXR(-.12,.12)});
}
function fxSmoke(x,y,z,s,dark,life){
  fxSpawn(false,{x,y,z,vx:WIND.x*FXR(.5,1.2)+FXR(-.2,.2),vy:FXR(.9,1.7),vz:WIND.z*FXR(.5,1.2)+FXR(-.2,.2),life:life||FXR(3.6,5.4),s0:s*.7,s1:s*3.4,a0:dark?.42:.32,a1:0,ain:.12,c0:dark?0x1d1c1b:0x8d8f90,c1:dark?0x4a4846:0xb9bcbf,f:2,rot:FXR(0,6.28),vr:FXR(-.25,.25)});
}
function fxGlow(x,y,z,s0,s1,life,c0,c1,a0){fxSpawn(true,{x,y,z,life,s0,s1,a0:a0==null?1:a0,a1:0,c0,c1,f:0});}
function fxSpark(x,y,z,vx,vy,vz,life,size,c){fxSpawn(true,{x,y,z,vx,vy,vz,life,s0:size,s1:size*.4,a0:1,a1:0,c0:c==null?0xffd27a:c,c1:0xff5a1a,f:0,g:11,dr:.5});}
/* esplosione: lampo + palla di fuoco + fumo + scintille */
function explosionPS(x,y,z,r,col){
  const energy=col===0xffffff||col===0x33d4e4||col===0xd9402b;
  fxGlow(x,y,z,r*3.2,r*4.4,.28,0xffffff,col,1);
  const nf=Math.round(7+r*1.1);
  for(let i=0;i<nf;i++){const a=Math.random()*6.283,e=FXR(-.2,1),sp=r*FXR(.6,1.5);
    fxSpawn(true,{x:x+Math.cos(a)*r*.15,y:y+FXR(0,r*.15),z:z+Math.sin(a)*r*.15,vx:Math.cos(a)*sp*(1-Math.abs(e)*.4),vy:Math.max(.3,e)*sp*.8,vz:Math.sin(a)*sp*(1-Math.abs(e)*.4),dr:2.6,
      life:FXR(.45,.95),s0:r*.5,s1:r*FXR(1.5,2.4),a0:1,a1:0,c0:energy?0xffffff:0xffe9b0,c1:energy?col:0xff4a14,f:0,rot:0});}
  if(!energy||col===0xd9402b){const ns=Math.round(5+r*.8);
    for(let i=0;i<ns;i++){const a=Math.random()*6.283,sp=FXR(.5,r*.45);
      fxSpawn(false,{x:x+Math.cos(a)*r*.2,y:y+FXR(0,r*.3),z:z+Math.sin(a)*r*.2,vx:Math.cos(a)*sp+WIND.x*.6,vy:FXR(1.4,3.6),vz:Math.sin(a)*sp+WIND.z*.6,dr:.6,life:FXR(2.4,4.2),s0:r*.5,s1:r*FXR(2,3.2),a0:.5,a1:0,ain:.08,c0:0x2a2927,c1:0x77797b,f:2,rot:FXR(0,6.28),vr:FXR(-.3,.3)});}}
  /* onda d'urto a terra (anello di polvere) e colonna di fumo che sale */
  if(!energy&&r>=3.5){const nd=Math.round(8+r*1.4);
    for(let i=0;i<nd;i++){const a=i/nd*6.283+FXR(-.2,.2),sp=r*FXR(1.6,2.4);
      fxSpawn(false,{x,y:.25,z,vx:Math.cos(a)*sp,vy:FXR(.1,.5),vz:Math.sin(a)*sp,dr:3.2,life:FXR(.7,1.2),s0:r*.35,s1:r*.95,a0:.4,a1:0,ain:.05,c0:0x8a8478,c1:0xb6b0a2,f:2,rot:FXR(0,6.28),vr:FXR(-.3,.3)});}
    for(let i=0;i<4;i++)fxSpawn(false,{x:x+FXR(-.4,.4),y:y+i*.6,z:z+FXR(-.4,.4),vx:WIND.x*.5,vy:FXR(3.5,5.5),vz:WIND.z*.5,dr:.5,life:FXR(3.5,5),s0:r*.45,s1:r*FXR(1.6,2.2),a0:.42,a1:0,ain:.1,c0:0x1d1c1b,c1:0x5a5856,f:2,rot:FXR(0,6.28),vr:FXR(-.2,.2)});}
  const nsp=Math.round(14+r*2.5);
  for(let i=0;i<nsp;i++){const a=Math.random()*6.283,e=FXR(.2,1),sp=r*FXR(.8,2.0);fxSpark(x,y,z,Math.cos(a)*sp*(1-e*.5),e*sp*1.1+2,Math.sin(a)*sp*(1-e*.5),FXR(.45,1.1),FXR(.12,.26),energy?col:0xffd27a);}
}
/* fumo continuo per un punto (usato dall'incendio della torre) */
/* ============ collisioni e raggi ============ */
let _mvWho=null;
const OMW={fn:null,wall:{x0:-1,x1:1,z0:-1,z1:1,h:99,low:false,cx:0,cz:0,w:2,d:2}};   /* atto 5: area calpestabile personalizzata (anello / arena circolare) */
function blockedBy(x,z,r,ign,y){
  if(OMW.fn&&!OMW.fn(x,z,r))return OMW.wall;
  for(let i=0;i<cols.length;i++){const c=cols[i];if(c===ign||y>=c.h)continue;if(c.pOnly&&_mvWho!==P)continue;
    if(x<c.x0-r||x>c.x1+r||z<c.z0-r||z>c.z1+r)continue;
    const nx=clamp(x,c.x0,c.x1),nz=clamp(z,c.z0,c.z1),dx=x-nx,dz=z-nz;if(dx*dx+dz*dz<r*r)return c;}
  return null;
}
function moveEnt(o,dx,dz,r,ign){
  _mvWho=o;let nx=o.x+dx;if(!blockedBy(nx,o.z,r,ign,0))o.x=nx;
  let nz=o.z+dz;if(!blockedBy(o.x,nz,r,ign,0))o.z=nz;_mvWho=null;
  o.x=clamp(o.x,-HALF+1,HALF-1);o.z=clamp(o.z,-HALF+1,HALF-1);
}
function segCols(x1,y1,z1,x2,y2,z2,skip,pierce){
  const dx=x2-x1,dy=y2-y1,dz=z2-z1;let best=1;
  const mnx=x1<x2?x1:x2,mxx=x1<x2?x2:x1,mnz=z1<z2?z1:z2,mxz=z1<z2?z2:z1,mny=y1<y2?y1:y2;
  for(let i=0;i<cols.length;i++){const c=cols[i];if(c===skip||(pierce&&c.wood))continue;
    if(c.x1<mnx||c.x0>mxx||c.z1<mnz||c.z0>mxz||c.h<mny)continue;
    let t0=0,t1=best,a,b,q;
    if(Math.abs(dx)<1e-9){if(x1<c.x0||x1>c.x1)continue;}else{a=(c.x0-x1)/dx;b=(c.x1-x1)/dx;if(a>b){q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)continue;}
    if(Math.abs(dy)<1e-9){if(y1<0||y1>c.h)continue;}else{a=(0-y1)/dy;b=(c.h-y1)/dy;if(a>b){q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)continue;}
    if(Math.abs(dz)<1e-9){if(z1<c.z0||z1>c.z1)continue;}else{a=(c.z0-z1)/dz;b=(c.z1-z1)/dz;if(a>b){q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)continue;}
    if(t0<best)best=t0;}
  return best;
}
function segCircle(x1,z1,x2,z2,cx,cz){const dx=x2-x1,dz=z2-z1,l2=dx*dx+dz*dz;let t=l2>0?((cx-x1)*dx+(cz-z1)*dz)/l2:0;t=clamp(t,0,1);return hyp(x1+dx*t-cx,z1+dz*t-cz);}
function dimsOf(e){const s=e.scale||1,st=e.stance|0;return{r:.42*s,y1:[1.85,1.25,.55][st]*s,hy:[1.68,1.12,.42][st]*s,hr:.24*s};}
function rayEnt(ox,oy,oz,dx,dy,dz,maxD,e){
  const D=dimsOf(e);
  {const px=e.x-ox,py=D.hy-oy,pz=e.z-oz,b=px*dx+py*dy+pz*dz;
   if(b>0){const c=px*px+py*py+pz*pz-D.hr*D.hr,disc=b*b-c;if(disc>=0){const d=b-Math.sqrt(disc);if(d>=0&&d<=maxD)return{d,head:true};}}}
  {const px=ox-e.x,pz=oz-e.z,a=dx*dx+dz*dz;
   if(a>1e-9){const b=px*dx+pz*dz,c=px*px+pz*pz-D.r*D.r,disc=b*b-a*c;
    if(disc>=0){const sq=Math.sqrt(disc),t1=(-b-sq)/a,t2=(-b+sq)/a;
      for(const t of [t1,t2]){if(t>=0&&t<=maxD){const y=oy+dy*t;if(y>=0&&y<=D.y1)return{d:t,head:false};}}}}}
  return null;
}
function liveTargets(){const l=[];for(const e of enemies)if(e.state!=='dead')l.push(e);if(boss&&boss.state!=='dead')l.push(boss);return l;}
/* traccia un raggio: restituisce {d,ent,head,col} */
function traceRay(ox,oy,oz,dx,dy,dz,maxD,useEnts,pierce){
  const t=segCols(ox,oy,oz,ox+dx*maxD,oy+dy*maxD,oz+dz*maxD,null,pierce);
  let d=t*maxD,ent=null,head=false;
  if(useEnts){for(const e of liveTargets()){const r=rayEnt(ox,oy,oz,dx,dy,dz,d,e);if(r&&r.d<d){d=r.d;ent=e;head=r.head;}}}
  return{d,ent,head,blocked:t<1&&!ent};
}
