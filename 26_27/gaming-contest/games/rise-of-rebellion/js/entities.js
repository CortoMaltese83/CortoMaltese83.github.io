'use strict';
/* ====== entities.js — Personaggi, nemici, alleati, Malakor, effetti, granate, missioni ====== */
/* ============ personaggi ============ */
function makeHuman(o){
  const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);const s=o.scale||1;g.scale.set(s,s,s);
  const part=(w,h,d,c,x,y,z,par)=>mesh(geoBox,M(c),x,y,z,w,h,d,par||inner);
  const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-.13,.9,0);legR.position.set(.13,.9,0);inner.add(legL);inner.add(legR);
  part(.2,.46,.22,o.pants,0,-.23,0,legL);part(.2,.44,.22,o.pants,0,-.68,0,legL);part(.2,.46,.22,o.pants,0,-.23,0,legR);part(.2,.44,.22,o.pants,0,-.68,0,legR);
  part(.22,.14,.32,o.boots||0x1a1c1b,0,-.86,.05,legL);part(.22,.14,.32,o.boots||0x1a1c1b,0,-.86,.05,legR);
  part(.56,.62,.32,o.cloth,0,1.2,0);part(.62,.5,.38,o.vest,0,1.27,0);
  part(.28,.3,.28,o.skin,0,1.68,0);
  if(o.helmet!=null){part(.36,.2,.36,o.helmet,0,1.82,0);mesh(geoBox,MB(o.visor||0x59b8ff),0,1.7,.15,.26,.08,.05,inner);}
  else{part(.3,.1,.3,o.hair||0x2a2420,0,1.84,0);}
  const armL=new THREE.Group(),armR=new THREE.Group();armL.position.set(-.37,1.46,0);armR.position.set(.37,1.46,0);inner.add(armL);inner.add(armR);
  part(.15,.62,.15,o.arm||o.cloth,0,-.31,0,armL);part(.15,.62,.15,o.arm||o.cloth,0,-.31,0,armR);
  armL.rotation.x=-1.25;armL.rotation.y=.4;armR.rotation.x=-1.4;armR.rotation.y=-.1;
  const gun=mesh(geoBox,M(o.gun||0x1a1d1f),.08,1.3,.5,.09,.14,.7,inner);
  const glow=(w,h,d,c,x,y,z,par)=>mesh(geoBox,MB(c),x,y,z,w,h,d,par||inner);
  const DK=0x15171a;
  if(o.kind){
    for(const L of[legL,legR]){part(.23,.04,.34,0x0b0b0a,0,-.93,.05,L);part(.2,.07,.1,0x0f1010,0,-.84,.2,L);part(.22,.12,.06,DK,0,-.5,.12,L);part(.215,.05,.23,DK,0,-.44,0,L);}
    part(.64,.07,.38,DK,0,.93,0);part(.08,.07,.02,0x8a8f93,0,.93,.2);
    for(const A of[armL,armR]){part(.17,.15,.17,DK,0,-.66,0,A);part(.17,.07,.17,DK,0,-.1,0,A);}
  }
  if(o.kind==='grunt'||o.kind==='elite'){
    const el=o.kind==='elite';
    part(.4,.05,.4,o.helmet,0,1.74,0);part(.04,.16,.3,DK,.15,1.64,0);part(.04,.16,.3,DK,-.15,1.64,0);
    part(.3,.07,.04,0x0d0e0f,0,1.8,.19);part(.26,.12,.05,0x1a1a1a,0,1.62,.15);   // occhiali sul casco e passamontagna
    part(.4,.3,.06,el?0x45494d:0x2d3430,0,1.3,.2);part(.08,.52,.4,DK,.2,1.27,0);part(.08,.52,.4,DK,-.2,1.27,0);
    for(let i=0;i<3;i++)part(.1,.12,.06,0x4a4f3c,-.2+i*.2,1.08,.22);part(.1,.2,.1,DK,-.35,.88,.02);
    part(.2,.1,.2,el?0x44484c:0x2b312d,.38,1.64,0);part(.2,.1,.2,el?0x44484c:0x2b312d,-.38,1.64,0);
    part(.17,.09,.17,0xb02a22,0,-.12,0,armL);part(.17,.09,.17,0xb02a22,0,-.12,0,armR);   // fascia dei soldati del Reset
    part(.4,.42,.18,el?0x2a2a2d:0x2a3027,0,1.25,-.28);part(.02,.42,.02,0x111111,.15,1.65,-.3);part(.1,.14,.06,0x55595c,.2,1.38,-.2);glow(.03,.03,.02,0xd9402b,.2,1.46,-.17);
    if(el){part(.08,.1,.3,0x6b1e1e,0,1.95,0);part(.34,.09,.34,0x8a2a22,0,1.5,.02);glow(.12,.12,.02,0xd9402b,0,1.35,.235);
      glow(.02,.42,.02,0x33d4e4,.25,1.27,.235);glow(.02,.42,.02,0x33d4e4,-.25,1.27,.235);part(.26,.14,.26,0x44484c,.42,1.7,0);part(.26,.14,.26,0x44484c,-.42,1.7,0);}
  }
  else if(o.kind==='byte'){
    part(.34,.06,.3,o.hair||0x1c1a18,0,1.85,0);for(let i=0;i<4;i++)part(.05,.1,.05,o.hair||0x1c1a18,-.12+i*.08,1.93,.02+(i%2)*.05);
    part(.32,.03,.32,0x111111,0,1.76,0);part(.04,.14,.05,0x111111,.16,1.68,.02);part(.02,.02,.1,0x111111,.14,1.62,.16);glow(.03,.03,.03,0x33d4e4,.14,1.62,.22);
    part(.32,.07,.05,0x20262a,0,1.79,.16);glow(.1,.05,.02,0x33d4e4,.08,1.79,.19);glow(.1,.05,.02,0x33d4e4,-.08,1.79,.19);
    part(.38,.4,.16,0x2e4a57,0,1.25,-.26);glow(.28,.03,.02,0x33d4e4,0,1.38,-.35);part(.02,.5,.02,0x111111,-.14,1.68,-.3);part(.18,.02,.18,0x2e4a57,.0,1.95,-.3);
    glow(.12,.02,.14,0x33d4e4,0,-.5,.08,armL);part(.19,.09,.19,0x1a2428,0,-.46,0,armL);glow(.1,.03,.02,0x33d4e4,0,.93,.2);
    part(.3,.2,.06,0x1a2428,0,1.3,.2);glow(.2,.02,.02,0x33d4e4,0,1.38,.235);part(.2,.1,.2,0x2e4a57,.38,1.64,0);
  }
  else if(o.kind==='rook'){
    part(.4,.05,.4,o.helmet||0x3a2a1c,0,1.74,0);part(.3,.07,.3,0x8a2a22,0,1.66,0);
    part(.26,.14,.1,0x2b2420,0,1.6,.14);part(.2,.04,.04,0x2b2420,0,1.65,.16);part(.02,.12,.02,0x7a3b32,.07,1.7,.145);   // barba, baffi, cicatrice
    const bd=part(.1,.72,.08,0x3a2a1c,.1,1.27,.2);bd.rotation.z=.6;for(let i=0;i<5;i++){const c=mesh(geoBox,MB(0xd0a24a),-.16+i*.075,1.08+i*.1,.255,.04,.07,.03,inner);}
    part(.28,.14,.28,0x4a3a28,.42,1.66,0);part(.28,.14,.28,0x4a3a28,-.42,1.66,0);part(.3,.3,.2,0x3a3d2c,0,1.2,-.27);part(.3,.04,.2,0x2b2d20,0,1.37,-.27);
    part(.16,.1,.16,0x1a1a1a,0,-.55,0,armL);part(.16,.1,.16,0x1a1a1a,0,-.55,0,armR);part(.3,.2,.06,0x2d3430,0,1.3,.2);
  }
  if(o.kind==='malakor'){
    const COAT=0x15161a,WINE=0x5a1a24,GOLD=0xc9a227,STEEL=0x9a9ea3;
    part(.74,.7,.44,COAT,0,.7,0);part(.1,.7,.06,WINE,.2,.72,.22);part(.1,.7,.06,WINE,-.2,.72,.22);                // cappotto lungo con fodera bordeaux
    part(.62,.5,.4,COAT,0,1.24,0);part(.5,.46,.08,0x1f2024,0,1.27,.2);                                           // corpetto in cuoio nero
    part(.44,.2,.36,WINE,0,1.62,-.02);part(.1,.26,.06,WINE,.15,1.6,.18);part(.1,.26,.06,WINE,-.15,1.6,.18);       // alto bavero bordeaux
    for(const sx of[-1,1]){part(.3,.07,.22,WINE,sx*.42,1.64,0);part(.22,.1,.18,GOLD,sx*.43,1.56,0);glow(.04,.04,.02,0xe8e8e8,sx*.43,1.68,.1);part(.2,.14,.2,COAT,sx*.4,1.5,0);} // spalline con frange
    part(.26,.14,.12,0x8a8d90,0,1.6,.13);part(.18,.08,.05,0x8a8d90,0,1.69,.17);part(.34,.07,.3,0x8a8d90,0,1.86,0);part(.04,.14,.3,0x8a8d90,.16,1.76,0);part(.04,.14,.3,0x8a8d90,-.16,1.76,0); // barba e capelli grigi
    glow(.06,.02,.02,0x1a1a1a,.07,1.72,.15);glow(.06,.02,.02,0x1a1a1a,-.07,1.72,.15);
    part(.34,.06,.04,STEEL,0,1.46,.235);part(.09,.1,.04,0xe8e8e8,0,1.41,.24);glow(.03,.03,.02,0x111111,.02,1.42,.265);glow(.03,.03,.02,0x111111,-.02,1.42,.265); // aquila alata col teschio
    for(let i=0;i<4;i++)glow(.05,.07,.02,[0xc0392b,0x2e6bd0,0xd9a21b,0x3a9a4a][i],.07+i*.055,1.3,.235);              // medaglie
    for(let i=0;i<4;i++)part(.025,.5-i*.07,.025,GOLD,-.1-i*.035,1.28,.235);                                           // cordone dorato
    part(.14,.07,.04,STEEL,0,.93,.215);part(.07,.07,.04,0xe8e8e8,0,.93,.235);                                         // fibbia con teschio
    const sw=part(.045,.9,.045,STEEL,-.38,.62,.12,inner);sw.rotation.x=.18;part(.18,.04,.05,0x6a6f76,-.38,1.05,.1);part(.05,.16,.05,0x2a2c30,-.38,1.14,.1);part(.1,.1,.06,STEEL,-.38,1.0,.1);
    for(const A of[armL,armR])part(.17,.15,.17,0x0a0a0c,0,-.64,0,A);                                                  // guanti neri
    for(const A of[armL,armR])part(.2,.08,.2,0x6a6f76,0,-.1,0,A);part(.2,.2,.2,0x2a2c32,0,-.3,0,armR);
    // la grande chiave "RESET" nella mano sinistra
    part(.05,.05,.78,0x5a5f66,0,-.66,.12,armL);part(.24,.05,.24,0x3a4048,0,-.66,.56,armL);glow(.14,.07,.1,0xe0702a,0,-.62,.56,armL);part(.1,.05,.16,0x5a5f66,0,-.66,-.2,armL);part(.16,.05,.06,0x5a5f66,.08,-.66,-.28,armL);
    gun.visible=false;
  }
  const out={g,inner,legL,legR,armL,armR,gun};
  if(o.cape){out.cape=part(.7,1.3,.08,o.cape,0,1.05,-.24);}
  return out;
}
/* fonde le mesh semplici (box/cilindri/sfere a tinta unita) figlie dirette di un gruppo in 1-2 mesh con colore per vertice:
   un soldato passa da ~50 draw call a ~10 (e altrettante nel passaggio delle ombre). Le matrici locali vengono "cotte" nella geometria. */
