'use strict';
/* ====== data.js — Dati di gioco (armi, abilità, difficoltà) e stato globale ====== */
/* ============ dati di gioco ============ */
const WEAPONS=[
 {id:'pistol',name:'Pistola',mag:10,dmg:24,rate:.26,auto:false,spread:.012,noise:30,pellets:1,reload:1.1,res:60,zoom:1.35,range:95,len:.56},
 {id:'rifle',name:"Fucile d'assalto",mag:30,dmg:17,rate:.095,auto:true,spread:.02,noise:46,pellets:1,reload:1.9,res:120,zoom:1.5,range:110,len:1.12},
 {id:'shotgun',name:'Pompa',mag:6,dmg:11,rate:.8,auto:false,spread:.07,noise:55,pellets:9,reload:2.4,res:30,zoom:1.3,range:34,len:1.05},
 {id:'sniper',name:'Cecchino',mag:5,dmg:95,rate:1.55,auto:false,spread:.003,noise:75,pellets:1,reload:2.6,res:20,zoom:3.3,range:200,len:1.45}
];
const D='stroke="#000" stroke-opacity=".6" stroke-width="1.2" fill="none" stroke-linecap="round"';
const ICONS={
 pistol:`<svg viewBox="0 0 112 70"><g fill="currentColor"><path d="M10 14q0-4 4-4h66q5 0 7 4l3 4v14H10z"/><path d="M12 32h46q4 0 4 4l-2 5-10 25q-1 2-3 2H34q-3 0-2-3l8-25H30l-5 9q-1 2-4 2H12z"/><path d="M9 6h7v4H9zM78 6h6v4h-6z"/></g><g ${D}><path d="M64 14v14M68 14v14M72 14v14M76 14v14"/><path d="M24 33v7q0 5 5 5h8"/><path d="M14 22h60"/><path d="M36 50l18-6M33 58l17-6"/></g></svg>`,
 rifle:`<svg viewBox="0 0 200 66"><g fill="currentColor"><path d="M2 22l30-1 4-4h16v26H36l-4-3-30-1z"/><path d="M48 18h60v20H48z"/><path d="M58 8h38v10H58zM52 12h8v6h-8z"/><path d="M74 38h16l-5 25H70q-3 0-2-3z"/><path d="M52 38h14l-5 22H46z"/><path d="M108 20h46v15h-46z"/><path d="M154 24h34v6h-34z"/><path d="M188 21h10v12h-10z"/><path d="M158 10h6v14h-6z"/></g><g ${D}><path d="M60 8v10M94 12h-8"/><path d="M108 27h46M112 22v11M120 22v11M128 22v11M136 22v11M144 22v11"/><path d="M48 26h60"/><path d="M12 30l24-1"/><path d="M80 44h6"/></g></svg>`,
 shotgun:`<svg viewBox="0 0 200 60"><g fill="currentColor"><path d="M2 16l42 2v14L2 44q-1-14 0-28z"/><path d="M44 14h38v18H44z"/><path d="M82 15h112v6H82z"/><path d="M82 24h92v6H82z"/><path d="M118 21h34v13h-34z"/><path d="M50 32h12l-4 18H46z"/><path d="M174 22h8v8h-8z"/></g><g ${D}><path d="M122 25h26M122 30h26"/><path d="M62 32q0 8 8 8h8"/><path d="M8 22l30 4"/><path d="M50 20h28"/></g></svg>`,
 sniper:`<svg viewBox="0 0 220 64"><g fill="currentColor"><path d="M2 22h52v26H28l-6-4H4q-4-1-2-4z"/><path d="M54 22h50v12H54z"/><path d="M60 8h54v8H60z"/><path d="M66 16h5v6h-5zM102 16h5v6h-5z"/><path d="M54 5h7v14h-7zM114 4h8v16h-8z"/><path d="M104 24h96v5h-96z"/><path d="M200 21h18v11h-18z"/><path d="M58 34h12l-3 18H52z"/><path d="M80 34h14v10H80z"/></g><g ${D}><path d="M132 29l-9 26M132 29l9 26" stroke="currentColor" stroke-opacity=".9" stroke-width="2"/><path d="M86 24l-10-8"/><path d="M206 21v11M211 21v11"/><path d="M68 12h40"/></g></svg>`
};
const GICONS={
 frag:`<svg viewBox="0 0 64 80"><g fill="currentColor"><ellipse cx="30" cy="48" rx="20" ry="25"/><path d="M23 14h14v9H23z"/><path d="M37 17q16 2 16 22v9q-5-19-16-20z"/></g><g ${D}><path d="M12 38h36M10 48h40M12 58h36M30 24v48M20 26q-6 22 0 44M40 26q6 22 0 44"/><circle cx="17" cy="10" r="6" stroke="currentColor" stroke-opacity="1" stroke-width="2.2"/><path d="M23 12l-1 3"/></g></svg>`,
 flash:`<svg viewBox="0 0 64 80"><g fill="currentColor"><rect x="17" y="22" width="30" height="52" rx="5"/><rect x="20" y="12" width="24" height="12" rx="3"/><path d="M43 14h9v34h-5z"/></g><g ${D}><path d="M17 34h30M17 62h30"/><circle cx="26" cy="46" r="2"/><circle cx="32" cy="46" r="2"/><circle cx="38" cy="46" r="2"/><circle cx="26" cy="53" r="2"/><circle cx="32" cy="53" r="2"/><circle cx="38" cy="53" r="2"/><circle cx="16" cy="9" r="6" stroke="currentColor" stroke-opacity="1" stroke-width="2.2"/><path d="M22 11l1 3"/></g></svg>`,
 smoke:`<svg viewBox="0 0 64 80"><g fill="currentColor"><rect x="14" y="20" width="36" height="56" rx="6"/><rect x="20" y="10" width="24" height="12" rx="3"/><path d="M45 12h9v38h-5z"/></g><g ${D}><path d="M14 36h36M14 48h36"/><path d="M24 14h16M24 18h16"/><path d="M24 60h16M24 66h16"/><circle cx="15" cy="9" r="6" stroke="currentColor" stroke-opacity="1" stroke-width="2.2"/><path d="M21 11l1 3"/></g></svg>`,
 molo:`<svg viewBox="0 0 64 84"><g fill="currentColor"><path d="M20 40q0-9 9-13V16h8v11q9 4 9 13v32q0 8-7 8H27q-7 0-7-8z"/><path d="M28 10h10v8H28z"/><path d="M33 0q9 7 1 14-9-6-1-14z"/></g><g ${D}><path d="M20 46h26M20 70h26"/><rect x="25" y="50" width="16" height="16" rx="1"/><path d="M28 56h10M28 60h10"/><path d="M30 14l6 4"/></g></svg>`,
 med:`<svg viewBox="0 0 64 64"><g fill="currentColor"><rect x="6" y="14" width="52" height="40" rx="7"/><path d="M22 14v-4q0-3 3-3h14q3 0 3 3v4h-5v-2H27v2z"/></g><g stroke="#000" stroke-opacity=".7" stroke-width="7" fill="none"><path d="M32 24v20M22 34h20"/></g></svg>`
};
const AICONS={
 ap:`<svg viewBox="0 0 64 64"><g fill="currentColor"><path d="M8 27h26l16 5-16 5H8z"/><path d="M38 18l18 14-18 14z"/></g><g ${D}><path d="M16 27v10M24 27v10"/></g></svg>`,
 shield:`<svg viewBox="0 0 64 64"><g fill="currentColor"><path d="M32 5l21 7v17q0 19-21 29Q11 48 11 29V12z"/></g><g ${D} stroke-width="2.5"><path d="M32 13v38M19 25h26"/></g></svg>`,
 ammo:`<svg viewBox="0 0 64 64"><g fill="currentColor"><rect x="6" y="30" width="52" height="28" rx="4"/><path d="M14 8h8v18h-8zM28 8h8v18h-8zM42 8h8v18h-8z"/><path d="M14 8q4-6 8 0zM28 8q4-6 8 0zM42 8q4-6 8 0z"/></g><g ${D}><path d="M6 40h52M14 30v28M50 30v28"/><rect x="24" y="44" width="16" height="9" rx="1"/></g></svg>`,
 token:`<svg viewBox="0 0 64 64"><g fill="currentColor"><circle cx="32" cy="32" r="26"/></g><g ${D} stroke-width="2"><circle cx="32" cy="32" r="21"/><circle cx="32" cy="32" r="10"/><path d="M32 6v11M32 47v11M6 32h11M47 32h11M14 14l8 8M42 42l8 8M50 14l-8 8M22 42l-8 8"/></g><circle cx="32" cy="32" r="4" fill="#000" fill-opacity=".6"/></svg>`,
 wcrate:`<svg viewBox="0 0 64 64"><g fill="currentColor"><rect x="4" y="14" width="56" height="38" rx="3"/><rect x="14" y="8" width="36" height="8" rx="2"/></g><g ${D} stroke-width="2"><path d="M4 26h56M4 40h56M18 14v38M46 14v38"/><path d="M24 33h16" stroke-width="3"/></g></svg>`,
 hp:`<svg viewBox="0 0 64 64"><g fill="currentColor"><path d="M32 56C10 40 4 28 4 19 4 11 10 6 17 6c6 0 11 3 15 9 4-6 9-9 15-9 7 0 13 5 13 13 0 9-6 21-28 37z"/></g><path d="M32 22v20M22 32h20" stroke="#000" stroke-opacity=".7" stroke-width="5" fill="none"/></svg>`,
 reload:`<svg viewBox="0 0 64 64"><g fill="currentColor"><path d="M24 22h16l2 26H22z"/><path d="M26 16h12v6H26z"/></g><g ${D} stroke="currentColor" stroke-opacity="1" stroke-width="4"><path d="M10 28a24 24 0 0 1 44 0"/><path d="M54 36a24 24 0 0 1-44 0"/></g><g fill="currentColor"><path d="M56 22l-2 12-10-6zM8 42l2-12 10 6z"/></g></svg>`,
 dmg:`<svg viewBox="0 0 64 64"><g fill="currentColor"><path d="M8 26h30q12 0 18 6-6 6-18 6H8z"/><path d="M8 22h10v20H8z"/></g><g ${D}><path d="M20 26v12M38 26v12"/></g><g stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"><path d="M44 12l-8 10M52 18l-8 8M56 28l-6 2"/></g></svg>`,
 speed:`<svg viewBox="0 0 64 64"><g fill="currentColor"><path d="M20 10h14v22l16 6q8 3 8 10v4H14V40q0-4 4-6l2-2z"/></g><g ${D}><path d="M14 52h44M20 22h14M34 38l10 4"/></g><g stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"><path d="M2 20h10M0 30h8M4 40h8"/></g></svg>`,
 dodge:`<svg viewBox="0 0 64 64"><g stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round"><path d="M12 36a22 22 0 0 1 38-14"/></g><g fill="currentColor"><path d="M58 12L52 32 38 22z"/><circle cx="22" cy="46" r="8"/><path d="M14 56l8-6 10 6z"/></g></svg>`,
 mag:`<svg viewBox="0 0 64 64"><g fill="currentColor"><path d="M20 6h22l-4 40q-1 6-6 6H26q-5 0-6-6z"/></g><g ${D}><path d="M23 14h16M22 22h18M21 30h20"/></g><g stroke="currentColor" stroke-width="5" fill="none"><path d="M52 40v18M43 49h18"/></g></svg>`,
 sil:`<svg viewBox="0 0 64 64"><g fill="currentColor"><rect x="4" y="22" width="12" height="20" rx="2"/><rect x="16" y="18" width="44" height="28" rx="5"/></g><g ${D}><path d="M26 18v28M34 18v28M42 18v28M50 18v28"/><path d="M60 32h2"/></g></svg>`
};
const SKICON={w_rifle:()=>ICONS.rifle,w_shotgun:()=>ICONS.shotgun,w_sniper:()=>ICONS.sniper,g_frag:()=>GICONS.frag,g_flash:()=>GICONS.flash,g_smoke:()=>GICONS.smoke,g_molo:()=>GICONS.molo,a_hp:()=>AICONS.hp,a_reload:()=>AICONS.reload,a_dmg:()=>AICONS.dmg,a_speed:()=>AICONS.speed,a_dodge:()=>AICONS.dodge,m_mag:()=>AICONS.mag,m_sil:()=>AICONS.sil,a_ap:()=>AICONS.ap,a_shield:()=>AICONS.shield};
const icoItem=(t,sub)=>t==='ammo'?AICONS.ammo:t==='med'?GICONS.med:t==='token'?AICONS.token:t==='wcrate'?AICONS.wcrate:t==='gren'?GICONS[sub==='molo'?'molo':sub]:'';


