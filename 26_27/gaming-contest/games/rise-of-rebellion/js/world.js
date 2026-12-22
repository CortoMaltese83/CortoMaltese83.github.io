'use strict';
/* ====== world.js — Generazione di scenari: città, palazzo, piani interni ====== */
/* ============ generazione scenario ============ */
let winBase=null,addItemFn=null;

/* ============ erba: ciuffi di fili sottili che ondeggiano al vento ============ */
const GU={value:0};   /* tempo per il vento, aggiornato a ogni frame */
let _gGeo=null,_gMat=null;
function grassGeo(){
  if(_gGeo)return _gGeo;
  const pos=[],col=[],nor=[],idx=[];let rs=48271;const rn=()=>{rs=(rs*16807)%2147483647;return rs/2147483647;};
  for(let b=0;b<7;b++){
    const a=rn()*6.283,r=rn()*.16,bx=Math.cos(a)*r,bz=Math.sin(a)*r,face=rn()*3.1416,hh=.55+rn()*.55,lean=(rn()-.5)*.5,w=.05+rn()*.03,br=.85+rn()*.3;
    const fx=Math.cos(face),fz=Math.sin(face),lx=-fz,lz=fx,v0=pos.length/3;
    const lv=[[0,w,0],[.55*hh,w*.7,.55*.55],[hh,0,1]];   /* altezza, metà larghezza, quota di curvatura */
    for(let k=0;k<3;k++){const y=lv[k][0],ww=lv[k][1],c=lean*lv[k][2]*lv[k][2],cx=bx+lx*c,cz=bz+lz*c,sh=br*(.38+.62*(y/hh));
      const n=k<2?2:1;for(let s=0;s<n;s++){const sg=n===1?0:(s?1:-1);pos.push(cx+fx*ww*sg,y,cz+fz*ww*sg);col.push(sh*.9,sh,sh*.8);nor.push(0,1,0);}}
    idx.push(v0,v0+1,v0+2,v0+1,v0+3,v0+2,v0+2,v0+3,v0+4);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pos),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(col),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nor),3));g.setIndex(idx);
  return _gGeo=g;
}
function grassMat(){
  if(_gMat)return _gMat;
  const m=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{
    sh.uniforms.uT=GU;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n  vec3 ip=vec3(0.0);\n#ifdef USE_INSTANCING\n  ip=instanceMatrix[3].xyz;\n#endif\n  float hh=position.y,ph=uT*1.6+ip.x*.29+ip.z*.21,gu=sin(uT*.55+ip.x*.045+ip.z*.037)*.5+.5;\n  float sw=(sin(ph)+sin(ph*2.3+1.7)*.4)*(.06+.14*gu);\n  transformed.x+=sw*hh*hh;transformed.z+=cos(ph*.8+.6)*.07*hh*hh*(.4+gu);');
  };
  m.customProgramCacheKey=()=>'grassWind';
  return _gMat=m;
}
/* list: [x,z,altezza,rotazione,colore]; crea un unico InstancedMesh */
function grassField(list,parent){
  if(!list.length||!THREE.InstancedMesh)return null;
  const im=new THREE.InstancedMesh(grassGeo(),grassMat(),list.length),o=new THREE.Object3D(),cl=new THREE.Color();
  list.forEach((p,i)=>{const h=p[2];o.position.set(p[0],0,p[1]);o.scale.set(h*1.1,h,h*1.1);o.rotation.set(0,p[3],0);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,cl.setHex(p[4]));});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.frustumCulled=false;im.castShadow=false;im.receiveShadow=false;
  parent.add(im);return im;
}

/* ============ cespugli (masse sfaccettate) e fiori selvatici, istanziati ============ */
let _bshGeo=null;
function bushField(list,parent){   /* list: [x,z,raggio,colore] */
  if(!list.length||!THREE.InstancedMesh)return null;
  if(!_bshGeo){_bshGeo=new THREE.IcosahedronGeometry(1,1);const p=_bshGeo.attributes&&_bshGeo.attributes.position;let rs=777;const rn=()=>{rs=(rs*16807)%2147483647;return rs/2147483647;};
    if(p){for(let i=0;i<p.count;i++){const k=.82+rn()*.36;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.8,p.getZ(i)*k);}_bshGeo.computeVertexNormals();}}
  const im=new THREE.InstancedMesh(_bshGeo,new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),list.length*3),o=new THREE.Object3D(),cl=new THREE.Color();let n=0;
  list.forEach((p,i)=>{const r=p[2];for(let k=0;k<3;k++){const a=k*2.1+i,d=k?r*.55:0,rr=k?r*.62:r;o.position.set(p[0]+Math.cos(a)*d,rr*.62,p[1]+Math.sin(a)*d);o.scale.set(rr,rr,rr);o.rotation.set(0,a,0);o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n,cl.setHex(p[3]).multiplyScalar(.92+k*.08));n++;}});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.frustumCulled=false;im.castShadow=false;im.receiveShadow=false;parent.add(im);return im;
}
let _flGeo=null,_stGeo=null;
function flowerField(list,parent){   /* list: [x,z,altezza,colore] */
  if(!list.length||!THREE.InstancedMesh)return null;
  if(!_flGeo){_flGeo=new THREE.OctahedronGeometry(1,0);_stGeo=new THREE.BoxGeometry(1,1,1);}
  const hd=new THREE.InstancedMesh(_flGeo,new THREE.MeshLambertMaterial({color:0xffffff,emissive:0x221a10}),list.length),st=new THREE.InstancedMesh(_stGeo,new THREE.MeshLambertMaterial({color:0x3f6a30}),list.length),o=new THREE.Object3D(),cl=new THREE.Color();
  list.forEach((p,i)=>{const h=p[2];o.position.set(p[0],h/2,p[1]);o.scale.set(.025,h,.025);o.rotation.set(0,0,0);o.updateMatrix();st.setMatrixAt(i,o.matrix);
    o.position.set(p[0],h,p[1]);const s=.07+(i%3)*.018;o.scale.set(s,s*.65,s);o.rotation.set(0,i,0);o.updateMatrix();hd.setMatrixAt(i,o.matrix);hd.setColorAt(i,cl.setHex(p[3]));});
  for(const m of[hd,st]){m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=false;parent.add(m);}
  if(hd.instanceColor)hd.instanceColor.needsUpdate=true;return hd;
}

function winTex(){
  if(winBase)return winBase;
  const cv=document.createElement('canvas');cv.width=128;cv.height=128;const g=cv.getContext('2d');
  g.fillStyle='#ffffff';g.fillRect(0,0,128,128);
  for(let i=0;i<60;i++){g.fillStyle='rgba(0,0,0,'+(Math.random()*.08)+')';g.fillRect(Math.random()*128,Math.random()*128,rnd(6,30),rnd(4,24));}
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=Math.random()<.14?'#ffe3a0':(Math.random()<.2?'#3a454c':'#1b2328');g.fillRect(x*32+7,y*32+8,18,20);}
  winBase=mkTex(cv,false,0);winBase.wrapS=winBase.wrapT=THREE.RepeatWrapping;return winBase;
}
/* una texture per ogni coppia di ripetizioni (invece di una per edificio): meno memoria GPU e meno upload */
const _bmTex=new Map();
function bldMat(color,w,h){const rx=Math.max(1,Math.round(w/5)),ry=Math.max(1,Math.round(h/5)),k=rx+'_'+ry+'_'+GFXQ;let t=_bmTex.get(k);
  if(!t){t=winTex().clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.needsUpdate=true;_bmTex.set(k,t);}
  return new THREE.MeshLambertMaterial({color,map:t});}
