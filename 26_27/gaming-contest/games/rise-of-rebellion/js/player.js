'use strict';
/* ====== player.js — Giocatore, interazioni, banco da lavoro ====== */
/* ============ giocatore ============ */
const keys={},mouse={};
let fireClick=false,interactPress=false,camPos={x:0,y:2,z:0},camDir={x:0,y:0,z:1};
function paint(w,h,fn){const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'));return mkTex(cv,false,0);}
/* ====== BRACCIO ROBOTICO DI ZERO ======
   Un solo costruttore per terza e prima persona: i due bracci sono identici (in prima persona il gruppo viene solo ruotato, snellito e allungato).
   Sistema locale: il braccio pende lungo -y; +z e' il dorso (placche e luci), -z il palmo; il pollice sta sul lato interno (verso il busto).
   Il gomito e' a y=-.38 (gruppo userData.el = avambraccio + mano, ruotato dall'IK); tutte le parti sono fuse in pochi mesh (mergeParts). */
const ARM={m:null,glow:null,t:0,fr:{},tp:{},c8:null};
function armFr(kx,kz){   /* tronco di piramide a facce piatte: faccia alta 1x1, faccia bassa kx x kz, alto 1 (si scala con larghezza, altezza e profondita') */
  const key=kx+'/'+kz;if(ARM.fr[key])return ARM.fr[key];
  const T=[[-.5,.5,-.5],[.5,.5,-.5],[.5,.5,.5],[-.5,.5,.5]],D=[[-.5*kx,-.5,-.5*kz],[.5*kx,-.5,-.5*kz],[.5*kx,-.5,.5*kz],[-.5*kx,-.5,.5*kz]];
  const F=[[T[0],T[1],T[2],T[3]],[D[3],D[2],D[1],D[0]],[T[3],T[2],D[2],D[3]],[T[1],T[0],D[0],D[1]],[T[2],T[1],D[1],D[2]],[T[0],T[3],D[3],D[0]]];
  const pos=[],nor=[],idx=[];
  for(const f of F){
    let[a,b,c,d]=f;const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
    if(nx*(a[0]+c[0])+ny*(a[1]+c[1])+nz*(a[2]+c[2])<0){[a,b,c,d]=[d,c,b,a];nx=-nx;ny=-ny;nz=-nz;}   /* la normale deve guardare fuori dal solido */
    const o=pos.length/3;for(const p of[a,b,c,d]){pos.push(p[0],p[1],p[2]);nor.push(nx,ny,nz);}idx.push(o,o+1,o+2,o,o+2,o+3);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nor),3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx),1));g.computeBoundingSphere();g.userData.mg=1;
  return ARM.fr[key]=g;
}
function armTap(r){return ARM.tp[r]||(ARM.tp[r]=(g=>{g.userData.mg=1;return g;})(new THREE.CylinderGeometry(1,r,1,14)));}   /* cilindro rastremato: alto largo 1, basso r */
function armMats(){
  if(ARM.m)return ARM.m;
  ARM.glow=new THREE.MeshBasicMaterial({color:0x33d4e4,toneMapped:false});   /* unico materiale luminoso, animato da armGlowTick */
  ARM.c8=new THREE.CylinderGeometry(1,1,1,8);ARM.c8.userData.mg=1;
  return ARM.m={olive:M(0x585f3c),oliveD:M(0x454b2e),oliveH:M(0x6c7449),patch:M(0x4f6b3a),gm:M(0x353b40),gmL:M(0x6b737a),gmD:M(0x1c2023),cab:M(0x0e0f10),hand:M(0x202427),steel:M(0x9aa3aa),armor:M(0x4b535b),armorH:M(0x5e6870),rub:M(0x131517),cyanD:MB(0x1b8794),amber:MB(0xf0a020)};
}
function armBuild(A,side,fp,fist){
  const m=armMats(),el=new THREE.Group();el.position.set(0,-.38,0);A.add(el);A.userData.el=el;
  const add=(par,geo,mat,x,y,z,sx,sy,sz,rx,ry,rz)=>{const q=new THREE.Mesh(geo,mat);q.position.set(x,y,z);q.scale.set(sx,sy,sz);if(rx||ry||rz)q.rotation.set(rx||0,ry||0,rz||0);q.castShadow=!fp;if(fp)q.frustumCulled=false;par.add(q);return q;};
  const bx=(par,mat,w,h,d,x,y,z,rx,ry,rz)=>add(par,geoBox,mat,x,y,z,w,h,d,rx,ry,rz);
  const cl=(par,mat,r,h,x,y,z)=>add(par,geoCyl,mat,x,y,z,r,h,r);                        /* cilindro lungo l'arto (asse y) */
  const cx=(par,mat,r,h,x,y,z)=>add(par,ARM.c8,mat,x,y,z,r,h,r,0,0,Math.PI/2);         /* cilindro lungo x: perni e mozzi */
  const sp=(par,mat,r,x,y,z)=>add(par,geoSph,mat,x,y,z,r,r,r);
  const fr=(par,mat,kx,kz,w,h,d,x,y,z,rx,ry,rz)=>add(par,armFr(kx,kz),mat,x,y,z,w,h,d,rx,ry,rz);
  const gl=(par,w,h,d,x,y,z,rx,ry,rz)=>{const q=add(par,geoBox,ARM.glow,x,y,z,w,h,d,rx,ry,rz);q.castShadow=false;q.userData.nm=1;return q;};   /* luce che pulsa: non si fonde */
  const V0=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
  const lk=(par,geo,mat,a,b,w,t)=>{const q=new THREE.Mesh(geo,mat);V0.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const l=V0.length()||1e-4;V0.multiplyScalar(1/l);
    q.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);q.quaternion.setFromUnitVectors(UP,V0);q.scale.set(w,l,t);q.castShadow=!fp;if(fp)q.frustumCulled=false;par.add(q);return q;};   /* segmento tra due punti */
  /* ---- parte alta: manica da soldato appena rastremata con cucitura di spalla, filetti laterali, pieghe del tessuto, cinghia dorsale con fibbie, risvolto e collare del gomito ---- */
  add(A,armTap(.93),m.olive,0,-.165,0,.113,.31,.113);
  cl(A,m.oliveD,.1165,.02,0,-.03,0);
  for(const s of[1,-1])bx(A,m.oliveH,.007,.27,.016,s*.1075,-.17,0,0,0,-s*.0258);
  for(const[x,y,r]of[[.042,-.13,.45],[-.042,-.15,-.45],[.045,-.215,-.4],[-.045,-.235,.4]])bx(A,m.oliveD,.05,.009,.012,x,y,.109,.0258,0,r);
  for(const[x,y,r]of[[.04,-.14,.4],[-.04,-.2,-.4]])bx(A,m.oliveD,.05,.009,.012,x,y,-.108,-.0258,0,r);
  bx(A,m.oliveD,.026,.27,.012,0,-.17,.1155,.0258);
  bx(A,m.gmL,.05,.028,.02,0,-.105,.12,.0258);bx(A,m.gmL,.05,.028,.02,0,-.235,.1145,.0258);
  bx(A,m.gmD,.026,.01,.022,0,-.105,.1215,.0258);bx(A,m.gmD,.026,.01,.022,0,-.235,.116,.0258);
  cl(A,m.oliveD,.109,.072,0,-.325,0);cl(A,m.oliveH,.1115,.008,0,-.325,0);
  cl(A,m.gmL,.092,.026,0,-.366,0);
  if(side<0){   /* mostrina sulla manica (come prima: solo sul braccio con x<0), ora con bordo e freccia luminosa */
    bx(A,m.oliveD,.012,.14,.14,-.1085,-.17,0);bx(A,m.patch,.016,.122,.122,-.1145,-.17,0);
    bx(A,m.cyanD,.004,.012,.052,-.1235,-.158,-.015,.62);bx(A,m.cyanD,.004,.012,.052,-.1235,-.158,.015,-.62);
  }
  /* ---- gomito: snodo sferico con mozzi laterali e spie luminose ---- */
  sp(el,m.gmD,.093,0,0,0);
  for(const s of[1,-1]){cx(el,m.gmL,.062,.026,s*.088,0,0);cx(el,m.gmD,.04,.034,s*.093,0,0);gl(el,.012,.024,.024,s*.1115,0,0);}
  /* ---- avambraccio: anima scura rastremata, placche dorsali a scaglie con canale luminoso, fianchi con feritoie, bielle e cavi ---- */
  fr(el,m.gmD,.72,.72,.15,.35,.128,0,-.195,0);
  const zc=y=>.064-.018*((-.02-y)/.35),sw=y=>.075-.021*((-.02-y)/.35);   /* faccia dorsale e semi-larghezza dell'anima alla quota y */
  for(const[yc,h,w,mt]of[[-.085,.1,.054,m.armor],[-.19,.1,.05,m.armorH],[-.285,.088,.046,m.armor]])for(const s of[1,-1])bx(el,mt,w,h,.028,s*(.013+w/2),yc,zc(yc)+.014,.0514);
  gl(el,.02,.3,.006,0,-.185,zc(-.185)+.004,.0514);
  for(const y of[-.138,-.242,-.337])bx(el,m.gm,.072,.012,.034,0,y,zc(y)+.017,.0514);
  bx(el,m.armor,.09,.3,.02,0,-.2,-.066,-.0514);
  for(const s of[1,-1]){
    bx(el,m.gm,.022,.16,.104,s*(sw(-.12)+.011),-.12,-.004,0,0,-s*.06);bx(el,m.gm,.022,.135,.09,s*(sw(-.2825)+.011),-.2825,-.004,0,0,-s*.06);
    for(const y of[-.07,-.1,-.13])bx(el,m.cab,.026,.008,.032,s*(sw(y)+.011),y,-.03,0,0,-s*.06);
    bx(el,m.amber,.026,.012,.012,s*(sw(-.165)+.011),-.165,.032,0,0,-s*.06);
    cl(el,m.gm,.02,.1,s*.106,-.095,.014);cl(el,m.steel,.0095,.1,s*.106,-.195,.014);
    bx(el,m.gmL,.034,.022,.032,s*.104,-.04,.014);bx(el,m.gmL,.034,.022,.032,s*.104,-.255,.014);
    lk(el,ARM.c8,m.cab,[s*.079,-.045,.058],[s*.066,-.33,.044],.0085,.0085);
  }
  /* ---- polso: polsino con scanalatura luminosa e snodo ---- */
  cl(el,m.gmL,.083,.012,0,-.362,0);cl(el,m.gmL,.083,.012,0,-.382,0);
  {const q=add(el,geoCyl,ARM.glow,0,-.372,0,.0795,.008,.0795);q.castShadow=false;q.userData.nm=1;}
  cl(el,m.gmD,.07,.026,0,-.401,0);
  for(const s of[1,-1])sp(el,m.steel,.0085,s*.083,-.372,0);
  /* ---- mano: palmo, piastra dorsale con spie, barra delle nocche, quattro dita a tre falangi (impugnatura rilassata) e pollice ---- */
  const u=-side;   /* verso del pollice (lato interno)  */
  bx(el,m.hand,.14,.086,.062,0,-.452,-.002);
  fr(el,m.gmL,.92,1,.12,.076,.02,0,-.45,.039);
  gl(el,.028,.028,.006,0,-.45,.0525,0,0,Math.PI/4);gl(el,.007,.03,.006,.042,-.45,.0525);gl(el,.007,.03,.006,-.042,-.45,.0525);
  bx(el,m.gm,.152,.026,.056,0,-.497,.005);
  bx(el,m.rub,.056,.056,.012,u*.03,-.45,-.0385);bx(el,m.rub,.056,.056,.012,-u*.03,-.45,-.0385);   /* cuscinetti sul palmo */
  const cv=fist>=2?[1.45,1.45,1.15]:fist===1?[.95,1.2,.95]:[.34,.62,.5],sg=[.45,.33,.22];   /* fist = pugno chiuso (corsa in prima persona) */
  for(const[fx,L,w]of[[u*.048,.1,.03],[u*.016,.108,.03],[-u*.016,.1,.03],[-u*.048,.084,.026]]){
    let py=-.51,pz=.004,th=0;
    for(let k=0;k<3;k++){
      th+=cv[k];const l=L*sg[k],ny=py-Math.cos(th)*l,nz=pz-Math.sin(th)*l;
      lk(el,geoBox,k===1?m.armorH:m.armor,[fx,py,pz],[fx,ny,nz],w*(1-.08*k),.026-.003*k);
      if(k<2)cx(el,m.gmD,.0125,w+.006,fx,ny,nz);
      py=ny;pz=nz;
    }
    lk(el,geoBox,m.rub,[fx,py+Math.cos(th)*.01,pz+Math.sin(th)*.01],[fx,py,pz],w*.78,.02);
  }
  {const t0=[u*.07,-.43,-.006],t1=fist===3?[u*.075,-.47,.018]:fist===2?[u*.06,-.47,-.05]:fist===1?[u*.082,-.47,-.04]:[u*.092,-.466,-.026],t2=fist===3?[u*.062,-.505,.05]:fist===2?[u*.005,-.5,-.082]:fist===1?[u*.055,-.5,-.07]:[u*.09,-.497,-.056],t3=fist===3?[u*.04,-.545,.062]:fist===2?[-u*.045,-.505,-.082]:fist===1?[u*.015,-.51,-.088]:[u*.072,-.514,-.074];   /* nel pugno il pollice si chiude sopra le dita */
   bx(el,m.gm,.04,.052,.044,u*.068,-.44,-.004);
   lk(el,geoBox,m.armor,t0,t1,.032*(fist===3?1.3:1),.03*(fist===3?1.3:1));cx(el,m.gmD,.014,.036*(fist===3?1.3:1),t1[0],t1[1],t1[2]);
   lk(el,geoBox,m.armorH,t1,t2,.029*(fist===3?1.3:1),.027*(fist===3?1.3:1));cx(el,m.gmD,.0125,.033*(fist===3?1.3:1),t2[0],t2[1],t2[2]);
   lk(el,geoBox,m.armor,t2,t3,.026*(fist===3?1.3:1),.024*(fist===3?1.3:1));lk(el,geoBox,m.rub,[t3[0]-(t3[0]-t2[0])*.35,t3[1]-(t3[1]-t2[1])*.35,t3[2]-(t3[2]-t2[2])*.35],t3,.02,.02);}
  mergeParts(A);mergeParts(el);
}
function armGlowTick(dt){   /* le luci del braccio pulsano piano e lampeggiano quando si spara */
  if(!ARM.glow)return;ARM.t+=dt;
  const k=.78+.22*Math.sin(ARM.t*2.4),f=(typeof P!=='undefined'&&P.muzT>0)?1:0;
  ARM.glow.color.setRGB(Math.min(1,.2*k+.7*f),Math.min(1,.83*k+.17*f),Math.min(1,.894*k+.1*f));
}
function makeZero(){
  const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);g.scale.set(1.05,1.05,1.05);
  const B=(w,h,d,mat,x,y,z,par)=>mesh(geoBox,mat,x,y,z,w,h,d,par||inner);
  const C=(rx,h,rz,mat,x,y,z,par)=>mesh(geoCyl,mat,x,y,z,rx,h,rz,par||inner);
  const S=(r,mat,x,y,z,par)=>mesh(geoSph,mat,x,y,z,r,r,r,par||inner);
  const pants=M(0x55583d),pantsD=M(0x464932),boot=M(0x1b1a18),olive=M(0x585f3c),oliveD=M(0x454b2e),blk=M(0x1a1c1d),metal=M(0x7c848b),metalD=M(0x2b3135),hand=M(0x202427),cyan=MB(0x33d4e4);
  // gambe: pantaloni cargo, ginocchiere, stivali, fondina
  const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-.14,.92,0);legR.position.set(.14,.92,0);inner.add(legL);inner.add(legR);
  const sole=M(0x0b0b0a),leather=M(0x2a251f),lace=M(0x55503f);
  for(const L of[legL,legR]){
    C(.14,.26,.15,pants,0,-.13,0,L);C(.125,.24,.135,pants,0,-.36,0,L);C(.132,.03,.142,pantsD,0,-.25,0,L);   // cosce rastremate
    B(.05,.22,.2,pantsD,.13,-.3,0,L);                                                                      // tasca cargo
    B(.22,.15,.12,blk,0,-.47,.1,L);S(.12,pantsD,0,-.46,0,L);                                               // ginocchiera
    C(.112,.3,.12,pantsD,0,-.62,0,L);C(.1,.14,.108,pantsD,0,-.77,0,L);C(.118,.04,.128,blk,0,-.72,0,L);     // stinco e fascia
    const f=new THREE.Group();f.position.set(0,-.84,0);f.userData.foot=1;L.add(f);
    C(.1,.22,.11,boot,0,.04,-.01,f);C(.108,.03,.118,leather,0,.14,-.01,f);                                // gambale
    B(.2,.09,.3,boot,0,-.06,.07,f);mesh(geoSph,boot,0,-.065,.21,.1,.055,.085,f);                          // piede e punta
    B(.215,.035,.36,sole,0,-.12,.065,f);B(.2,.05,.09,sole,0,-.1,-.075,f);                                 // suola e tacco
    B(.11,.02,.14,leather,0,-.012,.1,f);for(let k=0;k<3;k++)B(.12,.012,.02,lace,0,.002,.06+k*.045,f);      // linguetta e lacci
  }
  B(.09,.26,.2,blk,-.16,-.3,0,legL);B(.07,.1,.16,blk,-.2,-.12,0,legL);
  // cintura
  B(.7,.1,.42,blk,0,.97,0);B(.12,.12,.1,M(0x6a6d4a),.22,.97,.22);B(.12,.12,.1,M(0x6a6d4a),-.22,.97,.22);
  // busto
  const front=new THREE.MeshLambertMaterial({map:paint(256,256,g=>{
    g.fillStyle='#4d5236';g.fillRect(0,0,256,256);g.fillStyle='#1a1c1b';g.fillRect(92,0,72,44);
    g.fillStyle='#666b49';g.fillRect(22,34,212,222);g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=3;g.strokeRect(22,34,212,222);
    g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=2;for(let i=0;i<6;i++){g.beginPath();g.moveTo(22,60+i*32);g.lineTo(234,60+i*32);g.stroke();}
    for(let i=0;i<3;i++){g.fillStyle='#2e3225';g.fillRect(42+i*66,150,56,74);g.fillStyle='#121417';g.fillRect(48+i*66,138,44,22);g.fillStyle='#4b5039';g.fillRect(42+i*66,206,56,7);}
    g.fillStyle='#101112';g.fillRect(38,62,92,38);g.strokeStyle='#8b8f90';g.lineWidth=2;g.strokeRect(38,62,92,38);
    g.fillStyle='#f2f2f2';g.font='bold 28px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ZERO',84,82);
    g.strokeStyle='#b9bdc0';g.lineWidth=3;g.beginPath();g.moveTo(102,0);g.lineTo(150,96);g.lineTo(154,0);g.stroke();
    g.fillStyle='#d6dadd';g.fillRect(140,96,26,40);g.strokeStyle='#4a4d4f';g.lineWidth=2;g.strokeRect(140,96,26,40);
    g.fillStyle='#202223';g.font='bold 10px Arial,sans-serif';g.fillText('ZERO',153,116);})});
  const side=M(0x4d5236),top=M(0x3b4029);
  B(.66,.68,.38,[side,side,top,top,front,side],0,1.24,0);
  S(.15,olive,.35,1.5,0);S(.15,olive,-.35,1.5,0);
  for(const sx of[1,-1]){B(.26,.07,.3,oliveD,.37*sx,1.62,0);B(.14,.02,.2,M(0x70774b),.37*sx,1.66,0);}
  for(const px of[-.2,0,.2]){B(.15,.19,.075,oliveD,px,1.07,.2);B(.15,.05,.08,M(0x30341f),px,1.17,.2);B(.12,.12,.02,blk,px,1.05,.245);}
  B(.07,.4,.04,oliveD,-.2,1.42,.19);B(.07,.4,.04,oliveD,.2,1.42,.19);B(.2,.1,.05,M(0x2b2f1f),.19,1.2,.2);
  B(.1,.14,.014,new THREE.MeshBasicMaterial({toneMapped:false,map:paint(64,96,q=>{q.fillStyle='#d6dadd';q.fillRect(0,0,64,96);q.strokeStyle='#4a4d4f';q.lineWidth=5;q.strokeRect(3,3,58,90);q.fillStyle='#1a1c1d';q.font='bold 22px Arial,sans-serif';q.textAlign='center';q.textBaseline='middle';q.save();q.translate(32,48);q.rotate(-Math.PI/2);q.fillText('ZERO',0,0);q.restore();})}),.07,1.28,.196);
  // zaino con targhetta ZERO visibile da dietro
  const back=new THREE.MeshLambertMaterial({map:paint(128,128,q=>{q.fillStyle='#4a5236';q.fillRect(0,0,128,128);q.fillStyle='#394026';q.fillRect(10,0,12,128);q.fillRect(106,0,12,128);q.fillRect(0,92,128,10);
    q.fillStyle='#111';q.fillRect(20,28,88,36);q.strokeStyle='#8b8f90';q.lineWidth=2;q.strokeRect(20,28,88,36);q.fillStyle='#f2f2f2';q.font='bold 30px Arial,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('ZERO',64,47);})});
  B(.52,.62,.27,[oliveD,oliveD,oliveD,oliveD,oliveD,back],0,1.27,-.32);B(.2,.14,.14,oliveD,.14,.94,-.33);B(.2,.14,.14,oliveD,-.14,.94,-.33);B(.1,.18,.1,blk,.2,1.66,-.32);
  // collo, colletto e testa modellata in 3D (niente foto: forme vere con volumi)
  C(.078,.14,.078,M(0xb68a70),0,1.6,0);C(.105,.05,.105,blk,0,1.56,0);
  const sk=M(0xc4967b),skD=M(0xa97b63),hairC=M(0x2a2623),beardC=M(0x3a3632),browC=M(0x211d1a),dkr=M(0x5a2f28);
  const H=new THREE.Group();H.position.set(0,1.8,0);H.scale.setScalar(1.28);inner.add(H);
  const E=(rx,ry,rz,mat,x,y,z)=>mesh(geoSphHi,mat,x,y,z,rx,ry,rz,H);
  const skin=M(0xc8967a),skS=M(0xa87a60),stub=M(0x57544f),stubD=M(0x3d3b39),hair=M(0x25211f),grey=M(0x8a8782),scr=M(0x9a3b32),bag=M(0x8d6450);
  C(.075,.12,.075,skS,0,-.17,0,H);                  // collo robusto
  E(.14,.165,.15,skin,0,.0,0);                      // cranio/volto
  E(.122,.095,.125,skin,0,-.085,.02);               // mascella squadrata
  // barba folta brizzolata sul mento e sulle guance
  E(.115,.06,.105,stub,0,-.125,.04);E(.035,.065,.07,stub,.125,-.07,.0);E(.035,.065,.07,stub,-.125,-.07,.0);
  E(.1,.06,.09,grey,0,-.17,.06);E(.05,.07,.07,grey,.115,-.1,.03);E(.05,.07,.07,grey,-.115,-.1,.03);E(.09,.04,.08,stub,0,-.05,.1);
  E(.05,.025,.04,grey,.04,-.145,.1);E(.05,.025,.04,grey,-.04,-.145,.1);
  B(.11,.024,.02,stubD,0,-.06,.145,H);              // baffi
  B(.055,.012,.012,M(0x5f2f2a),0,-.088,.15,H);      // bocca dura
  B(.045,.07,.05,skS,0,-.012,.15,H);E(.03,.025,.03,skS,0,-.045,.168); // naso
  B(.2,.022,.03,hair,0,.067,.14,H);                 // arcata sopraccigliare pesante
  B(.075,.03,.02,hair,.058,.07,.158,H).rotation.z=-.22;B(.075,.03,.02,hair,-.058,.07,.158,H).rotation.z=.22; // sopracciglia corrucciate
  for(const sx of[1,-1]){
    B(.048,.022,.014,M(0xe9e1d6),.056*sx,.03,.15,H);
    B(.024,.024,.014,M(0x4e3a2c),.056*sx,.03,.157,H);B(.011,.011,.012,M(0x050505),.056*sx,.03,.16,H);
    B(.06,.012,.012,skS,.056*sx,.01,.15,H);           // occhiaie
    E(.03,.045,.022,skS,.142*sx,-.005,0);
  }
  // capelli corti, scompigliati, brizzolati ai lati
  E(.145,.075,.155,hair,0,.12,-.03);E(.14,.1,.07,hair,0,.04,-.11);
  E(.03,.06,.07,grey,.135,.07,-.04);E(.03,.06,.07,grey,-.135,.07,-.04);
  for(const[tx,tz,r]of[[0,.07,.1],[.06,.03,-.3],[-.06,.04,.3],[.09,-.03,-.5],[-.09,-.02,.5],[0,-.07,0]]){const t=B(.05,.05,.07,hair,tx,.19,tz,H);t.rotation.z=r;}
  B(.15,.025,.04,hair,0,.138,.12,H);                  // attaccatura
  for(const sx of[1,-1]){B(.065,.014,.012,bag,.056*sx,.006,.15,H);}
  B(.14,.008,.012,skS,0,.1,.148,H);B(.1,.008,.012,skS,0,.115,.145,H);
  const scar=B(.012,.09,.012,scr,.075,-.02,.145,H);scar.rotation.z=.25;  // taglio sulla guancia
  B(.012,.05,.012,scr,-.05,.1,.146,H).rotation.z=-.3;                    // taglio sulla fronte
        // sporco/livido
  // braccia: manica da soldato + avambraccio e mano robotici (stesso costruttore della prima persona, vedi armBuild)
  const armL=new THREE.Group(),armR=new THREE.Group();armL.position.set(-.4,1.5,0);armR.position.set(.4,1.5,0);inner.add(armL);inner.add(armR);
  armBuild(armR,1,false,1);armBuild(armL,-1,false,1);   /* mani che avvolgono l'arma (presa serrata) */
  armL.rotation.x=-1.25;armL.rotation.y=.4;armR.rotation.x=-1.4;armR.rotation.y=-.1;
  // armi (una per ogni slot, mostrata in base all'arma in mano)
  const guns=[];
  for(const id of['pistol','rifle','shotgun','sniper']){
    const G_=new THREE.Group();G_.position.set(.08,1.3,.2);inner.add(G_);G_.visible=false;guns.push(G_);
    const b=(w,h,d,mat,x,y,z)=>B(w,h,d,mat,x,y,z,G_);const dk=M(0x1b1e20),gr=M(0x2e3236),wd=M(0x3a2c1f);
    if(id==='pistol'){b(.05,.07,.26,dk,0,0,.13);b(.045,.13,.06,gr,0,-.09,.04);b(.04,.03,.1,gr,0,.05,.12);}
    else if(id==='rifle'){b(.07,.1,.42,dk,0,0,.2);b(.065,.075,.36,gr,0,0,.58);b(.025,.025,.2,dk,0,.01,.86);b(.04,.04,.06,dk,0,.01,.98);b(.06,.12,.3,gr,0,-.02,-.145);b(.05,.2,.08,dk,0,-.15,.28);b(.06,.07,.18,dk,0,.105,.22);b(.04,.02,.5,gr,0,.06,.5);b(.04,.12,.05,dk,0,-.09,.62);b(.045,.12,.06,dk,0,-.1,.04);}
    else if(id==='shotgun'){b(.06,.09,.3,dk,0,0,.15);b(.04,.04,.8,gr,0,.02,.66);b(.04,.04,.74,dk,0,-.04,.63);b(.07,.07,.16,wd,0,-.04,.5);b(.06,.12,.34,wd,0,-.03,-.17);}
    else{b(.06,.09,.4,dk,0,0,.2);b(.03,.03,.74,gr,0,.01,.77);b(.045,.045,.16,dk,0,.01,1.1);b(.065,.065,.34,dk,0,.1,.24);b(.075,.075,.03,M(0x33d4e4),0,.1,.42);b(.07,.13,.34,wd,0,-.03,-.17);b(.05,.1,.08,dk,0,-.08,.3);b(.02,.14,.02,gr,.05,-.08,.7);b(.02,.14,.02,gr,-.05,-.08,.7);}
  }
  {const dk=M(0x1b1e20),gr=M(0x2e3236),wd=M(0x3a2c1f),mt=M(0x5a6068),ac=M(0x33d4e4),ye=M(0xd9a21b);
   const add=(i,w,h,d,m,x,y,z)=>B(w,h,d,m,x,y,z,guns[i]);
   /* pistola: massiccia, carrello con tacche, mirino, guardia del grilletto */
   add(0,.055,.035,.3,mt,0,.075,.14);add(0,.012,.02,.02,ye,0,.1,.27);add(0,.03,.02,.03,dk,0,.1,.02);add(0,.01,.05,.07,dk,0,-.06,.09);add(0,.052,.03,.07,gr,0,-.16,.04);for(let k=0;k<4;k++)add(0,.058,.04,.012,dk,0,.04,.04+k*.025);
   /* fucile d'assalto: ottica, caricatore curvo, rail, spegnifiamma */
   /* mirino olografico: base, finestra aperta con vetro azzurro, puntino rosso */add(1,.07,.014,.15,gr,0,.146,.3);add(1,.09,.04,.12,dk,0,.172,.3);add(1,.01,.11,.1,dk,.052,.227,.3);add(1,.01,.11,.1,dk,-.052,.227,.3);add(1,.114,.012,.1,dk,0,.288,.3);add(1,.094,.098,.004,MB(0x66d9ff,{transparent:true,opacity:.22}),0,.232,.252);add(1,.01,.01,.003,MB(0xff2a1a),0,.232,.2505);add(1,.014,.03,.03,gr,.036,.187,.27);add(1,.05,.1,.08,dk,0,-.24,.3);add(1,.05,.08,.08,dk,0,-.31,.33);add(1,.05,.04,.16,gr,0,-.02,.82);add(1,.05,.05,.12,dk,0,.01,1.05);add(1,.075,.02,.34,mt,0,.0,.52);add(1,.07,.04,.1,wd,0,-.1,-.3);
   /* pompa: doppia canna, impugnatura a pompa scanalata, calcio in legno, cartucce sul fianco */
   add(2,.075,.075,.22,wd,0,-.04,.62);for(let k=0;k<5;k++)add(2,.08,.08,.015,dk,0,-.04,.54+k*.04);add(2,.03,.03,.08,ye,0,.05,1.02);add(2,.045,.1,.12,dk,.05,0,.17);for(let k=0;k<3;k++)add(2,.025,.05,.02,ye,.085,.0,.14+k*.04);add(2,.07,.16,.3,wd,0,-.1,-.33);
   /* cecchino: grande cannocchiale con lenti, freno di bocca, bipiede, appoggiaguancia */
   add(3,.1,.1,.4,dk,0,.2,.28);add(3,.12,.12,.04,ac,0,.2,.5);add(3,.12,.12,.03,ac,0,.2,.08);add(3,.04,.14,.04,gr,0,.1,.18);add(3,.04,.14,.04,gr,0,.1,.38);add(3,.12,.03,.05,dk,0,-.005,.7);add(3,.08,.06,.12,gr,0,.01,1.24);add(3,.1,.07,.22,wd,0,.06,-.42);add(3,.1,.03,.18,dk,0,.05,-.2);add(3,.04,.025,.04,dk,.05,.03,.1);add(3,.04,.04,.1,dk,.09,.03,.1);}
  const SCL=[1.75,1.5,1.5,1.45];guns.forEach((G_,i)=>G_.scale.setScalar(SCL[i]));
  guns[0].visible=true;
  return{g,inner,legL,legR,armL,armR,gun:guns[0],guns,ik:true};
}
const pm=makeZero();
scene.add(pm.g);P.blob=makeBlob(1.25);scene.add(P.blob);
/* ===== accessori delle armi (banco da lavoro → Modifiche armi): meshes con userData.att, mostrati in base ai livelli montati; clonati anche nel viewmodel in prima persona ===== */
const MODP={   /* per arma: accessori [x,y,z,w,h,d,colore,(emissivo),(rotX)] — tutti appoggiati alle parti dell'arma */
 0:{mg1:[[0,-.185,.04,.05,.06,.07,0x2e3236]],mg2:[[0,-.205,.05,.065,.1,.09,0x2e3236],[0,-.255,.05,.07,.02,.1,0xd9a21b]],
    sg1:[[0,.107,.1,.036,.03,.07,0x15181a],[0,.115,.066,.02,.018,.004,0xff2a2a,1]],sg2:[[0,.118,.12,.05,.05,.11,0x15181a],[0,.128,.062,.03,.03,.004,0x33d4e4,1]],
    lz:[[0.0,-0.045,0.2425,0.04,0.04,0.115,0x15181a],[0.0,-0.016,0.2425,0.014,0.02,0.0805,0x2e3236],[0.0,-0.045,0.302,0.048,0.048,0.008,0x5a6068],[0.0,-0.045,0.307,0.0248,0.0248,0.006,0xff2a2a,1]],
    br1:[[0,.07,.32,.03,.03,.1,0x5a6068]],br2:[[0,.065,.34,.045,.045,.14,0x15181a],[0,.065,.4,.055,.055,.02,0x5a6068]],
    gr1:[[0,-.09,.04,.06,.14,.075,0x15181a]],gr2:[[0,-.09,.04,.065,.145,.08,0x15181a],[0,-.04,.0,.075,.03,.03,0xd9a21b]]},
 1:{mg1:[[0,-.29,.3,.05,.1,.08,0x1b1e20]],mg2:[[0,-.3,.29,.09,.16,.14,0x1b1e20],[0,-.38,.29,.095,.02,.15,0xd9a21b]],
    sg1:[[.042,.16,.3,.032,.04,.06,0x15181a],[.042,.16,.265,.018,.018,.004,0xff2a2a,1]],sg2:[[.05,.165,.3,.05,.055,.12,0x15181a],[.05,.165,.238,.03,.03,.004,0x33d4e4,1]],
    lz:[[0.05,-0.01,0.7225,0.046,0.046,0.115,0x15181a],[0.05,0.022,0.7225,0.014,0.02,0.0805,0x2e3236],[0.05,-0.01,0.782,0.054,0.054,0.008,0x5a6068],[0.05,-0.01,0.787,0.0285,0.0285,0.006,0xff2a2a,1]],
    br1:[[0,.01,1.08,.03,.03,.14,0x5a6068]],br2:[[0,.01,1.12,.05,.05,.2,0x15181a],[0,.01,1.23,.062,.062,.025,0x5a6068]],
    gr1:[[0,-.095,.74,.036,.12,.045,0x3a4046]],gr2:[[0,-.1,.74,.04,.13,.05,0x3a4046],[0,-.17,.74,.055,.02,.065,0xd9a21b]]},
 2:{mg1:[[0,-.04,.9,.045,.045,.2,0x2e3236]],mg2:[[0,-.04,.9,.045,.045,.2,0x2e3236],[0,-.04,1.02,.065,.065,.05,0xd9a21b],[.05,.02,.45,.03,.05,.3,0x3a2c1f]],
    sg1:[[0,.06,.14,.036,.03,.07,0x15181a],[0,.068,.106,.02,.018,.004,0xff2a2a,1]],sg2:[[0,.07,.16,.05,.05,.11,0x15181a],[0,.075,.102,.03,.03,.004,0x33d4e4,1]],
    lz:[[0.036,0.0,0.8425,0.042,0.042,0.125,0x15181a],[0.036,0.03,0.8425,0.014,0.02,0.0875,0x2e3236],[0.036,0.0,0.907,0.05,0.05,0.008,0x5a6068],[0.036,0.0,0.912,0.026,0.026,0.006,0xff2a2a,1]],
    br1:[[0,.01,1.1,.07,.07,.1,0x5a6068]],br2:[[0,.01,1.12,.085,.1,.16,0x15181a],[0,.01,1.2,.095,.11,.02,0x5a6068]],
    gr1:[[0,-.1,.26,.04,.1,.045,0x3a4046]],gr2:[[0,-.1,.26,.045,.11,.05,0x3a4046],[0,-.16,.26,.055,.02,.06,0xd9a21b]]},
 3:{mg1:[[0,-.15,.3,.05,.07,.08,0x1b1e20]],mg2:[[0,-.18,.3,.06,.13,.1,0x1b1e20],[0,-.25,.3,.065,.02,.11,0xd9a21b]],
    sg1:[[.062,.16,.3,.032,.04,.06,0x15181a],[.062,.16,.268,.018,.018,.004,0xff2a2a,1]],sg2:[[.068,.165,.3,.05,.055,.12,0x15181a],[.068,.165,.238,.03,.03,.004,0x33d4e4,1]],
    lz:[[0.034,0.02,0.9725,0.044,0.044,0.125,0x15181a],[0.034,0.051,0.9725,0.014,0.02,0.0875,0x2e3236],[0.034,0.02,1.037,0.052,0.052,0.008,0x5a6068],[0.034,0.02,1.042,0.0273,0.0273,0.006,0xff2a2a,1]],
    br1:[[0,.01,1.28,.04,.04,.14,0x5a6068]],br2:[[0,.01,1.31,.06,.06,.22,0x15181a],[0,.01,1.43,.07,.07,.025,0x5a6068]],
    gr1:[[0,-.095,.12,.036,.11,.045,0x3a4046]],gr2:[[0,-.095,.12,.04,.12,.05,0x3a4046],[0,-.16,.12,.05,.02,.06,0xd9a21b]]}
};
const MODLV={mg1:['mg',1],mg2:['mg',2],sg1:['sg',1],sg2:['sg',2],lz:['lz',1],br1:['br',1],br2:['br',2],gr1:['gr',1],gr2:['gr',2]};
for(let i=0;i<4;i++)for(const key in MODP[i]){const g=new THREE.Group();g.userData.att=key;g.visible=false;
  for(const q of MODP[i][key]){const m=mesh(geoBox,q[7]?MB(q[6]):M(q[6]),q[0],q[1],q[2],q[3],q[4],q[5],g);m.castShadow=false;if(q[8])m.rotation.x=q[8];if(key==='lz'&&q[7])m.userData.lzTip=true;}
  pm.guns[i].add(g);}
function modRefresh(){
  const apply=(root,i)=>{if(!root)return;for(const g of root.children){const a=g.userData&&g.userData.att;if(a){const l=MODLV[a];const v=wm(i,l[0])===l[1]||(l[0]==='lz'&&wm(i,'lz')>0);g.visible=v;for(const c of g.children)c.visible=v;}}};
  for(let i=0;i<4;i++){apply(pm.guns[i],i);if(typeof VM!=='undefined'&&VM.ok&&VM.w&&VM.w[i])apply(VM.w[i].c,i);}
  modRefresh.sig=modSig();
}
function modSig(){let t='';for(const w of P.w){const m=w.m||{};t+=(m.mg|0)+''+(m.sg|0)+(m.lz|0)+(m.br|0)+(m.gr|0)+'.';}return t+((typeof VM!=='undefined'&&VM.ok)?1:0);}
/* laser: raggio rosso dalla bocca della canna al punto mirato + puntino sul bersaglio */
const LZ={beam:null,dot:null};
function modTick(){
  if(!LZ.beam){LZ.beam=new THREE.Mesh(geoBox,new THREE.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));LZ.beam.frustumCulled=false;LZ.beam.visible=false;LZ.beam.renderOrder=30;
    LZ.dot=new THREE.Mesh(geoSph,new THREE.MeshBasicMaterial({color:0xff4a3a,toneMapped:false,fog:false,depthWrite:false}));LZ.dot.visible=false;LZ.dot.renderOrder=31;scene.add(LZ.beam);scene.add(LZ.dot);
    LZ.glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff2a2a,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,fog:false}));LZ.glow.visible=false;LZ.glow.renderOrder=32;scene.add(LZ.glow);}
  if(modRefresh.sig!==modSig())modRefresh();
  const on=G.state==='play'&&!G.unarmed&&!P.dead&&wm(P.wi,'lz')>0&&P.w[P.wi].own&&!(WEAPONS[P.wi].id==='sniper'&&P.aimT>.7)&&!(G.fp&&WEAPONS[P.wi].id==='rifle'&&P.aimT>.6)&&pm.g.visible;
  if(!on){LZ.beam.visible=LZ.dot.visible=LZ.glow.visible=false;return;}
  /* il raggio parte dalla lente del modulo laser montato sull'arma (vista in prima o in terza persona) */
  const M0=muzzleWorld();let sx=M0.x,sy=M0.y,sz=M0.z;
  {const e=G.fp&&!G.dbg&&VM.ok&&VM.w&&VM.w[P.wi],root=e&&pm.g.visible?e.c:pm.guns[P.wi];
   if(root){const TC=LZ.tc||(LZ.tc=new WeakMap());if(!TC.has(root)){let t=null;root.traverse(o=>{if(o.userData&&o.userData.lzTip)t=o;});TC.set(root,t);}
     const t=TC.get(root);if(t){root.updateMatrixWorld(true);t.getWorldPosition(LZ.v||(LZ.v=new THREE.Vector3()));sx=LZ.v.x;sy=LZ.v.y;sz=LZ.v.z;}}}
  const r=traceRay(camPos.x,camPos.y,camPos.z,camDir.x,camDir.y,camDir.z,90,true,false),ex=camPos.x+camDir.x*r.d,ey=camPos.y+camDir.y*r.d,ez=camPos.z+camDir.z*r.d;
  const L=hyp(ex-sx,ey-sy,ez-sz)||1;
  LZ.beam.position.set((sx+ex)/2,(sy+ey)/2,(sz+ez)/2);LZ.beam.scale.set(.02,.02,L);LZ.beam.lookAt(ex,ey,ez);LZ.beam.visible=true;
  /* puntino ben visibile: nucleo rosso + alone luminoso, spostato un po' verso Zero per non sparire dentro la superficie, grande in proporzione alla distanza */
  const ds=.1+r.d*.016,ox=ex-camDir.x*.06,oy=ey-camDir.y*.06,oz=ez-camDir.z*.06;LZ.dot.position.set(ox,oy,oz);LZ.dot.scale.setScalar(ds);LZ.dot.visible=true;
  LZ.glow.position.set(ox,oy,oz);LZ.glow.scale.setScalar(ds*8+.25);LZ.glow.visible=true;
}

