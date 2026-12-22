'use strict';
/* ====== save.js — Salvataggio e caricamento (.tror) ======
   Il file .tror è un formato binario proprio del gioco: intestazione «TROR», dati cifrati con un keystream, firma di controllo.
   Un file modificato a mano o non creato dal gioco viene rifiutato.
   Il salvataggio è un CHECKPOINT: riparte dall'inizio del livello (o della fase, nell'Atto 5) in corso,
   con armi, modifiche, abilità, token, granate, bende, difficoltà e statistiche che avevi a quel punto. */
const SAVE_VER=1,SAVE_KEY=0x7A3C91E5;
const SAVE_SCHEMA='tror-'+SAVE_VER;

/* ---- cifratura leggera + firma (non è sicurezza vera: serve a rendere il file illeggibile e a rilevare modifiche) ---- */
function saveRng(seed){let s=(seed^SAVE_KEY)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s&255;};}
function saveSign(bytes,n){let h=(0x811C9DC5^SAVE_KEY)>>>0;for(let i=0;i<n;i++){h^=bytes[i];h=Math.imul(h,0x01000193)>>>0;}h^=h>>>15;h=Math.imul(h,0x2C1B3C6D)>>>0;h^=h>>>12;return h>>>0;}
function saveEncode(obj){
  const raw=new TextEncoder().encode(JSON.stringify(obj)),n=raw.length;
  const salt=((Math.random()*4294967295)>>>0)^(Date.now()>>>0);
  const out=new Uint8Array(4+1+4+4+n+4),dv=new DataView(out.buffer);
  out.set([0x54,0x52,0x4F,0x52],0);out[4]=SAVE_VER;dv.setUint32(5,salt>>>0);dv.setUint32(9,n);
  const rng=saveRng(salt);let prev=0;
  for(let i=0;i<n;i++){const c=raw[i]^rng()^prev;out[13+i]=c;prev=c;}   // concatenato: ogni byte dipende dal precedente
  dv.setUint32(13+n,saveSign(out,13+n));
  return out;
}
function saveDecode(buf){
  const b=new Uint8Array(buf);
  if(b.length<17||b[0]!==0x54||b[1]!==0x52||b[2]!==0x4F||b[3]!==0x52)throw new Error('Questo non è un file di salvataggio di The Rise of Rebellion.');
  const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(b[4]!==SAVE_VER)throw new Error('Salvataggio creato da una versione del gioco non compatibile.');
  const salt=dv.getUint32(5),n=dv.getUint32(9);
  if(n<2||n>200000||13+n+4!==b.length)throw new Error('File di salvataggio incompleto o danneggiato.');
  if(saveSign(b,13+n)!==dv.getUint32(13+n))throw new Error('File di salvataggio danneggiato o modificato.');
  const rng=saveRng(salt),raw=new Uint8Array(n);let prev=0;
  for(let i=0;i<n;i++){const c=b[13+i];raw[i]=c^rng()^prev;prev=c;}
  let o;try{o=JSON.parse(new TextDecoder().decode(raw));}catch(_){throw new Error('File di salvataggio danneggiato.');}
  return saveValidate(o);
}