const GTYPES=[{id:'frag',name:'Frammentazione',sk:'g_frag',col:0x55683f},{id:'flash',name:'Flashbang',sk:'g_flash',col:0xe6e6e6},{id:'smoke',name:'Fumogena',sk:'g_smoke',col:0x9aa0a6},{id:'molo',name:'Molotov',sk:'g_molo',col:0xe0762a}];
const SKILLS=[
 {id:'w_rifle',cat:'Armi',name:"Fucile d'assalto",desc:'Arma automatica, ottima a media distanza.'},
 {id:'w_shotgun',cat:'Armi',name:'Pompa',desc:'Devastante a distanza ravvicinata.'},
 {id:'w_sniper',cat:'Armi',name:'Cecchino',desc:'Un colpo, un nemico a terra: abbatte ogni soldato anche senza colpo alla testa. Cadenza lenta. Mira con il tasto destro per lo zoom.'},
 {id:'g_frag',cat:'Granate',name:'Granata a frammentazione',desc:'Esplosione ad area, danneggia tutto nel raggio.'},
 {id:'g_flash',cat:'Granate',name:'Granata flashbang',desc:'Acceca i nemici vicini per qualche secondo.'},
 {id:'g_smoke',cat:'Granate',name:'Granata fumogena',desc:'Nube che blocca la vista ai nemici.'},
 {id:'g_molo',cat:'Granate',name:'Molotov',desc:'Crea un campo di fuoco che brucia chi ci passa.'},
 {id:'a_hp',cat:'Abilità e mod',name:"Corpo d'acciaio",desc:'+30 salute massima.'},
 {id:'a_reload',cat:'Abilità e mod',name:'Mani veloci',desc:'Ricarichi il 35% più in fretta.'},
 {id:'a_dmg',cat:'Abilità e mod',name:'Proiettili perforanti',desc:'+20% danno con tutte le armi.'},
 {id:'a_speed',cat:'Abilità e mod',name:'Scatto',desc:'+15% velocità di movimento.'},
 {id:'a_dodge',cat:'Abilità e mod',name:'Riflessi',desc:'La schivata si ricarica il 40% più in fretta.'},
 {id:'m_mag',cat:'Abilità e mod',name:'Caricatori estesi',desc:'+40% capacità dei caricatori.'},
 {id:'m_sil',cat:'Abilità e mod',name:'Silenziatore',desc:'Gli spari fanno il 55% di rumore in meno.'},
 {id:'a_ap',cat:'Abilità e mod',name:'Munizioni anti-corazza',desc:'Perforano le corazze: contro Élite Omega e Boss MK-IV il danno non viene più assorbito (+30% di penetrazione).'},
 {id:'a_shield',cat:'Abilità e mod',name:'Scudo cinetico',desc:'Barriera che assorbe 40 danni; si ricarica da sola dopo 6 s senza subire colpi.'}
];
const ACTS={
 1:{name:"L'inizio della guerra",sky:0x9aa5a8,fog:.011,ground:0x474e44,bld:0x7a8276,hemiS:0xcfd8dc,hemiG:0x3a4036,sunC:0xfff1d6,sunI:.95,init:14,cap:18,elite:0,allies:0},
 2:{name:'Una possibile vittoria',sky:0xd0905e,fog:.012,ground:0x3d3a38,bld:0x7c6a5e,hemiS:0xffd2a8,hemiG:0x3a2e28,sunC:0xffb070,sunI:1.0,init:18,cap:22,elite:.25,allies:2},
 3:{name:'Tutti contro Malakor',sky:0x2b1218,fog:.014,ground:0x1f1c22,bld:0x3b3541,hemiS:0x8a5a6a,hemiG:0x1a1218,sunC:0xff6a5a,sunI:.7,init:12,cap:16,elite:.35,allies:2},
 4:{name:'La fuga',sky:0x6a3a2a,fog:.011,ground:0x474e44,bld:0x6a625c,hemiS:0xffb890,hemiG:0x2a2220,sunC:0xff8a50,sunI:.8,init:12,cap:16,elite:.4,allies:2},
 5:{name:'Il Protocollo Omega',sky:0x050a12,fog:.0105,ground:0x18212b,bld:0x26323f,hemiS:0x7fb4d8,hemiG:0x101820,sunC:0xbfe8ff,sunI:.14,init:0,cap:0,elite:.5,allies:2}
};
const FL={
 1:{name:'Piano 1 · Atrio',half:52,init:12,cap:14,elite:.1,props:34,sky:0x14110f,col:0x2c2d33,wall:0x3a3d44,wall2:0x4a4e57,ceil:0x1d1e22,acc:0xd9402b,lamp:0xffd9a0,bench:[{x:-34,z:-30},{x:34,z:30}]},
 2:{name:'Piano 2 · Sala server',half:52,init:15,cap:17,elite:.2,props:26,sky:0x0a1317,col:0x1e262b,wall:0x27323a,wall2:0x35444e,ceil:0x12181c,acc:0x33d4e4,lamp:0x9fe6ff,bench:[{x:-44,z:-34},{x:44,z:34}]},
 3:{name:'Piano 3 · Laboratori del Reset',half:52,init:17,cap:19,elite:.3,props:30,sky:0x0f1410,col:0x232a26,wall:0x303a35,wall2:0x40504a,ceil:0x151a17,acc:0x4cd08a,lamp:0xc8ffd8,bench:[{x:-40,z:-32},{x:42,z:32}]},
 4:{name:'Piano 4 · Malakor',half:56,init:12,cap:15,elite:.4,props:16,sky:0x1a0a0e,col:0x211418,wall:0x34202a,wall2:0x4a2a36,ceil:0x140a0e,acc:0xe0261b,lamp:0xff9a8a,bench:[{x:-40,z:-40}]}
};
const MF={
 1:[{t:'Libera Byte e Rook (chiave della cella)',n:1,get:m=>m.freed?1:0},{t:'Elimina 12 nemici',n:12,get:m=>m.kills},{t:'Metti a segno 2 headshot',n:2,get:m=>m.head},{t:'A tempo: 4 nemici in 30 s',n:4,timed:30},{t:'Recupera il fascicolo nascosto',n:1,get:m=>m.intel}],
 2:[{t:'Elimina 16 nemici',n:16,get:m=>m.kills},{t:'Elimina 2 nemici con le granate',n:2,get:m=>m.gKills},{t:'Elimina 3 nemici da accovacciato o prono',n:3,get:m=>m.crKills},{t:'Elimina 2 nemici di sorpresa (prima che ti vedano)',n:2,get:m=>m.sneak},{t:'Recupera il fascicolo nascosto',n:1,get:m=>m.intel}],
 3:[{t:'Elimina 20 nemici',n:20,get:m=>m.kills},{t:'Metti a segno 4 headshot',n:4,get:m=>m.head},{t:'Lancia 3 granate',n:3,get:m=>m.throws},{t:'A tempo: 5 nemici in 35 s',n:5,timed:35},{t:'Recupera il fascicolo nascosto',n:1,get:m=>m.intel}],
 4:[{t:'Elimina 10 nemici (extra)',n:10,get:m=>m.kills},{t:'Metti a segno 3 headshot (extra)',n:3,get:m=>m.head}]
};
const MDEF={
 1:[{t:'Elimina 15 nemici',n:15,get:m=>m.kills},{t:'Metti a segno 3 headshot',n:3,get:m=>m.head},{t:'A tempo: 5 nemici in 40 s',n:5,timed:40},{t:'Elimina 4 nemici da accovacciato o prono',n:4,get:m=>m.crKills},{t:'Scavalca 3 muri bassi',n:3,get:m=>m.vault},{t:'Recupera 3 fascicoli della Resistenza',n:3,get:m=>m.intel},{t:'Abbatti un nemico da oltre 45 m',n:1,get:m=>m.far}],
 2:[{t:'Elimina 30 nemici',n:30,get:m=>m.kills},{t:'Metti a segno 5 headshot',n:5,get:m=>m.head},{t:'A tempo: 6 nemici in 45 s',n:6,timed:45},{t:'Elimina 3 nemici con le granate',n:3,get:m=>m.gKills},{t:'Lancia 4 granate',n:4,get:m=>m.throws}],
 3:[{t:'Elimina 20 nemici (extra)',n:20,get:m=>m.kills},{t:'Metti a segno 4 headshot (extra)',n:4,get:m=>m.head},{t:'A tempo: 5 nemici in 35 s (extra)',n:5,timed:35}]
};