const muzzle=(()=>{const t=fxAtlas().clone();t.needsUpdate=true;t.repeat.set(.5,.5);t.offset.set(.5,0);
  const m=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color:0xffd9a0,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,fog:false}));m.scale.set(.8,.8,1);m.visible=false;return m;})();pm.inner.add(muzzle);
Object.assign(P,{m:pm,walk:0,vy:0,vxs:0,vzs:0,roll:0,hurtShake:0});
function eyeY(){if(P.slide>0)return .72;if(P.stance===1&&P.cover&&P.aim)return 1.38;return[1.55,1.05,.5][P.stance|0];}

/* IK a due ossa: entrambe le mani di Zero impugnano l'arma (mano destra sull'impugnatura, sinistra sul guardamano) */
const HOLD=(()=>{const h={pistol:[[0,-.09,.04],[-.085,-.1,.055]],rifle:[[0,-.1,.04],[0,-.08,.52]],shotgun:[[0,-.1,.0],[0,-.1,.5]],sniper:[[0,-.1,.0],[0,-.08,.5]]},S={pistol:1.75,rifle:1.5,shotgun:1.5,sniper:1.45};for(const k in h)h[k]=h[k].map(p=>p.map(v=>v*S[k]));return h;})();   /* le armi sono state ingrandite: le prese seguono la scala */
const HID=['pistol','rifle','shotgun','sniper'];
const _ik={};
function armIK(pm,gn,id){
  if(!THREE.Quaternion||!THREE.Vector3)return;
  const Q=_ik.q||(_ik.q=new THREE.Quaternion()),Q2=_ik.q2||(_ik.q2=new THREE.Quaternion()),DN=_ik.dn||(_ik.dn=new THREE.Vector3(0,-1,0));
  const hold=HOLD[id]||HOLD.pistol,a=.38,b=.46;
  /* da sdraiato l'arma resta orizzontale davanti alla testa, sorretta sugli avambracci; a ogni spinta viene trascinata in avanti */
  const pr=clamp(P.stV-1,0,1);if(gn.userData.by==null)gn.userData.by=gn.position.y;
  const ck=pm.ck||0,cw=pm.cw||0;
  gn.rotation.x+=-1.45*pr;gn.position.y=lerp(gn.userData.by+(gn.userData.oy||0),.98+cw*.05*ck,pr);gn.position.z+=pr*.06;gn.position.x=lerp(.08+(gn.userData.ox||0),.08+cw*.015*ck,pr);
  const c=Math.cos(gn.rotation.x),sn=Math.sin(gn.rotation.x);
  [pm.armR,pm.armL].forEach((A,k)=>{
    const lp=hold[k],sx=k?-1:1;
    // punto della mano nello spazio del busto (il fucile ruota attorno a X)
    const T=new THREE.Vector3(gn.position.x+lp[0],gn.position.y+lp[1]*c-lp[2]*sn,gn.position.z+lp[1]*sn+lp[2]*c);
    if(pm.bp>0)T.lerp(new THREE.Vector3(A.position.x+(k?-.06:.05),A.position.y-.6,A.position.z+.55),pm.bp);   // entrambe le mani appoggiate sul riparo
    const S=A.position.clone(),d0=T.clone().sub(S);let d=d0.length();
    const reach=a+b;let sc=1;if(d>reach*.98){sc=Math.min(1.15,d/(reach*.98));d=reach*.98*sc;}
    d=Math.max(d,Math.abs(a-b)+.02);
    const t=d0.clone().normalize();
    const al=Math.acos(Math.max(-1,Math.min(1,(a*a+d*d-b*b)/(2*a*d))));
    const pole=new THREE.Vector3(sx*(.7+.4*pr),-(1-pr),-.25+1.1*pr);pole.sub(t.clone().multiplyScalar(pole.dot(t))).normalize();
    const u=t.clone().multiplyScalar(Math.cos(al)).add(pole.multiplyScalar(Math.sin(al)));
    const E=S.clone().add(u.clone().multiplyScalar(a*sc));
    const f=T.clone().sub(E).normalize();
    A.scale.y=sc;
    A.quaternion.setFromUnitVectors(DN,u);
    Q2.setFromUnitVectors(DN,f);Q.copy(A.quaternion).invert();
    A.userData.el.quaternion.copy(Q.multiply(Q2));
  });
}
function weaponOK(i){return P.w[i]&&P.w[i].own;}
/* pose di corsa (terza persona) per arma: [rot x (+ = bocca in basso), rot y, rot z, x, y, z] */
const SPT=[[-.8,.12,0,-.02,.07,-.03],[.62,.55,-.3,-.03,-.01,-.02],[-.55,.5,.22,-.02,.06,-.03],[.8,.4,-.32,-.03,-.02,-.04]];
function selectWeapon(i){if(!weaponOK(i)){toast(i>0?'Arma bloccata: sbloccala al banco da lavoro':'','warn');return;}if(P.wi===i)return;P.wi=i;P.reload=0;P.fireCd=.25;P.drawT=1;sfx('draw');}
function startReload(){
  const w=WEAPONS[P.wi],ws=P.w[P.wi];if(P.reload>0||ws.mag>=magMax(P.wi)||ws.res<=0||P.resetLock>0)return;
  P.reload=w.reload*(has('a_reload')?.65:1)*MODF.grRl[wm(P.wi,'gr')];P.reloadMax=P.reload;sfx('rl_'+w.id);
}
function useMed(){
  if(P.healT>0)return;if(P.med<=0){toast('Nessuna benda','warn');return;}if(P.hp>=P.hpMax){toast('Salute già al massimo','warn');return;}
  P.med--;P.hp=Math.min(P.hpMax,P.hp+45);P.healT=1.2;sfx('heal');toast('Benda usata  +45','ok');
}
function damagePlayer(d,src){
  if(G.dev&&G.devGod)return;
  if(G.state!=='play'||P.dead)return;if(P.dodge>0||P.vault)return;
  d*=DIFFS[G.diff].dmg;if(window.buzz)window.buzz(d>25?[40,30,40]:22);
  if(has('a_shield')){P.shT=6;if(P.shd>0){const ab=Math.min(P.shd,d);P.shd-=ab;d-=ab;sfx('shield',.5);P.hurt=.2;if(d<=0)return;}}
  P.hp-=d;P.hurt=.4;showFx('fxHurt',.7);sfx('hurt');P.shake=Math.max(P.shake,.35);
  if(P.hp<=0){P.hp=0;die(boss&&boss.state==='active'?(G.act===5?'L\'Esecutore MK-IV ti ha annientato. Zero è caduto.':'Malakor ha cancellato la tua memoria. Zero è caduto.'):'Zero è caduto in battaglia.');}
}
function tryVault(dx,dz){
  for(let dist=.6;dist<=1.2;dist+=.2){
    const px=P.x+dx*dist,pz=P.z+dz*dist,c=blockedBy(px,pz,.2,null,0);
    if(!c)continue;if(!c.low||Math.min(c.w,c.d)>2.4)return false;
    for(let L=dist;L<6;L+=.25){const qx=P.x+dx*L,qz=P.z+dz*L;
      if(!(qx>c.x0-.55&&qx<c.x1+.55&&qz>c.z0-.55&&qz<c.z1+.55)&&!blockedBy(qx,qz,.45,c,0)&&Math.abs(qx)<HALF-1&&Math.abs(qz)<HALF-1){
        P.vault={t:0,sx:P.x,sz:P.z,ex:qx,ez:qz,dur:.62+L*.05};P.stance=0;P.vy=Math.atan2(dx,dz);noise(P.x,P.z,10);MS.vault++;checkMissions();sfx('dodge');return true;}}
    return false;
  }
  return false;
}
function doDodge(mx,mz){
  if(P.dodgeCd>0||P.dodge>0)return;
  P.slide=0;P.dodge=.5;P.dodgeCd=(has('a_dodge')?.7:1.3)+.5;P.dX=mx;P.dZ=mz;P.stance=0;P.vy=Math.atan2(mx,mz);P.roll=.001;noise(P.x,P.z,12);sfx('dodge');for(let i=0;i<5;i++)spawnPart(P.x,.1,P.z,rnd(-2,2),rnd(.5,1.5),rnd(-2,2),rnd(.3,.6),.09,0x8a8478);
}
function fireWeapon(){
  const w=WEAPONS[P.wi],ws=P.w[P.wi];
  ws.mag--;P.fireCd=w.rate;P.exposed=1.6;
  const my=[1.42,1.12,.38][P.stance|0],mx=P.x+sin(P.yaw)*.6,mz=P.z+cos(P.yaw)*.6;
  // punto mirato = quello sotto il mirino; il cecchino buca gli ostacoli di legno (alberi)
  const pierce=w.id==='sniper';
  const ar=traceRay(camPos.x,camPos.y,camPos.z,camDir.x,camDir.y,camDir.z,260,true,pierce);
  const ax=camPos.x+camDir.x*ar.d,ay=camPos.y+camDir.y*ar.d,az=camPos.z+camDir.z*ar.d;
  const mx2=P.x+sin(P.yaw)*.6,mz2=P.z+cos(P.yaw)*.6;
  const MW=muzzleWorld(),mwx=MW.x,mwy=MW.y,mwz=MW.z;   /* i colpi partono dalla bocca della canna */
  let bx=ax-mx2,by=ay-my,bz=az-mz2;const bl=hyp(bx,by,bz)||1;bx/=bl;by/=bl;bz/=bl;
  if(bl<2){bx=camDir.x;by=camDir.y;bz=camDir.z;}
  const moving=hyp(P.vxs,P.vzs)>1;
  const wi_=P.wi,sp=w.spread*(P.aim?.45*MODF.adsSp[wm(wi_,'sg')]:(wm(wi_,'lz')?.7:1))*MODF.brSp[wm(wi_,'br')]*[1,.8,.55][P.stance|0]*(moving?1.7*(wm(wi_,'gr')?.8:1):1)*(P.sprint?2:1),rg=w.range*MODF.brRg[wm(wi_,'br')];
  let hitAny=false,hs=false;
  for(let i=0;i<w.pellets;i++){
    let dx=bx+rnd(-sp,sp),dy=by+rnd(-sp,sp),dz=bz+rnd(-sp,sp);const l=hyp(dx,dy,dz);dx/=l;dy/=l;dz/=l;
    const r=traceRay(mx2,my,mz2,dx,dy,dz,rg,true,pierce);const ex=mx2+dx*r.d,ey=my+dy*r.d,ez=mz2+dz*r.d;
    if(i<4||w.pellets===1)fireTracer(mwx,mwy,mwz,ex,ey,ez,0xffe08a,w.id==='sniper'?520:w.id==='shotgun'?240:380);
    if(r.ent){
      let dm=w.dmg*(has('a_dmg')?1.2:1)*MODF.brDm[wm(wi_,'br')];if(w.pellets>1)dm*=(1-clamp(r.d/rg,0,1)*.75);
      if(r.head)dm*=w.pellets>1?1.4:2.6;
      if(w.id==='sniper'&&r.ent.kind!=='boss')dm=Math.max(dm,r.ent.hp+1);   // cecchino: un colpo, un nemico a terra (anche senza headshot)
      if(r.ent.kind==='boss'){damageBoss(dm,{src:'player'});}else damageEnemy(r.ent,dm,{src:'player',head:r.head,from:P,dist:r.d});
      hitAny=true;if(r.head)hs=true;if(r.ent.state==='dead'){sfxAt('thump',r.ent.x,r.ent.z,.8);if(r.head&&w.pellets===1)G.hitStop=.055;}spark(ex,ey,ez,r.ent.kind==='boss'&&r.ent.shield?0x33d4e4:0xd9402b,4,2.5);
    }else if(r.blocked||r.d<rg){spark(ex,ey,ez,0xd8d0b0,3,2);if(i===0){impactFx(ex,ey,ez);sfxAt('ric',ex,ez,.55);}barrelShot(ex,ez,ey);if(G.act===5)omShot(ex,ey,ez,dm);}
  }
  if(hitAny){const c=$('cross');c.className=hs?'hit hs':'hit';clearTimeout(fireWeapon.t);fireWeapon.t=setTimeout(()=>{c.className='';},hs?180:110);sfx(hs?'head':'hit');
    const sc=$('scope');if(sc.classList.contains('on')){sc.classList.remove('hit','hs');sc.classList.add(hs?'hs':'hit');clearTimeout(fireWeapon.t2);fireWeapon.t2=setTimeout(()=>sc.classList.remove('hit','hs'),hs?260:170);}
    const ac=$('acog');if(ac.classList.contains('on')){ac.classList.remove('hit','hs');ac.classList.add(hs?'hs':'hit');clearTimeout(fireWeapon.t3);fireWeapon.t3=setTimeout(()=>ac.classList.remove('hit','hs'),hs?260:170);}}
  if(w.id==='sniper')setTimeout(()=>{if(G.state==='play')sfx('bolt',.9);},480);   // colpo dell'otturatore
  noise(P.x,P.z,w.noise*(has('m_sil')?.45:1));sfx(w.id,.9);
  P.shake=Math.max(P.shake,w.id==='sniper'?.5:w.id==='shotgun'?.4:.12);
  {const gk=MODF.grRc[wm(wi_,'gr')];P.pitch+=(w.id==='sniper'?.03:w.id==='shotgun'?.02:.006)*gk;P.yaw+=rnd(-.004,.004);
  P.kick=(w.id==='sniper'?1.7:w.id==='shotgun'?1.4:1)*(.5+.5*gk);
  P.rv=(P.rv||0)+({pistol:2.6,rifle:1.7,shotgun:4.2,sniper:5.2})[w.id]*gk;}
  {const rx=-cos(P.yaw),rz=sin(P.yaw),sh=w.id==='shotgun';
   spawnPart(mx2-sin(P.yaw)*.2+rx*.18,my-.02,mz2-cos(P.yaw)*.2+rz*.18,rx*rnd(1.6,2.6)+rnd(-.3,.3),rnd(1.8,3),rz*rnd(1.6,2.6)+rnd(-.3,.3),.9,sh?.07:.045,sh?0xc0392b:0xd9a21b);
   const cx=mx2+rx*1.2,cz=mz2+rz*1.2;setTimeout(()=>{if(G.state==='play')sfxAt('casing',cx,cz,.45);},380+Math.random()*160);
   if(w.id==='sniper'||sh||Math.random()<.3)fxSmoke(mwx,mwy,mwz,.28,false,FXR(1.1,1.8));}
  muzzle.visible=true;muzzle.position.set(.08,1.3,.55+w.len);muzzle.material.rotation=Math.random()*6.283;{const mk=(w.id==='shotgun'?1.15:w.id==='sniper'?1.05:.8)*(.75+Math.random()*.5);muzzle.scale.set(mk,mk,1);}P.muzT=.05;
  if(ws.mag<=0&&ws.res>0)startReload();
}