let groundTex=null;
function getGround(){
  if(groundTex)return groundTex;
  const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');g.fillStyle='#ffffff';g.fillRect(0,0,128,128);
  for(let i=0;i<500;i++){const v=200+Math.random()*55|0;g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(Math.random()*128,Math.random()*128,2,2);}
  g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;for(let i=0;i<5;i++){g.beginPath();g.moveTo(Math.random()*128,Math.random()*128);g.lineTo(Math.random()*128,Math.random()*128);g.stroke();}
  groundTex=mkTex(cv,false,0);groundTex.wrapS=groundTex.wrapT=THREE.RepeatWrapping;groundTex.repeat.set(70,70);return groundTex;
}
function addBox(cx,cz,w,d,h,material,low){
  if(material&&material.bt)BT[material.bt].box(cx,h/2,cz,w,h,d,material.col,material.o);
  else if(material){const m=new THREE.Mesh(geoBox,material);m.scale.set(w,h,d);m.position.set(cx,h/2,cz);m.castShadow=true;m.receiveShadow=true;world.add(m);}
  const c={x0:cx-w/2,x1:cx+w/2,z0:cz-d/2,z1:cz+d/2,h,low:!!low,cx,cz,w,d};cols.push(c);return c;
}
function inCol(x,z,m){for(const c of cols)if(x>c.x0-m&&x<c.x1+m&&z>c.z0-m&&z<c.z1+m)return true;return false;}
function freeSpot(minFrom,margin){
  for(let i=0;i<200;i++){const x=sr(-HALF+6,HALF-6),z=sr(-HALF+6,HALF-6);
    if(inCol(x,z,margin||2.5))continue;
    if(G.cell&&Math.abs(x-G.cell.x)<9&&Math.abs(z-G.cell.z)<9)continue;   // mai dentro (o vicino) alla cella di Byte e Rook
    if(minFrom&&hyp(x-P.x,z-P.z)<minFrom)continue;
    return{x,z};}
  return{x:0,z:0};
}
let DEC=false,lamps=[],carFires=[],blds=[],_gt=null;
function glowTex(){if(_gt)return _gt;const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.35,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return _gt=mkTex(cv,false,0);}
const dcm=(c,x,y,z,sx,sy,sz,rx,rz)=>{const m=new THREE.Mesh(geoBox,M(c));m.scale.set(sx,sy,sz);m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(rz)m.rotation.z=rz;m.castShadow=true;world.add(m);return m;};
const dcc=(c,x,y,z,r,h,ax)=>{const m=new THREE.Mesh(geoCyl,M(c));m.scale.set(r,h,r);m.position.set(x,y,z);if(ax==='x')m.rotation.z=Math.PI/2;else if(ax==='z')m.rotation.x=Math.PI/2;m.castShadow=true;world.add(m);return m;};
const dcmB=(c,x,y,z,sx,sy,sz,rx,rz,B)=>{(B||BT.det).boxR(x,y,z,sx,sy,sz,c,rx||0,0,rz||0);};
const dccB=(c,x,y,z,r,h,ax,B)=>{(B||BT.det).prism(x,y,z,r,h,ax,c,10);};
const jc=(hex,a)=>{const j=1+(GR()-.5)*(a==null?.22:a);return mulc(hex,j,j*(.97+GR()*.06),j);};
function lowWall(x,z,len,horiz){
  const wc=jc(DEC?0x9a9d96:0x8c8f89);
  const c=horiz?addBox(x,z,len,.55,1.05,{bt:'det',col:wc},true):addBox(x,z,.55,len,1.05,{bt:'det',col:wc},true);
  if(DEC){
    const L=horiz?len:.55,D=horiz?.55:len;
    dcmB(0xb4b6ae,x,1.09,z,L+.1,.1,D+.1);                         // cappello in cemento
    dcmB(0x77796f,x,.12,z,L+.14,.24,D+.14);                       // zoccolo
    const n=Math.floor(len/1.1);                                  // bande di avvertimento giallo/nere
    for(let i=0;i<n;i++){const o=-len/2+.55+i*1.1,col=i%2?0x1c1c1c:0xd9a21b;
      if(horiz){dcmB(col,x+o,.62,z+.285,.5,.22,.02);dcmB(col,x+o,.62,z-.285,.5,.22,.02);}else{dcmB(col,x+.285,.62,z+o,.02,.22,.5);dcmB(col,x-.285,.62,z+o,.02,.22,.5);}}
    if(srnd()<.6)dcmB(0x4a5e38,x+sr(-len/3,len/3)*(horiz?1:0),1.16,z+sr(-len/3,len/3)*(horiz?0:1),.5,.06,.4); // muschio
  }
  return c;
}
function crates(x,z){const n=1+(srnd()*3|0);for(let i=0;i<n;i++){const cx=x+i*1.25,cz=z+(i%2)*.4;addBox(cx,cz,1.15,1.15,1.05,{bt:'det',col:jc(DEC?0x8a6238:0x7e5c37)},true);
  if(DEC){dcmB(0x3b2a18,cx,.2,cz,1.19,.1,1.19);dcmB(0x3b2a18,cx,.9,cz,1.19,.1,1.19);
    for(const[a,b]of[[.55,.55],[-.55,.55],[.55,-.55],[-.55,-.55]])dcmB(0x2e2214,cx+a,.52,cz+b,.1,1.07,.1);
    dcmB(0xa87a45,cx,1.07,cz,1.0,.04,1.0);dcmB(srnd()<.5?0xd9a21b:0xc9c4b4,cx+.1,1.1,cz-.05,.38,.02,.2);} // coperchio e stencil
}}
function car(x,z,horiz){const burn=DEC&&srnd()<.42;const col=burn?0x24211f:pick([0x6b3b2e,0x3c4a52,0x58584a,0x4a3d52]);
  const w=horiz?4.3:1.9,d=horiz?1.9:4.3;addBox(x,z,w,d,1.5,null,false);
  const cc=burn?mulc(col,1,1,1):jc(col,.16),W=1.9,Lc=4.3,D=BT.det,GL=BT.glow;
  // u = lungo l'auto, v = di traverso (si adatta all'orientamento)
  const A=(u,y,v,lu,sy,lv,c,B)=>(B||D).box(x+(horiz?u:v),y,z+(horiz?v:u),horiz?lu:lv,sy,horiz?lv:lu,c);
  A(0,.63,0,Lc,.8,W,cc);                                               // scocca
  A(-.1,1.36,0,2.35,.62,1.66,burn?0x0c0d0e:0x2a3a44);                   // abitacolo / vetri
  A(-.1,1.72,0,2.4,.09,1.72,cc);                                        // tettuccio
  A(-.1+1.2,1.34,0,.07,.6,1.5,mulc(col,.55,.55,.55));A(-.1-1.2,1.34,0,.07,.6,1.5,mulc(col,.55,.55,.55)); // montanti
  A(0,.4,0,Lc+.1,.22,W-.1,0x222426);                                    // paraurti / sottoscocca
  A(1.25,1.05,0,1.7,.05,1.8,mulc(col,1.12,1.12,1.12));                  // cofano
  const ax=horiz?'z':'x';
  for(const a of[-1.35,1.35])for(const b of[-1,1]){const wx=horiz?x+a:x+b*(W/2+.02),wz=horiz?z+b*(W/2+.02):z+a;dccB(0x111214,wx,.36,wz,.36,.28,ax);dccB(0x6f7478,wx,.36,wz,.19,.3,ax);}
  for(const b of[-1,1]){A(.65,.8,b*(W/2+.012),.03,.5,.02,0x15171a);A(-.55,.8,b*(W/2+.012),.03,.5,.02,0x15171a);}   // linee delle portiere
  if(!burn){for(const v of[-.6,.6]){A(Lc/2+.02,.95,v,.06,.2,.34,0xffe9a8,GL);A(-Lc/2-.02,.95,v,.06,.2,.3,0x9a1c14,GL);}}
  {const ru=sr(-1,1),rv=sr(-.5,.5);A(ru,.78+rv*.3,(rv>0?1:-1)*(W/2+.016),.9,.3,.03,0x7a3f22);}             // ruggine
  if(burn)makeFire(x,z,w,d);
}
function makeFire(x,z,w,d){
  BT.det.box(x,.03,z,w+1.5,.04,d+1.5,0x161514);                       // chiazza bruciata
  const halo=makeHalo(x,1.9,z,0xff7a28,11,.55);
  const gm=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({toneMapped:false,fog:false,color:0xff7a28,map:glowTex(),transparent:true,opacity:.45,depthWrite:false,blending:THREE.AdditiveBlending}));gm.rotation.x=-Math.PI/2;gm.scale.set(12,12,1);gm.position.set(x,.07,z);world.add(gm);
  let light=null;if(carFires.length<4){light=new THREE.PointLight(0xff8a30,2,26,1.5);light.position.set(x,2.6,z);world.add(light);}
  carFires.push({x,z,w,d,halo,gm,light,o:srnd()*10,hurt:0,acc:0,acs:0});
}
function barrel(x,z){const bc=pick([0x7a2a1f,0x2c5a45,0x4d4f52]);addBox(x,z,.9,.9,1.0,null,false);
  BT.det.prism(x,.5,z,.45,1.0,'y',jc(bc,.18),12);
  if(DEC){for(const y of[.12,.5,.88])dccB(0x2a2c2e,x,y,z,.5,.07);dccB(0x1c1d1f,x,1.01,z,.44,.04);dcmB(0xd9a21b,x,.5,z+.46,.3,.28,.02);dcmB(0x1c1c1c,x,.5,z+.47,.2,.04,.02);}}
