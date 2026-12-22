/* ======================================================================
   PROLOGO · LA PISTA D'IMBARCO
   Il portellone del bunker dà su un'uscita coperta che sbuca all'aperto: piazzale, aereo,
   recinzione, torre di controllo, hangar lontani, pista con luci, foresta e montagne al tramonto.
   ====================================================================== */
const PIA={o:null};
/* unisce tante forme (scatole, coni…) in UN solo mesh con colori per vertice: centinaia di alberi = una sola chiamata di disegno */
function pMerge(parts){
  const pos=[],nor=[],col=[],idx=[];let off=0;const c=new THREE.Color();
  for(const p of parts){const g=p.g,pa=g.attributes.position.array,na=g.attributes.normal.array,ia=g.index?g.index.array:null,n=pa.length/3;c.setHex(p.c);
    const cs=Math.cos(p.ry||0),sn=Math.sin(p.ry||0);
    for(let i=0;i<n;i++){const x=pa[i*3]*p.sx,y=pa[i*3+1]*p.sy,z=pa[i*3+2]*p.sz;pos.push(p.x+x*cs+z*sn,p.y+y,p.z-x*sn+z*cs);
      const nx=na[i*3],nz=na[i*3+2];nor.push(nx*cs+nz*sn,na[i*3+1],-nx*sn+nz*cs);const sh=.88+((i*7+off)%5)*.035;col.push(c.r*sh,c.g*sh,c.b*sh);}
    if(ia)for(let i=0;i<ia.length;i++)idx.push(ia[i]+off);else for(let i=0;i<n;i++)idx.push(i+off);
    off+=n;}
  const bg=new THREE.BufferGeometry();
  bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));bg.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nor),3));bg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(col),3));
  bg.setIndex(idx);
  const m=new THREE.Mesh(bg,new THREE.MeshLambertMaterial({vertexColors:true}));m.frustumCulled=false;return m;
}
function bkAirBuild(SOL,D,GL,PL){
  const W=world,R=(a,b)=>a+Math.random()*(b-a),mob=G.mode==='mobile';
  const cone=new THREE.ConeGeometry(1,1,6,1),cone5=new THREE.ConeGeometry(1,1,5,1),bxg=new THREE.BoxGeometry(1,1,1);
  const gl=(c,x,y,z,sx,sy,sz)=>{const m=mesh(geoBox,MB(c),x,y,z,sx,sy,sz,W);m.castShadow=false;return m;};
  const flat=(c,x,z,w,d,y,mt)=>{const m=new THREE.Mesh(geoPlane,mt||M(c));m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);m.position.set(x,y,z);m.receiveShadow=true;W.add(m);return m;};
  /* terreno: erba tutt'intorno, asfalto sul piazzale e sulla pista */
  flat(0x59603f,230,0,420,640,.012);
  const am=groundMat(4,false,null,ACTS[4]),mkA=(w,d)=>{const m=am.clone();if(am.map){m.map=am.map.clone();m.map.needsUpdate=true;m.map.repeat.set(am.map.repeat.x*w/520,am.map.repeat.y*d/520);}return m;};
  flat(0,63,0,41,60,.03,mkA(41,60));flat(0,170,0,200,26,.03,mkA(200,26));flat(0,43.6,0,8,12.6,.032,mkA(8,12.6));
  {const gl2=[],GC=[0x5d8a45,0x4f7a3a,0x6f9a4c,0x7a8a44,0x486a34];   /* erba alta che ondeggia ai lati del piazzale e della pista */
   for(let i=0;i<(mob?500:1800);i++){const x=R(46,240),z=(Math.random()<.5?-1:1)*R(15,46);if(x<84&&Math.abs(z)<31)continue;gl2.push([x,z,R(.35,.8),R(0,6.28),GC[i%5]]);}
   grassField(gl2,W);
   const bl=[],fl=[],FLC=[0xd9402b,0xf1c232,0xf4efe6,0xc060d0,0xff8a3c,0x6fa8ff];
   for(let i=0;i<(mob?60:220);i++){const x=R(46,240),z=(Math.random()<.5?-1:1)*R(15,46);if(x<84&&Math.abs(z)<31)continue;bl.push([x,z,R(.6,1.4),GC[i%5]]);}
   for(let i=0;i<(mob?150:520);i++){const cx=R(46,240),cz=(Math.random()<.5?-1:1)*R(15,46);if(cx<84&&Math.abs(cz)<31)continue;for(let k=0;k<3;k++)fl.push([cx+R(-.7,.7),cz+R(-.7,.7),R(.25,.5),FLC[(i+k*2)%6]]);}
   bushField(bl,W);flowerField(fl,W);}
  for(let z=-26;z<=26;z+=13)gl(0xd9a336,50,.05,z,.2,.01,6);                     /* segni di parcheggio sul piazzale */
  for(let x=47;x<=80;x+=6)gl(0xd9a336,x,.05,-22,3,.01,.2);
  for(let x=96;x<=266;x+=14)gl(0xf1ead6,x,.05,0,6,.01,.4);                      /* mezzeria della pista */
  for(let x=90;x<=270;x+=12)for(const s of[-1,1]){gl(0xfff0c8,x,.12,s*13.4,.35,.2,.35);}
  /* uscita coperta: soffitto, lampade, segnaletica */
  const ct=tcache('ceil5',()=>ceilTex(BK));
  {const m=new THREE.Mesh(geoPlane,new THREE.MeshLambertMaterial({map:ct}));m.rotation.x=Math.PI/2;m.scale.set(5.6,12.8,1);m.position.set(41.2,BKH,0);W.add(m);}
  D(0x30353a,41.2,BKH+.25,0,6.2,.5,13.6);
  for(const x of[39.6,41.2,42.8])GL(0xdff6ff,x,BKH-.06,0,.24,.06,3.4);
  PL(0xdfeaf2,.6,16,41,4.3,0);
  for(const s of[-1,1]){D(0x2d3236,43.3,2.7,s*6.55,.5,5.4,.5);D(0xd9a21b,43.3,.9,s*6.28,.3,.5,.02);}
  D(0x2d3236,43.4,BKH+.1,0,.5,.7,13.4);
  {const mk=(tx,x,ry,w,h,y)=>{const m=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({map:tx,toneMapped:false}));m.scale.set(w,h,1);m.position.set(x,y,0);m.rotation.y=ry;W.add(m);};
   mk(omHomeSign('USCITA · PISTA','L\'AEREO TI ASPETTA',1024,256),43.05,-Math.PI/2,5.2,1.3,4.55);
   mk(omHomeSign('BASTIONE','ACCESSO PISTA D\'IMBARCO',1024,256),38.7,Math.PI/2,6.4,1.6,9.5);}
  /* piazzale: lampioni, sacchi di sabbia, containers, bidoni, ruote */
  const poles=[[48,-22],[48,22],[78,-22],[78,22],[63,-29],[63,29]];
  const parts=[];
  const P_=(g,c,x,y,z,sx,sy,sz,ry)=>parts.push({g,c,x,y,z,sx,sy,sz,ry});
  for(const [x,z] of poles){P_(bxg,0x4a5056,x,4.5,z,.25,9,.25);P_(bxg,0x4a5056,x,9.1,z+(z<0?.5:-.5),.3,.3,1.4);gl(0xfff0c8,x,8.9,z+(z<0?1.0:-1.0),.9,.25,.5);}
  if(BKX.hli){BKX.hli[1].position.set(66,9,-18);BKX.hli[2].position.set(66,9,18);BKX.hli[0].position.set(54,9,0);}
  SOL(78,-26,6,2.5,2.6,0x3a5a6a);SOL(78,-23.2,6,2.5,2.6,0x6a4a3a);SOL(78.5,24.5,6,2.5,2.6,0x4a5a3a);
  for(let i=0;i<7;i++)P_(bxg,0x8a7a5a,44.5+i*1.1,.3,28.8,1,.6,.5,0);                /* muretto di sacchi */
  for(let i=0;i<5;i++)P_(bxg,0x8a7a5a,56+i*1.1,.3,-29,1,.6,.5,0);
  for(const [x,z] of[[70,-27],[72,-27.6],[54,27],[55.2,27.4]]){P_(cone,0x1a1c1e,x,.3,z,.6,.6,.6,0);P_(bxg,0x1a1c1e,x,.12,z,.9,.24,.9,0);}
  /* recinzione: rete metallica trasparente + montanti, con collisione */
  const ft=tcache('fenceT',()=>{const t=paint(64,64,c=>{c.strokeStyle='rgba(190,196,200,.95)';c.lineWidth=2.2;for(let i=-64;i<=128;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i+64,64);c.stroke();c.beginPath();c.moveTo(i+64,0);c.lineTo(i,64);c.stroke();}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;});
  const fence=(x0,z0,x1,z1)=>{const len=Math.hypot(x1-x0,z1-z0),mt=new THREE.MeshLambertMaterial({map:ft.clone(),transparent:true,alphaTest:.35,side:THREE.DoubleSide});mt.map.needsUpdate=true;mt.map.repeat.set(len/1.3,2.6);
    const m=new THREE.Mesh(geoPlane,mt);m.scale.set(len,3.4,1);m.position.set((x0+x1)/2,1.7,(z0+z1)/2);m.rotation.y=Math.atan2(-(z1-z0),x1-x0)||0;W.add(m);
    const n=Math.round(len/6);for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;P_(bxg,0x6b7075,x,1.8,z,.16,3.6,.16,0);}
    P_(bxg,0x6b7075,(x0+x1)/2,3.5,(z0+z1)/2,Math.abs(x1-x0)||.12,.1,Math.abs(z1-z0)||.12,0);
    addBox((x0+x1)/2,(z0+z1)/2,Math.abs(x1-x0)+.3,Math.abs(z1-z0)+.3,3.4,null,false);};
  fence(38.6,-30,84,-30);fence(38.6,30,84,30);fence(84,-30,84,30);
  /* torre di controllo, hangar, antenna, manica a vento */
  P_(bxg,0x6a6f74,118,13,-6,5,26,5,0);P_(bxg,0x3a4a52,118,28,-6,11,4,11,0);P_(bxg,0x2a2f34,118,30.6,-6,12.5,1.2,12.5,0);gl(0xffd27a,118,28,-6,11.2,1.6,11.2);
  P_(bxg,0x66717a,125,8,48,44,16,26,0);P_(bxg,0x242a2e,102.8,6,48,.4,12,18,0);P_(bxg,0x66717a,128,8,-52,44,16,26,0);P_(bxg,0x242a2e,105.8,6,-52,.4,12,18,0);
  P_(bxg,0x4a5056,98,16,60,.8,32,.8,0);gl(0xff3a2a,98,32.4,60,.9,.9,.9);
  P_(bxg,0x4a5056,80,3.2,-28.5,.15,6.4,.15,0);P_(cone5,0xff8a30,80.6,6,-28.5,.5,1.6,.5,Math.PI/2);
  /* alture lontane, montagne e foresta */
  const bar=[0x4a4e5a,0x555a66,0x3e4452];
  for(let i=0;i<16;i++){const a=-1.35+i*.17+R(-.05,.05),d=215+R(0,35),h=R(55,105),r=R(55,95);P_(cone5,bar[i%3],38+Math.cos(a)*d*.9+90,0,Math.sin(a)*d,r,h,r,R(0,6));if(h>80)P_(cone5,0xe8e4dc,38+Math.cos(a)*d*.9+90,h*.76,Math.sin(a)*d,r*.28,h*.26,r*.28,0);}
  for(let i=0;i<14;i++){const z=-200+i*31+R(-8,8),x=R(150,210);P_(cone5,0x2f3b2a,x,0,z,R(30,50),R(12,22),R(30,50),R(0,6));}
  const nT=mob?120:260,gr=[0x2f4a2a,0x3a5632,0x274022,0x34502b];
  for(let i=0;i<nT;i++){let x,z,tries=0;do{x=R(18,240);z=R(-220,220);tries++;}while(((Math.abs(z)<38&&x<100)||(Math.abs(z)<24&&x<290)||(x<94&&Math.abs(z)<40)||(x<60&&Math.abs(z)<44))&&tries<20);
    if(Math.abs(z)<38&&x<100)continue;const h=R(7,14),c=gr[i%4],s=h/10;
    P_(bxg,0x4a3626,x,1.3*s,z,.55*s,2.6*s,.55*s,0);P_(cone,c,x,2.4*s+h*.24,z,2.4*s,h*.46,2.4*s,0);P_(cone,c,x,2.4*s+h*.5,z,1.9*s,h*.42,1.9*s,0);P_(cone,c,x,2.4*s+h*.74,z,1.35*s,h*.38,1.35*s,0);}
  const sc=pMerge(parts);sc.castShadow=false;W.add(sc);
  /* soldati della Resistenza di guardia accanto all'aereo (fermi, non solidi): divisa verde militare, fascia ciano al posto di quella rossa del Reset */
  if(typeof makeHuman==='function'){let n=0;const SK=[0xcf9f84,0x8f634a,0xb98a6c,0xd7b08f,0x7a523c,0xc6a38c];
    for(const [x,z,ry] of[[46.6,-4.6,1.5],[47.7,5.2,1.6],[52,-11.5,2.2],[53.6,-10.2,2.4],[56,13.4,-2.4],[57.4,14.6,-2.1]]){
      const m=makeHuman({kind:'grunt',pants:0x3a4a30,cloth:0x4a5a3a,vest:0x2b3326,arm:0x4a5a3a,skin:SK[n%6],helmet:0x3d4a30,visor:0x33d4e4,boots:0x1a1c1b,gun:0x22262a});n++;
      m.g.traverse(o=>{if(!o.isMesh||!o.material||!o.material.color)return;const h=o.material.color.getHex();if(h===0xb02a22)o.material=M(0x2e8fa0);else if(h===0xd9402b)o.material=MB(0x33d4e4);});
      m.g.position.set(x,0,z);m.g.rotation.y=ry;m.armL.rotation.set(-1.2,.35,0);m.armR.rotation.set(-1.35,-.15,0);W.add(m.g);}}
  /* luce e cielo del tramonto: dentro il bunker restano quelli di prima, fuori sfumano */
  const A=ACTS[4];
  PIA.o={k:-1,bg0:RAWC(BK.sky),bg1:RAWC(0x7d5642),hc0:new THREE.Color(0xbfd6e0),hc1:new THREE.Color(A.hemiS),hg0:new THREE.Color(0x1a1c20),hg1:new THREE.Color(A.hemiG),sc0:new THREE.Color(0xcfe8ff),sc1:new THREE.Color(A.sunC),sd:skySunV(4)};
  skySet(4);
}
function bkAirUpdate(){
  const A=PIA.o;if(!A||G.act!==0)return;
  const t=clamp((P.x-40)/6,0,1),k=t*t*(3-2*t);if(Math.abs(k-A.k)<.003)return;A.k=k;
  scene.background.copy(A.bg0).lerp(A.bg1,k);if(scene.fog){scene.fog.color.copy(scene.background);scene.fog.density=.013+(.0065-.013)*k;}
  hemi.color.copy(A.hc0).lerp(A.hc1,k);hemi.groundColor.copy(A.hg0).lerp(A.hg1,k);hemi.intensity=.72+(.75-.72)*k;
  sun.color.copy(A.sc0).lerp(A.sc1,k);sun.intensity=.12+(1.0-.12)*k;renderer.toneMappingExposure=1.15+(1.05-1.15)*k;G.sunDir=k>.5?A.sd:SUNDEF;
}