function addMoveNoise(dt,moving,run){
  P.noiseT-=dt;if(!moving||P.noiseT>0)return;P.noiseT=.45;
  const r=P.stance===2?0:P.stance===1?2.5:run?17:7;if(r>0)noise(P.x,P.z,r);
}
function updatePlayer(dt){
  if(P.dead)return;
  const w=WEAPONS[P.wi],ws=P.w[P.wi];
  if(has('a_shield')){P.shT=(P.shT||0)-dt;if(P.shT<=0&&P.shd<40)P.shd=Math.min(40,P.shd+dt*14);}
  P.fireCd-=dt;P.dodgeCd-=dt;P.hurt=Math.max(0,P.hurt-dt);P.flash=Math.max(0,P.flash-dt);P.resetLock=Math.max(0,P.resetLock-dt);P.healT-=dt;P.exposed=Math.max(0,P.exposed-dt);P.shake=Math.max(0,P.shake-dt*2.2);
  if(keys.ArrowLeft)P.yaw+=1.9*dt;if(keys.ArrowRight)P.yaw-=1.9*dt;if(keys.ArrowUp)P.pitch+=1.2*dt;if(keys.ArrowDown)P.pitch-=1.2*dt;
  P.pitch=clamp(P.pitch,-.75,1.05);
  P.edgeT=(P.edgeT||0)-dt;if(P.edgeT<=0&&(Math.abs(P.x)>HALF-3||Math.abs(P.z)>HALF-3)){P.edgeT=7;toast('Limite della zona: la missione è da un\'altra parte','warn');}
  const sY=sin(P.yaw),cY=cos(P.yaw);
  const fw=clamp((keys.KeyW?1:0)-(keys.KeyS?1:0)+joy.y,-1,1),sd=clamp((keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x,-1,1);
  let mx=fw*sY+sd*-cY,mz=fw*cY+sd*sY;const ml=hyp(mx,mz);if(ml>1){mx/=ml;mz/=ml;}
  const moving=ml>.05;
  P.aim=!!mouse[2]&&!P.vault&&P.dodge<=0;P.aimT=lerp(P.aimT,P.aim?1:0,Math.min(1,dt*10*(wm(P.wi,'gr')>1?1.35:1)));
  if(keys.KeyC&&P.cHold)P.cHoldT=(P.cHoldT||0)+dt;
  P.sprint=!!keys.ShiftLeft&&fw>0&&!P.aim&&P.stance===0&&moving||(!!keys.ShiftRight&&moving&&!P.aim);
  if(keys.ShiftLeft&&moving&&P.stance!==0&&fw>0&&!P.aim)P.stance=0;
  // scavalca / schiva (azione già richiesta da keydown)
  if(P.vault){
    P.vault.t+=dt;const k=Math.min(1,P.vault.t/P.vault.dur),ke=k*k*(3-2*k)*.35+k*.65;P.x=lerp(P.vault.sx,P.vault.ex,ke);P.z=lerp(P.vault.sz,P.vault.ez,ke);P.y=sin(Math.PI*clamp(k*1.05,0,1))*.8;P.vk=k;
    if(k>.8)P.stance=1;
    if(k>=1){P.vault=null;P.vk=null;P.y=0;P.shake=Math.max(P.shake,.18);sfx('thud',.6);}P.vxs=P.vzs=0;
  }else if(P.dodge>0){
    P.dodge-=dt;const k=clamp(1-P.dodge/.5,0,1),ease=k*k*(3-2*k),spd=12.5*(1-k*.7);
    P.roll=Math.max(.001,ease*Math.PI*2);P.y=.12+.24*sin(Math.PI*k);
    moveEnt(P,P.dX*spd*dt,P.dZ*spd*dt,.45);P.vxs=P.dX*spd;P.vzs=P.dZ*spd;P.vy=Math.atan2(P.dX,P.dZ);
    if(P.dodge<=0){P.dodge=0;P.roll=0;P.y=0;P.vxs*=.4;P.vzs*=.4;sfx('thud',.8);P.shake=Math.max(P.shake,.25);for(let i=0;i<6;i++)spawnPart(P.x,.1,P.z,rnd(-2,2),rnd(.5,1.8),rnd(-2,2),rnd(.3,.6),.1,0x8a8478);}
  }else{
    let sp=P.stance===2?1.2:P.stance===1?3.3:P.sprint?7.2:4.3;sp*=(has('a_speed')?1.15:1)*(P.aim?.6:1);
    let ac=moving?9:13;
    if(P.slide>0){P.slide-=dt;const k=Math.max(0,P.slide/.65);sp=2.9+5.6*k*k;mx=P.sX;mz=P.sZ;ac=7;P.vy=Math.atan2(P.sX,P.sZ);
      if(Math.random()<dt*28)spawnPart(P.x,.08,P.z,rnd(-1,1),rnd(.3,1),rnd(-1,1),rnd(.25,.45),.09,0x8a8478);
      if(P.slide<=0){P.slide=0;P.stance=1;}}P.vxs+=(mx*sp-P.vxs)*Math.min(1,dt*ac);P.vzs+=(mz*sp-P.vzs)*Math.min(1,dt*ac);
    moveEnt(P,P.vxs*dt,P.vzs*dt,.45);
    P.vy+=clamp(angDiff(P.yaw,P.vy),-16*dt,16*dt);addMoveNoise(dt,moving,P.sprint);
    P.moved=(moving||P.slide>0)?sp:0;
  }
  // arma
  if(P.reload>0){P.reload-=dt;if(P.reload<=0){const need=magMax(P.wi)-ws.mag,take=Math.min(need,ws.res);ws.mag+=take;ws.res-=take;P.reload=0;}}
  const wantFire=G.unarmed?false:w.auto?!!mouse[0]:fireClick;
  if(wantFire&&P.fireCd<=0&&P.reload<=0&&!P.vault&&P.dodge<=0&&P.resetLock<=0&&P.flash<1.6){
    if(ws.mag>0)fireWeapon();else{sfx('click');if(ws.res>0)startReload();else if(fireClick)toast('Munizioni esaurite','warn');P.fireCd=.25;}
  }
  fireClick=false;
  if(P.muzT>0){P.muzT-=dt;if(P.muzT<=0)muzzle.visible=false;}
  P.runK=lerp(P.runK||0,P.sprint?1:0,Math.min(1,dt*8));P.kick=Math.max(0,(P.kick||0)-dt*9);
  P.armOff=P.runK*.5-P.kick*.12;
  const spd0=hyp(P.vxs,P.vzs);
  /* animazione armi: molla di rinculo, ricarica, estrazione, ondeggiamento da inerzia, respiro, bob di camminata, otturatore del cecchino */
  P.rv=P.rv||0;P.rp=P.rp||0;P.rp+=P.rv*dt;P.rv+=(-P.rp*220-P.rv*15)*dt;P.drawT=Math.max(0,(P.drawT||0)-dt*3.4);
  {const dyw=angDiff(P.yaw,P.pyaw==null?P.yaw:P.pyaw),dpt=P.pitch-(P.ppitch==null?P.pitch:P.ppitch);P.pyaw=P.yaw;P.ppitch=P.pitch;
   const id=Math.max(dt,.001);P.swY=lerp(P.swY||0,clamp(dyw/id*.014,-.14,.14),Math.min(1,dt*9));P.swP=lerp(P.swP||0,clamp(dpt/id*.012,-.1,.1),Math.min(1,dt*9));}
  {const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
   const moveK=clamp(spd0/6,0,1)*(P.aim?.3:1),relP=P.reload>0&&P.reloadMax?1-P.reload/P.reloadMax:0,rl=P.reload>0?sm(0,.16,relP)*(1-sm(.84,1,relP)):0,draw=sm(0,1,P.drawT||0);
   let bolt=0;if(w.id==='sniper'&&P.fireCd>0){const el=w.rate-P.fireCd;bolt=sm(.3,.55,el)*(1-sm(.95,1.15,el));}
   /* arma contro il muro: se davanti c'è un ostacolo vicino la canna viene alzata e ritirata (non attraversa più il muro) */
   {const wl=WEAPONS[P.wi].len,reach=G.fp?(wl*.5+.55+(P.wi===3?.1:0)+.25):(wl*1.6+.6),sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);let d=reach;
    if(!G.unarmed&&!P.dead&&P.dodge<=0&&!P.vault){try{const r=traceRay(P.x,P.y+eyeY()*.85,P.z,sy,0,cy,reach,false,false);d=r&&r.d!=null?r.d:reach;}catch(_){}}
    const tg=clamp((reach-d)/(reach-.35),0,1);P.wk=lerp(P.wk||0,tg,Math.min(1,dt*10));}
   for(let i=0;i<4;i++){const gn=pm.guns[i];gn.visible=(i===P.wi&&!G.unarmed);if(i!==P.wi)continue;
     const br=Math.sin(G.time*1.7)*.004*(P.aim?.4:1);
     const sq=SPT[i],rk=P.runK||0,sb=Math.sin(P.walk)*rk,sb2=Math.sin(P.walk*2)*rk;   /* posa di corsa propria di ogni arma (stile COD) + ondeggiamento a ogni passo */
     gn.rotation.x=sq[0]*rk+sb2*.05-P.kick*.06-P.rp*.17+rl*.55+draw*.95+P.swP*.5+bolt*.06-(P.wk||0)*1.15;
     gn.rotation.y=-P.swY*.6+sq[1]*rk+sb*.05;gn.rotation.z=rl*Math.sin(relP*20)*.03+sq[2]*rk+sb*.06;
     gn.position.z=.2-P.rp*.1-P.kick*.03-bolt*.1+sq[5]*rk-(P.wk||0)*.25;
     gn.userData.oy=br-rl*.11-draw*.28+Math.sin(P.walk*2)*.012*moveK+P.swP*.04+sq[4]*rk+sb2*.016;
     gn.userData.ox=-P.swY*.05+Math.cos(P.walk)*.007*moveK-bolt*.02+sq[3]*rk+Math.cos(P.walk)*.012*rk;}}
  if(spd0>.6&&P.dodge<=0&&!P.vault){const h=Math.atan2(P.vxs,P.vzs);let d=angDiff(h,P.vy),dir=1;if(Math.abs(d)>Math.PI/2){d-=Math.sign(d)*Math.PI;dir=-1;}P.legYaw=lerp(P.legYaw||0,d,Math.min(1,dt*12));P.legDir=dir;}
  else P.legYaw=lerp(P.legYaw||0,0,Math.min(1,dt*10));
  poseHuman(P,P.dodge>0?0:spd0,dt);
  if(!G.unarmed)armIK(pm,pm.guns[P.wi],HID[P.wi]);
  const ph=Math.floor(P.walk/Math.PI);if(ph!==P.stepPh){P.stepPh=ph;if(spd0>1.8&&P.stance===0&&!P.vault&&P.dodge<=0){sfx('step',spd0>6?1:.6);if(spd0>6&&G.act!==2&&G.act!==3)impactFx(P.x,.1,P.z);}}
  {const ty=stairY(P.x,P.z);P.sy=(P.sy||0)+(ty-(P.sy||0))*Math.min(1,dt*16);}
  pm.g.position.set(P.x,P.y+(P.sy||0),P.z);
  // cambio stance verso valori target
  // interazioni
  updateInteract(dt);
  // gate
  updateGateAnim(dt);updateExit(dt);updateCell(dt);
}