/* ============ stato ============ */
const joy={x:0,y:0};
const DIFFS={easy:{n:'Facile',hp:.8,dmg:.55,acc:.7,rate:.85},mid:{n:'Intermedio',hp:1,dmg:1,acc:1,rate:1},hard:{n:'Difficile',hp:1.25,dmg:1.4,acc:1.2,rate:1.15},extreme:{n:'Estremo',hp:1.6,dmg:2.1,acc:1.45,rate:1.3}};
const G={diff:'mid',mode:'desktop',sens:1,state:'title',act:1,floor:0,exit:null,cell:null,hasKey:false,actT:0,noLock:false,snap:null,time:0,over:false,stats:{kills:0,head:0}};
const P={x:SPAWN.x,z:SPAWN.z,y:0,yaw:0,pitch:.12,bodyYaw:0,hp:110,hpMax:110,stance:0,stV:0,slide:0,cover:false,cHold:0,sX:0,sZ:1,dodge:0,dodgeCd:0,dX:0,dZ:1,vault:null,wi:0,fireCd:0,reload:0,med:1,tokens:0,aim:false,aimT:0,hurt:0,noiseT:0,flash:0,resetLock:0,healT:0,exposed:0,moved:0,gsel:0,shake:0,sprint:false,dead:false,
  w:[],gren:{frag:0,flash:0,smoke:0,molo:0},sk:new Set()};