function container(x,z,horiz){const col=pick([0x9c4a2f,0x2f5a7a,0x6b6f2e]);const L=horiz?6.2:2.5,Dd=horiz?2.5:6.2,cc=jc(col,.14),dk=mulc(col,.6,.6,.6);
  addBox(x,z,L,Dd,2.7,{bt:'det',col:cc},false);
  dcmB(dk,x,.1,z,L+.04,.2,Dd+.04);dcmB(dk,x,2.6,z,L+.04,.2,Dd+.04);                   // telaio superiore e inferiore
  const n=7,lg=horiz?L:Dd;
  for(let i=0;i<n;i++){const o=-lg/2+.45+i*(lg-.9)/(n-1);
    if(horiz){dcmB(dk,x+o,1.35,z+Dd/2+.04,.2,2.4,.1);dcmB(dk,x+o,1.35,z-Dd/2-.04,.2,2.4,.1);}
    else{dcmB(dk,x+Dd/2+.04,1.35,z+o,.1,2.4,.2);dcmB(dk,x-Dd/2-.04,1.35,z+o,.1,2.4,.2);}}
  const e=lg/2+.04;                                                               // porte alle estremità
  if(horiz){for(const sg of[-1,1]){dcmB(dk,x+sg*e,1.35,z-.55,.08,2.4,.16);dcmB(dk,x+sg*e,1.35,z+.55,.08,2.4,.16);dcmB(0x8a8d90,x+sg*(e+.04),1.4,z,.06,1.6,.07);}}
  else{for(const sg of[-1,1]){dcmB(dk,x-.55,1.35,z+sg*e,.16,2.4,.08);dcmB(dk,x+.55,1.35,z+sg*e,.16,2.4,.08);dcmB(0x8a8d90,x,1.4,z+sg*(e+.04),.07,1.6,.06);}}
}
function clearWorld(){
  if(world){world.traverse(o=>{if(o.geometry&&o.geometry.dispose)o.geometry.dispose();});scene.remove(world);}   // libera i buffer GPU di tutto il livello precedente (three li ricrea al volo se una geometria condivisa serve ancora)
  btReset();if(typeof fxClear==='function')fxClear();
  world=new THREE.Group();scene.add(world);
  lamps=[];carFires=[];blds=[];cols=[];items=[];benches=[];enemies=[];allies=[];smokes=[];fires=[];nades=[];bolts=[];terminals=[];gate=null;codeTerm=null;G.codeFound=false;G.exit=null;G.ext=null;G.tower=null;G.cell=null;G.hasKey=false;boss=null;OMW.fn=null;
  for(const t of tracers)t.mesh.visible=false;for(const p of parts)p.life=0,p.mesh.visible=false;for(const f of fxs)scene.remove(f.mesh);fxs=[];
}
function buildScenario(act){
  if(act===0){buildBunker();return;}G.unarmed=false;if(act===5){omBuild();return;}
  const cfg=ACTS[act],F=act===2||act===3,A1=act===1||act===4,FC=F?FL[act===3?4:(G.floor||1)]:null;SEED=act*977+13+(F?(act===3?4:(G.floor||1))*131:0);DEC=A1||F;clearWorld();
  if(F){HALF=FC.half;SPAWN.x=0;SPAWN.z=-(HALF-9);if(act===3){GATE.x=-40;GATE.z=-(HALF-9);}else{GATE.x=0;GATE.z=HALF-9;}}else{HALF=108;SPAWN.x=0;SPAWN.z=act===4?76:-92;GATE.x=0;GATE.z=92;}
  if(F)FC.n=act===3?4:(G.floor||1);
  {const fc=F?FC.sky:(act===1?0x6a7479:cfg.sky);scene.background=RAWC(fc);scene.fog=new THREE.FogExp2(0xffffff,F?.012:cfg.fog);scene.fog.color.copy(scene.background);}
  hemi.color.setHex(cfg.hemiS);hemi.groundColor.setHex(cfg.hemiG);sun.color.setHex(cfg.sunC);sun.intensity=act===1?.5:cfg.sunI;hemi.intensity=act===1?.6:.9;
  if(F){hemi.color.setHex(FC.lamp);hemi.groundColor.setHex(0x1a1a1e);hemi.intensity=.95;sun.color.setHex(FC.lamp);sun.intensity=.22;}
  // grafica: esposizione e luci per atto, direzione del sole
  {const GA=GLOOK[F?'f'+FC.n:act]||GLOOK[1];renderer.toneMappingExposure=GA.exp;hemi.intensity=GA.hemi;sun.intensity=GA.sun;G.sunDir=F?SUNDEF:skySunV(act);}
  // terreno
  const gm=new THREE.Mesh(geoPlane,groundMat(act,F,FC,cfg));gm.rotation.x=-Math.PI/2;gm.scale.set(520,520,1);gm.receiveShadow=true;world.add(gm);
  // bordo mappa
  // edifici (6x6 celle da 36)
  const centers=F?[]:[-90,-54,-18,18,54,90];
  for(const cx of centers)for(const cz of centers){
    if(srnd()<.14)continue;
    if(act===4&&Math.abs(cx)===18&&cz===-90)continue;   // spiazzo per l'aereo di evacuazione
    const w=Math.round(sr(14,20)/1.6)*1.6,d=Math.round(sr(14,20)/1.6)*1.6,h=Math.round(sr(12,34)/3.2)*3.2;
    const x=cx+sr(-2,2),z=cz+sr(-2,2);
    if(act===4&&cz===-90){sr(-2,2);sr(-2,2);continue;}   // corridoio di decollo dell'aereo libero
    addBox(x,z,w,d,h,null,false);bldGfx(x,z,w,d,h,cfg,false,A1);
    if(A1){const sw=2.2;blds.push({x,z,w,d,sw});
      BT.det.box(x,.045,z,w+sw*2+.5,.09,d+sw*2+.5,0x4d5052);
      BT.pave.box(x,.055,z,w+sw*2,.11,d+sw*2,0xffffff,{tu:4,tv:4,tt:{tu:4,tv:4}});}
    // dettagli: tetto (in bldGfx), vegetazione o rovine
    sr(-2,2);sr(-2,2);
    if(A1){for(let k=0;k<3;k++){const vw=sr(1,3),vh=sr(2,8),vs=srnd()<.5?-1:1,vy=sr(2,h*.7),vz=sr(-d/2,d/2);BT.det.box(x+vs*(w/2+.05),vy,z+vz,vw,vh,.3,0x34502e);}}
    // macerie
    for(let k=0;k<3;k++){const rx=sr(.8,2.2),ry=sr(.4,1),rz=sr(.8,2.2),rr=sr(0,3),sd=srnd()<.5?-1:1,off=sr(1,2.5),sd2=srnd()<.5?-1:1,off2=sr(0,d/2);{const px=x+sd*(w/2+off),pz=z+sd2*off2;BT.det.box(px,.3,pz,rx,ry,rz,0x6a6c68,{ry:rr});
      /* i blocchi di macerie ora sono solidi (bassi: si scavalcano) */
      const hx=Math.abs(Math.cos(rr))*rx/2+Math.abs(Math.sin(rr))*rz/2,hz=Math.abs(Math.sin(rr))*rx/2+Math.abs(Math.cos(rr))*rz/2;
      cols.push({x0:px-hx,x1:px+hx,z0:pz-hz,z1:pz+hz,h:.3+ry/2,low:true,cx:px,cz:pz,w:hx*2,d:hz*2});}}
  }
  // periferia: la città, le strade e gli ostacoli continuano oltre i bordi della mappa (solo scenografia, senza collisioni)
  if(!F){
    const n0=cols.length,cb0=lamps.length;
    const cs=[-198,-162,-126,-90,-54,-18,18,54,90,126,162,198];
    for(const cx of cs)for(const cz of cs){
      if(Math.abs(cx)<=90&&Math.abs(cz)<=90)continue;
      if(srnd()<.1)continue;
      const w=Math.round(sr(14,20)/1.6)*1.6,d=Math.round(sr(14,20)/1.6)*1.6,h=Math.round(sr(12,38)/3.2)*3.2,x=cx+sr(-2,2),z=cz+sr(-2,2);
      if(act===4&&cz===-90)continue;
      bldGfx(x,z,w,d,h,cfg,true,false);
      if(A1){const sw=2.2;BT.pave.box(x,.055,z,w+sw*2,.11,d+sw*2,0xffffff,{tu:4,tv:4,tt:{tu:4,tv:4}});}
      sr(-2,2);sr(-2,2);
    }
    let pl=0,tr=0;
    while(pl<190&&tr<2600){tr++;const x=sr(-232,232),z=sr(-232,232);
      if(Math.max(Math.abs(x),Math.abs(z))<HALF+3)continue;
      const r=srnd();
      if(r<.34)lowWall(x,z,sr(3.5,6.5),srnd()<.5);else if(r<.56)crates(x,z);else if(r<.76)car(x,z,srnd()<.5);else if(r<.9)barrel(x,z);else container(x,z,srnd()<.5);
      pl++;}
    cols.length=n0;   // niente collisioni fuori dall'area giocabile
  }
  if(F)buildFloor(FC);
  // banchi da lavoro
  const bs=F?FC.bench:[{x:0,z:-60},{x:-36,z:18},{x:36,z:36},{x:72,z:-36}];
  for(const b of bs){
    lowWall(b.x+3.6,b.z,4.5,false);lowWall(b.x-3.6,b.z+.5,4.5,false);lowWall(b.x,b.z+3.5,4,true);
    const g=new THREE.Group();g.position.set(b.x,0,b.z);world.add(g);
    mesh(geoBox,M(0x3b4147),0,.45,0,2.2,.9,1,g);
    mesh(geoBox,MB(0x33d4e4),0,.95,0,1.9,.06,.7,g);
    mesh(geoBox,M(0x252a2e),-.7,1.35,-.3,.1,.8,.1,g);mesh(geoBox,MB(0x33d4e4),-.7,1.85,-.3,.4,.18,.1,g);
    const beam=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0x33d4e4,transparent:true,opacity:.18,depthWrite:false}));beam.scale.set(.5,9,.5);beam.position.set(b.x,4.5,b.z);world.add(beam);
    cols.push({x0:b.x-1.1,x1:b.x+1.1,z0:b.z-.5,z1:b.z+.5,h:.9,low:true,cx:b.x,cz:b.z,w:2.2,d:1});
    benches.push({x:b.x,z:b.z});
  }
  // terminali (atto 3)
  if(act===3||(F&&G.floor===4)){
    const ts=F?[{x:-34,z:-20},{x:36,z:-8},{x:-30,z:22}]:[{x:-72,z:-72},{x:72,z:0},{x:-36,z:72}];
    for(const t of ts){
      lowWall(t.x+3,t.z,4,false);lowWall(t.x-3,t.z,4,false);
      const g=new THREE.Group();g.position.set(t.x,0,t.z);world.add(g);
      mesh(geoBox,M(0x2a1e24),0,.8,0,1.4,1.6,.9,g);
      const scr=mesh(geoBox,MB(0xd9402b),0,1.3,.47,1.1,.7,.05,g);
      const beam=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0xd9402b,transparent:true,opacity:.22,depthWrite:false}));beam.scale.set(.7,14,.7);beam.position.set(t.x,7,t.z);world.add(beam);
      cols.push({x0:t.x-.7,x1:t.x+.7,z0:t.z-.5,z1:t.z+.5,h:1.6,low:false,cx:t.x,cz:t.z,w:1.4,d:1});
      terminals.push({x:t.x,z:t.z,prog:0,done:false,scr,beam});
    }
  }
  // ripari e props nelle strade
  const keepOut=(x,z)=>(hyp(x-SPAWN.x,z-SPAWN.z)<(A1?26:9))||(hyp(x-GATE.x,z-GATE.z)<9)||(act===4&&hyp(x+8,z+90)<26);
  let placed=0,tries=0;
  while(placed<(F?FC.props:115)&&tries<1800){tries++;
    const x=sr(-HALF+5,HALF-5),z=sr(-HALF+5,HALF-5);if(keepOut(x,z)||inCol(x,z,3))continue;
    const r=srnd();
    if(r<.34)lowWall(x,z,sr(3.5,6.5),srnd()<.5);
    else if(r<.56)crates(x,z);
    else if(r<.76)car(x,z,srnd()<.5);
    else if(r<.88)barrel(x,z);
    else if(act>1)container(x,z,srnd()<.5);
    else lowWall(x,z,sr(3,5),srnd()<.5);
    placed++;
  }
  // ---- atti 1 e 4: vegetazione extra (alberi folti, cespugli, fiori; erba anche nell'atto 4) ----
  if(A1){
    const mobV=G.mode==='mobile',LF=[0x34522f,0x3f5f34,0x4b6a37,0x5c6a35,0x6b7a38,0x2f4a2a],FLW=[0xd9402b,0xf1c232,0xf4efe6,0xc060d0,0xff8a3c,0x6fa8ff],T=BT.det;
    let n2=0,t2=0;while(n2<(mobV?10:26)&&t2<900){t2++;const x=sr(-HALF+5,HALF-5),z=sr(-HALF+5,HALF-5);if(keepOut(x,z)||inCol(x,z,2.8))continue;
      const h=sr(4,6.6),g=LF[(srnd()*6)|0];
      T.cylP(x,0,z,x,h,z,.3,jc(0x4a3727,.2),7,true,.18);T.cylP(x,0,z,x,.7,z,.5,0x3b2c1f,7,false,.32);
      for(let b=0;b<3;b++){const a=srnd()*6.283;T.cylP(x,h*.7,z,x+Math.cos(a)*1.3,h+.9,z+Math.sin(a)*1.3,.1,0x3b2c1f,5,false,.05);}
      for(let i=0;i<8;i++){const a=i*.8,rr=i<2?0:sr(1,1.9),r=sr(1.1,2),by=h+sr(.2,1.9)+(i<2?.8:0);T.ell(x+Math.cos(a)*rr,by,z+Math.sin(a)*rr,r,r*.8,r,jc(g+(i%3?0x050a03:0),.3),9,6,.5);}
      cols.push({wood:true,x0:x-.35,x1:x+.35,z0:z-.35,z1:z+.35,h:5,low:false,cx:x,cz:z,w:.7,d:.7});n2++;}
    const BC=[0x34502b,0x3c5a2e,0x476432,0x2f4a2a,0x586230],bl=[],fl=[],gl=[];
    for(const b of blds){const nb=mobV?2:5;for(let i=0;i<nb+4;i++){
      const side=(srnd()*4)|0,off=b.w/2+b.sw+sr(.6,2.4),offz=b.d/2+b.sw+sr(.6,2.4);let x,z;
      if(side===0){x=b.x+sr(-b.w/2-b.sw,b.w/2+b.sw);z=b.z+offz;}else if(side===1){x=b.x+sr(-b.w/2-b.sw,b.w/2+b.sw);z=b.z-offz;}else if(side===2){x=b.x+off;z=b.z+sr(-b.d/2-b.sw,b.d/2+b.sw);}else{x=b.x-off;z=b.z+sr(-b.d/2-b.sw,b.d/2+b.sw);}
      if(keepOut(x,z)||inCol(x,z,.5))continue;
      let bad=false;for(const o of blds)if(o!==b&&Math.abs(x-o.x)<o.w/2+o.sw+.2&&Math.abs(z-o.z)<o.d/2+o.sw+.2){bad=true;break;}if(bad)continue;
      if(i<nb)bl.push([x,z,sr(.5,1.1),BC[(srnd()*5)|0]]);
      else{const c=FLW[(srnd()*6)|0];for(let k=0;k<(mobV?4:9);k++)fl.push([x+sr(-.9,.9),z+sr(-.9,.9),sr(.25,.5),srnd()<.75?c:FLW[(srnd()*6)|0]]);}
      if(act===4)for(let k=0;k<(mobV?4:9);k++)gl.push([x+sr(-1.4,1.4),z+sr(-1.4,1.4),sr(.45,1),sr(0,6.28),BC[(srnd()*5)|0]]);}}
    for(const b of bl){const r=b[2]*.8;cols.push({x0:b[0]-r,x1:b[0]+r,z0:b[1]-r,z1:b[1]+r,h:b[2]*1.1,low:true,cx:b[0],cz:b[1],w:r*2,d:r*2});}   /* i cespugli sono solidi */
    bushField(bl,world);flowerField(fl,world);if(gl.length)grassField(gl,world);
  }
  // ---- atto 1: alberi e lampioni ----
  if(act===1){
    const LEAF=[0x34522f,0x3f5f34,0x4b6a37,0x5c6a35,0x7a6a2e];
    const tree=(x,z,solid)=>{
      const kind=srnd(),h=sr(3.6,5.4),T=BT.det;
      T.cylP(x,0,z,x,h,z,.28,jc(0x4a3727,.2),7,true,.17);T.cylP(x,0,z,x,.6,z,.44,0x3b2c1f,7,false,.3);   // tronco affusolato e radici
      if(kind<.78){const g=LEAF[(srnd()*5)|0];
        for(let i=0;i<7;i++){const r=sr(1.3,2.4),bx=x+sr(-1.5,1.5),by=h+sr(.1,2),bz=z+sr(-1.5,1.5);
          T.ell(bx,by,bz,r,r*.85,r,jc(g+(i%2?0x0a0a05:0),.3),9,6,.5);}}
      else{for(let i=0;i<5;i++){const a=i*1.25,y0=h*.78+i*.14;T.cylP(x+Math.cos(a)*.1,y0,z+Math.sin(a)*.1,x+Math.cos(a)*1.15,y0+1.35,z+Math.sin(a)*1.15,.1,0x3b2c1f,5,false,.035);}}
      if(solid)cols.push({wood:true,x0:x-.35,x1:x+.35,z0:z-.35,z1:z+.35,h:5,low:false,cx:x,cz:z,w:.7,d:.7});
    };
    let nt=0,tt=0;while(nt<62&&tt<1200){tt++;const x=sr(-HALF+4,HALF-4),z=sr(-HALF+4,HALF-4);if(keepOut(x,z)||inCol(x,z,2.4))continue;tree(x,z,true);nt++;}
    for(let i=0;i<46;i++){const a=srnd()*6.283,r=sr(HALF+6,HALF+90);const x=Math.cos(a)*r*1.1,z=Math.sin(a)*r*1.1;if(Math.max(Math.abs(x),Math.abs(z))<HALF+4)continue;tree(x,z,false);}
    // erba lungo i marciapiedi (istanze)
    if(THREE.InstancedMesh){
      const P_=[],T_=[];
      for(const b of blds){const n=34;for(let i=0;i<n;i++){
        const side=(srnd()*4)|0,off=b.w/2+b.sw+sr(.5,2.2),offz=b.d/2+b.sw+sr(.5,2.2);let x,z;
        if(side===0){x=b.x+sr(-b.w/2-b.sw,b.w/2+b.sw);z=b.z+offz;}else if(side===1){x=b.x+sr(-b.w/2-b.sw,b.w/2+b.sw);z=b.z-offz;}else if(side===2){x=b.x+off;z=b.z+sr(-b.d/2-b.sw,b.d/2+b.sw);}else{x=b.x-off;z=b.z+sr(-b.d/2-b.sw,b.d/2+b.sw);}
        if(keepOut(x,z)||inCol(x,z,.4))continue;
        let bad=false;for(const o of blds)if(o!==b&&Math.abs(x-o.x)<o.w/2+o.sw+.2&&Math.abs(z-o.z)<o.d/2+o.sw+.2){bad=true;break;}if(bad)continue;
        P_.push([x,z,sr(1.4,3)]);for(let k=0;k<(G.mode==='mobile'?4:9);k++)T_.push([x+sr(-1.4,1.4),z+sr(-1.4,1.4),sr(.45,1.0),sr(0,6.28)]);}}
      const pm=new THREE.InstancedMesh(geoBox,new THREE.MeshLambertMaterial({color:0xffffff}),P_.length),tm=null;
      const mt=new THREE.Object3D(),cl=new THREE.Color(),gcols=[0x34502b,0x3c5a2e,0x476432,0x586230,0x665c2c];
      P_.forEach((p,i)=>{mt.position.set(p[0],.04,p[1]);mt.scale.set(p[2],.05,p[2]*sr(.7,1.2));mt.rotation.set(0,sr(0,3),0);mt.updateMatrix();pm.setMatrixAt(i,mt.matrix);pm.setColorAt(i,cl.setHex(gcols[(srnd()*3)|0]));});
      grassField(T_.map(p=>[p[0],p[1],p[2],p[3],gcols[(srnd()*5)|0]]),world);
      pm.receiveShadow=true;world.add(pm);
    }
    // lampioni lungo le strade
    const sts=[-72,-36,0,36,72],cand=[];
    for(const sx of sts)for(const sz of sts)for(const[ox,oz]of[[5.5,5.5],[-5.5,-5.5]]){const x=sx+ox,z=sz+oz;if(Math.abs(x)>HALF-4||Math.abs(z)>HALF-4)continue;if(inCol(x,z,1)||keepOut(x,z))continue;cand.push({x,z});}
    cand.sort((a,b)=>hyp(a.x-SPAWN.x,a.z-SPAWN.z)-hyp(b.x-SPAWN.x,b.z-SPAWN.z));
    cand.forEach((c,i)=>{
      const x=c.x,z=c.z,dir=(x<0?1:-1);
      cols.push({x0:x-.2,x1:x+.2,z0:z-.2,z1:z+.2,h:6,low:false,cx:x,cz:z,w:.4,d:.4});   // il palo è solido
      dccB(0x24282b,x,.2,z,.3,.4);BT.det.cylP(x,.4,z,x,5.8,z,.11,0x2c3236,8,true,.07);dccB(0x1d2124,x,.5,z,.18,.2);
      dcmB(0x2c3236,x+dir*.55,5.75,z,1.2,.09,.09);
      const mat=new THREE.MeshBasicMaterial({toneMapped:false,color:0xffe2a0});
      const head=new THREE.Mesh(geoBox,mat);head.scale.set(.6,.14,.3);head.position.set(x+dir*1.1,5.65,z);world.add(head);
      dcmB(0x1d2124,x+dir*1.1,5.76,z,.7,.07,.4);
      const gm=new THREE.MeshBasicMaterial({toneMapped:false,color:0xffd58a,map:glowTex(),transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending});
      const disc=new THREE.Mesh(geoPlane,gm);disc.rotation.x=-Math.PI/2;disc.scale.set(9,9,1);disc.position.set(x+dir*1.1,.06,z);world.add(disc);
      const cone={material:{opacity:0}};const halo=makeHalo(x+dir*1.1,5.55,z,0xffd58a,4.2,.85);
      let light=null;if(i<7){light=new THREE.PointLight(0xffd9a0,1.2,22,1.6);light.position.set(x+dir*1.1,5.2,z);world.add(light);}
      lamps.push({mat,gm,cone,light,halo,o:srnd()*20,t:0,mode:i%3,v:1});
    });
  }
  // luci rosse atto 3
  if(act===3&&!F){for(const p of[[-40,-40],[40,0],[-40,40],[0,30]]){const l=new THREE.PointLight(0xff3a2a,.8,40);l.position.set(p[0],6,p[1]);world.add(l);}}
  // oggetti
  function addItem(type,sub,x,z){
    let g=new THREE.Group();g.position.set(x,.55,z);
    if(type==='ammo'){mesh(geoBox,M(0x5b6b3a,{emissive:0x141a0c}),0,0,0,.55,.3,.36,g);mesh(geoBox,M(0x2d3720),0,.17,0,.57,.05,.38,g);mesh(geoBox,MB(0xd9a21b),0,.06,.185,.3,.07,.01,g);for(let k=-1;k<=1;k++){mesh(geoCyl,M(0xc9a227,{emissive:0x4a3400}),k*.14,.27,0,.045,.2,.045,g);mesh(geoSph,M(0xb87333),k*.14,.38,0,.045,.05,.045,g);}}
    else if(type==='med'){mesh(geoBox,M(0xf2f2f2,{emissive:0x333333}),0,0,0,.5,.3,.5,g);mesh(geoBox,MB(0xd9402b),0,.16,0,.34,.03,.1,g);mesh(geoBox,MB(0xd9402b),0,.16,0,.1,.03,.34,g);}
    else if(type==='token'){const c=mesh(geoCyl,M(0x2a3a44,{emissive:0x1a8a99}),0,.2,0,.32,.06,.32,g);mesh(geoBox,MB(0x33d4e4),0,.24,0,.2,.03,.2,g);
      const beam=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0x33d4e4,transparent:true,opacity:.28,depthWrite:false}));beam.scale.set(.1,7,.1);beam.position.set(0,3,0);g.add(beam);}
    else if(type==='gren'){const n=nadeMesh(sub);n.scale.setScalar(2.4);g.add(n);const rg=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({toneMapped:false,color:0xffe9a8,map:glowTex(),transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));rg.rotation.x=-Math.PI/2;rg.scale.set(1.6,1.6,1);rg.position.y=-.5;g.add(rg);}
    else if(type==='wcrate'){mesh(geoBox,M(0x5a4528),0,0,0,1.1,.28,.42,g);mesh(geoBox,M(0x2e2214),0,.15,0,1.14,.03,.46,g);mesh(geoBox,M(0x2e2214),-.36,0,0,.07,.3,.46,g);mesh(geoBox,M(0x2e2214),.36,0,0,.07,.3,.46,g);mesh(geoBox,MB(0xd9a21b),0,.172,0,.6,.01,.14,g);}
    else if(type==='key'){mesh(geoCyl,MB(0xffd23a),0,.25,0,.28,.05,.28,g);mesh(geoBox,MB(0xffd23a),.3,.25,0,.5,.07,.07,g);mesh(geoBox,MB(0xffd23a),.45,.18,0,.07,.14,.07,g);g.scale.setScalar(1.6);
      const beam=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0xffd23a,transparent:true,opacity:.3,depthWrite:false}));beam.scale.set(.12,8,.12);beam.position.set(0,3,0);g.add(beam);}
    world.add(g);items.push({type,sub,x,z,g,t:Math.random()*6});
  }
  const spots=(n,min)=>{n=F?Math.max(2,Math.round(n*.4)):n;const a=[];for(let i=0;i<n;i++)a.push(freeSpot(min||0,2.2));return a;};
  for(const s of spots(22,0))addItem('ammo',null,s.x,s.z);
  for(const s of spots(13,0))addItem('med',null,s.x,s.z);
  for(const s of spots(act===1?7:act===2?6:5,0))addItem('token',null,s.x,s.z);
  for(const s of spots(15,0))addItem('gren',pick(['frag','flash','smoke','molo']),s.x,s.z);
  for(const s of spots(6,0))addItem('wcrate',pick(['rifle','shotgun','sniper']),s.x,s.z);
  addItem('token',null,SPAWN.x+4,SPAWN.z+6);
  if(A1){addItem('ammo',null,SPAWN.x-3,SPAWN.z+5);addItem('med',null,SPAWN.x+2,SPAWN.z+3);}
  addItemFn=addItem;
  // nemici iniziali
  P.x=SPAWN.x;P.z=SPAWN.z;P.y=0;P.yaw=act===4?Math.PI:0;P.bodyYaw=P.yaw;P.pitch=.12;
  const ec=F?FC:cfg;for(let i=0;i<ec.init;i++){const s=freeSpot(F?24:32,2.5);spawnEnemy(s.x,s.z,Math.random()<ec.elite?'elite':'grunt');}
  // alleati
  if(cfg.allies>=1)spawnAlly('Byte',0x2e4a57,0x33d4e4,'tech');
  if(cfg.allies>=2)spawnAlly('Rook',0x5a4128,0xe08a3a,'combat');
  if(F&&G.floor===1&&G.cell){const c=G.cell;allies.forEach((a,i)=>{a.caged=true;a.x=c.x+(i?2.6:-2.6);a.z=c.z+1.2;a.yaw=0;});
    const ks=freeSpot(30,2.5),kc=spawnEnemy(ks.x,ks.z,'elite');kc.key=true;mesh(geoBox,MB(0xffd23a),0,2.55,0,.32,.32,.32,kc.m.g);}
  // palazzo di Malakor (appare a missioni completate) + terminale col codice nascosto in un punto casuale della mappa
  if(A1){
    const g=new THREE.Group();g.position.set(GATE.x,0,GATE.z);g.visible=false;world.add(g);
    const T=(c,x,y,z,w,h,d)=>mesh(geoBox,M(c),x,y,z,w,h,d,g),TB=(c,x,y,z,w,h,d,f)=>mesh(geoBox,MB(c,f===false?{fog:false}:null),x,y,z,w,h,d,g);
    T(0x22252a,0,2,9,21,4,16);                                    // basamento
    T(0x14161a,0,36,8,16,64,14);                                  // corpo principale (il più alto della città)
    T(0x1c1e23,0,78,8,12,20,10);                                  // piano superiore
    T(0x2a2c32,0,88.5,8,15,1.2,13);                               // piattaforma sul tetto
    for(const s of[-1,1]){TB(0xd9402b,s*7.9,36,1.1,.4,64,.3);TB(0xd9402b,s*5.9,78,3.1,.35,20,.3);T(0x1c1e23,s*8.6,10,8,1.2,12,15);}
    for(let r=0;r<10;r++){TB(0x7a1e28,0,10+r*6,.98,12,.7,.1);}
    for(let r=0;r<3;r++){TB(0x7a1e28,0,70+r*6,3.1,9,.7,.1);}
    // la grande M rossa sul tetto
    const H=12,Mz=3.2,Mt=1.8,Mc=0xe0261b;
    T(0x0a0a0c,0,89.1+H/2,Mz+.9,15.5,H+1.2,.5);
    const mb=(x,y,w,h,rz)=>{const m=TB(Mc,x,y,Mz,w,h,Mt,false);if(rz)m.rotation.z=rz;return m;};
    mb(-6,89.7+H/2,1.9,H);mb(6,89.7+H/2,1.9,H);
    const L=Math.hypot(6,H*.7),ang=Math.atan2(6,H*.7);
    mb(-3,89.7+H*.65,1.9,L,ang);mb(3,89.7+H*.65,1.9,L,-ang);
    T(0x111111,6.6,104,6,.4,12,.4);TB(0xff3a2a,6.6,110.2,6,.9,.9,.9,false);
    // portone con tastierino
    const door=T(0x30343a,0,4.2,1.05,4,6.6,.5);TB(0xd9402b,0,6.8,.78,3.2,.25,.05);
    T(0x090909,0,4.2,1.7,4,6.6,.3);
    TB(0xd9402b,-2.35,4.3,.9,.3,7,.3);TB(0xd9402b,2.35,4.3,.9,.3,7,.3);TB(0xd9402b,0,7.8,.9,5,.3,.3);
    T(0x1a1a1d,4.6,1.9,.95,1,1.5,.3);
    const ledM=new THREE.MeshBasicMaterial({toneMapped:false,color:0xd9402b});const led=new THREE.Mesh(geoBox,ledM);led.scale.set(.6,.35,.05);led.position.set(4.6,2.25,.76);g.add(led);
    // scalinata d'ingresso: 6 gradini fino al portone (il giocatore sale davvero, vedi stairY)
    for(let i=1;i<=6;i++){const z0=-5.5+(i-1)*.9,hh=i*.15;T(i%2?0x4a4d52:0x3d4045,0,hh/2,(z0+1)/2,7,hh,1-z0);TB(0xd9402b,0,hh+.01,z0+.04,7,.03,.08);}
    T(0x2a2d33,0,.45,1.6,7.4,.9,1.2);
    for(const s of[-1,1]){T(0x1c1e23,s*3.7,.7,-2.25,.5,1.4,7.5);TB(0xd9402b,s*3.7,1.42,-2.25,.55,.06,7.5);cols.push({x0:GATE.x+(s>0?3.45:-3.95),x1:GATE.x+(s>0?3.95:-3.45),z0:GATE.z-6,z1:GATE.z+1,h:1.4,low:true,cx:GATE.x+s*3.7,cz:GATE.z-2.5,w:.5,d:7});}
    const pl=new THREE.PointLight(0xff4a30,.9,26);pl.position.set(0,9,-3);g.add(pl);
    if(g.traverse)g.traverse(o=>{if(o.isMesh&&o.material&&!o.material.isMeshBasicMaterial){o.material=o.material.clone();o.material.side=THREE.DoubleSide;}});
    gate={g,open:false,unlocked:false,rise:0,doorT:0,door,ledM,code:String(1000+Math.floor(Math.random()*9000)),dcols:[]};
    if(act===4){g.visible=true;G.tower=g;gate=null;
      cols.push({x0:GATE.x-10.5,x1:GATE.x+10.5,z0:GATE.z-6.5,z1:GATE.z+16,h:95,low:false,cx:GATE.x,cz:GATE.z+4.75,w:21,d:22.5});
      for(let k=0;k<14;k++)TB(0xff6a20,sr(-6.5,6.5),sr(14,78),.92,sr(1.2,3),sr(2,5),.12,false);}
    // terminale del codice: solo nell'atto 1, posizione casuale a ogni partita
    if(act===1){let sx=0,sz=0;for(let i=0;i<400;i++){sx=rnd(-HALF+9,HALF-9);sz=rnd(-HALF+9,HALF-9);if(!inCol(sx,sz,2.6)&&hyp(sx-SPAWN.x,sz-SPAWN.z)>45&&hyp(sx-GATE.x,sz-GATE.z)>28)break;}
    const cg=new THREE.Group();cg.position.set(sx,0,sz);world.add(cg);
    mesh(geoBox,M(0x2a2e34),0,.55,0,.8,1.1,.5,cg);const cscr=mesh(geoBox,MB(0xb06aff),0,.85,.27,.6,.4,.05,cg);mesh(geoBox,M(0x15171a),0,1.15,0,.9,.1,.6,cg);
    const cb=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0xb06aff,transparent:true,opacity:.22,depthWrite:false}));cb.scale.set(.35,6,.35);cb.position.set(sx,3,sz);world.add(cb);
    cols.push({x0:sx-.4,x1:sx+.4,z0:sz-.3,z1:sz+.3,h:1.2,low:true,cx:sx,cz:sz,w:.8,d:.6});
    codeTerm={x:sx,z:sz,g:cg,scr:cscr,beam:cb,read:false};}
  }
  if(act===4){
    const pl=makePlane(true);pl.g.position.set(0,2.5,-90);world.add(pl.g);
    cols.push({x0:-15.5,x1:12,z0:-91.8,z1:-88.2,h:5,low:false,cx:-1.7,cz:-90,w:27.5,d:3.6});
    const bm=new THREE.Mesh(geoCyl,new THREE.MeshBasicMaterial({toneMapped:false,color:0x4cc24a,transparent:true,opacity:.22,depthWrite:false}));bm.scale.set(3,16,3);bm.position.set(-20,8,-90);world.add(bm);
    const rg=new THREE.Mesh(new THREE.RingGeometry(2.6,3.3,28),new THREE.MeshBasicMaterial({toneMapped:false,color:0x4cc24a,side:THREE.DoubleSide}));rg.rotation.x=-Math.PI/2;rg.position.set(-20,.12,-90);world.add(rg);
    const el=new THREE.PointLight(0x7aff8a,.8,24);el.position.set(-20,4,-90);world.add(el);
    G.ext={x:-20,z:-90,pl};
  }
  // Malakor
  if(act===3||(F&&G.floor===4)){spawnBoss();if(F){boss.x=0;boss.z=HALF-9;if(act===3){boss.state='throne';bossSit(boss,1);}}}
  btFlush(act,F,FC);skySet(act);dustStyle(act);G.gfxDirty=false;
  spawnBarrels(act,F);spawnIntel(act,F);atmoBuild(act,F);
  worldFreeze();lightsSetup();
}