/* ============ interazioni, oggetti ============ */
let curInter=null;const KB=()=>G.mode==='mobile'?'<kbd>USA</kbd>':'<kbd>'+kl('us')+'</kbd>';
function pickupItem(it){
  const wi=P.wi;
  if(it.type==='ammo'){for(let i=0;i<4;i++)if(P.w[i].own||i===0)P.w[i].res+=Math.ceil(WEAPONS[i].mag*(i===P.wi?1.2:.7));toast('Munizioni raccolte','ok',AICONS.ammo);}
  else if(it.type==='med'){if(P.med>=5){toast('Non puoi portare altre bende','warn');return false;}P.med++;toast('Benda raccolta  [H] per usarla','ok',GICONS.med);}
  else if(it.type==='token'){P.tokens++;toast('Memory Token raccolto  +1','ok',AICONS.token);sfx('token');}
  else if(it.type==='gren'){const gt=GTYPES.find(q=>q.id===it.sub);P.gren[it.sub]++;toast('Granata raccolta: '+gt.name+(has(gt.sk)?'':' (da sbloccare)'),has(gt.sk)?'ok':'warn',GICONS[gt.id]);}
  else if(it.type==='key'){G.hasKey=true;sfx('unlock');toast('Chiave della cella raccolta! Portala alla cella di Byte e Rook.','ok');playDialog(2,'2.1k');}
  else if(it.type==='wcrate'){const i=WEAPONS.findIndex(q=>q.id===it.sub);P.w[i].res+=WEAPONS[i].mag*2;toast('Munizioni: '+WEAPONS[i].name+(P.w[i].own?'':' (arma da sbloccare)'),P.w[i].own?'ok':'warn',AICONS.wcrate);}
  if(it.type==='intel')readIntel(it);
  if(it.type==='token'||it.type==='intel'){}else if(it.type==='ammo'||it.type==='gren'||it.type==='wcrate')sfx('ammo');else sfx('pick');noise(P.x,P.z,3);
  world.remove(it.g);items.splice(items.indexOf(it),1);return true;
}
function updateInteract(dt){
  if(G.act===0&&interactPress&&bkTermOpen()){bkTermClose();interactPress=false;}
  let best=null,bd=99,txt='',holding=false;
  for(const it of items){const d=hyp(it.x-P.x,it.z-P.z);if(d<1.9&&d<bd){bd=d;best={k:'item',it};}}
  for(const b of benches){const d=hyp(b.x-P.x,b.z-P.z);if(d<3&&d<bd+.5){bd=d;best={k:'bench',b};}}
  if(codeTerm){const d=hyp(codeTerm.x-P.x,codeTerm.z-P.z);if(d<2.6&&d<bd+.5){bd=d;best={k:'code'};}}
  if(gate&&gate.open&&!gate.unlocked){const d=hyp(GATE.x-P.x,GATE.z-1-P.z);if(d<4.2&&d<bd+.5){bd=d;best={k:'door'};}}
  for(const t of terminals){if(t.done)continue;const d=hyp(t.x-P.x,t.z-P.z);if(d<2.8&&d<bd+.5){bd=d;best={k:'term',t};}}
  if(G.act===0||G.act===5)for(const t of BKI){if(t.on&&!t.on())continue;const d=hyp(t.x-P.x,t.z-P.z);if(d<t.r&&d<bd+.5){bd=d;best={k:'bk',t};}}
  curInter=best;
  const pb=$('promptBar'),pbi=pb.firstChild;let show=false,pct=0;
  if(best){
    if(best.k==='item'){const it=best.it,nm={ammo:'Munizioni',med:'Benda',token:'Memory Token',gren:'Granata '+(GTYPES.find(q=>q.id===it.sub)||{}).name,wcrate:'Cassa munizioni: '+((WEAPONS.find(q=>q.id===it.sub)||{}).name),intel:'Fascicolo della Resistenza'}[it.type];txt='<i class="pi">'+icoItem(it.type,it.sub)+'</i>'+KB()+' Raccogli '+nm;}
    else if(best.k==='bench')txt=KB()+' Banco da lavoro (albero abilità)';
    else if(best.k==='code')txt=KB()+(G.codeFound?' Rileggi il codice':' Decifra il terminale');
    else if(best.k==='door')txt=KB()+' Inserisci il codice del portone';
    else if(best.k==='bk')txt=best.t.hold?'Tieni premuto '+KB()+' '+best.t.txt():KB()+' '+best.t.txt();
    else{txt='Tieni premuto '+KB()+' per sabotare il terminale';holding=!!keys.KeyE;}
    if(interactPress){if(best.k==='item')pickupItem(best.it);else if(best.k==='bench')openBench();else if(best.k==='code')readCode();else if(best.k==='door')openKeypad();else if(best.k==='bk'&&!best.t.hold)best.t.act();}
    if(best.k==='term'&&holding){
      const t=best.t;if(!G.sab.started){G.sab.started=true;G.sab.t=300;toast('ALLARME! Completa il sabotaggio prima che arrivino i rinforzi.','bad');noise(t.x,t.z,45);}
      const tech=allies.find(a=>a.role==='tech'&&!a.down&&hyp(a.x-t.x,a.z-t.z)<12);
      t.prog+=dt/(tech?2.6:4);t.noiseT=(t.noiseT||0)-dt;if(t.noiseT<=0){t.noiseT=1;noise(t.x,t.z,26);sfx('term',.8);}
      show=true;pct=t.prog;txt='Sabotaggio in corso'+(tech?' (Byte ti aiuta)':'')+'...';
      if(t.prog>=1){t.done=true;G.sab.done++;t.scr.material=MB(0x4cc24a);t.beam.material=new THREE.MeshBasicMaterial({toneMapped:false,color:0x33d4e4,transparent:true,opacity:.2,depthWrite:false});sfx('mission');
        toast('Terminale sabotato ('+G.sab.done+'/3)','ok');
        if(G.sab.done>=3){boss.shield=false;G.sab.t=null;toast('Lo scudo di Malakor è crollato! Eliminalo!','ok');sfx('boom',.7);explosionFx(boss.x,1.5,boss.z,6,0x33d4e4);}}
    }else if(best.k==='term'){for(const t of terminals)if(t.prog<1&&!t.done)t.prog=Math.max(0,t.prog-dt*.3);}
  }
  if(G.act===0||G.act===5){for(const t of BKI)if(t.hold&&!(best&&best.t===t&&keys.KeyE))t.prog=Math.max(0,(t.prog||0)-dt*.6);
    if(best&&best.k==='bk'&&best.t.hold&&keys.KeyE){const t=best.t;t.prog=(t.prog||0)+dt/t.time;show=true;pct=t.prog;txt=t.txt2;t.nz=(t.nz||0)-dt;if(t.nz<=0){t.nz=1;sfx('term',.8);noise(P.x,P.z,26);}if(t.prog>=1){t.prog=0;t.act();}}}
  interactPress=false;
  const el=$('promptTxt');if(el._h!==txt){el._h=txt;el.innerHTML=txt;}
  pb.style.display=show?'block':'none';if(show)pbi.style.width=Math.round(clamp(pct,0,1)*100)+'%';
}