let MS={kills:0,head:0,crKills:0,vault:0,gKills:0,throws:0,intel:0,sneak:0,far:0}, killTimes=[], mdone=[];
let world=null,cols=[],items=[],benches=[],enemies=[],allies=[],smokes=[],fires=[],nades=[],bolts=[],terminals=[],gate=null,codeTerm=null,boss=null,spawnT=0;
let tracers=[],parts=[],fxs=[];
const has=id=>P.sk.has(id);
const gUnlocked=()=>GTYPES.filter(g=>has(g.sk)).length;
/* ===== modifiche alle armi (banco da lavoro): per ogni slot una scala di livelli, il prezzo in token cresce con l'importanza ===== */
const MODSLOTS=[
 {k:'mg',name:'Caricatore',lv:[{n:'Caricatore esteso',c:2,d:'+30% di colpi nel caricatore.'},{n:'Caricatore a tamburo',c:4,d:'+70% di colpi nel caricatore.'}]},
 {k:'sg',name:'Mirino',lv:[{n:'Punto rosso',c:2,d:'In mira: -20% dispersione, zoom +10%.'},{n:'Ottica ibrida',c:4,d:'In mira: -35% dispersione, zoom +25%.'}]},
 {k:'lz',name:'Laser',lv:[{n:'Puntatore laser',c:3,d:'Raggio rosso visibile. Dal fianco: -30% dispersione.'}]},
 {k:'br',name:'Canna',lv:[{n:'Canna lunga',c:3,d:'Gittata +25%, -20% dispersione.'},{n:'Canna pesante',c:5,d:'Gittata +35%, danno +15%, -10% dispersione.'}]},
 {k:'gr',name:'Impugnatura',lv:[{n:'Impugnatura verticale',c:2,d:'Rinculo -30%, meno dispersione in movimento.'},{n:'Impugnatura ergonomica',c:3,d:'Rinculo -45%, ricarica -15%, mira pi\u00f9 rapida.'}]}
];
const wm=(i,k)=>(P.w[i]&&P.w[i].m&&P.w[i].m[k])|0;
const MODF={mag:[1,1.3,1.7],adsSp:[1,.8,.65],zoom:[1,1.1,1.25],brSp:[1,.8,.9],brRg:[1,1.25,1.35],brDm:[1,1,1.15],grRc:[1,.7,.55],grRl:[1,1,.85]};
const magMax=i=>Math.ceil(WEAPONS[i].mag*(has('m_mag')?1.4:1)*MODF.mag[wm(i,'mg')]);
function resetPlayerFull(){
  P.shd=0;P.sk=new Set();P.tokens=0;P.med=1;P.gren={frag:0,flash:0,smoke:0,molo:0};P.hpMax=110;P.hp=110;P.gsel=0;P.wi=0;
  P.w=WEAPONS.map((w,i)=>({mag:w.mag,res:w.res,own:i===0,m:{mg:0,sg:0,lz:0,br:0,gr:0}}));
}
resetPlayerFull();
