'use strict';
/* ====== core.js — Utilità, pipeline colore, rilevamento hardware, renderer three.js ====== */
/* ============ utilità ============ */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[(Math.random()*a.length)|0];
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
let HALF=108, SPAWN={x:0,z:-92}, GATE={x:0,z:92};
let SEED=1;const srnd=()=>{SEED=(SEED*16807)%2147483647;return (SEED-1)/2147483646;};const sr=(a,b)=>a+srnd()*(b-a);
const hyp=Math.hypot, sin=Math.sin, cos=Math.cos;
/* ============ pipeline colore ============ */
// i colori esadecimali del gioco sono sRGB: li converto in lineare, il renderer li ri-codifica in sRGB e applica un tone mapping filmico
(function(){const CP=THREE.Color.prototype,sh=CP.setHex;CP.setHex=function(h){sh.call(this,h);return this.convertSRGBToLinear();};})();
const RAWC=h=>{const c=new THREE.Color(h);c.convertLinearToSRGB();return c;};   // colori già "a schermo" (nebbia, sfondo)

/* ============ rilevamento hardware ============
   Serve a scegliere la grafica al primo avvio: PC vecchi / GPU integrate / rendering software partono con un preset leggero. */
const HW=(function(){
  let gpu='',tier='high';
  try{
    const cv=document.createElement('canvas'),gl=cv.getContext('webgl')||cv.getContext('experimental-webgl');
    if(gl){const x=gl.getExtension('WEBGL_debug_renderer_info');if(x)gpu=String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)||'');const l=gl.getExtension('WEBGL_lose_context');if(l)l.loseContext();}
  }catch(_){}
  const cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||8;
  if(/swiftshader|llvmpipe|software|basic render/i.test(gpu)||cores<=2||mem<=2)tier='min';
  else if((/intel.*(hd|uhd) graphics|intel\(r\) graphics|gma|mali|adreno|powervr|vega [3-8]\b/i.test(gpu)&&!/iris xe|arc/i.test(gpu))||(cores<=4&&mem<=4))tier='low';
  return{gpu,cores,mem,tier};
})();
/* ============ three.js ============ */
let renderer=null;
try{
  /* antialiasing (MSAA) solo se non sei in grafica bassa: si decide alla creazione del contesto */
  let aa=true;try{const st=JSON.parse(localStorage.getItem('ror-set')||'null'),co=window.matchMedia&&window.matchMedia('(pointer:coarse)').matches;if(st&&st.gq)aa=!(st.gq==='low'||st.gq==='min');else aa=!(co||HW.tier!=='high');}catch(_){}
  renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:aa,alpha:false,stencil:true,powerPreference:'high-performance'});
}catch(err){
  document.body.insertAdjacentHTML('beforeend','<div class="scr on" style="z-index:99;background:#05070a"><div class="panel"><h2>WebGL non disponibile</h2><p>Questo gioco usa la grafica 3D del browser. Prova con Chrome, Edge o Firefox aggiornati, con l\'accelerazione hardware attiva.</p></div></div>');
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(68,1,0.1,300);
const hemi=new THREE.HemisphereLight(0xcfd8dc,0x30352f,0.9); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1d6,0.9);
sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
const sc=sun.shadow.camera; sc.left=-34;sc.right=34;sc.top=34;sc.bottom=-34;sc.near=1;sc.far=140; sc.updateProjectionMatrix();
scene.add(sun); scene.add(sun.target);
function resize(){renderer.setSize(window.innerWidth,window.innerHeight,false);camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
const geoBox=new THREE.BoxGeometry(1,1,1), geoSph=new THREE.SphereGeometry(1,12,10), geoCyl=new THREE.CylinderGeometry(1,1,1,14), geoSphHi=new THREE.SphereGeometry(1,22,16), geoPlane=new THREE.PlaneGeometry(1,1);
const mats=new Map();
function M(c,o){const k=c+(o?JSON.stringify(o):'');let m=mats.get(k);if(!m){m=new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));mats.set(k,m);}return m;}
function MB(c,o){const k='b'+c+(o?JSON.stringify(o):'');let m=mats.get(k);if(!m){m=new THREE.MeshBasicMaterial(Object.assign({color:c,toneMapped:false},o||{}));mats.set(k,m);}return m;}
function mesh(geo,mat,x,y,z,sx,sy,sz,parent){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;if(parent)parent.add(m);return m;}