/* ---- validazione: i dati vengono ricostruiti campo per campo, niente viene copiato alla cieca ---- */
function saveValidate(o){
  const bad=()=>{throw new Error('Il salvataggio contiene dati non validi.');};
  if(!o||o.s!==SAVE_SCHEMA||!o.snap)bad();
  const num=(v,a,b,d)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,Math.round(v)))  :d;};
  const act=num(o.act,0,5,-1);if(act<0)bad();
  const out={s:SAVE_SCHEMA,t:+o.t||0,act,floor:act===2?num(o.floor,1,3,1):0,diff:DIFFS[o.diff]?o.diff:'mid',proCP:num(o.proCP,0,3,0),
    om:act===5?(['ring','arena','term'].includes(o.om)?o.om:'ring'):null,
    stats:{kills:num(o.stats&&o.stats.kills,0,99999,0),head:num(o.stats&&o.stats.head,0,99999,0)}};
  const s=o.snap,ids=new Set(SKILLS.map(k=>k.id));
  if(!Array.isArray(s.sk)||!Array.isArray(s.w)||s.w.length!==WEAPONS.length)bad();
  const gren={};for(const g of GTYPES)gren[g.id]=num(s.gren&&s.gren[g.id],0,99,0);
  out.snap={sk:[...new Set(s.sk.filter(x=>ids.has(x)))],tokens:num(s.tokens,0,999,0),med:num(s.med,0,99,0),gren,hpMax:num(s.hpMax,50,300,110),
    gsel:num(s.gsel,0,GTYPES.length-1,0),wi:num(s.wi,0,WEAPONS.length-1,0),
    w:s.w.map((x,i)=>{x=x||{};const m=x.m||{};return{mag:num(x.mag,0,999,WEAPONS[i].mag),res:num(x.res,0,9999,0),own:!!x.own,
      m:{mg:num(m.mg,0,9,0),sg:num(m.sg,0,9,0),lz:num(m.lz,0,9,0),br:num(m.br,0,9,0),gr:num(m.gr,0,9,0)}};})};
  if(!out.snap.w[out.snap.wi].own)out.snap.wi=Math.max(0,out.snap.w.findIndex(w=>w.own));
  return out;
}

/* ---- nome leggibile del punto di salvataggio ---- */
function saveLabel(d){
  const a=d.act;
  if(a===0)return 'Prologo · Il Bastione';
  if(a===1)return 'Atto 1 · Oregon';
  if(a===2)return 'Atto 2 · Piano '+d.floor;
  if(a===3)return 'Atto 3 · Malakor';
  if(a===4)return 'Atto 4 · La fuga';
  return 'Atto 5 · '+({ring:'Fase 1 · Anelli superiori',arena:'Fase 2 · Arena MK-IV',term:'Fase 3 · Terminale Omega'}[d.om]||'Fase 1');
}
const saveFileName=d=>'TheRiseOfRebellion_'+saveLabel(d).replace(/ · /g,'_').replace(/[^A-Za-z0-9_]+/g,'')+'.tror';