function updateLamps(dt){
  for(const L of lamps){L.t+=dt;const t=L.t+L.o;let v=1;
    if(L.mode===1){const n=Math.sin(t*27)*Math.sin(t*6.1+1.3)+Math.sin(t*3.7);v=n>-.55?1:(n>-1.2?.25:0);}
    else if(L.mode===2){const ph=t%11;v=ph<6.5?1:ph<7.2?(Math.sin(t*40)>0?1:.1):ph<9.6?0:(Math.sin(t*30)>0?1:.2);}
    else v=Math.sin(t*1.7)>.97?.55:1;
    L.v+=(v-L.v)*Math.min(1,dt*30);const k=L.v;
    if(L.mat.color.setRGB)L.mat.color.setRGB(.2+.8*k,.19+.78*k,.16+.5*k).convertSRGBToLinear();L.gm.opacity=.4*k;if(L.halo)L.halo.material.opacity=.85*k;L.cone.material.opacity=.075*k;if(L.light)L.light.intensity=1.2*k;}
}

function updateFires(dt){
  const t=G.time;
  for(const f of carFires){
    const fl=1+.18*Math.sin(t*9+f.o)+.1*Math.sin(t*23+f.o*2);
    if(f.halo)f.halo.material.opacity=.5*fl;
    f.gm.material.opacity=.4*fl;
    if(f.light)f.light.intensity=1.8+.6*Math.sin(t*11+f.o)+.4*Math.sin(t*23+f.o*2);
    if(Math.hypot(camera.position.x-f.x,camera.position.z-f.z)<115){
      f.acc+=dt*((GFXQ==='low'||GFXQ==='min')?9:17);f.acs+=dt*((GFXQ==='low'||GFXQ==='min')?1.6:3.2);
      while(f.acc>=1){f.acc-=1;fxFlame(f.x+(Math.random()-.5)*f.w*.7,1.3+Math.random()*.3,f.z+(Math.random()-.5)*f.d*.7,FXR(.9,1.5));}
      while(f.acs>=1){f.acs-=1;fxSmoke(f.x+(Math.random()-.5)*f.w*.5,1.9,f.z+(Math.random()-.5)*f.d*.5,FXR(1,1.6),true);}
      if(Math.random()<dt*2.4)fxSpark(f.x+(Math.random()-.5)*f.w*.6,1.5,f.z+(Math.random()-.5)*f.d*.6,FXR(-1,1),FXR(2,4.5),FXR(-1,1),FXR(.7,1.4),.09,0xffb040);
    }
    const dx=Math.abs(P.x-f.x),dz=Math.abs(P.z-f.z);
    if(!P.dead&&dx<f.w/2+1.1&&dz<f.d/2+1.1&&P.y<1.2){f.hurt-=dt;if(f.hurt<=0){f.hurt=.5;damagePlayer(5,null);if(!G.fireWarn||G.time-G.fireWarn>4){G.fireWarn=G.time;toast('Troppo vicino al fuoco!','warn');}}}
    else f.hurt=0;
  }
}
/* ============ piani interni del palazzo di Malakor (atto 2) ============ */
let _pt={};
function paintTex(kind){
  if(_pt[kind])return _pt[kind];
  const cv=document.createElement('canvas');cv.width=160;cv.height=200;const g=cv.getContext('2d');
  if(kind===0){ // ritratto di Malakor
    let r=g.createLinearGradient(0,0,0,200);r.addColorStop(0,'#4a1420');r.addColorStop(1,'#14080c');g.fillStyle=r;g.fillRect(0,0,160,200);
    g.fillStyle='#14151a';g.beginPath();g.moveTo(8,200);g.lineTo(22,128);g.lineTo(60,108);g.lineTo(100,108);g.lineTo(138,128);g.lineTo(152,200);g.fill();       // cappotto
    g.fillStyle='#6e1d2a';g.beginPath();g.moveTo(58,108);g.lineTo(50,136);g.lineTo(78,150);g.lineTo(80,112);g.fill();g.beginPath();g.moveTo(102,108);g.lineTo(110,136);g.lineTo(82,150);g.lineTo(80,112);g.fill(); // bavero
    g.fillStyle='#1c1d22';g.beginPath();g.moveTo(56,138);g.lineTo(104,138);g.lineTo(112,200);g.lineTo(48,200);g.fill();
    g.fillStyle='#8a1f2c';g.fillRect(22,124,26,8);g.fillRect(112,124,26,8);g.fillStyle='#c9a227';g.fillRect(22,132,26,4);g.fillRect(112,132,26,4);                    // spalline
    g.strokeStyle='#c9a227';g.lineWidth=2;g.beginPath();g.moveTo(44,136);g.quadraticCurveTo(48,170,62,176);g.stroke();g.beginPath();g.moveTo(40,138);g.quadraticCurveTo(44,172,60,182);g.stroke(); // cordone
    g.fillStyle='#a0a4a8';g.fillRect(66,150,28,4);g.fillStyle='#e8e8e8';g.fillRect(77,153,6,7);                                                                                // aquila
    ['#c0392b','#2e6bd0','#d9a21b','#3a9a4a'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(96+i*0,164,0,0);g.fillRect(92+i*7,166,5,7);});
    g.fillStyle='#c6a38c';g.beginPath();g.ellipse(80,76,26,34,0,0,6.3);g.fill();g.fillRect(70,98,20,14);                                                              // viso
    g.fillStyle='#8a8d90';g.beginPath();g.ellipse(80,46,28,16,0,Math.PI,0);g.fill();g.fillRect(52,42,6,28);g.fillRect(102,42,6,28);                                  // capelli
    g.beginPath();g.moveTo(56,82);g.quadraticCurveTo(80,128,104,82);g.lineTo(98,84);g.quadraticCurveTo(80,100,62,84);g.fill();                                       // barba
    g.fillStyle='#16110f';g.fillRect(66,66,10,3);g.fillRect(84,66,10,3);g.fillStyle='#7a6a60';g.fillRect(77,70,6,14);
  }else if(kind===1){ // stemma
    g.fillStyle='#14080c';g.fillRect(0,0,160,200);let r=g.createRadialGradient(80,100,4,80,100,90);r.addColorStop(0,'#6e1d2a');r.addColorStop(1,'#14080c');g.fillStyle=r;g.fillRect(0,0,160,200);
    g.strokeStyle='#c9a227';g.lineWidth=5;g.beginPath();g.arc(80,92,56,0,6.3);g.stroke();g.lineWidth=2;g.beginPath();g.arc(80,92,48,0,6.3);g.stroke();
    g.strokeStyle='#e0261b';g.lineWidth=14;g.lineJoin='miter';g.beginPath();g.moveTo(46,128);g.lineTo(46,58);g.lineTo(80,100);g.lineTo(114,58);g.lineTo(114,128);g.stroke();
    g.fillStyle='#c9a227';g.fillRect(70,160,20,6);g.fillStyle='#e0702a';g.fillRect(60,170,40,12);g.fillStyle='#14080c';g.font='bold 9px sans-serif';g.textAlign='center';g.fillText('RESET',80,180);
  }else{ // città in fiamme
    let r=g.createLinearGradient(0,0,0,200);r.addColorStop(0,'#1a0a10');r.addColorStop(.55,'#c0431f');r.addColorStop(1,'#ffb24a');g.fillStyle=r;g.fillRect(0,0,160,200);
    g.fillStyle='rgba(20,12,14,.7)';for(let i=0;i<5;i++){g.beginPath();g.arc(20+i*34,30+(i%2)*14,22,0,6.3);g.fill();}
    g.fillStyle='#120a0c';for(let x=0;x<160;x+=16){const h=40+((x*37)%70);g.fillRect(x,200-h,14,h);g.fillStyle='#ffb24a';for(let k=0;k<4;k++)g.fillRect(x+3+(k%2)*6,200-h+8+k*14,3,4);g.fillStyle='#120a0c';}
  }
  const t=mkTex(cv);_pt[kind]=t;return t;
}
function buildFloor(FC){
  const f=G.floor,W=FC.half,H=7,wm=M(FC.wall),w2=M(FC.wall2),acc=MB(FC.acc);
  const WT={bt:'wall',col:0xffffff,o:{tu:4,tv:7}},_c1=new THREE.Color(FC.wall),_c2=new THREE.Color(FC.wall2),WT2={bt:'wall',col:new THREE.Color().setRGB(clamp(_c2.r/(_c1.r||1),.6,1.8),clamp(_c2.g/(_c1.g||1),.6,1.8),clamp(_c2.b/(_c1.b||1),.6,1.8)),o:{tu:4,tv:7}};
  const S=(mat,x,y,z,sx,sy,sz)=>{const m=mesh(geoBox,mat,x,y,z,sx,sy,sz);m.castShadow=false;world.add(m);return m;};
  // pareti perimetrali e soffitto
  if(f===4){addBox((-W-5-42.5)/2,-W-1,(-42.5)-(-W-5),2,H,WT,false);addBox((-37.5+W+3)/2,-W-1,(W+3)-(-37.5),2,H,WT,false);}else addBox(0,-W-1,2*W+6,2,H,WT,false);addBox(-W-1,0,2,2*W+2,H,WT,false);addBox(W+1,0,2,2*W+2,H,WT,false);
  if(f<4){addBox((-W-5-2.5)/2,W+1,W+2.5,2,H,WT,false);addBox((W+5+2.5)/2,W+1,W+2.5,2,H,WT,false);}else addBox(0,W+1,2*W+6,2,H,WT,false);
  {const cm=new ((GFXQ==='low'||GFXQ==='min')?THREE.MeshLambertMaterial:THREE.MeshPhongMaterial)((GFXQ==='low'||GFXQ==='min')?{map:tcache('ceil'+f,()=>ceilTex(FC))}:{map:tcache('ceil'+f,()=>ceilTex(FC)),specular:0x151515,shininess:10});
   const ce=new THREE.Mesh(geoPlane,cm);ce.rotation.x=Math.PI/2;ce.scale.set(2*W+8,2*W+8,1);ce.position.set(0,H,0);world.add(ce);}
  for(const z of[-W+.04,W-.04])S(acc,0,.55,z,2*W,.18,.06);
  for(const x of[-W+.04,W-.04])S(acc,x,.55,0,.06,.18,2*W);
  for(let k=-W+8;k<=W-8;k+=13){for(const z of[-W+.3,W-.3])S(w2,k,H/2,z,1.3,H,.6);for(const x of[-W+.3,W-.3])S(w2,x,H/2,k,.6,H,1.3);}
  // luci a soffitto
  for(let gx=-W+10;gx<W;gx+=20)for(let gz=-W+10;gz<W;gz+=20){S(MB(FC.lamp),gx,H-.02,gz,5,.08,1.1);
    makeHalo(gx,H-.4,gz,FC.lamp,7.5,.5);if(GFX.halo)lightShaft(gx,H-.1,gz,FC.lamp,H-.1,3.4);
    const pool=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({toneMapped:false,color:FC.lamp,map:glowTex(),transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending}));pool.rotation.x=-Math.PI/2;pool.scale.set(15,15,1);pool.position.set(gx,.05,gz);world.add(pool);}
  for(const p of[[-W/2,-W/2],[W/2,-W/2],[-W/2,W/2],[W/2,W/2]]){const l=new THREE.PointLight(FC.lamp,.75,64);l.position.set(p[0],5.5,p[1]);world.add(l);}
  const hw=(z,gaps)=>{let a=-W;for(const g of gaps.concat([[W,W]])){if(g[0]>a)addBox((a+g[0])/2,z,g[0]-a,1.2,H,WT,false);a=g[1];}};
  const emblem=(x,y,z,k,ry)=>{ // la "M" rossa di Malakor sui muri (k = scala)
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry||0;world.add(g);const R=MB(0xe0261b);
    for(const sx of[-1,1])mesh(geoBox,R,sx*.55*k,0,0,.22*k,1.5*k,.06,g);
    for(const sx of[-1,1]){const m=mesh(geoBox,R,sx*.27*k,.3*k,0,.22*k,.95*k,.06,g);m.rotation.z=-sx*.55;}
    for(const c of g.children)c.castShadow=false;};
  if(f===1){
    {// cella di Byte e Rook
      const cx=42,cz=-41,hx=6,hz=6,BM=M(0x6a6f76),bh=3.6;
      const bars=(x0,z0,x1,z1,grp)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/.55);for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;const b=mesh(geoBox,BM,x,bh/2,z,.1,bh,.1,grp||world);b.castShadow=false;if(!grp)world.add(b);}
        for(const y of[.15,bh/2,bh-.1]){const r=mesh(geoBox,BM,(x0+x1)/2,y,(z0+z1)/2,Math.abs(x1-x0)+.1,.12,Math.abs(z1-z0)+.1,grp||world);r.castShadow=false;if(!grp)world.add(r);}};
      const wcol=(x0,z0,x1,z1,h)=>{const c={x0:Math.min(x0,x1)-.12,x1:Math.max(x0,x1)+.12,z0:Math.min(z0,z1)-.12,z1:Math.max(z0,z1)+.12,h:h||bh,low:false};c.cx=(c.x0+c.x1)/2;c.cz=(c.z0+c.z1)/2;c.w=c.x1-c.x0;c.d=c.z1-c.z0;cols.push(c);return c;};
      const x0=cx-hx,x1=cx+hx,z0=cz-hz,z1=cz+hz;
      bars(x0,z0,x0,z1);bars(x1,z0,x1,z1);bars(x0,z0,x1,z0);bars(x0,z1,cx-2,z1);bars(cx+2,z1,x1,z1);
      wcol(x0,z0,x0,z1);wcol(x1,z0,x1,z1);wcol(x0,z0,x1,z0);wcol(x0,z1,cx-2,z1);wcol(cx+2,z1,x1,z1);
      const dg=new THREE.Group();dg.position.set(0,0,0);world.add(dg);bars(cx-2,z1,cx+2,z1,dg);const dcol=wcol(cx-2,z1,cx+2,z1);
      const lk=mesh(geoBox,MB(0xffd23a),cx+1.6,1.5,z1,.35,.35,.35,dg);lk.castShadow=false;
      S(M(0x1a1b1e),cx,.03,cz,2*hx-.4,.05,2*hz-.4);S(MB(0xff3a2a),cx,bh+.05,cz,1.2,.12,.6);
      addBox(cx-3.6,cz-3.8,2.4,1,.5,M(0x3a3d44),true);addBox(cx+3.6,cz-3.8,2.4,1,.5,M(0x3a3d44),true);
      const cl=new THREE.PointLight(0xff6a4a,.7,14);cl.position.set(cx,3,cz);world.add(cl);
      G.cell={x:cx,z:cz,dx:cx,dz:z1+.5,open:false,col:dcol,door:dg,warnT:0};
    }
    for(const x of[-36,-12,12,36])for(const z of[-22,0,22]){addBox(x,z,2.4,2.4,H,WT2,false);S(acc,x,3.4,z,2.55,.18,2.55);}
    addBox(0,8,14,2,1.1,M(0x4a3b2a),true);S(MB(FC.acc),0,1.12,8,13.6,.05,1.6);
    for(const x of[-22,22])lowWall(x,-34,6,true);
  }else if(f===2){
    const rows=[-26,-10,6,22];
    for(const z of rows)for(let i=0;i<12;i++){const x=-44+i*8;if(i%3===1)continue;
      addBox(x,z,5,1.8,3.4,M(0x1c2229),false);S(MB(0x33d4e4),x,2.4,z+.92,4.4,.12,.04);S(MB(0xffa03a),x,1.3,z+.92,4.4,.08,.04);S(MB(0x33d4e4),x,2.4,z-.92,4.4,.12,.04);}
    for(const z of[-18,14])lowWall(0,z,8,true);
  }else if(f===3){
    hw(-16,[[-34,-24],[20,30]]);hw(16,[[-12,-2],[28,38]]);
    addBox(-18,-34,1.2,16,H,WT,false);addBox(18,-30,1.2,18,H,WT,false);addBox(12,34,1.2,16,H,WT,false);addBox(-26,34,1.2,16,H,WT,false);
    for(const[x,z]of[[-40,-26],[-8,-26],[38,-24],[40,0],[-40,2],[4,0],[-30,40],[34,42]]){
      const t=mesh(geoCyl,MB(0x2fe08a,{transparent:true,opacity:.55,depthWrite:false}),x,1.7,z,.9,3.4,.9);world.add(t);
      S(M(0x1a1f1c),x,.25,z,1.6,.5,1.6);cols.push({x0:x-.8,x1:x+.8,z0:z-.8,z1:z+.8,h:3.4,low:false,cx:x,cz:z,w:1.6,d:1.6});}
  }else{
    for(const x of[-26,26])for(const z of[-12,14]){addBox(x,z,2.6,2.6,H,WT2,false);S(acc,x,3.4,z,2.75,.2,2.75);}
    S(MB(0xc9a227),0,.03,-2,6.6,.03,2*W-24);S(M(0x5e0f1a),0,.05,-2,5.6,.03,2*W-24);S(MB(0xc9a227),0,.052,-2,.18,.03,2*W-24);
    S(M(0x2a1418),0,.03,W-12,18,.06,11);S(M(0x1a1216),0,3.2,W-2.8,7,6,1);S(MB(0xe0261b),0,5.2,W-3.4,3.6,.3,.1);
    // trono di Malakor
    {const tz=W-9,GOLD=MB(0xc9a227);
     S(M(0x3a0f18),0,.27,tz,2.6,.54,2.2);S(MB(0x8a1524),0,.57,tz,2.3,.07,1.9);
     S(M(0x1a1216),0,3,tz+1.1,3,6,.6);for(const sx of[-1,1]){S(GOLD,sx*1.55,3,tz+1.1,.12,6,.64);S(M(0x2a1418),sx*1.5,.6,tz,.4,1.2,2.2);S(GOLD,sx*1.5,1.22,tz,.46,.06,2.26);}
     S(GOLD,0,6.1,tz+1.1,3.4,.2,.66);S(GOLD,0,5.6,tz+.78,1.2,.8,.08);emblem(0,3.6,tz+.78,2.2,Math.PI);
     for(const sx of[-1,1]){S(GOLD,sx*1.2,6.6,tz+1.1,.16,.8,.2);S(MB(0xe0261b),sx*1.2,7.05,tz+1.1,.3,.3,.3);}
     cols.push({x0:-1.9,x1:1.9,z0:tz-1.1+.1,z1:tz+1.4,h:6,low:false,cx:0,cz:tz+.2,w:3.8,d:2.6});
     const pl=new THREE.PointLight(0xff3a2a,.9,26);pl.position.set(0,6,tz-4);world.add(pl);}
  }
  // ---- arredo del palazzo ----
  const ok=(x,z,m)=>Math.abs(x)<W-3&&Math.abs(z)<W-3&&!inCol(x,z,m||1.6)&&hyp(x-SPAWN.x,z-SPAWN.z)>10&&hyp(x-GATE.x,z-GATE.z)>10;
  const put=(n,fn,m)=>{let c=0,t=0;while(c<n&&t<400){t++;const x=sr(-W+5,W-5),z=sr(-W+5,W-5);if(!ok(x,z,m))continue;fn(x,z);c++;}};
  const banner=(x,z,ry,big)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;world.add(g);
    const b=mesh(geoBox,MB(0x6a1420),0,4.2,0,2.4*(big?1.4:1),5.2*(big?1.2:1),.08,g);b.castShadow=false;
    const m=mesh(geoBox,MB(0xd9a21b),0,6.9,0,2.6,.15,.12,g);m.castShadow=false;emblem(x+Math.sin(ry)*.06,4.4,z+Math.cos(ry)*.06,big?1.5:1.1,ry);};
  const camera=(x,y,z,ry)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);
    mesh(geoBox,M(0x1b1c20),0,0,0,.4,.3,.7,g);const l=mesh(geoBox,MB(0xff2a1a),0,-.05,.37,.08,.08,.04,g);l.castShadow=false;};
  const screen=(x,y,z,w,h,ry,col)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);
    mesh(geoBox,M(0x0e1013),0,0,0,w+.3,h+.3,.12,g);const sc=mesh(geoBox,MB(col),0,0,.07,w,h,.03,g);sc.castShadow=false;
    for(let i=0;i<5;i++){const l=mesh(geoBox,MB(0xffffff,{transparent:true,opacity:.5}),(srnd()-.5)*w*.4,(i-2)*h*.17,.1,w*(.2+srnd()*.5),h*.04,.02,g);l.castShadow=false;}};
  const plant=(x,z)=>{dcc(0x2b2d33,x,.4,z,.5,.8);for(let i=0;i<5;i++){const l=new THREE.Mesh(geoSph,M(0x2f6a3a));l.scale.set(.55,.8,.55);l.position.set(x+sr(-.3,.3),1.3+i*.1,z+sr(-.3,.3));world.add(l);}
    cols.push({x0:x-.5,x1:x+.5,z0:z-.5,z1:z+.5,h:1.8,low:false,cx:x,cz:z,w:1,d:1});};
  const statue=(x,z,ry)=>{addBox(x,z,2,2,1.2,M(0x25272c),false);const g=new THREE.Group();g.position.set(x,1.2,z);g.rotation.y=ry||0;world.add(g);
    const D=M(0x14151a);mesh(geoBox,D,0,1.3,0,.9,2.1,.5,g);mesh(geoBox,D,0,2.65,0,.5,.55,.5,g);mesh(geoBox,M(0x6e1d2a),0,1.4,-.32,1.4,2.4,.08,g);
    mesh(geoBox,D,-.7,1.6,.1,.3,1.6,.3,g);const gl=mesh(geoBox,MB(0xff3a2a),0,2.7,.26,.35,.08,.02,g);gl.castShadow=false;};
  const sofa=(x,z,h)=>{const w=h?3.4:1.1,d=h?1.1:3.4;addBox(x,z,w,d,.9,M(0x3a1a22),true);mesh(geoBox,M(0x2a1218),x+(h?0:-.5),1.1,z+(h?-.5:0),h?3.4:.3,.7,h?.3:3.4,world);};
  const desk=(x,z,h)=>{addBox(x,z,h?3.2:1.4,h?1.4:3.2,.95,M(0x4a3b2a),true);
    const m=mesh(geoBox,M(0x0e1013),x,1.3,z,.9,.55,.08,world);m.rotation.y=h?0:Math.PI/2;const sc=mesh(geoBox,MB(0x33d4e4),x,1.3,z+(h?.05:0),.8,.45,.02,world);sc.rotation.y=m.rotation.y;sc.castShadow=false;
    {const sx=x+(h?0:2),sz=z+(h?2:0);mesh(geoBox,M(0x1a1b20),sx,.45,sz,.7,.9,.7,world);cols.push({x0:sx-.35,x1:sx+.35,z0:sz-.35,z1:sz+.35,h:.9,low:true,cx:sx,cz:sz,w:.7,d:.7});}};
  const cabinet=(x,z)=>{addBox(x,z,1.3,.7,1.9,M(0x555b63),false);};
  const vend=(x,z,ry)=>{addBox(x,z,1.2,1,2.1,M(0x23282e),false);const g=mesh(geoBox,MB(0x33d4e4),x,1.4,z+(ry?0:.51),.9,1.2,.03,world);g.castShadow=false;};
  const elev=(x,z,ry)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;world.add(g);mesh(geoBox,M(0x16171a),0,2.4,0,4.4,4.8,.15,g);
    for(const sx of[-1,1])mesh(geoBox,M(0x9aa0a8),sx*.9,2.2,.1,1.7,4.2,.06,g);const ar=mesh(geoBox,MB(0xd9402b),0,5.1,.12,.6,.25,.04,g);ar.castShadow=false;};
  const rack=(x,z,ry)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;world.add(g);mesh(geoBox,M(0x2a2e33),0,1.2,0,3,2.4,.3,g);
    for(let i=0;i<4;i++){mesh(geoBox,M(0x15161a),-1+i*.66,1.5,.25,.12,1.4,.12,g);mesh(geoBox,MB(0xc9a227),-1+i*.66,1.8,.3,.06,.5,.04,g).castShadow=false;}};
  const shelf=(x,z,ry)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;world.add(g);mesh(geoBox,M(0x3a2a1e),0,1.7,0,5,3.4,.6,g);
    for(let r=0;r<4;r++)for(let i=0;i<9;i++){const b=mesh(geoBox,M([0x6e1d2a,0x1d3a52,0x3a5a2a,0x8a6a2a][(i+r)%4]),-2+i*.5,.7+r*.8,.34,.3,.55,.1,g);b.castShadow=false;}};
  const brazier=(x,z)=>{dcc(0x1d1e22,x,.6,z,.5,1.2);const fl=mesh(geoSph,MB(0xff8a2a),x,1.5,z,.45,.7,.45,world);fl.castShadow=false;const l=new THREE.PointLight(0xff7a2a,.6,16);l.position.set(x,2,z);world.add(l);
    cols.push({x0:x-.5,x1:x+.5,z0:z-.5,z1:z+.5,h:1.2,low:false,cx:x,cz:z,w:1,d:1});};
  const pipes=(z)=>{dcc(0x3a3f45,0,6.3,z,.28,2*W,'x');dcc(0x3a3f45,0,5.8,z+.8,.2,2*W,'x');};
  // elementi comuni: stendardi con la M, telecamere, ascensori, estintori
  for(let k=-W+13;k<W-6;k+=26){banner(k,-W+.4,0);banner(k,W-.4,Math.PI);}
  for(let k=-W+13;k<W-6;k+=26){banner(-W+.4,k,Math.PI/2);banner(W-.4,k,-Math.PI/2);}
  for(const[x,z,ry]of[[-W+1,-W+1,.8],[W-1,-W+1,-.8],[-W+1,W-1,2.4],[W-1,W-1,-2.4]])camera(x,6.3,z,ry);
  elev(-W+.4>0?0:-18,-W+.3,0);elev(18,-W+.3,0);
  for(const x of[-W+.5,W-.5])for(const z of[-30,30]){S(MB(0xd9402b),x,1.3,z,.15,.5,.3);}
  if(f===1){
    statue(-9,-30,0);statue(9,-30,0);statue(-9,30,Math.PI);statue(9,30,Math.PI);
    for(const x of[-44,44])for(const z of[-30,0,30])plant(x,z);
    for(const x of[-30,30])sofa(x,-4,true);sofa(-46,-14,false);sofa(46,-14,false);
    vend(-W+2,-12,0);vend(-W+2,-9.6,0);vend(W-2,12,1);
    for(let i=0;i<3;i++)S(MB(0xffe2a0),-14+i*14,H-.6,8,.3,1.2,.3);
    for(const x of[-24,24])desk(x,34,true);
    put(5,(x,z)=>plant(x,z));
  }else if(f===2){
    for(let i=0;i<4;i++)screen(-W+.5+(i<2?0:0),3.6,-30+i*20,6,3,Math.PI/2,i%2?0x33d4e4:0x4cc24a);
    for(let i=0;i<4;i++)screen(W-.5,3.6,-30+i*20,6,3,-Math.PI/2,i%2?0x4cc24a:0x33d4e4);
    for(const x of[-36,-18,18,36])desk(x,-38,true);
    for(const x of[-40,-22,22,40])desk(x,38,true);
    pipes(-30);pipes(0);pipes(30);
    put(5,(x,z)=>cabinet(x,z));put(2,(x,z)=>vend(x,z,0));
    for(let i=0;i<5;i++)camera(sr(-W+8,W-8),6.4,sr(-W+8,W-8),sr(0,6));
  }else if(f===3){
    for(let i=0;i<6;i++){const x=-40+i*16;S(MB(0xffe14a),x,.02,-W+4,6,.03,.6);S(MB(0xffe14a),x,.02,W-12,6,.03,.6);}
    put(7,(x,z)=>{addBox(x,z,3.4,1.2,.95,M(0x3a4a42),true);for(let k=0;k<3;k++){const b=mesh(geoCyl,MB(k%2?0x2fe08a:0xb06aff,{transparent:true,opacity:.7}),x-1+k,1.3,z,.14,.5,.14,world);b.castShadow=false;}},1.8);
    put(4,(x,z)=>cabinet(x,z));
    for(const z of[-24,0,24]){rack(-W+.9,z,Math.PI/2);rack(W-.9,z+8,-Math.PI/2);}
    for(const[x,z]of[[-44,-8],[44,-8],[-44,10],[44,26]]){const t=mesh(geoCyl,MB(0x2fe08a,{transparent:true,opacity:.4,depthWrite:false}),x,1.6,z,1.3,3.2,1.3,world);t.castShadow=false;cols.push({x0:x-.7,x1:x+.7,z0:z-.7,z1:z+.7,h:3.2,low:false,cx:x,cz:z,w:1.4,d:1.4});}
    screen(0,3.4,-W+.4,8,3.4,0,0x4cd08a);pipes(-8);pipes(24);
  }else{
    banner(-12,W-.5,Math.PI,true);banner(12,W-.5,Math.PI,true);emblem(0,5.6,W-4.2,3,Math.PI);
    for(const x of[-W+3,W-3])for(const z of[-30,-10,10,30])shelf(x,z,x<0?Math.PI/2:-Math.PI/2);
    for(const[x,z]of[[-8,W-14],[8,W-14],[-20,0],[20,0],[-20,-24],[20,-24]])brazier(x,z);
    statue(-30,W-10,Math.PI);statue(30,W-10,Math.PI);
    addBox(0,W-20,7,1.8,1.0,M(0x2a1418),true);
    rack(0,-W+.9,0);
    screen(-W+.5,3.8,0,8,3.4,Math.PI/2,0xe0261b);screen(W-.5,3.8,0,8,3.4,-Math.PI/2,0xe0261b);
  }
  // ---- quadri e tappeti rossi ----
  const paint=(x,y,z,ry,w,h,kind)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;world.add(g);
    const fr=mesh(geoBox,M(0x8a6a1e),0,0,0,w+.5,h+.5,.14,g);fr.castShadow=false;
    const cv=new THREE.Mesh(geoPlane,new THREE.MeshBasicMaterial({toneMapped:false,map:paintTex(kind),color:0xd0d0d0}));cv.scale.set(w,h,1);cv.position.z=.08;g.add(cv);
    const lp=mesh(geoBox,MB(0xffe2a0),0,h/2+.35,.2,w*.5,.06,.2,g);lp.castShadow=false;};
  const rug=(x,z,w,d)=>{S(MB(0xc9a227),x,.03,z,w+.5,.03,d+.5);S(M(0x5e0f1a),x,.05,z,w,.03,d);S(MB(0xc9a227),x,.052,z,w-.6,.03,d-.6);S(M(0x4e0b15),x,.054,z,w-.9,.03,d-.9);};
  {const kk=[];for(let k=-W+26;k<W-10;k+=26)kk.push(k);let pn=0;const pk=()=>[0,1,0,2][pn++%4];
   for(const k of kk)paint(k,3.7,-W+.45,0,3.2,4.2,pk());
   if(f<4)for(const k of kk)if(Math.abs(k)>8)paint(k,3.7,W-.45,Math.PI,3.2,4.2,pk());
   if(f===1)for(const k of kk){paint(-W+.45,3.7,k,Math.PI/2,3.2,4.2,pk());paint(W-.45,3.7,k,-Math.PI/2,3.2,4.2,pk());}
   if(f===4){paint(-15,4.2,W-.45,Math.PI,5.2,6.6,0);paint(15,4.2,W-.45,Math.PI,5.2,6.6,0);paint(-W+.45,3.9,-20,Math.PI/2,3.2,4.2,2);paint(W-.45,3.9,-20,-Math.PI/2,3.2,4.2,1);paint(-W+.45,3.9,20,Math.PI/2,3.2,4.2,1);paint(W-.45,3.9,20,-Math.PI/2,3.2,4.2,2);}
   if(f===1){S(MB(0xc9a227),0,.03,0,6.6,.03,2*W-16);S(M(0x5e0f1a),0,.05,0,5.6,.03,2*W-16);S(MB(0xc9a227),0,.052,0,5.1,.03,2*W-17);S(M(0x4e0b15),0,.054,0,4.8,.03,2*W-17.4);}
   else if(f===2||f===3)put(f===2?4:5,(x,z)=>rug(x,z,6,3.4),3);}
  // uscita: porta con scale che salgono al piano successivo
  if(f<4){
    const dm=new THREE.MeshBasicMaterial({toneMapped:false,color:0xd9402b});
    const door=new THREE.Mesh(geoBox,dm);door.scale.set(4.6,5.8,.3);door.position.set(0,2.9,W-.15);world.add(door);
    S(M(0x16171a),-2.55,3,W-.3,.5,6.2,.5);S(M(0x16171a),2.55,3,W-.3,.5,6.2,.5);S(M(0x16171a),0,6.1,W-.3,5.6,.5,.5);
    S(MB(0xffffff),0,6.55,W-.4,3.2,.35,.05);
    const nm=M(0x23252a);S(nm,-2.9,3.5,W+5,.4,7,8);S(nm,2.9,3.5,W+5,.4,7,8);S(nm,0,3.5,W+9.2,5.8,7,.4);S(nm,0,7.1,W+5,6,.4,8.4);
    for(let i=0;i<9;i++){const h=.6+i*.55;S(M(i%2?0x4a4d52:0x3d4045),0,h/2,W+1.2+i*.85,5.4,h,.85);S(acc,0,h+.02,W+.8+i*.85,5.4,.03,.06);}
    const sl=new THREE.PointLight(0xff5a3a,.8,20);sl.position.set(0,4,W+2);world.add(sl);
    cols.push({x0:-2.5,x1:2.5,z0:W-.3,z1:W+.6,h:7,low:false,cx:0,cz:W,w:5,d:.9});
    G.exit={open:false,door,dm,doorT:0,tx:0,tz:W-1.8};
  }else{ // piano 4: ascensore di servizio per la fuga (si apre dopo la sconfitta di Malakor)
    const OX=-40,dm=new THREE.MeshBasicMaterial({toneMapped:false,color:0xd9402b});
    const door=new THREE.Mesh(geoBox,dm);door.scale.set(4.6,5.8,.3);door.position.set(OX,2.9,-W+.15);world.add(door);
    S(M(0x16171a),OX-2.55,3,-W+.3,.5,6.2,.5);S(M(0x16171a),OX+2.55,3,-W+.3,.5,6.2,.5);S(M(0x16171a),OX,6.1,-W+.3,5.6,.5,.5);S(MB(0xffffff),OX,6.55,-W+.4,3.2,.35,.05);
    const nm=M(0x23252a);S(nm,OX-2.9,3.5,-W-5,.4,7,8);S(nm,OX+2.9,3.5,-W-5,.4,7,8);S(MB(0xcfe8ff),OX,3.5,-W-9.2,5.8,7,.4);S(nm,OX,7.1,-W-5,6,.4,8.4);S(M(0x3a3d44),OX,.05,-W-5,5.4,.1,8);
    const sl=new THREE.PointLight(0xcfe8ff,.8,20);sl.position.set(OX,4,-W-2);world.add(sl);
    cols.push({x0:OX-2.5,x1:OX+2.5,z0:-W-.6,z1:-W+.3,h:7,low:false,cx:OX,cz:-W-.15,w:5,d:.9});
    G.exit={open:false,door,dm,doorT:0,tx:OX,tz:-W+1.8};
  }
}
function updateExit(dt){
  if(G.act===3&&G.escape){G.escT-=dt;G._rb=(G._rb||0)-dt;
    if(G._rb<=0){G._rb=1+Math.random()*1.2;P.shake=Math.max(P.shake,.3);sfx('boom',.12);}
    if(G.escT<=0&&!P.dead)die('Il palazzo è crollato con te dentro.');}
  if(G.act===4&&G.ext&&G.state==='play'){
    for(const p of G.ext.pl.props)p.rotation.z+=dt*25;
    G._tf=(G._tf||0)-dt;
    if(G._tf<=0&&G.tower){G._tf=1+Math.random()*1.4;explosionFx(GATE.x+rnd(-7,7),rnd(8,80),GATE.z+8,9,0xff8a2a);sfx('boom',.1);P.shake=Math.max(P.shake,.15);}
    if(hyp(P.x-G.ext.x,P.z-G.ext.z)<3.4&&!P.dead)startOutro();
  }
  const x=G.exit;if(!x||(G.act!==2&&G.act!==3))return;
  if(x.open&&x.doorT<1){x.doorT=Math.min(1,x.doorT+dt/1.2);x.door.position.y=2.9+x.doorT*5.8;}
  if(x.open&&x.doorT>=1&&G.state==='play'&&hyp(P.x-x.tx,P.z-x.tz)<2.6&&!P.dead)nextFloor();
}

function updateCell(dt){
  const c=G.cell;if(!c||G.act!==2||G.state!=='play')return;
  if(!G.hasKey){const it=items.find(i=>i.type==='key'&&hyp(i.x-P.x,i.z-P.z)<1.8);if(it)pickupItem(it);}
  const near=hyp(P.x-c.dx,P.z-c.dz)<3.4&&Math.abs(P.x-c.x)<4;
  if(!c.open&&near){
    if(G.hasKey){c.open=true;const i=cols.indexOf(c.col);if(i>=0)cols.splice(i,1);c.door.visible=false;MS.freed=1;
      for(const a of allies)a.caged=false;sfx('unlock');toast('Cella aperta: Byte e Rook sono liberi!','ok');checkMissions();playDialog(2,'2.1f');}
    else{c.warnT-=dt;if(c.warnT<=0){c.warnT=6;toast('La cella è chiusa: serve la chiave. Un soldato (puntino giallo) ce l\'ha.','warn');}}
  }
}