/* ============ banco da lavoro ============ */
function unlock(id){
  if(has(id))return;
  if(P.tokens<1){$('benchNote').textContent='Ti serve almeno 1 token. Completa missioni o raccogli i Memory Token.';sfx('click');return;}
  P.tokens--;P.sk.add(id);sfx('unlock');
  if(id==='w_rifle'||id==='w_shotgun'||id==='w_sniper'){const i={w_rifle:1,w_shotgun:2,w_sniper:3}[id];P.w[i].own=true;P.w[i].mag=magMax(i);P.w[i].res+=WEAPONS[i].res;}
  if(id==='a_hp'){P.hpMax+=30;P.hp+=30;}
  if(id==='a_shield')P.shd=40;
  if(id.startsWith('g_')){const g=GTYPES.find(q=>q.sk===id);P.gren[g.id]+=1;const idx=GTYPES.indexOf(g);P.gsel=idx;}
  $('benchNote').textContent=SKILLS.find(s=>s.id===id).name+' sbloccata.';
  keepPurchase(1);updateGate();renderBench();
}
let benchTab='sk',benchW=1;
function setBenchTab(t){benchTab=t;$('benchNote').textContent='';for(const b of document.querySelectorAll('#benchTabs button'))b.classList.toggle('on',b.dataset.t===t);renderBench();}
function buyMod(wi,k){
  const sl=MODSLOTS.find(q=>q.k===k),cur=wm(wi,k),nx=sl.lv[cur];if(!nx)return;
  if(!P.w[wi].own){$('benchNote').textContent='Sblocca prima l\'arma nell\'albero abilità.';sfx('click');return;}
  if(P.tokens<nx.c){$('benchNote').textContent='Servono '+nx.c+' token per "'+nx.n+'" (ne hai '+P.tokens+').';sfx('click');return;}
  P.tokens-=nx.c;P.w[wi].m[k]=cur+1;sfx('unlock');
  if(k==='mg'){P.w[wi].mag=Math.min(magMax(wi),P.w[wi].mag+Math.ceil(WEAPONS[wi].mag*(MODF.mag[cur+1]-MODF.mag[cur])));toast('Caricatore: '+P.w[wi].mag+'/'+magMax(wi)+' colpi','ok');}
  $('benchNote').textContent=nx.n+' montato su '+WEAPONS[wi].name+'. Resta montato anche se riprovi il livello.';keepPurchase(nx.c);modRefresh();renderBench();
}
/* anteprima 3D dell'arma nel banco: un secondo renderer piccolo, l'arma gira lentamente e mostra le modifiche montate */
const WP={r:null,cv:null,scene:null,cam:null,obj:null,wi:-1,fail:false,on:false};
function wprevInit(){
  if(WP.r||WP.fail)return !WP.fail;
  try{
    const cv=document.createElement('canvas');cv.id='wprevC';WP.cv=cv;
    WP.r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});WP.r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));WP.r.setClearColor(0x000000,0);
    WP.scene=new THREE.Scene();WP.scene.add(new THREE.HemisphereLight(0xcfe8ff,0x1a1d20,1.1));
    const dl=new THREE.DirectionalLight(0xffffff,1.1);dl.position.set(2,3,2.5);WP.scene.add(dl);
    const dl2=new THREE.DirectionalLight(0x33d4e4,.5);dl2.position.set(-2,1,-2);WP.scene.add(dl2);
    WP.cam=new THREE.PerspectiveCamera(32,1.5,.05,30);
  }catch(e){WP.fail=true;WP.r=null;return false;}
  return true;
}
function wprevSet(wi){
  if(!wprevInit())return;
  try{
    if(WP.obj){WP.scene.remove(WP.obj);WP.obj=null;}
    const src=pm.guns[wi];if(!src)return;
    const o=src.clone(true);o.visible=true;o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);
    o.traverse(n=>{n.castShadow=false;n.receiveShadow=false;});
    const grp=new THREE.Group();grp.add(o);
    const bb=new THREE.Box3().setFromObject(o),c=new THREE.Vector3();bb.getCenter(c);o.position.sub(c);
    const sz=bb.getSize(new THREE.Vector3());WP.size=Math.max(sz.z,sz.y*1.6,.5);
    WP.obj=grp;WP.scene.add(grp);WP.wi=wi;
  }catch(e){WP.fail=true;}
}
function wprevLoop(){
  if(!WP.on||WP.fail||!WP.r||!WP.obj)return;
  if(!$('bench').classList.contains('on')||benchTab!=='mods'){WP.on=false;return;}
  try{
    const cv=WP.cv,w=cv.clientWidth||300,h=cv.clientHeight||200;
    if(cv.width!==Math.round(w*WP.r.getPixelRatio())){WP.r.setSize(w,h,false);WP.cam.aspect=w/h;WP.cam.updateProjectionMatrix();}
    const t=performance.now()/1000,d=WP.size*1.05/Math.tan(WP.cam.fov*Math.PI/360)/1.8+.3;
    WP.obj.rotation.y=Math.sin(t*.5)*.9+.9;   /* oscilla tra vista frontale e laterale */
    WP.cam.position.set(0,d*.22,d);WP.cam.lookAt(0,0,0);
    WP.r.render(WP.scene,WP.cam);
  }catch(e){WP.fail=true;WP.on=false;return;}
  requestAnimationFrame(wprevLoop);
}
function wprevMount(host,wi){
  if(!wprevInit()){host.style.display='none';return;}
  host.appendChild(WP.cv);wprevSet(wi);if(WP.fail){host.style.display='none';return;}
  if(!WP.on){WP.on=true;requestAnimationFrame(wprevLoop);}
}
function renderMods(){
  const box=$('benchCols');box.innerHTML='';box.className='cols mods';
  const wl=document.createElement('div');wl.className='wsel';
  WEAPONS.forEach((w,i)=>{const b=document.createElement('button');b.type='button';const own=P.w[i].own;b.className='wchip'+(i===benchW?' on':'')+(own?'':' lock');
    const nm=['mg','sg','lz','br','gr'].filter(k=>wm(i,k)>0).length;b.innerHTML='<i>'+ICONS[w.id]+'</i><b>'+w.name+'</b>'+(nm?'<u title="Modifiche montate">'+nm+'</u>':'');b.addEventListener('click',()=>{benchW=i;$('benchNote').textContent=own?'':'Arma bloccata: sbloccala nell\'albero abilità.';renderBench();});wl.appendChild(b);});
  box.appendChild(wl);
  const wi=benchW,w=WEAPONS[wi],own=P.w[wi].own,pan=document.createElement('div');pan.className='mpan';
  const st=(l,v)=>'<div><span>'+l+'</span><b>'+v+'</b></div>';
  const mrg=w.range*MODF.brRg[wm(wi,'br')],mdm=w.dmg*MODF.brDm[wm(wi,'br')]*(has('a_dmg')?1.2:1);
  const sp=w.spread*MODF.brSp[wm(wi,'br')];
  pan.innerHTML='<div class="mstat">'+st('Caricatore',magMax(wi))+st('Colpi ora',P.w[wi].mag+' / '+P.w[wi].res)+st('Danno',Math.round(mdm)+(w.pellets>1?' ×'+w.pellets:''))+st('Gittata',Math.round(mrg)+' m')+st('Precisione',Math.max(0,Math.round(100-sp*900))+'%')+st('Ricarica',(w.reload*(has('a_reload')?.65:1)*MODF.grRl[wm(wi,'gr')]).toFixed(1)+' s')+st('Rinculo',Math.round(MODF.grRc[wm(wi,'gr')]*100)+'%')+'</div>';
  for(const sl of MODSLOTS){
    const cur=wm(wi,sl.k),row=document.createElement('div');row.className='mrow';row.innerHTML='<h5>'+sl.name+(cur>0?'<strong class="mon">✔ '+sl.lv[cur-1].n+' montato</strong>':'<strong class="std">di serie</strong>')+'</h5>';
    const lvs=document.createElement('div');lvs.className='lvs';
    const base=document.createElement('div');base.className='node mod'+(cur===0?' own':' off');base.innerHTML='<div class="nt"><b>Di serie<em>'+(cur===0?'MONTATO':'')+'</em></b><span>Nessuna modifica.</span></div>';lvs.appendChild(base);
    sl.lv.forEach((l,j)=>{const b=document.createElement('button');b.type='button';const has_=cur>j,nxt=cur===j;
      b.className='node mod'+(has_?' own':'')+(cur===j+1?' cur':'')+(nxt&&(P.tokens<l.c||!own)?' no':'')+(cur<j?' lockd':'');
      b.innerHTML='<div class="nt"><b>'+l.n+'<em>'+(cur>j?(cur===j+1?'MONTATO':'POSSEDUTO'):l.c+' TOKEN')+'</em></b><span>'+l.d+'</span></div>';
      if(nxt)b.addEventListener('click',()=>buyMod(wi,sl.k));else b.disabled=true;lvs.appendChild(b);});
    row.appendChild(lvs);pan.appendChild(row);}
  const wrap=document.createElement('div');wrap.className='mwrap';
  const prev=document.createElement('div');prev.className='wprev';
  const eq=['mg','sg','lz','br','gr'].filter(k=>wm(wi,k)>0).length;
  const mlist=MODSLOTS.filter(sl=>wm(wi,sl.k)>0).map(sl=>'<li><em>'+sl.name+'</em> '+sl.lv[wm(wi,sl.k)-1].n+'</li>').join('');
  prev.innerHTML='<div class="wpc"></div><div class="wpt"><b>'+w.name+'</b><span>'+(eq?eq+(eq===1?' modifica montata':' modifiche montate'):'Nessuna modifica montata')+'</span></div>'+(mlist?'<ul class="wpl">'+mlist+'</ul>':'');
  wrap.appendChild(prev);wrap.appendChild(pan);box.appendChild(wrap);wprevMount(prev.querySelector('.wpc'),wi);
}
function tokInfoRefresh(){
  const nT=items.filter(i=>i.type==='token'&&!i.gone&&!i.taken).length,defs=curDefs(),nM=defs.filter((d,i)=>!mdone[i]).length;
  const p=[];if(nT>0)p.push('Memory Token ancora da raccogliere in questo livello: '+nT);if(nM>0)p.push('missioni ancora da completare: '+nM);
  $('tokInfoNow').textContent=p.length?'Ne hai '+P.tokens+'. '+p.join(' · ')+'.':'Ne hai '+P.tokens+'. In questo livello non ci sono altri token da ottenere.';
}
function renderBench(){
  $('benchTok').textContent=P.tokens;tokInfoRefresh();
  if(benchTab==='mods'){renderMods();return;}
  $('benchCols').className='cols';
  const cats=['Armi','Granate','Abilità e mod'],box=$('benchCols');box.innerHTML='';
  for(const c of cats){
    const col=document.createElement('div');col.className='col';col.innerHTML='<h4>'+c+'</h4>';
    for(const s of SKILLS.filter(q=>q.cat===c)){
      const b=document.createElement('button');b.type='button';const own=has(s.id);
      b.className='node'+(own?' own':(P.tokens<1?' no':''));
      b.innerHTML='<i class="ni '+(s.cat==='Granate'?'g':s.cat==='Armi'?'w':'a')+'">'+SKICON[s.id]()+'</i><div class="nt"><b>'+s.name+'<em>'+(own?'SBLOCCATA':'1 TOKEN')+'</em></b><span>'+s.desc+'</span></div>';
      if(!own)b.addEventListener('click',()=>unlock(s.id));
      col.appendChild(b);
    }
    box.appendChild(col);
  }
  const need=G.act===1?'Per passare all\'atto successivo servono 5 missioni completate e almeno 3 granate sbloccate ('+Math.min(3,gUnlocked())+'/3).':'';
  if(!$('benchNote').textContent||$('benchNote').textContent.indexOf('sbloccata')<0)$('benchNote').textContent=need;
}
function openBench(){
  if(G.state!=='play')return;G.state='bench';$('benchNote').textContent='';{const wo=P.w[P.wi]&&P.w[P.wi].own?P.wi:1;benchW=wo;}
  try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}
  benchTab='sk';{const ti=$('tokInfo');let seen=false;try{seen=localStorage.getItem('ror-tokinfo')==='1';}catch(_){}ti.classList.toggle('shut',seen&&G.act!==1);$('tokInfoBtn').setAttribute('aria-expanded',String(!ti.classList.contains('shut')));$('tokInfoBtn').lastChild.textContent=ti.classList.contains('shut')?'Mostra':'Nascondi';}for(const b of document.querySelectorAll('#benchTabs button'))b.classList.toggle('on',b.dataset.t==='sk');renderBench();$('bench').classList.add('on');sfx('bench');
}
function closeBench(){
  if(G.state!=='bench')return;$('bench').classList.remove('on');G.state='play';for(const k in keys)keys[k]=false;mouse[0]=mouse[2]=false;
  ensureLock();
}