/* ---- salvataggio (dal menù di pausa) ---- */
function saveGame(){
  const msg=$('saveMsg');
  const say=(t,bad)=>{msg.textContent=t;msg.className='savemsg'+(bad?' bad':'');msg.hidden=false;};
  try{
    if(!G.snap)throw new Error('Non c\'è ancora un punto di salvataggio: riprova tra un istante.');
    const d={s:SAVE_SCHEMA,t:Date.now(),act:G.act,floor:G.act===2?(G.floor||1):0,diff:G.diff,proCP:G.act===0?(G.proCP|0):0,
      om:G.act===5?OM.stage:null,stats:{kills:G.stats.kills|0,head:G.stats.head|0},snap:G.snap};
    const chk=saveValidate(JSON.parse(JSON.stringify(d)));        // se non passa la validazione, non lo scrivo nemmeno
    const blob=new Blob([saveEncode(d)],{type:'application/octet-stream'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=saveFileName(chk);document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
    say('Salvato: '+saveLabel(chk)+'. Il file .tror è nei tuoi download.');
  }catch(e){say(e.message||'Salvataggio non riuscito.',true);}
}

/* ---- caricamento (dal menù iniziale) ---- */
let SAVE_PENDING=null;
function saveShow(title,html,ok){
  $('loadTitle').textContent=title;$('loadInfo').innerHTML=html;
  $('btnLoadGo').style.display=ok?'':'none';$('btnLoadNo').textContent=ok?'Annulla':'Chiudi';
  $('loadScr').classList.add('on');(ok?$('btnLoadGo'):$('btnLoadNo')).focus({preventScroll:true});
}
function saveClose(){$('loadScr').classList.remove('on');SAVE_PENDING=null;$('loadFile').value='';}
const DIFFN=k=>(DIFFS[k]||DIFFS.mid).n;
function saveRead(file){
  if(!file)return;
  if(file.size>400000){saveShow('File non valido','Il file è troppo grande per essere un salvataggio.',false);return;}
  file.arrayBuffer().then(buf=>{
    try{
      const d=saveDecode(buf),n=d.snap.w.filter(w=>w.own).length;
      SAVE_PENDING=d;
      const when=d.t?new Date(d.t).toLocaleString('it-IT',{dateStyle:'medium',timeStyle:'short'}):'';
      saveShow('Salvataggio trovato','<b>'+saveLabel(d)+'</b><br>Difficoltà: '+DIFFN(d.diff)+' · '+d.stats.kills+' nemici eliminati<br>'+n+' armi · '+d.snap.sk.length+' abilità · '+d.snap.tokens+' token'+(when?'<br><span>Salvato il '+when+'</span>':'')+'<br><span>Si riparte dall\'inizio di questo livello con il tuo equipaggiamento.</span>',true);
    }catch(e){saveShow('File non valido',e.message||'Impossibile leggere il file.',false);}
  },()=>saveShow('File non valido','Impossibile leggere il file.',false));
}
function saveStart(d){
  /* chiamato dal clic su «Continua» (gesto dell'utente: serve per catturare il mouse) */
  G.diff=d.diff;audioInit();
  if(G.mode==='mobile'){G.noLock=true;try{const de=document.documentElement;if(de.requestFullscreen)de.requestFullscreen().then(()=>{try{screen.orientation.lock('landscape').catch(()=>{});}catch(_){}}).catch(()=>{});}catch(_){}}else lockOnce();
  try{wakeOn();}catch(_){}
  try{if(typeof OH!=='undefined'&&OH)omHomeCleanup();}catch(_){}
  try{bkClean();bkFx(0);}catch(_){}
  try{dlgStop();}catch(_){}
  stGen++;clearTimeout(stTimer);
  G.unarmed=false;BKI=[];G.ext=null;G.over=false;G.stats=d.stats;G.proCP=d.proCP;
  for(const id of['win','dead','pause','bench','keypad','title','story','settings'])$(id).classList.remove('on');
  resetPlayerFull();restore(d.snap);G.snap=null;       // startAct ricrea lo snapshot di inizio livello da questo equipaggiamento
  G.devOm=d.om||null;
  startAct(d.act,false,d.floor||undefined);
  if(d.act===5&&d.om==='arena'){                        // la cutscene del boss parte da sola solo nel passaggio fase: la riproduco
    let n=0;const iv=setInterval(()=>{n++;
      if(n>60||G.act!==5||G.state==='dead'||G.state==='title'){clearInterval(iv);return;}
      if(G.state==='play'&&OM.stage==='arena'&&boss&&boss.state==='dormant'){clearInterval(iv);omBossCut();}},300);
  }
}

/* ---- interfaccia ---- */
$('btnPauseSave').addEventListener('click',saveGame);
$('btnLoad').addEventListener('click',()=>{audioInit();$('loadFile').click();});
$('loadFile').addEventListener('change',e=>saveRead(e.target.files&&e.target.files[0]));
$('btnLoadNo').addEventListener('click',saveClose);
$('btnLoadGo').addEventListener('click',()=>{const d=SAVE_PENDING;if(!d)return;$('loadScr').classList.remove('on');SAVE_PENDING=null;$('loadFile').value='';saveStart(d);});
addEventListener('keydown',e=>{if(e.code==='Escape'&&$('loadScr').classList.contains('on')){e.preventDefault();saveClose();}},true);
/* il messaggio di conferma sparisce quando si riapre la pausa */
new MutationObserver(()=>{if($('pause').classList.contains('on')){$('saveMsg').hidden=true;}}).observe($('pause'),{attributes:true,attributeFilter:['class']});