/* ombra di contatto sotto i personaggi: ancora il corpo al suolo anche quando le ombre dinamiche sono spente (grafica bassa) */
let _blobTex=null,_blobMat=null;
function makeBlob(sz){
  if(!_blobMat){const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);
    r.addColorStop(0,'rgba(0,0,0,.9)');r.addColorStop(.55,'rgba(0,0,0,.45)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
    _blobTex=new THREE.CanvasTexture(cv);_blobMat=new THREE.MeshBasicMaterial({map:_blobTex,transparent:true,depthWrite:false,toneMapped:false,opacity:.5,polygonOffset:true,polygonOffsetFactor:-2});}
  _blobMat.opacity=GFX.sh>0?.34:.5;
  const m=new THREE.Mesh(geoPlane,_blobMat);m.rotation.x=-Math.PI/2;m.scale.set(sz,sz,1);m.position.y=.12;m.renderOrder=1;return m;
}
/* rimuove un personaggio dalla scena liberando geometrie fuse, sprite e materiali per-istanza (niente accumulo in memoria) */
function disposeChar(e){
  if(e.m&&e.m.g){world.remove(e.m.g);e.m.g.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry!==geoBox&&o.geometry!==geoCyl&&o.geometry!==geoSph&&o.geometry.dispose)o.geometry.dispose();});}
  for(const sp of[e.ex,e.bg,e.fg,e.lb,e.blob])if(sp)world.remove(sp);
  if(e.fancy)for(const sp of[e.bg,e.fg,e.lb])if(sp&&sp.material&&sp.material.dispose)sp.material.dispose();
}
let _hmLam=null,_hmBas=null;const _mv=new THREE.Vector3(),_mn=new THREE.Matrix3();
function mergeParts(g){
  const B={lam:[],bas:[]};
  for(const c of g.children){
    if(!c.isMesh||!c.visible||!c.geometry||!c.geometry.index||!c.material)continue;
    const gm=c.geometry,mt=c.material;
    if(gm!==geoBox&&gm!==geoCyl&&gm!==geoSph&&!(gm.userData&&gm.userData.mg))continue;   /* geometrie condivise marcate "mg" (braccio robotico) si fondono anch'esse */
    if(mt.map||mt.transparent||(c.userData&&c.userData.nm))continue;                      /* le parti con materiale animato (luci del braccio) restano separate */
    if(mt.isMeshLambertMaterial)B.lam.push(c);else if(mt.isMeshBasicMaterial&&mt.toneMapped===false)B.bas.push(c);
  }
  for(const k of['lam','bas']){
    const L=B[k];if(L.length<2)continue;
    let nv=0,ni=0;for(const c of L){nv+=c.geometry.attributes.position.count;ni+=c.geometry.index.count;}
    const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
    let vo=0,io=0,cast=false;
    for(const c of L){
      c.updateMatrix();_mn.getNormalMatrix(c.matrix);
      const a=c.geometry,ap=a.attributes.position.array,an=a.attributes.normal.array,ai=a.index.array,n=a.attributes.position.count,cl=c.material.color;
      for(let i=0;i<n;i++){
        const o=(vo+i)*3;
        _mv.set(ap[i*3],ap[i*3+1],ap[i*3+2]).applyMatrix4(c.matrix);pos[o]=_mv.x;pos[o+1]=_mv.y;pos[o+2]=_mv.z;
        _mv.set(an[i*3],an[i*3+1],an[i*3+2]).applyMatrix3(_mn).normalize();nor[o]=_mv.x;nor[o+1]=_mv.y;nor[o+2]=_mv.z;
        col[o]=cl.r;col[o+1]=cl.g;col[o+2]=cl.b;
      }
      for(let j=0;j<ai.length;j++)idx[io+j]=ai[j]+vo;
      vo+=n;io+=ai.length;if(c.castShadow)cast=true;
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeBoundingSphere();
    let mat;
    if(k==='lam')mat=_hmLam||(_hmLam=new THREE.MeshLambertMaterial({vertexColors:true}));
    else mat=_hmBas||(_hmBas=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
    const mm=new THREE.Mesh(geo,mat);mm.castShadow=cast;g.add(mm);
    for(const c of L)g.remove(c);
  }
}
function mergeHuman(m){for(const gp of[m.upper,m.legL,m.legR,m.kL,m.kR,m.armL,m.armR])if(gp)mergeParts(gp);}
function poseHuman(e,spd,dt){
  const m=e.m,st=e.slide>0?1.7:(e.beamDuck?1:e.stance|0);   /* sotto le travi crollate i nemici si abbassano */e.stV=lerp(e.stV,st,Math.min(1,dt*9));
  const cr=clamp(e.stV,0,1),pr=clamp(e.stV-1,0,1),sk=clamp(spd/4,0,1);
  if(m.aL==null){m.aL=m.armL.rotation.x;m.aR=m.armR.rotation.x;m.legL.rotation.order='YXZ';m.legR.rotation.order='YXZ';
    const hy=m.legL.position.y,up=new THREE.Group();up.position.set(0,hy,0);
    for(const c of m.inner.children.slice())if(c!==m.legL&&c!==m.legR){m.inner.remove(c);c.position.y-=hy;up.add(c);}
    m.inner.add(up);m.upper=up;
    if(!e.kind){const nk=new THREE.Group();nk.position.set(0,.64,0);for(const c of up.children.slice())if(c.position.y>.64){up.remove(c);c.position.y-=.64;nk.add(c);}up.add(nk);m.neck=nk;}
    for(const k of['legL','legR']){const L=m[k],kn=new THREE.Group();kn.position.set(0,-.46,0);
      for(const c of L.children.slice())if(c.position.y<=-.455){L.remove(c);c.position.y+=.46;kn.add(c);}
      L.add(kn);m[k==='legL'?'kL':'kR']=kn;kn.children.forEach(c=>{if(c.userData&&c.userData.foot)m[k==='legL'?'fL':'fR']=c;});}
    if(e.kind==='enemy'||e.kind==='ally'||e.kind==='boss')mergeHuman(m);   // il modello del giocatore (con IK e armi) resta com'è
  }
  if(e.roll!=null&&e.roll>0){
    /* capriola: corpo raccolto che ruota attorno al proprio centro, così non affonda nel terreno */
    m.ck=0;m.upper.rotation.y=0;m.inner.rotation.z=0;m.inner.position.x=0;
    const c=.59;m.inner.scale.y=.62;m.inner.rotation.x=e.roll;m.inner.position.y=c*(1-cos(e.roll));m.inner.position.z=-c*sin(e.roll);
  }else{
    const lean=clamp(spd/7.5,0,1)*.13*(1-pr);
    const cc=cr*(1-pr);
    m.inner.scale.y=1;m.inner.rotation.x=pr*1.45+lean;
    m.inner.position.y=pr*.22-.223*cc+(Math.abs(sin(e.walk))*.03*sk*(1-cc)+Math.abs(sin(e.walk))*.012*sk*cc)*(1-pr);m.inner.position.z=-.25*cc;
    m.upper.rotation.x=.3*cc;
    /* strisciata militare (low crawl): il busto ondeggia a ogni spinta delle gambe */
    const w0=sin(e.walk),ck=clamp(spd/1.2,0,1)*pr;m.ck=ck;m.cw=w0;
    m.upper.rotation.y=w0*.12*ck;m.inner.rotation.z=w0*.07*ck;m.inner.position.x=w0*.02*ck;
  }
  if(e.kind){const sk0=clamp(spd/4,0,1);
    m.upper.rotation.z=(e.fl>0?(e.fls||1)*e.fl*.15:0)+Math.sin(G.time*.8+(e.ph||(e.ph=Math.random()*6.28)))*.02*(1-sk0);   // cambio di peso a riposo + sussulto al colpo
    if(e.fl>0){m.upper.rotation.x-=e.fl*.3;m.inner.position.z-=e.fl*.05;e.flA=e.fl;e.fl=Math.max(0,e.fl-dt*4.5);}else e.flA=0;}
  e.walk+=spd*dt*2.3*(1+1.3*pr);
  const amp=(.45+Math.min(spd,8)*.07)*sk,sw=sin(e.walk)*amp*(e.legDir||1);
  const cc2=cr*(1-pr);
  /* accovacciato (stile Fortnite): squat con ginocchia piegate davvero (coscia in avanti, stinco quasi verticale), busto leggermente inclinato */
  const cs=sw*(1-.45*cc2),A=1.1*cc2,B=1.2*cc2;
  m.legL.rotation.x=-A+cs;m.legR.rotation.x=-A-cs;
  m.kL.rotation.x=B+.9*Math.max(0,-sw)*(1-.5*cc2)+.35*Math.max(0,cs)*cc2;m.kR.rotation.x=B+.9*Math.max(0,sw)*(1-.5*cc2)+.35*Math.max(0,-cs)*cc2;
  if(pr>0){
    /* gambe: a ogni ciclo una gamba si apre di lato col ginocchio piegato e il tallone alto, poi spinge e si distende */
    const w=sin(e.walk),ck=m.ck||0,pL=Math.max(0,w),pR=Math.max(0,-w);
    for(const [L,K,ph] of[[m.legL,m.kL,pL],[m.legR,m.kR,pR]]){
      const s=(L.position.x<0?-1:1);
      L.rotation.z=lerp(L.rotation.z,s*(.1+.18*ph*ck)*pr,.9);
      L.rotation.x=lerp(L.rotation.x,-.04*ph*ck,pr);
      K.rotation.x=lerp(K.rotation.x,.1+.42*ph*ck,pr);
    }
  }else{m.legL.rotation.z=m.legR.rotation.z=0;}
  /* scavalco stile The Last of Us 2: una mano si appoggia sul riparo, il corpo ruota e si piega in avanti, le gambe passano di lato e si atterra in accovacciata */
  m.bp=0;m.vkTw=0;
  if(e.vk!=null){
    const k=e.vk,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
    const bp=sm(.08,.34,k)*(1-sm(.7,.92,k));m.bp=bp;
    m.legL.rotation.x=-1.4*bp;m.kL.rotation.x=.5*bp;m.legR.rotation.x=-.8*bp;m.kR.rotation.x=1.7*bp;
    m.legL.rotation.z=-.22*bp;m.legR.rotation.z=.3*bp;
    m.inner.rotation.x+=.62*bp;m.inner.rotation.z=.42*bp;m.vkTw=.6*bp;
  }
  if(m.neck){m.neck.rotation.x=lerp(m.neck.rotation.x,-(1.25*pr+.22*cc2+.7*(m.bp||0)),Math.min(1,dt*10));}
  if(m.fL){m.fL.rotation.x=-(m.legL.rotation.x+m.kL.rotation.x)*.75;m.fR.rotation.x=-(m.legR.rotation.x+m.kR.rotation.x)*.75;}
  const ly=(e.legYaw||0)*(1-.9*cc2);m.legL.rotation.y=ly+.05*cc2;m.legR.rotation.y=ly-.05*cc2;
  const br=sin(G.time*1.8)*.012;
  const cA=cr*(1-pr)*.2;if(!m.ik){m.armL.rotation.x=m.aL+br+(e.armOff||0)-cA-(e.flA||0)*.5;m.armR.rotation.x=m.aR-br+(e.armOff||0)-cA-(e.flA||0)*.5;}
  m.g.position.set(e.x,e.y||0,e.z);m.g.rotation.y=(e.vy!=null?e.vy:e.yaw)+(m.vkTw||0);
  if(e.blob){e.blob.position.set(e.x,.12,e.z);e.blob.visible=m.g.visible;}
}
function exTex(col,sym){sym=sym||'!';
  const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');
  g.fillStyle=col;g.strokeStyle='#111';g.lineWidth=7;g.beginPath();g.moveTo(64,10);g.lineTo(120,112);g.lineTo(8,112);g.closePath();g.fill();g.stroke();
  g.fillStyle='#111';g.font='bold 74px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(sym,64,80);
  return mkTex(cv,false,0);
}
const matExY=new THREE.SpriteMaterial({toneMapped:false,map:exTex('#f5c518'),depthTest:false,transparent:true});
const matExQ=new THREE.SpriteMaterial({toneMapped:false,map:exTex('#f5c518','?'),depthTest:false,transparent:true});
const matExR=new THREE.SpriteMaterial({toneMapped:false,map:exTex('#e0392b'),depthTest:false,transparent:true});
const matBarBg=new THREE.SpriteMaterial({toneMapped:false,color:0x000000,transparent:true,opacity:.6});
const matBarFg=new THREE.SpriteMaterial({toneMapped:false,color:0xd9402b});
function nameTex(txt,col){const cv=document.createElement('canvas');cv.width=256;cv.height=64;const g=cv.getContext('2d');g.font='bold 34px Arial,sans-serif';g.textAlign='center';g.fillStyle='#000';g.fillText(txt,129,46);g.fillStyle=col;g.fillText(txt,127,44);return mkTex(cv,false,0);}


/* ===== interfaccia di alleati e nemici (atto 2) ===== */
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function plateTex(name,sub,col,kind){
  const cv=document.createElement('canvas');cv.width=384;cv.height=112;const g=cv.getContext('2d');
  g.fillStyle='rgba(8,12,14,.82)';rr(g,6,6,372,78,14);g.fill();g.strokeStyle=col;g.lineWidth=3;rr(g,6,6,372,78,14);g.stroke();
  g.fillStyle=col;rr(g,6,6,74,78,14);g.fill();
  g.strokeStyle='#0a0d0e';g.fillStyle='#0a0d0e';g.lineWidth=5;g.lineJoin='round';
  if(kind==='tech'){g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(43+Math.cos(a)*22,45+Math.sin(a)*22);}g.closePath();g.stroke();g.beginPath();g.arc(43,45,7,0,6.3);g.fill();}
  else if(kind==='enemy'){g.beginPath();g.moveTo(43,22);g.lineTo(64,34);g.lineTo(58,60);g.lineTo(43,70);g.lineTo(28,60);g.lineTo(22,34);g.closePath();g.stroke();g.fillRect(40,34,6,24);}
  else{g.beginPath();g.moveTo(43,22);g.lineTo(65,32);g.lineTo(60,60);g.lineTo(43,70);g.lineTo(26,60);g.lineTo(21,32);g.closePath();g.stroke();g.beginPath();g.moveTo(43,32);g.lineTo(43,60);g.moveTo(31,44);g.lineTo(55,44);g.stroke();}
  g.textAlign='left';g.fillStyle='#fff';g.font='bold 34px Arial,sans-serif';g.fillText(name,94,44);
  g.fillStyle=col;g.font='bold 19px Arial,sans-serif';g.fillText(sub,95,72);
  g.fillStyle='rgba(8,12,14,.82)';g.beginPath();g.moveTo(172,84);g.lineTo(212,84);g.lineTo(192,104);g.closePath();g.fill();
  const t=mkTex(cv,false,0);return t;
}
function barBgTex(){const cv=document.createElement('canvas');cv.width=128;cv.height=16;const g=cv.getContext('2d');g.fillStyle='rgba(0,0,0,.82)';rr(g,0,0,128,16,6);g.fill();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;rr(g,1,1,126,14,6);g.stroke();return mkTex(cv,false,0);}
const barBgT=barBgTex();
function downTex(name,s){const cv=document.createElement('canvas');cv.width=320;cv.height=84;const g=cv.getContext('2d');g.fillStyle='rgba(60,10,10,.85)';rr(g,4,4,312,64,12);g.fill();g.strokeStyle='#e0392b';g.lineWidth=3;rr(g,4,4,312,64,12);g.stroke();g.fillStyle='#ff7a6a';g.font='bold 28px Arial,sans-serif';g.textAlign='center';g.fillText(name+' · A TERRA '+s+'s',160,46);const t=mkTex(cv,false,0);return t;}
const plateCache={};
function plateFor(txt,sub,col,kind){const k=txt+sub+col+kind;return plateCache[k]||(plateCache[k]=plateTex(txt,sub,col,kind));}
function spawnEnemy(x,z,type){
  if(G.cell&&Math.abs(x-G.cell.x)<9&&Math.abs(z-G.cell.z)<9){const s=freeSpot(24,2.5);x=s.x;z=s.z;}
  const elite=type==='elite';
  const m=makeHuman(elite?{kind:'elite',pants:0x2b2a2b,cloth:0x37302e,vest:0x6b4a2e,arm:0x7a7e82,skin:0xc29a82,helmet:0x1b1c1e,visor:0x33d4e4,scale:1.04}
                         :{kind:'grunt',pants:0x2f3a31,cloth:0x3b463d,vest:0x1f2623,skin:0xc29a82,helmet:0x242b30,visor:0x59b8ff});
  world.add(m.g);const dm=1+(G.act-1)*.18;
  const e={kind:'enemy',type,x,z,yaw:rnd(0,6.28),hp:Math.round((elite?115:58)*DIFFS[G.diff].hp),hpMax:Math.round((elite?115:58)*DIFFS[G.diff].hp),dmg:(elite?7:5)*dm,rate:elite?.14:.18,burstN:elite?5:3,range:elite?40:34,pref:elite?15:17,
    state:'idle',stance:0,stV:0,m,seen:0,perT:Math.random()*.2,tgt:null,lk:{x,z},home:{x,z},wp:null,wait:rnd(0,3),invest:null,lookT:0,lostT:0,searchT:0,
    cd:0,aimT:0,burstLeft:0,pause:rnd(.3,1),strT:0,strDir:1,blind:0,redT:0,hitT:0,deadT:0,walk:Math.random()*6,stuckT:0,detourT:0,detour:0,pX:x,pZ:z,barT:0,scale:elite?1.04:1};
  e.fancy=G.act>=2;e.blob=makeBlob(1.25*e.scale);world.add(e.blob);
  e.ex=new THREE.Sprite(matExY);e.ex.scale.set(.9,.9,1);e.ex.visible=false;world.add(e.ex);
  if(e.fancy){
    e.bg=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,map:barBgT,transparent:true,depthTest:false}));e.bg.scale.set(1.2,.16,1);e.bg.visible=false;world.add(e.bg);
    e.fg=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,color:0x5ccf6a,depthTest:false}));e.fg.scale.set(1,.08,1);e.fg.visible=false;world.add(e.fg);
    e.lb=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,map:plateFor(elite?'ELITE':'SOLDATO','FORZE DEL RESET',elite?'#ff7a3a':'#e0452b','enemy'),transparent:true,depthTest:false}));e.lb.scale.set(1.8,.53,1);e.bg.renderOrder=10;e.fg.renderOrder=11;e.lb.renderOrder=12;e.lb.visible=false;world.add(e.lb);
  }else{
  e.bg=new THREE.Sprite(matBarBg);e.bg.scale.set(1.1,.12,1);e.bg.visible=false;world.add(e.bg);
  e.fg=new THREE.Sprite(matBarFg);e.fg.scale.set(1,.08,1);e.fg.visible=false;world.add(e.fg);}
  enemies.push(e);return e;
}
function spawnAlly(name,cloth,accent,role){
  const m=makeHuman({kind:role==='tech'?'byte':'rook',pants:0x2a2f33,cloth:cloth,vest:0x23282b,arm:cloth,skin:role==='tech'?0xb98a6c:0x8f634a,helmet:role==='combat'?0x3a2a1c:null,hair:0x1c1a18,visor:accent});
  const a={kind:'ally',name,role,x:P.x+(role==='tech'?-2:2),z:P.z-2,yaw:0,hp:120,hpMax:120,stance:0,stV:0,m,walk:0,cd:0,burstLeft:0,pause:.5,tgt:null,perT:0,down:false,respT:0,cover:null,coverT:0,spd:0,acc:accent,idx:role==='tech'?0:1,hitT:0};
  world.add(m.g);a.blob=makeBlob(1.25);world.add(a.blob);
  const hc='#'+accent.toString(16).padStart(6,'0');
  a.tag=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,map:plateFor(name.toUpperCase(),role==='tech'?'TECNICO · ALLEATO':'COMBATTENTE · ALLEATO',hc,role),depthTest:false,transparent:true}));a.tag.scale.set(1.9,.55,1);world.add(a.tag);
  a.abg=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,map:barBgT,transparent:true,depthTest:false}));a.abg.scale.set(1.3,.17,1);world.add(a.abg);
  a.afg=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,color:accent,depthTest:false}));a.afg.scale.set(1.2,.1,1);world.add(a.afg);
  a.dn=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,map:downTex(name,14),transparent:true,depthTest:false}));a.abg.renderOrder=10;a.afg.renderOrder=11;a.tag.renderOrder=12;a.dn.renderOrder=12;a.dn.scale.set(1.9,.5,1);a.dn.visible=false;world.add(a.dn);a.dnS=-1;
  allies.push(a);return a;
}
function bossSit(b,k){b.m.inner.position.y=-.42*k;b.m.legL.rotation.x=-1.2*k;b.m.legR.rotation.x=-1.2*k;}
function spawnBoss(){
  const m=makeHuman({kind:'malakor',pants:0x15161a,cloth:0x1a1b20,vest:0x2a2c34,arm:0x15161a,skin:0xc6a38c,helmet:null,hair:0x8a8d90,cape:0x6e1d2a,scale:1.32,gun:0x6a4a20});
  world.add(m.g);
  const shield=new THREE.Mesh(geoSph,new THREE.MeshBasicMaterial({toneMapped:false,color:0x33d4e4,transparent:true,opacity:.2,depthWrite:false}));shield.scale.set(1.9,2.3,1.9);world.add(shield);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1,40),new THREE.MeshBasicMaterial({toneMapped:false,color:0xd9402b,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.08;ring.visible=false;world.add(ring);
  boss={kind:'boss',x:0,z:60,yaw:Math.PI,hp:1500,hpMax:1500,state:'dormant',stance:0,stV:0,m,walk:0,scale:1.32,shield:true,shieldMesh:shield,ring,atkT:4,atk:null,atkTime:0,boltsLeft:0,boltT:0,sumT:22,wakeT:0,phase:1,deadT:0,hitT:0};
}
/* ============ rumore e allarme ============ */
function noise(x,z,r){
  for(const e of enemies){if(e.state==='dead'||e.state==='alert')continue;
    const d=hyp(e.x-x,e.z-z);
    if(d<=r){e.invest={x:x+rnd(-1.5,1.5),z:z+rnd(-1.5,1.5)};if(e.state!=='sus'){e.state='sus';e.lookT=0;sfx('alert',.35);}e.susT=0;}}
}
function goAlert(e,t){
  if(e.state==='dead')return;const was=e.state==='alert';
  e.state='alert';e.redT=1;e.lk={x:t.x,z:t.z};e.aimT=Math.max(e.aimT,.35);e.lostT=0;
  if(!was){sfx('alert',.5);
    for(const o of enemies){if(o===e||o.state==='dead'||o.state==='alert')continue;if(hyp(o.x-e.x,o.z-e.z)<24){o.state='alert';o.redT=.7;o.lk={x:t.x,z:t.z};o.aimT=.6;o.lostT=0;}}}
}
function canSee(e,t,fov){
  const dx=t.x-e.x,dz=t.z-e.z,d=hyp(dx,dz);
  const stm=[1,.72,.42][t.stance|0];
  const range=e.range*stm*(e.state==='alert'?1.35:1);
  if(d>range)return false;
  if(d>3.5&&Math.abs(angDiff(Math.atan2(dx,dz),e.yaw))>fov)return false;
  for(const s of smokes)if(segCircle(e.x,e.z,t.x,t.z,s.x,s.z)<s.r)return false;
  let ty=[1.45,.92,.35][t.stance|0];if(t===P&&P.stance===1&&(P.exposed>0||(P.aim&&P.cover)))ty=1.25;
  return segCols(e.x,1.6,e.z,t.x,ty,t.z)>.995;
}
function fireTracer(x1,y1,z1,x2,y2,z2,color,spd){
  let t=null;for(const q of tracers)if(!q.live){t=q;break;}if(!t)return;
  const dx=x2-x1,dy=y2-y1,dz=z2-z1,d=Math.hypot(dx,dy,dz)||.01;
  t.o=[x1,y1,z1];t.u=[dx/d,dy/d,dz/d];t.dist=d;t.spd=spd||300;t.age=0;t.live=true;t.life=Math.min(.35,d/t.spd+.05);
  const a=t.pos;a[0]=x1;a[1]=y1;a[2]=z1;a[3]=x1+t.u[0]*.4;a[4]=y1+t.u[1]*.4;a[5]=z1+t.u[2]*.4;t.attr.needsUpdate=true;t.mesh.material.color.setHex(color);t.mesh.visible=true;
}
function spark(x,y,z,col,n,spd){for(let i=0;i<(n||5);i++)spawnPart(x,y,z,rnd(-1,1)*(spd||3),rnd(.5,3),rnd(-1,1)*(spd||3),rnd(.15,.4),.07,col);}
function attDist(d){return clamp(1-d/90,0,1);}

function updateEnemy(e,dt){
  if(e.om&&omEnemy(e,dt))return;
  if(e.state==='dead'){
    e.deadT+=dt;const m=e.m,dv=e.dv||{fx:0,fz:-1,ha:e.yaw+Math.PI,fl:0};
    const t=e.deadT;if(e.dsp===undefined)e.dsp=(Math.random()-.5)*1.7;
    /* colpo: sussulto all'indietro, ginocchia che cedono, braccia che si alzano, mezza rotazione e caduta con rimbalzo e nuvoletta di polvere */
    const k=Math.min(1,t/.66),ease=k*k*(3-2*k),bnc=t>.66?Math.exp(-(t-.66)*8)*Math.sin((t-.66)*26)*.07:0,A=1.5*ease+bnc;
    m.inner.rotation.x=dv.fz*A;m.inner.rotation.z=-dv.fx*A;
    m.inner.position.y=Math.min(.18,t*.6)+Math.sin(Math.min(1,t/.55)*Math.PI)*.5*dv.fl-Math.sin(Math.min(1,t/.3)*Math.PI)*.1*(1-dv.fl);
    const sl=(1-Math.exp(-t*4.2))*(.6+dv.fl*1.6)+Math.sin(Math.min(1,t/.16)*Math.PI)*.12;
    m.g.position.set(e.x+sin(dv.ha)*sl,-Math.max(0,t-6.4)*.35,e.z+cos(dv.ha)*sl);m.g.rotation.y=e.yaw+e.dsp*ease;
    if(!e.dd&&t>.62){e.dd=1;try{fxSmoke(m.g.position.x,.18,m.g.position.z,.9,false,.8);fxSmoke(m.g.position.x+rnd(-.4,.4),.12,m.g.position.z+rnd(-.4,.4),.6,false,.6);}catch(_){}}
    if(m.kL){const q=Math.min(1,dt*9);m.legL.rotation.x=lerp(m.legL.rotation.x,-.35,q);m.legR.rotation.x=lerp(m.legR.rotation.x,.2,q);m.kL.rotation.x=lerp(m.kL.rotation.x,.55,q);m.kR.rotation.x=lerp(m.kR.rotation.x,.3,q);
      if(!m.ik){m.armL.rotation.x=.3-1.6*Math.exp(-t*3.2);m.armR.rotation.x=-.2-1.4*Math.exp(-t*3);}}
    if(e.blob){e.blob.position.set(m.g.position.x,.12,m.g.position.z);e.blob.scale.setScalar(1.25*e.scale*(1+Math.min(1,e.deadT*2)*.5));}
    if(e.deadT>8){disposeChar(e);enemies.splice(enemies.indexOf(e),1);}
    return;
  }
  e.cd-=dt;e.blind=Math.max(0,e.blind-dt);e.redT=Math.max(0,e.redT-dt);e.hitT-=dt;e.barT-=dt;e.perT-=dt;
  if(e.perT<=0){
    e.perT=.12+Math.random()*.06;e.tgt=null;
    if(e.blind<=0){const fov=e.state==='alert'?Math.PI*.85:Math.PI*.42;let best=1e9;
      const l=[P];for(const a of allies)if(!a.down&&!a.caged)l.push(a);
      for(const t of l){if(t===P&&P.dead)continue;if(canSee(e,t,fov)){const d=hyp(t.x-e.x,t.z-e.z);if(d<best){best=d;e.tgt=t;}}}}
  }
  let sp=0,heading=e.yaw,face=null;
  if(e.state!=='alert'&&e.stance)e.stance=0;
  if(e.blind>0){sp=0;e.yaw+=dt*1.5;}
  else if(e.state==='idle'||e.state==='sus'){
    if(e.tgt){e.seen+=dt*(e.tgt===P?1:1.4)*(e.state==='sus'?1.6:1);if(e.seen>.55)goAlert(e,e.tgt);}else e.seen=Math.max(0,e.seen-dt*.7);
    if(e.state==='idle'){
      if(e.wp){const dx=e.wp.x-e.x,dz=e.wp.z-e.z,d=hyp(dx,dz);if(d<1.2||e.stuckT>1.2){e.wp=null;e.wait=rnd(2,5);e.stuckT=0;}else{heading=Math.atan2(dx,dz);sp=1.7;}}
      else{e.wait-=dt;if(e.wait<=0){const a=rnd(0,6.28),r=rnd(4,13);const wx=e.home.x+sin(a)*r,wz=e.home.z+cos(a)*r;if(!blockedBy(wx,wz,1,null,0))e.wp={x:wx,z:wz};else e.wait=.5;}}
    }else{
      e.susT=(e.susT||0)+dt;
      if(e.invest){const dx=e.invest.x-e.x,dz=e.invest.z-e.z,d=hyp(dx,dz);
        if(d>1.4&&e.stuckT<1.5){heading=Math.atan2(dx,dz);sp=2.9;}
        else{e.lookT+=dt;e.yaw+=sin(e.lookT*2.2)*dt*2.2;if(e.lookT>3.2||e.susT>14){e.state='idle';e.home={x:e.x,z:e.z};e.invest=null;e.stuckT=0;}}}
      else e.state='idle';
    }
  }
  else if(e.state==='alert'){
    if(e.tgt){
      const t=e.tgt;e.lk.x=t.x;e.lk.z=t.z;e.lostT=0;
      const dx=t.x-e.x,dz=t.z-e.z,d=hyp(dx,dz),h=Math.atan2(dx,dz);face=h;
      e.strT-=dt;if(e.strT<=0){e.strDir=Math.random()<.5?-1:1;e.strT=rnd(1.2,3);}
      let fw=0;if(d>e.pref+5)fw=4;else if(d<e.pref-6)fw=-2.4;
      const sd=e.strDir*2;
      e.aimT-=dt;
      // movimento composto
      const ox=sin(h)*fw+cos(h)*sd,oz=cos(h)*fw-sin(h)*sd;
      heading=Math.atan2(ox,oz);sp=hyp(ox,oz);
      /* ripari: i soldati feriti, o tra una raffica e l'altra, si accucciano dietro un muro basso (dal lato opposto al bersaglio) e poi sbucano a sparare */
      e.coverT=(e.coverT||0)-dt;
      if(e.coverT<=0){e.coverT=1.2+Math.random()*.6;e.cover=null;
        if(e.burstLeft<=0&&(e.hp<e.hpMax*.55||e.pause>.3)&&d>7){let bd=13;for(const c of cols){if(!c.low||c.h<.9)continue;const cd=hyp(c.cx-e.x,c.cz-e.z);if(cd<bd&&hyp(c.cx-t.x,c.cz-t.z)>5){bd=cd;e.cover=c;}}
          if(e.cover){const c=e.cover,ux=c.cx-t.x,uz=c.cz-t.z,ul=hyp(ux,uz)||1,off=Math.min(c.w,c.d)/2+.9;e.cp={x:c.cx+ux/ul*off,z:c.cz+uz/ul*off};}}}
      if(e.cover&&e.cp&&e.burstLeft<=0){const cx=e.cp.x-e.x,cz=e.cp.z-e.z,cd=hyp(cx,cz);if(cd>.8){heading=Math.atan2(cx,cz);sp=5;e.stance=0;}else{sp=0;e.stance=1;}}
      else e.stance=0;
      if(e.aimT<=0&&d<e.range){
        if(e.burstLeft>0){if(e.cd<=0){enemyShoot(e,t,d);e.burstLeft--;e.cd=e.rate;if(e.burstLeft<=0)e.pause=rnd(.7,1.5);}}
        else{e.pause-=dt;if(e.pause<=0)e.burstLeft=e.burstN;}
      }
    }else{
      e.stance=0;e.cover=null;e.lostT+=dt;const dx=e.lk.x-e.x,dz=e.lk.z-e.z,d=hyp(dx,dz);
      if(d>1.5){heading=Math.atan2(dx,dz);sp=4.3;}
      if(e.lostT>.7&&d<=1.5||e.lostT>4){e.state='search';e.searchT=6;e.lookT=0;}
    }
  }
  else if(e.state==='search'){
    if(e.tgt){goAlert(e,e.tgt);}
    else{const dx=e.lk.x-e.x,dz=e.lk.z-e.z,d=hyp(dx,dz);
      if(d>1.6&&e.stuckT<1.5){heading=Math.atan2(dx,dz);sp=3.6;}else{e.lookT+=dt;e.yaw+=sin(e.lookT*2)*dt*2.6;}
      e.searchT-=dt;if(e.searchT<=0){e.state='idle';e.home={x:e.x,z:e.z};e.wp=null;e.wait=2;}}
  }
  // movimento con aggiramento ostacoli
  if(sp>0){
    if(e.detourT>0){e.detourT-=dt;heading+=e.detour;}
    const mvx=sin(heading)*sp*dt,mvz=cos(heading)*sp*dt;
    moveEnt(e,mvx,mvz,.45);
    const moved=hyp(e.x-e.pX,e.z-e.pZ);
    if(moved<sp*dt*.3){e.stuckT+=dt;if(e.stuckT>.5&&e.detourT<=0){e.detourT=1.1;e.detour=(Math.random()<.5?-1:1)*(1.1+Math.random()*.5);}}else{e.stuckT=Math.max(0,e.stuckT-dt*2);}
    e.pX=e.x;e.pZ=e.z;
    if(face==null)e.yaw+=clamp(angDiff(heading,e.yaw),-6*dt,6*dt);
  }
  if(face!=null)e.yaw+=clamp(angDiff(face,e.yaw),-7*dt,7*dt);
  poseHuman(e,sp,dt);
  {const ph=Math.floor(e.walk/Math.PI);if(ph!==e.stepPh){e.stepPh=ph;if(sp>1.5&&e.stance===0)sfxAt('step',e.x,e.z,sp>4?.55:.4);}}
  // etichette
  const showEx=(e.redT>0)||e.state==='sus'||(e.state==='idle'&&e.seen>.05);
  e.ex.visible=showEx;if(showEx){e.ex.material=e.redT>0?matExR:(e.fancy?matExQ:matExY);e.ex.position.set(e.x,(e.fancy?3.05:2.55)*e.scale,e.z);}
  const showBar=e.hp<e.hpMax&&e.barT>0;
  e.bg.visible=e.fg.visible=showBar;if(e.lb)e.lb.visible=showBar;
  if(showBar&&e.fancy){const r=Math.max(.02,e.hp/e.hpMax),y=2.3*e.scale;e.bg.position.set(e.x,y,e.z);
    e.fg.scale.set(1.12*r,.1,1);e.fg.position.set(e.x-.56*(1-r),y,e.z);if(e.fg.material.color&&e.fg.material.color.setRGB)e.fg.material.color.setRGB(r>.5?.36+(1-r)*1.1:.9,r>.5?.81:r*1.6,.25).convertSRGBToLinear();
    e.lb.position.set(e.x,y+.38,e.z);}
  else if(showBar){e.bg.position.set(e.x,2.3*e.scale,e.z);e.fg.position.set(e.x,2.3*e.scale,e.z);e.fg.scale.set(Math.max(.02,e.hp/e.hpMax),.08,1);}
}
function enemyShoot(e,t,d){
  const mx=e.x+sin(e.yaw)*.55,mz=e.z+cos(e.yaw)*.55,my=1.35;
  const ty=[1.3,.8,.3][t.stance|0];
  let hitP=clamp(.52-d*.012,.07,.5)*[1,.78,.55][t.stance|0];
  hitP=Math.min(.75,hitP*DIFFS[G.diff].acc);if(t===P&&P.cover&&P.stance>0)hitP*=.65;
  if(t===P){if(P.dodge>0||P.vault)hitP=0;if(P.aim)hitP*=.9;}
  const tc=segCols(mx,my,mz,t.x,ty,t.z);
  sfxAt('enemy',e.x,e.z,.95);muzzleFlash(mx,my,mz,0xffe0a0,0xff8a30);
  if(tc<.97){const px=mx+(t.x-mx)*tc,py=my+(ty-my)*tc,pz=mz+(t.z-mz)*tc;fireTracer(mx,my,mz,px,py,pz,0xffa04a);spark(px,py,pz,0xcccccc,3,2);impactFx(px,py,pz);sfxAt('ric',px,pz,.45);barrelShot(px,pz,py);return;}
  if(Math.random()<hitP){fireTracer(mx,my,mz,t.x,ty,t.z,0xffa04a);if(t===P)damagePlayer(e.dmg,e);else damageAlly(t,e.dmg);}
  else{const ex=t.x+rnd(-1.2,1.2),ey=ty+rnd(-.6,.6),ez=t.z+rnd(-1.2,1.2);fireTracer(mx,my,mz,ex,ey,ez,0xffa04a);
    if(t===P){const dq=segCircle(mx,mz,ex,ez,P.x,P.z);if(dq<2.8){sfx('whiz',clamp(1.25-dq/2.8,.35,1));P.shake=Math.max(P.shake,.1);}}
    impactFx(ex,Math.max(.05,ey),ez);sfxAt('ric',ex,ez,.35);}
}
/* lampo di bocca breve e scintille d'impatto: piccoli, ma danno peso agli scontri a fuoco */
function muzzleFlash(x,y,z,c0,c1){fxSpawn(true,{x,y,z,life:.07,s0:.85,s1:.45,a0:1,a1:0,c0,c1,f:3,rot:FXR(0,6.28)});}
function impactFx(x,y,z){fxSpawn(false,{x,y:Math.max(.08,y),z,vx:FXR(-.3,.3),vy:FXR(.2,.7),vz:FXR(-.3,.3),life:FXR(.5,.9),s0:.18,s1:.7,a0:.35,a1:0,ain:.1,c0:0xb9b4a6,c1:0xd8d4c8,f:2,rot:FXR(0,6.28)});}
function damageEnemy(e,dmg,info){
  if(e.state==='dead')return;info=info||{};
  if(e.armor&&dmg<e.hp)dmg*=has('a_ap')?Math.min(1.15,e.armor+.45):e.armor;   /* élite corazzate: l'anti-corazza annulla l'assorbimento */
  e.hp-=dmg;e.barT=3;e.hitT=.15;e.fl=1;e.fls=Math.random()<.5?-1:1;
  if(e.state==='idle'||e.state==='sus'||e.state==='search'){info.unaware=e.state!=='search';if(e.hp>0)goAlert(e,info.from?info.from:P);}
  if(e.hp<=0)killEnemy(e,info);
}
function killEnemy(e,info){
  e.state='dead';e.deadT=0;e.ex.visible=false;e.bg.visible=false;e.fg.visible=false;if(e.lb)e.lb.visible=false;
  {const f=info.from||P,ha=Math.atan2(e.x-f.x,e.z-f.z),rel=angDiff(ha,e.yaw);   // il corpo cade nella direzione in cui è arrivato il colpo
   e.dv={fx:sin(rel),fz:cos(rel),ha,fl:info.src==='nade'?1:info.head&&info.src==='player'?.15:0};
   e.m.inner.rotation.order='XZY';e.fl=0;}
  if(info.src==='player'&&info.unaware){MS.sneak++;}
  if(info.src==='player'&&info.dist>=45){MS.far++;toast('Colpo a '+Math.round(info.dist)+' m','ok');}
  if(info.src==='player'||info.src==='nade'||info.src==='fire'){
    MS.kills++;G.stats.kills++;killTimes.push(G.actT);
    if(info.head){MS.head++;G.stats.head++;}
    if(info.src==='nade')MS.gKills++;
    if(P.stance>0&&info.src==='player')MS.crKills++;
    checkMissions();
  }
  if(e.key){addItemFn('key',null,e.x,e.z);toast('Il soldato ha lasciato cadere la chiave della cella!','ok');}
  const r=Math.random();
  if(r<.38)addItemFn('ammo',null,e.x,e.z);else if(r<.5)addItemFn('med',null,e.x+.4,e.z);else if(r<.58)addItemFn('gren',pick(['frag','flash','smoke','molo']),e.x,e.z-.4);
}
function damageBoss(dmg,info){
  if(G.act===5){omDamageMK(dmg,info);return;}
  if(!boss||boss.state==='dead'||boss.state==='dormant')return;
  if(boss.shield){sfx('shield',.6);spark(boss.x,1.8,boss.z,0x33d4e4,6,4);return;}
  boss.hp-=dmg;boss.hitT=.12;
  if(boss.hp<boss.hpMax*.5&&boss.phase===1){boss.phase=2;toast('Malakor: «Basta giocare. Resettate tutto!»','boss');boss.sumT=2;}
  if(boss.hp<=0){boss.hp=0;boss.state='dead';boss.deadT=0;boss.ring.visible=false;setMusic('amb');
    for(let i=0;i<30;i++)spawnPart(boss.x,1.8,boss.z,rnd(-6,6),rnd(1,9),rnd(-6,6),rnd(.6,1.4),.18,pick([0xff7a3a,0xffd27a,0xd9402b]));
    explosionFx(boss.x,1.5,boss.z,7,0xff7a3a);sfx('boom',1);}
}

/* ============ alleati ============ */
function damageAlly(a,dmg){if(a.down||a.caged)return;a.hp-=dmg;a.hitT=.2;a.fl=1;a.fls=Math.random()<.5?-1:1;if(a.hp<=0){a.down=true;a.respT=14;a.m.g.visible=false;if(a.blob)a.blob.visible=false;a.tag.visible=false;a.abg.visible=a.afg.visible=false;a.dn.visible=true;a.dnS=-1;toast(a.name+' è a terra. Tornerà tra poco.','warn');}}
function updateAlly(a,dt){
  if(a.caged){poseHuman(a,0,dt);a.tag.position.set(a.x,2.75,a.z);a.abg.position.set(a.x,2.38,a.z);a.afg.position.set(a.x,2.38,a.z);a.afg.scale.set(1.2,.1,1);return;}
  if(a.down){a.respT-=dt;{const s=Math.ceil(Math.max(0,a.respT));if(s!==a.dnS){a.dnS=s;const o=a.dn.material.map;a.dn.material.map=downTex(a.name,s);a.dn.material.needsUpdate=true;if(o&&o.dispose)o.dispose();}a.dn.position.set(a.x,1.3,a.z);}if(a.respT<=0){a.down=false;a.hp=a.hpMax;a.x=P.x+rnd(-3,3);a.z=P.z+rnd(-3,3);if(blockedBy(a.x,a.z,.5,null,0)){a.x=P.x;a.z=P.z-1.5;}a.m.g.visible=true;a.tag.visible=true;a.abg.visible=a.afg.visible=true;a.dn.visible=false;toast(a.name+' è di nuovo in piedi.','ok');}return;}
  a.cd-=dt;a.perT-=dt;a.hitT-=dt;
  if(a.perT<=0){a.perT=.2;a.tgt=null;let best=1e9;
    for(const e of liveTargets()){if(e.kind==='boss'&&boss.state==='dormant')continue;const dx=e.x-a.x,dz=e.z-a.z,d=hyp(dx,dz);if(d>38||d>=best)continue;
      let blocked=false;for(const s of smokes)if(segCircle(a.x,a.z,e.x,e.z,s.x,s.z)<s.r)blocked=true;if(blocked)continue;
      if(segCols(a.x,1.5,a.z,e.x,1.4*(e.scale||1),e.z)>.995){best=d;a.tgt=e;}}}
  const dP=hyp(P.x-a.x,P.z-a.z);let sp=0,heading=a.yaw,face=null;
  a.coverT-=dt;
  if(a.tgt){
    const t=a.tgt,dx=t.x-a.x,dz=t.z-a.z,d=hyp(dx,dz);face=Math.atan2(dx,dz);
    // ripari: cerca un muro basso vicino
    if(a.coverT<=0){a.coverT=1.5;a.cover=null;let bd=14;for(const c of cols){if(!c.low||c.h<1)continue;const cd=hyp(c.cx-a.x,c.cz-a.z);if(cd<bd&&hyp(c.cx-P.x,c.cz-P.z)<22){bd=cd;a.cover=c;}}
      if(a.cover){const c=a.cover,ux=c.cx-t.x,uz=c.cz-t.z,ul=hyp(ux,uz)||1,off=Math.max(c.w,c.d)/2*0+Math.min(c.w,c.d)/2+.9;a.cp={x:c.cx+ux/ul*off,z:c.cz+uz/ul*off};}}
    if(a.cover&&a.cp){const cx=a.cp.x-a.x,cz=a.cp.z-a.z,cd=hyp(cx,cz);if(cd>.8){heading=Math.atan2(cx,cz);sp=5.5;a.stance=0;}else{a.stance=1;}}
    else{a.stance=0;if(dP>16){heading=Math.atan2(P.x-a.x,P.z-a.z);sp=5.5;}else if(d>24){heading=face;sp=3.5;}}
    if(d<34){
      if(a.burstLeft>0){if(a.cd<=0){
        a.cd=.14;a.burstLeft--;const mx=a.x+sin(a.yaw)*.5,mz=a.z+cos(a.yaw)*.5;
        const hit=Math.random()<clamp(.62-d*.01,.15,.6);const ex=hit?t.x:t.x+rnd(-1.5,1.5),ey=1.3*(t.scale||1),ez=hit?t.z:t.z+rnd(-1.5,1.5);
        fireTracer(mx,1.35,mz,ex,ey,ez,0x5fe6f2);sfxAt('ally',a.x,a.z,.75);muzzleFlash(mx,1.35,mz,0xc8fbff,0x33d4e4);noise(a.x,a.z,34);
        if(hit){const dm=9*(1+(G.act-1)*.1);if(t.kind==='boss')damageBoss(dm,{src:'ally'});else damageEnemy(t,dm,{src:'ally',from:a});}
        if(a.burstLeft<=0)a.pause=rnd(.5,1.1);}}
      else{a.pause-=dt;if(a.pause<=0)a.burstLeft=4;}
    }
  }else{
    a.stance=0;
    if(a.hp<a.hpMax)a.hp=Math.min(a.hpMax,a.hp+3*dt);
    const ox=P.x+(a.idx?3.2:-3.2)*cos(P.yaw)+sin(P.yaw)*-3,oz=P.z-(a.idx?3.2:-3.2)*sin(P.yaw)+cos(P.yaw)*-3;
    const dx=ox-a.x,dz=oz-a.z,d=hyp(dx,dz);
    if(d>1.6){heading=Math.atan2(dx,dz);sp=d>8?7:3.5;}
    if(dP>45){a.x=P.x+rnd(-2,2);a.z=P.z+rnd(-2,2);}
  }
  if(sp>0){const mx=sin(heading)*sp*dt,mz=cos(heading)*sp*dt;moveEnt(a,mx,mz,.45);if(face==null)a.yaw+=clamp(angDiff(heading,a.yaw),-7*dt,7*dt);}
  if(face!=null)a.yaw+=clamp(angDiff(face,a.yaw),-9*dt,9*dt);
  poseHuman(a,sp,dt);a.tag.position.set(a.x,2.75,a.z);
  const r=clamp(a.hp/a.hpMax,.02,1);a.abg.position.set(a.x,2.38,a.z);a.afg.scale.set(1.2*r,.1,1);a.afg.position.set(a.x-.6*(1-r),2.38,a.z);
  if(a.afg.material.color&&a.afg.material.color.setHex)a.afg.material.color.setHex(r<.3?0xe0392b:a.acc);
}

/* ============ Malakor ============ */
function updateBoss(dt){
  const b=boss;if(!b)return;
  b.hitT-=dt;
  if(b.state==='dead'){b.deadT+=dt;b.m.inner.rotation.x=-Math.min(1.4,b.deadT*1.2);b.m.inner.position.y=Math.min(.2,b.deadT*.2);b.shieldMesh.visible=false;b.m.g.position.set(b.x,0,b.z);
    if(b.deadT>3.2&&G.state==='play'&&!G.escape)startEscape();return;}
  if(b.state==='throne'){b.shieldMesh.visible=false;b.m.g.position.set(b.x,0,b.z);b.m.g.rotation.y=b.yaw;return;}
  b.shieldMesh.visible=b.shield&&b.state!=='dormant'||b.shield;
  b.shieldMesh.position.set(b.x,1.5*b.scale,b.z);
  if(b.state==='dormant'){
    const d=hyp(P.x-b.x,P.z-b.z);
    if(d<46||G.actT>40){b.state='active';b.wakeT=0;toast('Malakor: «Zero... la tua memoria non è mai stata tua.»','boss');setMusic('epic');showBossBar(true);sfx('reset',.5);}
    b.m.g.position.set(b.x,0,b.z);b.m.g.rotation.y=b.yaw;return;
  }
  const dx=P.x-b.x,dz=P.z-b.z,d=hyp(dx,dz),h=Math.atan2(dx,dz);
  let sp=0;
  if(b.atk==='pulse'){
    b.atkTime-=dt;b.yaw+=clamp(angDiff(h,b.yaw),-3*dt,3*dt);
    const ph2=b.phase===2,PR=ph2?12:10,PT=b.pulseT||1.7;b.ring.visible=true;b.ring.position.set(b.x,.08,b.z);const k=1-clamp(b.atkTime/PT,0,1);b.ring.scale.set(PR*k+.5,PR*k+.5,1);
    b.ring.material.opacity=.25+.45*k;
    if(b.atkTime<=0){
      b.ring.visible=false;b.atk=null;b.atkT=rnd(2.4,3.6)*(b.phase===2?.7:1);explosionFx(b.x,.3,b.z,10,0xd9402b);sfx('reset',1);
      if(hyp(P.x-b.x,P.z-b.z)<PR+.3)resetHit();
      for(const a of allies)if(!a.down&&hyp(a.x-b.x,a.z-b.z)<PR)damageAlly(a,45);
    }
  }else if(b.atk==='bolts'){
    b.yaw+=clamp(angDiff(h,b.yaw),-4*dt,4*dt);b.boltT-=dt;
    if(b.boltT<=0&&b.boltsLeft>0){b.boltsLeft--;b.boltT=.32;
      const sx=b.x+sin(b.yaw)*1,sz=b.z+cos(b.yaw)*1,sy=2.0,tx=P.x+P.vxs*.25,tz=P.z+P.vzs*.25,ty=[1.3,.8,.3][P.stance];
      const ll=Math.hypot(tx-sx,ty-sy,tz-sz)||1,spd=b.phase===2?29:24;
      const bm=new THREE.Mesh(geoSph,MB(0xff4a3a),0,0,0);bm.scale.set(.22,.22,.22);bm.position.set(sx,sy,sz);world.add(bm);
      bolts.push({m:bm,x:sx,y:sy,z:sz,vx:(tx-sx)/ll*spd+rnd(-1.2,1.2),vy:(ty-sy)/ll*spd,vz:(tz-sz)/ll*spd+rnd(-1.2,1.2),life:3});sfx('enemy',.8);}
    if(b.boltsLeft<=0&&b.boltT<=-.3){b.atk=null;b.atkT=rnd(2,3.2)*(b.phase===2?.7:1);}
  }else if(b.atk==='fan'){   /* ventaglio di dardi: 5 colpi per raffica, varco tra l'uno e l'altro */
    b.yaw+=clamp(angDiff(h,b.yaw),-3.4*dt,3.4*dt);b.fanT-=dt;
    if(b.fanT<=0&&b.fanLeft>0){b.fanLeft--;b.fanT=.55;
      const sx=b.x+sin(b.yaw)*1,sz=b.z+cos(b.yaw)*1,sy=2.0,tx=P.x+P.vxs*.2,tz=P.z+P.vzs*.2,ty=[1.3,.8,.3][P.stance],ll=Math.hypot(tx-sx,ty-sy,tz-sz)||1,spd=b.phase===2?26:21;
      const bx=(tx-sx)/ll*spd,by=(ty-sy)/ll*spd,bz=(tz-sz)/ll*spd;
      for(let i=-2;i<=2;i++){const a=i*.17,ca=Math.cos(a),sa=Math.sin(a),bm=new THREE.Mesh(geoSph,MB(0xc86bff),0,0,0);bm.scale.set(.2,.2,.2);bm.position.set(sx,sy,sz);world.add(bm);
        bolts.push({m:bm,x:sx,y:sy,z:sz,vx:bx*ca-bz*sa,vy:by,vz:bx*sa+bz*ca,life:3});}
      sfx('enemy',.9);}
    if(b.fanLeft<=0&&b.fanT<=-.3){b.atk=null;b.atkT=rnd(1.8,3)*(b.phase===2?.7:1);}
  }else if(b.atk==='blink'){   /* teletrasporto (fase 2): compare alle spalle di Zero e lancia subito un Reset rapido */
    b.blinkT-=dt;b.yaw+=clamp(angDiff(h,b.yaw),-3*dt,3*dt);
    b.ring.visible=true;b.ring.position.set(b.bx,.08,b.bz);b.ring.scale.set(3.2,3.2,1);b.ring.material.opacity=.3+.3*Math.abs(Math.sin(b.blinkT*14));
    if(b.blinkT<=0){explosionFx(b.x,1.5,b.z,5,0xc86bff);b.x=b.bx;b.z=b.bz;explosionFx(b.x,1.5,b.z,5,0xc86bff);sfx('reset',.9);
      b.ring.visible=false;b.atk='pulse';b.atkTime=b.pulseT=1.15;toast('Malakor compare alle tue spalle!','bad');}
  }else{
    // avvicinamento
    if(d>13){sp=3.4;b.yaw+=clamp(angDiff(h,b.yaw),-3*dt,3*dt);moveEnt(b,sin(h)*sp*dt,cos(h)*sp*dt,.7);}
    else{b.yaw+=clamp(angDiff(h,b.yaw),-3*dt,3*dt);if(d<8){sp=-2;moveEnt(b,-sin(h)*2*dt,-cos(h)*2*dt,.7);}}
    b.atkT-=dt;
    if(b.atkT<=0){const r=Math.random(),p2=b.phase===2;b.pulseT=p2?1.35:1.7;
      if(d<10&&r<.6||r<(p2?.2:.35)){b.atk='pulse';b.atkTime=b.pulseT;toast('Malakor prepara un Comando di Reset! Allontanati!','bad');sfx('alert',.8);}
      else if(r<(p2?.4:.7)){b.atk='bolts';b.boltsLeft=p2?9:6;b.boltT=.4;}
      else if(r<(p2?.62:1)||!p2){b.atk='fan';b.fanLeft=p2?4:3;b.fanT=.5;toast('Ventaglio di dardi!','warn');sfx('alert',.6);}
      else{let ok=false;for(let tr=0;tr<8&&!ok;tr++){const a=P.yaw+Math.PI+rnd(-.9,.9),bx=P.x+sin(a)*8.5,bz=P.z+cos(a)*8.5;if(!blockedBy(bx,bz,1.1,null,0)){b.bx=bx;b.bz=bz;ok=true;}}
        if(ok){b.atk='blink';b.blinkT=1.0;toast('Malakor sta per teletrasportarsi!','warn');sfx('alert',.8);}else b.atkT=1;}}
    b.sumT-=dt;
    if(b.sumT<=0){b.sumT=b.phase===2?20:30;let n=0;for(const e of enemies)if(e.state!=='dead')n++;
      if(n<ACTS[3].cap+3){for(let i=0;i<3;i++){const a=rnd(0,6.28);let sx=b.x+sin(a)*6,sz=b.z+cos(a)*6;if(blockedBy(sx,sz,1,null,0)){sx=b.x;sz=b.z+5;}const e=spawnEnemy(sx,sz,Math.random()<.5?'elite':'grunt');goAlert(e,P);}toast('Malakor richiama dei rinforzi!','bad');}}
  }
  poseHuman(b,sp,dt);
}
function resetHit(){
  if(P.dead||P.dodge>0||P.vault)return;
  damagePlayer(32,null);P.resetLock=2.4;P.reload=0;P.w[P.wi].mag=0;showFx('fxGlitch',1.4);toast('RESET! Memoria cancellata: caricatore svuotato.','bad');
}

/* ============ effetti ============ */
for(let i=0;i<48;i++){
  const geo=new THREE.BufferGeometry(),pos=new Float32Array(6),attr=new THREE.BufferAttribute(pos,3);geo.setAttribute('position',attr);
  const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xffe08a}));line.frustumCulled=false;line.visible=false;scene.add(line);
  tracers.push({mesh:line,pos,attr,live:false,life:0});
}
for(let i=0;i<160;i++){const m=new THREE.Mesh(geoBox,MB(0xffffff));m.visible=false;scene.add(m);parts.push({mesh:m,vx:0,vy:0,vz:0,life:0,g:12});}
function spawnPart(x,y,z,vx,vy,vz,life,size,col){
  let p=null;for(const q of parts)if(q.life<=0){p=q;break;}if(!p)return;
  p.mesh.material=MB(col);p.mesh.position.set(x,y,z);p.mesh.scale.set(size,size,size);p.mesh.visible=true;p.vx=vx;p.vy=vy;p.vz=vz;p.life=life;p.size=size;p.mesh.userData.y=y;p.y=y;p.px=x;p.pz=z;
}
function explosionFx(x,y,z,r,col){
  explosionPS(x,y,z,r,col);
  for(let i=0;i<22;i++)spawnPart(x,y,z,rnd(-1,1)*r*1.1,rnd(1,r),rnd(-1,1)*r*1.1,rnd(.4,.9),rnd(.1,.25),pick([0xffd27a,0xff7a3a,0x444444]));
  P.shake=Math.max(P.shake,clamp(r/10-hyp(x-P.x,z-P.z)/60,0,.9));
  {const dp=hyp(x-P.x,z-P.z);if(r>=3.5&&dp<r*1.5)stun(1.6+r*.25,1.2+r*.15);}
}
function updateFx(dt){
  for(const t of tracers)if(t.live){t.life-=dt;t.age+=dt;if(t.life<=0){t.live=false;t.mesh.visible=false;continue;}
    /* il proiettile viaggia dalla canna al bersaglio: scia luminosa di ~8 m che si sposta */
    const hd=Math.min(t.dist,t.age*t.spd+.4),tl=Math.max(0,hd-8),a=t.pos,o=t.o,u=t.u;
    a[0]=o[0]+u[0]*tl;a[1]=o[1]+u[1]*tl;a[2]=o[2]+u[2]*tl;a[3]=o[0]+u[0]*hd;a[4]=o[1]+u[1]*hd;a[5]=o[2]+u[2]*hd;t.attr.needsUpdate=true;
    if(t.age*t.spd>t.dist+8){t.live=false;t.mesh.visible=false;}}
  for(const p of parts)if(p.life>0){p.life-=dt;p.vy-=p.g*dt;p.px+=p.vx*dt;p.pz+=p.vz*dt;p.y+=p.vy*dt;
    if(p.y<.05){p.y=.05;p.vy*=-.3;p.vx*=.6;p.vz*=.6;}p.mesh.position.set(p.px,p.y,p.pz);
    if(p.life<=0)p.mesh.visible=false;}
  for(let i=fxs.length-1;i>=0;i--){const f=fxs[i];f.t+=dt;const k=f.t/f.dur;
    f.mesh.scale.set(f.r*Math.sqrt(k),f.r*Math.sqrt(k),f.r*Math.sqrt(k));f.mesh.material.opacity=Math.max(0,.85*(1-k));
    if(k>=1){scene.remove(f.mesh);fxs.splice(i,1);}}
}
const fxT={fxHurt:0,fxFlash:0,fxGlitch:0},fxMax={fxHurt:.6,fxFlash:1,fxGlitch:1};
function showFx(id,d){fxT[id]=d;fxMax[id]=d;}
function updateFxDom(dt){
  for(const id in fxT){if(fxT[id]>0)fxT[id]-=dt;const k=Math.max(0,fxT[id]/fxMax[id]);
    const el=$(id);const v=id==='fxFlash'?Math.min(1,k*1.6):k*(id==='fxGlitch'?.8:1);if(el._v!==v){el._v=v;el.style.opacity=v;}}
}
function toast(msg,cls,ico){
  const d=document.createElement('div');d.className='toast '+(cls||'');if(ico)d.innerHTML='<i class="ti">'+ico+'</i><span></span>';(ico?d.lastChild:d).textContent=msg;const box=$('toasts');box.appendChild(d);
  while(box.children.length>4)box.removeChild(box.firstChild);
  setTimeout(()=>{if(d.parentNode)d.parentNode.removeChild(d);},cls==='boss'?4600:3200);
}
/* ============ granate, fumo, fuoco ============ */
function addSmoke(x,z){smokes.push({x,z,r:6,t:15,age:0,em:0});}
function addFire(x,z){
  const m=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({toneMapped:false,fog:false,color:0xff6a1a,map:glowTex(),transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.scale.set(10,10,1);m.position.set(x,.06,z);world.add(m);
  fires.push({x,z,r:3.8,t:7,m,tick:0,fp:0,fl:0,fs:0});
}
function nadeMesh(t){
  const g=new THREE.Group(),a=(geo,c,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(geo,M(c));m.scale.set(sx,sy,sz);m.position.set(x,y,z);g.add(m);return m;};
  if(t==='frag'){a(geoSph,0x4d5c36,0,0,0,.075,.1,.075);for(const y of[-.04,0,.04])a(geoCyl,0x2f3a22,0,y,0,.078,.012,.078);a(geoCyl,0x7a7f84,0,.115,0,.03,.04,.03);a(geoBox,0x8a8f94,.045,.1,0,.012,.12,.03).rotation.z=-.25;a(geoSph,0xc9ccd0,-.03,.14,0,.025,.025,.012);}
  else if(t==='flash'){a(geoCyl,0xb8bcc0,0,0,0,.055,.17,.055);a(geoCyl,0x2c2f33,0,.05,0,.057,.03,.057);a(geoCyl,0x2c2f33,0,-.05,0,.057,.03,.057);a(geoCyl,0x6b7075,0,.1,0,.03,.04,.03);a(geoBox,0x8a8f94,.04,.04,0,.01,.12,.025);}
  else if(t==='smoke'){a(geoCyl,0x7e8a76,0,0,0,.065,.2,.065);a(geoCyl,0xd8d8c8,0,.02,0,.067,.04,.067);a(geoCyl,0x3b4036,0,.11,0,.04,.04,.04);a(geoBox,0x8a8f94,.05,.05,0,.01,.14,.028);}
  else{a(geoCyl,0x3f6b4a,0,-.02,0,.055,.14,.055);a(geoCyl,0x3f6b4a,0,.075,0,.022,.08,.022);a(geoBox,0xc8b78a,0,.125,0,.03,.05,.03);const f=a(geoSph,0xff9a30,0,.17,0,.03,.045,.03);f.material=MB(0xff8a20);}
  if(g.traverse)g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;
}
function throwNade(){
  const tp=GTYPES[P.gsel];
  if(!has(tp.sk)){toast('Sblocca '+tp.name+' al banco da lavoro','warn');return;}
  if(P.gren[tp.id]<=0){toast('Nessuna '+tp.name.toLowerCase()+' disponibile','warn');return;}
  if(P.vault||P.dodge>0||P.reload>0&&false)return;
  P.gren[tp.id]--;MS.throws++;
  const cp=camPos,cdx=sin(P.yaw)*cos(P.pitch),cdy=sin(P.pitch)+.2,cdz=cos(P.yaw)*cos(P.pitch),l=hyp(cdx,cdy,cdz);
  const sp=17;
  const m=nadeMesh(tp.id);m.position.set(P.x+sin(P.yaw)*.6,1.5,P.z+cos(P.yaw)*.6);world.add(m);
  nades.push({type:tp.id,x:P.x+sin(P.yaw)*.6,y:1.5,z:P.z+cos(P.yaw)*.6,vx:cdx/l*sp,vy:cdy/l*sp,vz:cdz/l*sp,fuse:tp.id==='frag'?2.3:tp.id==='flash'?1.7:tp.id==='smoke'?1.5:4,m,ground:false,t:0});
  sfx('click');checkMissions();
}
function updateNades(dt){
  for(let i=nades.length-1;i>=0;i--){
    const n=nades[i];n.t+=dt;n.vy-=20*dt;let nx=n.x+n.vx*dt,nz=n.z+n.vz*dt;const ny=n.y+n.vy*dt;
    if(blockedBy(nx,n.z,.13,null,n.y)){n.vx*=-.4;nx=n.x;}
    if(blockedBy(n.x,nz,.13,null,n.y)){n.vz*=-.4;nz=n.z;}
    n.x=clamp(nx,-HALF+1,HALF-1);n.z=clamp(nz,-HALF+1,HALF-1);n.y=ny;
    if(n.y<=.14){n.y=.14;if(n.vy<-1.5){n.vy*=-.35;n.vx*=.65;n.vz*=.65;}else{n.vy=0;n.vx*=.9;n.vz*=.9;}n.ground=true;}
    n.m.position.set(n.x,n.y,n.z);if(!n.ground){n.m.rotation.x+=dt*9;n.m.rotation.z+=dt*5;}n.fuse-=dt;
    if(n.fuse<=0||(n.type==='molo'&&n.ground)){detonate(n);world.remove(n.m);nades.splice(i,1);}
  }
}
function detonate(n){
  if(n.type==='frag'){
    explosionFx(n.x,.8,n.z,8,0xffa040);sfxAt('boom',n.x,n.z,1.15);noise(n.x,n.z,70);const R=8;chainBarrels(n.x,n.z,R);if(G.act===0)bkBlast(n.x,n.z,R,1);if(G.act===5)omBlast(n.x,n.z,R);
    for(const e of liveTargets()){const d=hyp(e.x-n.x,e.z-n.z);if(d>=R)continue;let dm=190*(1-d/R);if(segCols(n.x,n.y+.3,n.z,e.x,1,e.z)<.97)dm*=.3;
      if(e.kind==='boss')damageBoss(dm*.7,{src:'nade'});else damageEnemy(e,dm,{src:'nade',from:P});}
    for(const a of allies){if(a.down)continue;const d=hyp(a.x-n.x,a.z-n.z);if(d<R)damageAlly(a,120*(1-d/R));}
    const dp=hyp(P.x-n.x,P.z-n.z);if(dp<R){let dm=100*(1-dp/R);if(segCols(n.x,n.y+.3,n.z,P.x,1,P.z)<.97)dm*=.3;damagePlayer(dm,null);}
  }else if(n.type==='flash'){
    explosionFx(n.x,1,n.z,5,0xffffff);sfxAt('flash',n.x,n.z,1.1);noise(n.x,n.z,40);
    for(const e of enemies){if(e.state==='dead')continue;const d=hyp(e.x-n.x,e.z-n.z);if(d<22&&segCols(n.x,n.y+.5,n.z,e.x,1.6,e.z)>.97){e.blind=Math.max(e.blind,6-d*.12);e.burstLeft=0;if(e.state==='idle')e.state='sus';e.invest={x:n.x,z:n.z};}}
    const dp=hyp(P.x-n.x,P.z-n.z);
    if(dp<18&&segCols(n.x,n.y+.5,n.z,P.x,1.6,P.z)>.97){const dx=(n.x-P.x)/(dp||1),dz=(n.z-P.z)/(dp||1);if(dx*sin(P.yaw)+dz*cos(P.yaw)>.1||dp<4){P.flash=2.6;showFx('fxFlash',3);stun(3.4,2.4);}}
  }else if(n.type==='smoke'){sfxAt('pop',n.x,n.z,.9);noise(n.x,n.z,22);addSmoke(n.x,n.z);}
  else{sfxAt('pop',n.x,n.z,1.1);noise(n.x,n.z,35);explosionFx(n.x,.5,n.z,3.5,0xff7a1a);addFire(n.x,n.z);}
}
function updateSmokesFires(dt){
  for(let i=smokes.length-1;i>=0;i--){const s=smokes[i];s.t-=dt;s.age+=dt;
    if(s.t>6){s.em+=dt*(s.age<2?26:12);
      while(s.em>=1){s.em-=1;const a=Math.random()*6.283,rr=Math.sqrt(Math.random())*3.4;
        fxSpawn(false,{x:s.x+Math.cos(a)*rr,y:FXR(.5,3.2),z:s.z+Math.sin(a)*rr,vx:FXR(-.35,.35)+WIND.x*.3,vy:FXR(.05,.35),vz:FXR(-.35,.35)+WIND.z*.3,life:FXR(5,8),s0:FXR(3,4.5),s1:FXR(6.5,8.5),a0:.5,a1:0,ain:.12,c0:0xb9bec1,c1:0xe0e3e5,f:2,rot:FXR(0,6.28),vr:FXR(-.12,.12)});}}
    if(s.t<=0)smokes.splice(i,1);}
  for(let i=fires.length-1;i>=0;i--){const f=fires[i];f.t-=dt;f.tick-=dt;f.fp-=dt;f.fl-=dt;f.fs-=dt;f.m.material.opacity=.6*Math.min(1,f.t/1.2)*(.85+.15*Math.sin(G.time*14+i));
    if(f.fl<=0){f.fl=.045;const a=rnd(0,6.28),r=Math.sqrt(Math.random())*f.r*.95;fxFlame(f.x+sin(a)*r,.12,f.z+cos(a)*r,FXR(1.2,2.1));}
    if(f.fs<=0){f.fs=.3;fxSmoke(f.x+rnd(-1.5,1.5),1.4,f.z+rnd(-1.5,1.5),1.4,true,FXR(2.6,3.6));}
    if(f.fp<=0){f.fp=.05;const a=rnd(0,6.28),r=Math.sqrt(Math.random())*f.r;spawnPart(f.x+sin(a)*r,.2,f.z+cos(a)*r,rnd(-.3,.3),rnd(1.5,3.5),rnd(-.3,.3),rnd(.3,.7),rnd(.15,.3),pick([0xff7a1a,0xffc04a,0xff4a1a]));}
    if(f.tick<=0){f.tick=.25;
      for(const e of liveTargets()){if(hyp(e.x-f.x,e.z-f.z)<f.r){if(e.kind==='boss')damageBoss(3,{src:'fire'});else{damageEnemy(e,5,{src:'fire',from:P});if(e.state!=='dead'&&e.state==='idle')goAlert(e,P);}}}
      for(const a of allies)if(!a.down&&hyp(a.x-f.x,a.z-f.z)<f.r)damageAlly(a,4);
      if(hyp(P.x-f.x,P.z-f.z)<f.r)damagePlayer(4,null);}
    if(f.t<=0){world.remove(f.m);fires.splice(i,1);}}
}
function updateBolts(dt){
  for(let i=bolts.length-1;i>=0;i--){const b=bolts[i];b.life-=dt;const ox=b.x,oy=b.y,oz=b.z;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    b.m.position.set(b.x,b.y,b.z);let dead=b.life<=0||b.y<0;
    if(segCols(ox,oy,oz,b.x,b.y,b.z)<1)dead=true;
    if(!dead&&hyp(b.x-P.x,b.z-P.z)<.7&&b.y<[1.9,1.3,.6][P.stance]){damagePlayer(b.dmg||14,null);dead=true;}
    if(!dead)for(const a of allies)if(!a.down&&hyp(b.x-a.x,b.z-a.z)<.7&&b.y<1.8){damageAlly(a,14);dead=true;break;}
    if(dead){spark(b.x,b.y,b.z,0xff4a3a,4,2);world.remove(b.m);bolts.splice(i,1);}}
}

/* ============ missioni ============ */
function missionVal(d){
  if(d.timed){let c=0;for(let i=killTimes.length-1;i>=0;i--){if(G.actT-killTimes[i]<=d.timed)c++;else break;}return c;}
  return d.get(MS);
}
const bossLvl=()=>G.act===3||(G.act===2&&G.floor===4);
function curDefs(){return G.act===0||G.act===5?[]:G.act===1?MDEF[1]:G.act===4?[]:MF[G.floor||1];}
function checkMissions(){
  const defs=curDefs();
  defs.forEach((d,i)=>{if(mdone[i])return;if(missionVal(d)>=d.n){mdone[i]=true;P.tokens++;toast('Missione completata: '+d.t.replace(' (extra)','')+'  +1 token','ok');sfx('mission');}});
  if(G.act===2&&G.exit&&!G.exit.open&&mdone.length&&mdone.every(Boolean)){G.exit.open=true;G.exit.dm.color.setHex(0x4cc24a);toast(G.floor>=3?'Scale sbloccate: sopra c\'è Malakor (porta verde)':'Scale sbloccate: sali al piano '+(G.floor+1)+' (porta verde)','ok');sfx('gate');}
  updateGate();
}
/* altezza del terreno: la scalinata d'ingresso del palazzo di Malakor */
function stairY(x,z){
  if(!gate||!gate.open)return 0;
  const dx=Math.abs(x-GATE.x),lz=z-GATE.z;
  if(dx>3.4||lz<-5.5||lz>4.5)return 0;
  return Math.min(6,Math.floor((lz+5.5)/.9)+1)*.15;
}
function updateGate(){
  if(!gate||G.act>=3||gate.open)return;
  if(mdone.length>=5&&mdone.every(Boolean)&&gUnlocked()>=3){
    gate.open=true;gate.g.visible=true;gate.g.scale.y=.02;gate.rise=.001;
    for(const c of[{x0:GATE.x-8,x1:GATE.x-2,z0:GATE.z+1,z1:GATE.z+15},{x0:GATE.x+2,x1:GATE.x+8,z0:GATE.z+1,z1:GATE.z+15},{x0:GATE.x-2,x1:GATE.x+2,z0:GATE.z+4,z1:GATE.z+15}])
      cols.push(Object.assign(c,{h:95,low:false,cx:(c.x0+c.x1)/2,cz:(c.z0+c.z1)/2,w:c.x1-c.x0,d:c.z1-c.z0}));
    const dc={x0:GATE.x-2,x1:GATE.x+2,z0:GATE.z+1,z1:GATE.z+4,h:7,low:false,cx:GATE.x,cz:GATE.z+2.5,w:4,d:3};cols.push(dc);gate.dcols=[dc];
    if(P.z>GATE.z-.6&&Math.abs(P.x-GATE.x)<9)P.z=GATE.z-1.2;
    for(const e of enemies)if(e.z>GATE.z-1&&Math.abs(e.x-GATE.x)<10)e.z=GATE.z-3;
    if(G.act===1)toast('Il palazzo di Malakor è emerso! Trova il codice per entrare.','ok');
    else{gate.unlocked=true;gate.ledM.color.setHex(0x4cc24a);toast('Il palazzo di Malakor è emerso! Il portone si sta aprendo.','ok');}sfx('boom',.6);sfx('gate');P.shake=Math.max(P.shake,.5);
  }
}
/* animazione del palazzo, apertura del portone e ingresso */
function updateGateAnim(dt){
  if(!gate||!gate.open)return;
  if(gate.rise>0&&gate.rise<1){gate.rise=Math.min(1,gate.rise+dt/3.2);const k=1-Math.pow(1-gate.rise,3);gate.g.scale.y=Math.max(.02,k);P.shake=Math.max(P.shake,(1-gate.rise)*.35);}
  if(gate.unlocked&&gate.rise>=1&&gate.doorT<1){gate.doorT=Math.min(1,gate.doorT+dt/1.3);gate.door.position.y=4.2+gate.doorT*6.8;
    if(gate.doorT>=1&&gate.dcols.length){for(const c of gate.dcols){const i=cols.indexOf(c);if(i>=0)cols.splice(i,1);}gate.dcols=[];}}
  if(gate.unlocked&&gate.rise>=1&&gate.doorT>=1&&G.state==='play'&&P.z>GATE.z+2.6&&Math.abs(P.x-GATE.x)<2.2)nextAct();
}
/* terminale del codice e tastierino */
let kpVal='';
function readCode(){
  if(!codeTerm)return;codeTerm.read=true;G.codeFound=true;codeTerm.scr.material=MB(0x4cc24a);
  toast('Codice acquisito: '+gate.code+'  ·  inseriscilo al portone del palazzo di Malakor','ok');sfx('unlock');renderMissions(true);
}
function renderKp(){const sp=$('kpDisp').children;for(let i=0;i<4;i++)sp[i].textContent=kpVal[i]||'';}
function openKeypad(){
  if(G.state!=='play')return;G.state='keypad';kpVal='';
  try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}
  for(const k in keys)keys[k]=false;mouse[0]=mouse[2]=false;
  $('kpInfo').textContent=G.codeFound?'Codice acquisito: '+gate.code+' (inseriscilo)':'Inserisci il codice a 4 cifre. Cercalo nel terminale viola nascosto nella mappa.';
  $('kpDisp').classList.remove('bad');renderKp();$('keypad').classList.add('on');sfx('click');
}
function closeKeypad(){if(G.state!=='keypad')return;$('keypad').classList.remove('on');G.state='play';for(const k in keys)keys[k]=false;mouse[0]=mouse[2]=false;}
function kpPress(d){if(kpVal.length<4){kpVal+=d;renderKp();sfx('click');}}
function kpBack(){kpVal=kpVal.slice(0,-1);renderKp();}
function kpSubmit(){
  if(kpVal.length<4)return;
  if(kpVal===gate.code){gate.unlocked=true;gate.ledM.color.setHex(0x4cc24a);closeKeypad();toast('Accesso consentito. Il portone si apre!','ok');sfx('gate');sfx('unlock');renderMissions(true);}
  else{const d=$('kpDisp');d.classList.add('bad');tone(150,.3,'sawtooth',.2,90);noise(P.x,P.z,22);kpVal='';setTimeout(()=>{d.classList.remove('bad');renderKp();},550);$('kpInfo').textContent='Codice errato. Riprova.';}
}
