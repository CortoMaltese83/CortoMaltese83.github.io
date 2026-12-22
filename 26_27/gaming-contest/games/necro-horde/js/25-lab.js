'use strict';
/* === 24-lab.js - Laboratorio O.R. abbandonato e boss secondario: IL SOVRADOSATO === */
/* ==========================================================================
   LABORATORIO (sala nell'angolo sud-ovest della miniera, dopo i massi dell'entrata)
   - Corridoio buio dalla sala d'ingresso della miniera, tavoli con appunti (lore), colonne.
   - Una porta coperta di fungo O.R. nel muro sud: al 1o colpo la schermata vibra e si sente un
     rumore, al 2o il Sovradosato sfonda il muro (la stanza dietro e' la stanza della ricompensa).
   IL SOVRADOSATO
   - 3500 HP (fase 2 sotto i 2000) + 500 HP "verdi" (scudo) che si rigenerano moltissimo
     finche' restano sacche vive (6 all'inizio, 200 HP l'una).
   - Fase 2: ogni 150-300 HP di danno ricrescono 1 (raro), 2 o 3 sacche da 100 HP (max 4 vive).
   - Non e' immune a esplosioni e fuoco: sono le armi giuste contro le sacche.
   ========================================================================== */
const LAB = {
  x0: MX0 + 1 * MC, x1: MX0 + 9 * MC, z0: MZ0 + 19 * MC, z1: MZ0 + 25 * MC,   // sala: x 124..156, z 20..44
  cx: MX0 + 5 * MC, rz0: MZ0 + 26 * MC, rz1: MZ0 + 28 * MC,                   // stanza ricompensa z 48..56
  pillars: [[132, 26], [148, 26], [132, 38], [148, 38]],
  MAX_HP: 3500, PHASE2_HP: 2000, SHIELD: 500, SAC_HP1: 200, SAC_HP2: 100, SAC_REGEN: 85
};
const lab = {
  mode: 'sealed',          // sealed | rumble | burst | intro | fight | phase | dying | done
  doorHits: 0, t: 0, hp: LAB.MAX_HP, shield: LAB.SHIELD, phase: 1, g: null, sacs: [], proj: [], puddles: [],
  atk: null, at: 0, cd: 2, burstCd: 9, tired: 0, stun: 0, poisonT: 0, poisonAcc: 0, dmgAcc: 0, nextRegrow: 200,
  defeated: false, caseOpen: false, retrying: false, notesRead: 0, ry: 0, knock: null, charge: null, dyingT: 0
};
let labScene = null, labBarEl = null, labRetryEl = null, labNoteEl = null, labNoteOpen = false;
const LAB_BAR_X = 138;   // il corridoio d'ingresso va da x 136 a 140 (centro 138): la barricata e' centrata li'
const LAB_SEAL = { x: 138, z: 18.8, w: 4.2, d: 2.4 };   // sigillo di fungo O.R. sul corridoio, davanti alla sala
const LAB_BAR_HP = 6;   // colpi leggeri per spaccare la porta serrata (col piccone di ossa, 1 per colpo)
const _lv1 = new THREE.Vector3(), _lv2 = new THREE.Vector3();
const LAB_NOTES = [
  { pos: [128.4, 23.0], title: 'REGISTRO DEL LABORATORIO 7 - GIORNO 212', text: 'Il Soggetto Zero ha assorbito la dose di O.R. più alta mai registrata. Il micelio non cura più: si nutre. Le ossa della camera 7 hanno ripreso a muoversi da sole. Non è un paziente. È una rete.' },
  { pos: [126.9, 34.0], title: 'MEMO URGENTE - DR. HALVORSEN', text: 'Due visitatori con un occhio vuoto cucito sulla tunica hanno forzato il blocco C nella notte. Hanno portato via i campioni e lasciato tutto il resto. Dicevano di "dover svegliare i fratelli". Prima di andarsene hanno cambiato la frequenza del micelio.' },
  { pos: [153.1, 34.2], title: 'SCRITTO A MANO, SUL MURO', text: 'NON APRITE LA CAMERA 7. Non l\'abbiamo guarito: l\'abbiamo solo saziato. Una cura andata male.' },
  { pos: [LAB.cx - 5.6, LAB.rz0 + 2.5], y: 0.94, room: true, title: 'TEST 31 - IL MICELIO COME UTENSILE', text: 'Legato a una lega di titanio, il fungo obbedisce solo a chi indossa il guanto: fa luce, scalda, trattiene i colpi. Nessuna rete, nessuna frequenza, un solo comando: quello del portatore. Il Direttore dice che questa, finalmente, è la cura.' },
  { pos: [LAB.cx + 5.6, LAB.rz0 + 2.5], y: 0.94, room: true, title: 'PROTOTIPO "BRACCIO-0" - RISERVATO', text: 'Il Direttore voleva un\'arma contro il Soggetto Zero, nel caso si fosse risvegliato. Abbiamo nascosto il prototipo nella camera di contenimento, dietro il fungo. I due visitatori hanno portato via tutti i campioni, ma qui non sono entrati. Forse è stato meglio così.' }
];

/* ---------------------------------------------------------------- scenario */
(function buildLab() {
  const root = new THREE.Group(); scene.add(root);
  const mat = c => applyPS1Shader(new THREE.MeshLambertMaterial({ color: c }));
  // piastrelle bianche da laboratorio
  const tcv = document.createElement('canvas'); tcv.width = tcv.height = 64; const tg = tcv.getContext('2d');
  tg.fillStyle = '#f0f2f4'; tg.fillRect(0, 0, 64, 64); for (let i = 0; i < 40; i++) { tg.fillStyle = 'rgba(150,160,170,0.10)'; tg.fillRect(Math.random() * 64, Math.random() * 64, 3, 3); }
  tg.strokeStyle = '#b4bcc4'; tg.lineWidth = 2; tg.strokeRect(1, 1, 62, 62); tg.beginPath(); tg.moveTo(32, 0); tg.lineTo(32, 64); tg.moveTo(0, 32); tg.lineTo(64, 32); tg.stroke();
  const tileTex = new THREE.CanvasTexture(tcv); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.magFilter = THREE.NearestFilter;
  const tile = (w, h, col) => { const t = tileTex.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, w / 2), Math.max(1, h / 2)); return applyPS1Shader(new THREE.MeshLambertMaterial({ map: t, color: col || 0xf6f8fa })); };
  const mMetal = mat(0x565c66), mDark = mat(0x2e3238);
  const bx = (w, h, d, x, y, z, m, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); (par || root).add(o); return o; };
  // pavimento
  bx(LAB.x1 - LAB.x0, 0.06, LAB.z1 - LAB.z0 + 0.1, (LAB.x0 + LAB.x1) / 2, 0.03, (LAB.z0 + LAB.z1) / 2, tile(32, 24, 0x9aa2aa));
  bx(16, 0.06, 8, LAB.cx, 0.03, (LAB.rz0 + LAB.rz1) / 2, tile(16, 8, 0x9aa2aa));
  // pareti: parte bassa rivestita di piastrelle bianche (la parte alta resta roccia)
  const clad = (w, d, x, z) => { bx(w, 3.6, d, x, 1.8, z, tile(Math.max(w, d), 3.6)); bx(w + 0.04, 0.16, d + 0.06, x, 3.68, z, mDark); };
  clad(0.26, LAB.z1 - LAB.z0, LAB.x0 + 0.13, (LAB.z0 + LAB.z1) / 2); clad(0.26, LAB.z1 - LAB.z0, LAB.x1 - 0.13, (LAB.z0 + LAB.z1) / 2);
  clad(14, 0.26, 131, LAB.z0 + 0.13); clad(14, 0.26, 149, LAB.z0 + 0.13);
  clad(8, 0.26, 128, LAB.z1 - 0.13); clad(8, 0.26, 152, LAB.z1 - 0.13);
  // colonne bianche (riparo dall'esplosione)
  LAB.pillars.forEach(([x, z]) => { bx(1.9, 5.6, 1.9, x, 2.8, z, tile(7.6, 5.6)); bx(2.1, 0.2, 2.1, x, 0.1, z, mDark); bx(2.1, 0.2, 2.1, x, 5.5, z, mDark); addBoxCollider(x, z, 1.9, 1.9); });
  // tavoli con appunti
  [[128.5, 23], [127, 34], [153, 34], [151.5, 23]].forEach(([x, z]) => { bx(3, 0.14, 1.4, x, 0.85, z, mMetal); [[-1.3, -0.5], [1.3, -0.5], [-1.3, 0.5], [1.3, 0.5]].forEach(([dx, dz]) => bx(0.12, 0.85, 0.12, x + dx, 0.42, z + dz, mMetal)); addBoxCollider(x, z, 3, 1.4, { h: 0.95 }); });
  // cilindri di contenimento rotti
  const glass = new THREE.MeshLambertMaterial({ color: 0x4a8c88, transparent: true, opacity: 0.28, side: THREE.DoubleSide });
  [[125.9, 29], [125.9, 38], [154.1, 29], [154.1, 38]].forEach(([x, z], i) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.8, 10, 1, true), glass); t.position.set(x, 1.4, z); root.add(t);
    bx(1.9, 0.25, 1.9, x, 0.12, z, mMetal); addBoxCollider(x, z, 1.6, 1.6);
    const pud = new THREE.Mesh(new THREE.CircleGeometry(1.5, 10), new THREE.MeshPhongMaterial({ color: 0x1d6a38, emissive: 0x0a3a1a, specular: 0xffffff, shininess: 80 })); pud.rotation.x = -Math.PI / 2; pud.position.set(x + (i % 2 ? -0.8 : 0.8), 0.08, z + 0.3); root.add(pud);
  });
  labScene = { root, fungusMat: null, door: null, plug: null, plugCol: null, fungusBlobs: [], mass: null, massCol: null, caseG: null, lights: [], tubes: [], notes: [], reward: [], bar: null };
  // fungo sulle pareti: poche vene luminose + tentacoli viscidi che pendono e strisciano
  const veinMat = new THREE.MeshBasicMaterial({ color: 0x2dff6a }); labScene.fungusMat = veinMat;
  for (let i = 0; i < 24; i++) {
    const side = i % 3, h = 0.6 + Math.random() * 2.0;
    const x = side === 0 ? LAB.x0 + 0.3 : side === 1 ? LAB.x1 - 0.3 : LAB.x0 + 8 + Math.random() * 16;
    const z = side === 2 ? LAB.z1 - 0.3 : LAB.z0 + 2 + Math.random() * 20;
    const v = new THREE.Mesh(new THREE.BoxGeometry(side === 2 ? h : 0.08, side === 2 ? 0.08 : h, 0.08), veinMat);
    v.position.set(x, 3.8 + Math.random() * 1.2, z); v.rotation.z = (Math.random() - 0.5) * 0.9; root.add(v);
  }
  for (let i = 0; i < 22; i++) {       // tentacoli dalle pareti laterali, sopra le piastrelle
    const east = i % 2, x = east ? LAB.x1 - 0.35 : LAB.x0 + 0.35, z = LAB.z0 + 1.5 + Math.random() * 21;
    makeTendril(root, x, 2.2 + Math.random() * 2.6, z, east ? -1 : 1, (Math.random() - 0.6) * 0.8, (Math.random() - 0.5) * 0.8, 1.2 + Math.random() * 1.8, 0.08 + Math.random() * 0.07, 'lab');
    if (i % 3 === 0) makeSlimeBulb(root, x + (east ? -0.15 : 0.15), 2.5 + Math.random() * 2, z, 0.22 + Math.random() * 0.25);
  }
  for (let i = 0; i < 9; i++)          // tentacoli che pendono dal soffitto (da qui cadono le gocce)
    makeTendril(root, LAB.x0 + 4 + Math.random() * 24, 5.1, LAB.z0 + 3 + Math.random() * 17, 0.1, -1, 0.1, 1.4 + Math.random() * 1.3, 0.1, 'lab');
  // muro sud da sfondare (bianco) + porta di fungo O.R.
  const plug = bx(16, 6.9, 4, LAB.cx, 3.45, LAB.z1 + 2, tile(16, 6.9)); addBoxCollider(LAB.cx, LAB.z1 + 2, 16, 4); labScene.plug = plug; labScene.plugCol = colliders[colliders.length - 1];
  const door = new THREE.Group(); door.position.set(LAB.cx, 0, LAB.z1 - 0.2); root.add(door); labScene.door = door;
  bx(3.8, 4.1, 0.35, 0, 2.05, 0, mMetal, door); bx(0.25, 4.3, 0.5, -2.05, 2.15, 0, mDark, door); bx(0.25, 4.3, 0.5, 2.05, 2.15, 0, mDark, door); bx(4.35, 0.25, 0.5, 0, 4.25, 0, mDark, door);
  const stripeA = mat(0x15151a), stripeB = mat(0xe0b020);
  for (let i = 0; i < 16; i++) bx(1, 0.35, 0.1, -7.5 + i, 6.3, 0.05, i % 2 ? stripeA : stripeB, door);
  for (let i = 0; i < 30; i++) { const bb = makeSlimeBulb(door, (Math.random() - 0.5) * 6.2, 0.3 + Math.random() * 4.2, -(0.2 + Math.random() * 0.45), 0.28 + Math.random() * 0.45); labScene.fungusBlobs.push(bb); }
  for (let i = 0; i < 16; i++) makeTendril(door, (Math.random() - 0.5) * 5.4, 0.3 + Math.random() * 4.2, -0.5, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.2, -0.3, 1.0 + Math.random() * 1.8, 0.09 + Math.random() * 0.08, 'lab');
  // appunti da leggere (sui tavoli e sul pavimento)
  const paperM = new THREE.MeshLambertMaterial({ color: 0xe8e0c0, emissive: 0x2a2610 });
  LAB_NOTES.forEach((n, i) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.45), paperM); p.position.set(n.pos[0], n.y !== undefined ? n.y : (i === 2 ? 0.2 : 0.97), n.pos[1]); p.rotation.y = 0.4 * i; root.add(p); labScene.notes.push(p); if (n.room) p.visible = false; });
  // luci: 2 fredde (fluorescenti) e 2 verdi, piu forti di prima
  [[132, 26, 0xdde8ff, 1.7], [148, 38, 0xdde8ff, 1.7], [132, 38, 0x44ff77, 1.1], [148, 26, 0x44ff77, 1.1]].forEach(([x, z, c, k]) => {
    const l = new THREE.PointLight(c, k, 28, 1.2); l.position.set(x, 4.4, z); root.add(l); labScene.lights.push(l);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.28), new THREE.MeshBasicMaterial({ color: c === 0xdde8ff ? 0xf2f7ff : 0xb8ffd0 })); tube.position.set(x, 5.05, z); root.add(tube); labScene.tubes.push(tube);
  });
  // porta serrata del laboratorio (assi): allineata e centrata nel corridoio, va spaccata
  const bar = new THREE.Group(); bar.position.set(LAB_BAR_X, 0, 13.0); root.add(bar);
  const plankM = [matWood, matDarkWood];
  for (let i = 0; i < 5; i++) { const pl = bx(3.7, 0.64, 0.2, (Math.random() - 0.5) * 0.06, 0.42 + i * 0.74, 0, plankM[i % 2], bar); pl.rotation.z = (Math.random() - 0.5) * 0.05; }
  bx(0.3, 3.9, 0.12, -1.25, 1.95, -0.15, matWood, bar); bx(0.3, 3.9, 0.12, 1.25, 1.95, -0.15, matWood, bar);
  const tapeM = new THREE.MeshBasicMaterial({ color: 0xe0b020 });
  const t1 = bx(4.4, 0.17, 0.04, 0, 2.0, -0.23, tapeM, bar); t1.rotation.z = 0.55; const t2 = bx(4.4, 0.17, 0.04, 0, 2.0, -0.23, tapeM, bar); t2.rotation.z = -0.55;
  bx(0.4, 4.0, 0.5, -1.8, 2.0, 0, matWood, bar); bx(0.4, 4.0, 0.5, 1.8, 2.0, 0, matWood, bar); bx(4.0, 0.35, 0.5, 0, 3.85, 0, matWood, bar);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const cg = cv.getContext('2d');
  cg.fillStyle = '#26282d'; cg.fillRect(0, 0, 512, 128); cg.strokeStyle = '#e0b020'; cg.lineWidth = 8; cg.strokeRect(6, 6, 500, 116);
  cg.fillStyle = '#e0b020'; cg.font = 'bold 40px monospace'; cg.textAlign = 'center'; cg.fillText('LABORATORIO O.R.', 256, 58); cg.font = 'bold 30px monospace'; cg.fillText('ACCESSO VIETATO', 256, 100);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })); sign.position.set(0, 3.1, -0.24); sign.rotation.y = Math.PI; bar.add(sign);
  addBoxCollider(LAB_BAR_X, 13.0, 4.0, 0.5);
  labScene.bar = { g: bar, col: colliders[colliders.length - 1], hp: LAB_BAR_HP, alive: true, shake: 0 };
  // stanza della ricompensa: campioni su una mensola e due tavolini con appunti
  const jarM = new THREE.MeshBasicMaterial({ color: 0x39ff6e });
  for (let i = 0; i < 6; i++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 8), jarM); j.position.set(LAB.cx - 5 + i * 2, 1.2, LAB.rz1 - 0.8); root.add(j); labScene.reward.push(j); j.visible = false; }
  [[LAB.cx - 5.6, LAB.rz0 + 2.5], [LAB.cx + 5.6, LAB.rz0 + 2.5]].forEach(([x, z]) => { const tb = bx(1.6, 0.12, 1.0, x, 0.85, z, mMetal); bx(0.1, 0.8, 0.1, x - 0.6, 0.4, z, mMetal); bx(0.1, 0.8, 0.1, x + 0.6, 0.4, z, mMetal); labScene.reward.push(tb); tb.visible = false; });
  // UI
  labBarEl = document.createElement('div'); labBarEl.id = 'lab-bar';
  labBarEl.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);width:min(620px,86vw);z-index:60;display:none;text-align:center;pointer-events:none;';
  labBarEl.innerHTML = '<div style="color:#7dff9a;letter-spacing:3px;font-size:20px;text-shadow:2px 2px 0 #000;">IL SOVRADOSATO</div>'
    + '<div style="position:relative;height:20px;background:#0c1410;border:2px solid #2c5a3a;margin-top:4px;"><div id="lab-main" style="height:100%;width:100%;background:linear-gradient(90deg,#c43a3a,#8a3ad0);"></div><div style="position:absolute;left:57.1%;top:-3px;bottom:-3px;width:2px;background:#fff8;"></div></div>'
    + '<div style="height:9px;background:#0c1410;border:2px solid #2c5a3a;border-top:none;"><div id="lab-green" style="height:100%;width:100%;background:#39ff6e;"></div></div>'
    + '<div id="lab-sacs" style="color:#9dffb4;font-size:16px;margin-top:3px;text-shadow:1px 1px 0 #000;"></div>';
  document.body.appendChild(labBarEl);
  labRetryEl = document.createElement('div'); labRetryEl.id = 'lab-retry';
  labRetryEl.style.cssText = 'position:fixed;inset:0;background:rgba(0,12,4,.85);z-index:100;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#d9ffe5;text-align:center;';
  labRetryEl.innerHTML = '<div style="font-size:32px;letter-spacing:3px;color:#39ff6e;">IL SOVRADOSATO TI HA ABBATTUTO</div><div id="lab-retry-t" style="font-size:22px;"></div><div style="display:flex;gap:14px;"><button class="retro-btn" id="lab-retry-btn">RIBELLATI</button><button class="retro-btn" id="lab-exit-btn">ESCI</button></div>';
  document.body.appendChild(labRetryEl);
  labNoteEl = document.createElement('div'); labNoteEl.id = 'lab-note';
  labNoteEl.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:90;display:none;align-items:center;justify-content:center;';
  labNoteEl.innerHTML = '<div style="width:min(640px,88vw);background:#e8e0c0;color:#2a2410;border:4px solid #5a4a20;box-shadow:8px 8px 0 #000;padding:22px 26px;font-size:24px;line-height:1.3;text-align:left;"><div id="lab-note-t" style="font-family:\'Press Start 2P\',monospace;font-size:13px;margin-bottom:14px;color:#6a1a1a;"></div><div id="lab-note-x"></div><div style="margin-top:16px;font-size:16px;color:#6a5a30;">[<span data-k="interact">E</span>] / Esc per chiudere</div></div>';
  document.body.appendChild(labNoteEl);
  document.getElementById('lab-retry-btn').addEventListener('click', () => labRetry());
  document.getElementById('lab-exit-btn').addEventListener('click', () => labExitToMenu());
  window.addEventListener('keydown', e => { if (!labNoteOpen) return; if (e.code === 'Escape' || e.code === KB.interact || e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); labCloseNote(); } }, true);
})();

/* ---------------------------------------------------------------- utilita' */
function labBusy() { return lab.mode === 'rumble' || lab.mode === 'burst' || lab.mode === 'intro' || lab.mode === 'fight' || lab.mode === 'phase' || lab.mode === 'dying'; }
function labFightActive() { return !lab.retrying && (lab.mode === 'burst' || lab.mode === 'intro' || lab.mode === 'fight' || lab.mode === 'phase'); }
function labInRoom(p, m) { return p.x > LAB.x0 - (m || 0) && p.x < LAB.x1 + (m || 0) && p.z > LAB.z0 - (m || 0) && p.z < LAB.z1 + (m || 0); }
function labHurt(d) {
  if (state.godInvincible || state.gameOver || state.dashActiveTimer > 0) return false;
  if (armorParryHit('lab', null)) return false;
  state.hp = Math.max(0, state.hp - d); sfx.hurt(); state.shakeTimer = 0.25; updateHUD(); if (state.hp <= 0) triggerGameOver(); return true;
}
function labPush(dx, dz, dist, dur) { const l = Math.hypot(dx, dz) || 1; lab.knock = { x: dx / l, z: dz / l, v: dist / dur, t: dur }; }
function labLeaf() { return _labGreen || (_labGreen = new THREE.MeshLambertMaterial({ color: 0x2fa84a })); }
let _labGreen = null;
function labSpores(p, n) { for (let i = 0; i < n; i++) spawnChips(p, labLeaf(), 1, 3.5); }
function labBarUpdate() {
  if (!labBarEl) return;
  const show = lab.g && (lab.mode === 'fight' || lab.mode === 'phase' || lab.mode === 'intro' || lab.mode === 'dying');
  labBarEl.style.display = show ? 'block' : 'none'; if (!show) return;
  document.getElementById('lab-main').style.width = Math.max(0, lab.hp / LAB.MAX_HP * 100) + '%';
  document.getElementById('lab-main').style.background = lab.phase === 2 ? 'linear-gradient(90deg,#d93030,#8a3ad0)' : '#8a3ad0';
  document.getElementById('lab-green').style.width = Math.max(0, lab.shield / LAB.SHIELD * 100) + '%';
  const alive = lab.sacs.filter(s => s.alive).length;
  document.getElementById('lab-sacs').textContent = alive ? 'SACCHE: ' + alive + (lab.shield < LAB.SHIELD ? '' : '  (rompile per far scendere lo scudo)') : 'SENZA SACCHE: lo scudo non si rigenera';
}

/* ---------------------------------------------------------------- appunti, cofanetto, porta */
function labCloseNote() { labNoteOpen = false; labNoteEl.style.display = 'none'; state.paused = false; try { lockPointer(); } catch (e) {} }
function labOpenNote(i) {
  const n = LAB_NOTES[i]; document.getElementById('lab-note-t').textContent = n.title; document.getElementById('lab-note-x').textContent = n.text;
  labNoteEl.style.display = 'flex'; labNoteOpen = true; state.paused = true; unlockPointer(); applyKeyLabels();
}
function labNearNote() { if (!state.mine) return -1; for (let i = 0; i < LAB_NOTES.length; i++) { if (LAB_NOTES[i].room && !lab.defeated) continue; if (Math.hypot(state.pos.x - LAB_NOTES[i].pos[0], state.pos.z - LAB_NOTES[i].pos[1]) < 2.4) return i; } return -1; }
function labNearCase() { return state.mine && lab.defeated && !lab.caseOpen && labScene.caseG && Math.hypot(state.pos.x - LAB.cx, state.pos.z - (LAB.rz1 - 1.8)) < 2.8; }
function labPromptText() {
  if (!state.mine || labNoteOpen) return null;
  if (labNearCase()) return "PRENDI L'ARMATURA DI TITANIO O.R.";
  if (labNearNote() >= 0) return 'LEGGI GLI APPUNTI';
  return null;
}
function labInteract() {
  if (!state.mine) return false;
  if (labNearCase()) { labTakeArmor(); return true; }
  const n = labNearNote(); if (n >= 0) { labOpenNote(n); return true; }
  return false;
}
// teca con l'armatura (braccio + stivali): compare quando il boss e' sconfitto
function labBuildCase() {
  const sc = labScene; if (sc.caseG) return;
  const g = new THREE.Group(); g.position.set(LAB.cx, 0, LAB.rz1 - 1.8);
  const baseM = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x4a5058 })), glass = new THREE.MeshLambertMaterial({ color: 0x7fc8c0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const ped = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.5), baseM); ped.position.y = 0.45; g.add(ped);
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.9, 1.4), glass); box.position.y = 1.85; g.add(box);
  const arm = armorMakeArm(true); arm.position.set(-0.45, 1.75, 0); arm.rotation.set(0.1, 0.5, 0); arm.scale.setScalar(1.7); g.add(arm); g.userData.arm = arm;
  const bootM = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x8e98a4 })), bootD = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x4f5760 }));
  [0.45, 0.85].forEach((x, i) => {
    const b = new THREE.Group(); const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.55), bootM); foot.position.set(0, 0.1, 0.1); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.28), bootM); leg.position.set(0, 0.42, -0.02);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.6), bootD); sole.position.set(0, 0.0, 0.1); b.add(foot, leg, sole);
    makeTendril(b, 0, 0.62, 0, 0.2, 1, 0.1, 0.22, 0.025, 'lab'); b.position.set(x - 0.1, 1.45, -0.1 + i * 0.12); b.rotation.y = 0.3 - i * 0.2; g.add(b);
  });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0x6bff9a, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 1.85; g.add(glow);
  scene.add(g); sc.caseG = g;
}
function labTakeArmor() {
  lab.caseOpen = true; armor.arm = true; armor.boots = true; sfx.pickup(); sfx.playTone(392, null, 0.8, 'sine', 0.08); setTimeout(() => sfx.playTone(588, null, 1.0, 'sine', 0.07), 220);
  if (labScene.caseG) { scene.remove(labScene.caseG); labScene.caseG = null; }
  showToast('BRACCIO E STIVALI DI TITANIO O.R.! [' + kn('attack') + '] pugno/parry • [' + kn('pound') + '] ground pound • il braccio fa luce');
  updateHUD(); try { renderInventorySlotsHUD(); } catch (e) {}
}

/* ---------------------------------------------------------------- il Sovradosato: modello */
const LAB_SAC_ANCHORS = [[0, 1.45, -0.8, 0.62], [-0.62, 0.8, -0.75, 0.55], [0.62, 0.8, -0.75, 0.55], [-1.35, 1.95, 0, 0.5], [1.35, 1.95, 0, 0.5], [0, 0.95, 0.75, 0.55]];
function labBuildBoss() {
  if (lab.g) { scene.remove(lab.g); lab.g = null; }
  const g = new THREE.Group(), P = c => applyPS1Shader(new THREE.MeshLambertMaterial({ color: c }));
  const bone = P(0xd2d6b4), dark = P(0x445a38), glowG = new THREE.MeshBasicMaterial({ color: 0x39ff6e }), eyeM = new THREE.MeshBasicMaterial({ color: 0xc8ff2a });
  const add = (par, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); par.add(o); return o; };
  const mkLeg = x => { const l = new THREE.Group(); l.position.set(x, 1.7, 0); add(l, 0.5, 1.7, 0.5, bone, 0, -0.85, 0); add(l, 0.62, 0.25, 0.95, bone, 0, -1.65, 0.2); g.add(l); return l; };
  const legL = mkLeg(-0.5), legR = mkLeg(0.5);
  const torso = new THREE.Group(); torso.position.set(0, 1.9, 0); torso.rotation.x = 0.35; g.add(torso);
  add(torso, 1.7, 1.8, 1.0, bone, 0, 0.9, 0); add(torso, 1.3, 1.25, 0.05, glowG, 0, 0.9, 0.52);
  for (let i = 0; i < 5; i++) add(torso, 1.9, 0.12, 0.1, dark, 0, 0.35 + i * 0.34, 0.58);
  add(torso, 0.75, 0.6, 0.75, bone, -1.2, 1.65, 0); add(torso, 0.75, 0.6, 0.75, bone, 1.2, 1.65, 0);
  const head = new THREE.Group(); head.position.set(0, 2.15, 0.25); torso.add(head);
  add(head, 0.85, 0.85, 0.95, bone, 0, 0, 0); add(head, 0.14, 0.14, 0.08, eyeM, -0.22, 0.1, 0.5); add(head, 0.14, 0.14, 0.08, eyeM, 0.22, 0.1, 0.5);
  const mouth = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), slimeDark); mouth.position.set(0, -0.3, 0.46); head.add(mouth);
  const mkArm = x => { const a = new THREE.Group(); a.position.set(x, 1.6, 0); add(a, 0.45, 1.5, 0.45, bone, 0, -0.75, 0); const f = new THREE.Group(); f.position.set(0, -1.5, 0); add(f, 0.5, 1.5, 0.5, bone, 0, -0.75, 0); add(f, 0.85, 0.7, 0.85, dark, 0, -1.6, 0.1); a.add(f); a.fore = f; torso.add(a); return a; };
  const armL = mkArm(-1.35), armR = mkArm(1.35);
  [[-1.3, 2.05], [1.3, 2.05]].forEach(([x, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 5), glowG); c.position.set(x, y + 0.25, 0.1); torso.add(c); });
  lab.sacs = LAB_SAC_ANCHORS.map(([x, y, z, r], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), makeSacMaterial()); m.position.set(x, y, z); torso.add(m);
    return { mesh: m, anchor: i, r, hp: LAB.SAC_HP1, alive: true, grow: 0, flash: 0, baseR: r };
  });
  purgeTendrils('boss');
  [[-1.3, 2.05, -1], [1.3, 2.05, 1]].forEach(([x, y, sd]) => { for (let k = 0; k < 2; k++) { const td = makeTendril(torso, x, y, 0.1, sd * 0.7, 0.9, (k - 0.5) * 0.8, 0.9 + Math.random() * 0.5, 0.07, 'always'); td.owner = 'boss'; } });
  for (let k = 0; k < 3; k++) { const td = makeTendril(head, (k - 1) * 0.16, -0.3, 0.5, (k - 1) * 0.15, -1, 0.4, 0.7 + Math.random() * 0.3, 0.05, 'always'); td.owner = 'boss'; }
  g.scale.setScalar(0.9); g.userData = { legL, legR, torso, head, armL, armR };
  scene.add(g); lab.g = g; return g;
}
function labSacWorld(s, out) { s.mesh.getWorldPosition(out); return out; }
function labBodySpheres() { const p = lab.g.position; return [[p.x, 1.0, p.z, 0.95], [p.x, 2.4, p.z, 1.3], [p.x, 3.7, p.z, 0.75]]; }
function labRaySphere(o, d, cx, cy, cz, r) {
  const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz, b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, disc = b * b - c;
  if (disc < 0) return -1; const s = Math.sqrt(disc), t = -b - s; return t >= 0 ? t : (-b + s >= 0 ? 0 : -1);
}

/* ---------------------------------------------------------------- danni */
function labDamageSac(s, dmg) {
  if (!s.alive || s.grow > 0) return; s.hp -= dmg; s.flash = 0.15; sfx.hitBone(false);
  if (s.hp > 0) return;
  s.alive = false; s.mesh.visible = false; _lv1.set(0, 0, 0); labSacWorld(s, _lv1); labSpores(_lv1.clone(), 14); spawnChips(_lv1.clone(), labLeaf(), 8, 7);
  sfx.slam(); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.25);
  const left = lab.sacs.filter(x => x.alive).length;
  showToast(left ? 'Sacca distrutta! Ne restano ' + left : 'Tutte le sacche sono distrutte: lo scudo non si rigenera piu!');
  if (lab.g && lab.mode === 'fight' && lab.atk !== 'burst' && lab.atk !== 'charge') { lab.atk = 'stagger'; lab.at = 0; }
}
function labApplyDamage(dmg, pierce) {
  if (lab.mode !== 'fight') return;
  if (lab.stun > 0 || lab.tired > 0) dmg *= 1.5;
  let d = dmg;
  if (lab.shield > 0 && !pierce) { const s = Math.min(lab.shield, d); lab.shield -= s; d -= s; }
  if (d <= 0) return;
  lab.hp -= d; if (lab.phase === 2) lab.dmgAcc += d;
  if (lab.phase === 1 && lab.hp <= LAB.PHASE2_HP) { lab.hp = LAB.PHASE2_HP; labStartPhase2(); return; }
  if (lab.hp <= 0) { labDie(); return; }
  if (lab.phase === 2 && lab.dmgAcc >= lab.nextRegrow) {
    lab.dmgAcc = 0; lab.nextRegrow = 150 + Math.random() * 150;
    const r = Math.random(), n = r < 0.1 ? 1 : r < 0.55 ? 2 : 3; labRegrow(n);
  }
}
function labRegrow(n) {
  const dead = lab.sacs.filter(s => !s.alive); let free = 4 - lab.sacs.filter(s => s.alive).length; let made = 0;
  while (n-- > 0 && free > 0 && dead.length) {
    const s = dead.splice((Math.random() * dead.length) | 0, 1)[0]; s.alive = true; s.hp = LAB.SAC_HP2; s.grow = 1.8; s.mesh.visible = true; s.mesh.scale.setScalar(0.2); free--; made++;
  }
  if (made) { showToast(made === 1 ? 'Una sacca ricresce!' : made + ' sacche ricrescono!'); sfx.playTone(180, 90, 0.4, 'sawtooth', 0.08); }
}
function labRayBox(o, d, x0, x1, y0, y1, z0, z1) {
  let tmin = 0, tmax = 1e9; const lo = [x0, y0, z0], hi = [x1, y1, z1], oo = [o.x, o.y, o.z], dd = [d.x, d.y, d.z];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dd[i]) < 1e-6) { if (oo[i] < lo[i] || oo[i] > hi[i]) return -1; }
    else { let t1 = (lo[i] - oo[i]) / dd[i], t2 = (hi[i] - oo[i]) / dd[i]; if (t1 > t2) { const q = t1; t1 = t2; t2 = q; } tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) return -1; }
  }
  return tmin;
}
function labBarricadeHit(power) {
  const b = labScene.bar; b.hp -= power; b.shake = 0.2; state.swingCooldown = Math.max(state.swingCooldown || 0, 0.15);
  spawnChips(new THREE.Vector3(LAB_BAR_X + (Math.random() - 0.5) * 2.4, 1.2 + Math.random() * 2, 12.6), matWood, 6, 4);
  sfx.playNoise(0.12, 500, 0.25); sfx.playTone(120, 50, 0.1, 'square', 0.12); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.1);
  b.g.children.forEach((c, i) => { if (i < 5) c.rotation.z += (Math.random() - 0.5) * 0.05; });
  if (b.hp <= 0) {
    b.alive = false; b.g.visible = false; const ci = colliders.indexOf(b.col); if (ci >= 0) colliders.splice(ci, 1);
    spawnChips(new THREE.Vector3(LAB_BAR_X, 2, 13), matWood, 26, 8); sfx.slam(); state.shakeTimer = 0.4; showToast('Hai sfondato la porta del laboratorio!');
  }
}
function labOnMelee(dmg, reach, forward, slotId, variant, heavy) {
  if (!state.mine) return false;
  const o = state.pos, d = forward, power = (slotId === 'pick_slot' ? ((variant && PICK_ROCK_POWER[variant.id]) || 1) : 1) * (heavy ? 2 : 1);
  if (labScene.bar && labScene.bar.alive) {      // porta serrata (assi) nel corridoio
    const t = labRayBox(o, d, LAB_BAR_X - 2.1, LAB_BAR_X + 2.1, 0, 4.1, 12.7, 13.3);
    if (t >= 0 && t <= reach + 0.4) { labBarricadeHit(power); return true; }
  }
  if (lab.mode === 'sealed') {
    const t = labRayBox(o, d, LAB.cx - 2.1, LAB.cx + 2.1, 0, 4.3, LAB.z1 - 0.55, LAB.z1 + 0.1);
    if (t >= 0 && t <= reach + 0.6) { labDoorHit(); return true; }
    return false;
  }
  if (lab.mode !== 'fight' || !lab.g) return false;
  let best = null, bt = reach + 1.0;
  for (const s of lab.sacs) { if (!s.alive || s.grow > 0) continue; labSacWorld(s, _lv1); const t = labRaySphere(o, d, _lv1.x, _lv1.y, _lv1.z, 0.85); if (t >= 0 && t < bt) { bt = t; best = { sac: s }; } }
  for (const [x, y, z, r] of labBodySpheres()) { const t = labRaySphere(o, d, x, y, z, r); if (t >= 0 && t < bt) { bt = t; best = { body: true }; } }
  if (!best) return false;
  if (best.sac) labDamageSac(best.sac, dmg); else { labApplyDamage(dmg); sfx.hitBone(false); }
  return true;
}
function labArrowHit(a) {
  if (lab.mode !== 'fight' || !lab.g) return false; const p = a.mesh.position;
  for (const s of lab.sacs) { if (!s.alive || s.grow > 0) continue; labSacWorld(s, _lv1); if (_lv1.distanceTo(p) < 0.95) { labDamageSac(s, a.dmg); return true; } }
  for (const [x, y, z, r] of labBodySpheres()) if (Math.hypot(p.x - x, p.y - y, p.z - z) < r) { labApplyDamage(a.dmg); return true; }
  return false;
}
function labOnExplosion(p, radius, dmg) {
  if (lab.mode !== 'fight' || !lab.g) return;
  for (const s of lab.sacs) { if (!s.alive || s.grow > 0) continue; labSacWorld(s, _lv1); if (_lv1.distanceTo(p) <= radius + 0.9) labDamageSac(s, dmg); }
  const bp = lab.g.position; if (Math.hypot(bp.x - p.x, bp.z - p.z) <= radius + 1.2) labApplyDamage(dmg * 0.5, true);
}
function labTargetNear(x, z, r) {
  if (lab.mode !== 'fight' || !lab.g) return null; let best = null, bd = r;
  for (const s of lab.sacs) { if (!s.alive || s.grow > 0) continue; labSacWorld(s, _lv1); const d = Math.hypot(_lv1.x - x, _lv1.z - z); if (d < bd) { bd = d; best = { isBoss: true, lab: true, sac: s, x: _lv1.x, z: _lv1.z }; } }
  if (best) return best; const bp = lab.g.position, d = Math.hypot(bp.x - x, bp.z - z); return d < r ? { isBoss: true, lab: true, x: bp.x, z: bp.z } : null;
}
function labTurretHit(tb, dmg) { if (tb.sac) labDamageSac(tb.sac, dmg); else labApplyDamage(dmg); }

/* ---------------------------------------------------------------- porta e ingresso del boss */
function labDoorHit() {
  lab.doorHits++; state.swingCooldown = Math.max(state.swingCooldown || 0, 0.2);
  labScene.door.rotation.z = (Math.random() - 0.5) * 0.03; labScene.door.position.x = LAB.cx + (Math.random() - 0.5) * 0.12;
  spawnChips(new THREE.Vector3(LAB.cx + (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2, LAB.z1 - 0.8), labLeaf(), 10, 4);
  if (lab.doorHits === 1) { state.shakeTimer = 0.28; sfx.playNoise(0.7, 150, 0.35); sfx.playTone(62, 38, 0.9, 'sawtooth', 0.12); }
  else if (lab.doorHits >= 2) { lab.mode = 'rumble'; lab.t = 0; state.shakeTimer = 0.4; sfx.playNoise(0.9, 120, 0.4); sfx.playTone(55, 30, 1.4, 'sawtooth', 0.14); labSealEntrance(); }
}
function labClearMineSkeletons() { for (let i = skeletons.length - 1; i >= 0; i--) if (skeletons[i].group.position.x > 100) { spawnBoneExplosion(skeletons[i].group.position); scene.remove(skeletons[i].group); skeletons.splice(i, 1); } }
function labStartBurst(skipRumble) {
  lab.mode = 'burst'; lab.t = 0; lab.doorHits = 2; labClearMineSkeletons(); labSealEntrance();
  const sc = labScene; sc.root.remove(sc.plug); const pi = colliders.indexOf(sc.plugCol); if (pi >= 0) colliders.splice(pi, 1); sc.door.visible = false;
  for (let i = 0; i < 8; i++) spawnChips(new THREE.Vector3(LAB.cx + (Math.random() - 0.5) * 12, 2 + Math.random() * 3, LAB.z1 + 0.5), chipRock, 6, 9);
  sfx.slam(); setTimeout(() => sfx.slam(), 140); state.shakeTimer = 0.8;
  // rinculo del giocatore (preavviso)
  if (labInRoom(state.pos, 6)) labPush(0, -1, 5, 0.4);
  labBuildBoss(); lab.g.position.set(LAB.cx, 0, LAB.z1 + 5.5); lab.ry = Math.PI; lab.g.rotation.y = Math.PI;
  lab.hp = LAB.MAX_HP; lab.shield = LAB.SHIELD; lab.phase = 1; lab.atk = null; lab.cd = 1.5; lab.burstCd = 10; lab.stun = 0; lab.tired = 0; lab.dmgAcc = 0; lab.proj = []; clearLabPuddles();
}
function labSealReward() {
  const sc = labScene; if (sc.mass) return;
  const g = new THREE.Group(); g.position.set(LAB.cx, 0, LAB.z1 + 1.8);   // pivot al centro della massa: cresce e appassisce sul posto
  for (let i = 0; i < 22; i++) { const b = makeSlimeBulb(g, (Math.random() - 0.5) * 14.5, 0.8 + Math.random() * 4.6, -1.2 + Math.random() * 2.2, 0.7 + Math.random() * 0.9); }
  for (let i = 0; i < 14; i++) { const td = makeTendril(g, (Math.random() - 0.5) * 13, 0.5 + Math.random() * 5, -2.0, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.7, -1, 1.2 + Math.random() * 1.6, 0.1, 'lab'); td.owner = 'mass'; }
  g.scale.setScalar(0.05); scene.add(g); sc.mass = g; sc.massT = 0;
  addBoxCollider(LAB.cx, LAB.z1 + 1.8, 16, 2.2); sc.massCol = colliders[colliders.length - 1];
}
/* Sigillo di fungo O.R.: appena il boss si risveglia (2° colpo alla porta) il corridoio d'ingresso si chiude
   e non si puo' piu' scappare. Appassisce quando il Sovradosato muore; labReset() lo toglie. */
function labSealEntrance() {
  const sc = labScene; if (!sc || sc.seal) return;
  const S = LAB_SEAL, g = new THREE.Group(); g.position.set(S.x, 0, S.z);
  for (let i = 0; i < 18; i++) makeSlimeBulb(g, (Math.random() - 0.5) * 3.6, 0.5 + Math.random() * 3.7, (Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 0.7);
  for (let i = 0; i < 10; i++) { const td = makeTendril(g, (Math.random() - 0.5) * 3.4, 0.4 + Math.random() * 3.8, 1.0, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.7, 1, 1.0 + Math.random() * 1.4, 0.09, 'lab'); td.owner = 'seal'; }
  g.scale.setScalar(0.05); scene.add(g); sc.seal = g; sc.sealT = 0; sc.sealDying = 0;
  addBoxCollider(S.x, S.z, S.w, S.d); sc.sealCol = colliders[colliders.length - 1];
  if (Math.abs(state.pos.x - S.x) < S.w / 2 + 0.6 && Math.abs(state.pos.z - S.z) < S.d / 2 + 0.6) state.pos.z = S.z + S.d / 2 + 0.7;   // mai bloccati dentro il sigillo
  sfx.playNoise(0.9, 200, 0.3); showToast("Il fungo O.R. ha sigillato l'ingresso!");
}
function labClearSeal() {
  const sc = labScene; if (!sc) return;
  if (sc.seal) { scene.remove(sc.seal); sc.seal = null; }
  if (sc.sealCol) { const i = colliders.indexOf(sc.sealCol); if (i >= 0) colliders.splice(i, 1); sc.sealCol = null; }
  purgeTendrils('seal');
}
function labOpenReward() {
  lab.defeated = true; labScene.reward.forEach(j => { j.visible = true; }); labScene.notes.forEach((p, i) => { if (LAB_NOTES[i].room) p.visible = true; }); labBuildCase(); labScene.massDying = 0;
  showToast('Le sacche appassiscono: la stanza dei campioni si apre...');
}

/* ---------------------------------------------------------------- fasi e morte */
function labStartPhase2() {
  lab.mode = 'phase'; lab.t = 0; lab.phase = 2; lab.atk = null; lab.dmgAcc = 0; lab.nextRegrow = 150 + Math.random() * 150; lab.stun = 0; lab.tired = 0; lab.burstCd = 7;
  lab.proj.forEach(p => scene.remove(p.m)); lab.proj = []; state.shakeTimer = 0.6;
  sfx.playNoise(1.4, 260, 0.3); sfx.playTone(90, 45, 1.6, 'sawtooth', 0.14); showToast('Il Sovradosato brilla di piu... e si infuria!');
}
function labDie() {
  lab.mode = 'dying'; lab.dyingT = 0; lab.hp = 0; lab.atk = null; lab.proj.forEach(p => scene.remove(p.m)); lab.proj = []; clearLabPuddles();
  state.shakeTimer = 0.8; sfx.slam(); showToast('Il Sovradosato crolla!');
}
function clearLabPuddles() { lab.puddles.forEach(p => scene.remove(p.m)); lab.puddles = []; }

/* ---------------------------------------------------------------- aggiornamento */
function labReset(keepBarricade) {   // keepBarricade: dopo una morte la barricata gia' spaccata resta aperta
  labCloseNoteSilent(); labClearSeal();
  if (lab.g) { scene.remove(lab.g); lab.g = null; }
  lab.proj.forEach(p => scene.remove(p.m)); lab.proj = []; clearLabPuddles();
  clearInterval(lab.retryInt); lab.retrying = false; labRetryEl.style.display = 'none'; labBarEl.style.display = 'none';
  lab.mode = 'sealed'; lab.doorHits = 0; lab.defeated = false; lab.caseOpen = false; lab.hp = LAB.MAX_HP; lab.shield = LAB.SHIELD; lab.phase = 1; lab.sacs = []; lab.knock = null; lab.charge = null; lab.poisonT = 0;
  const sc = labScene;
  if (!sc.plug.parent) sc.root.add(sc.plug);
  if (colliders.indexOf(sc.plugCol) < 0) colliders.push(sc.plugCol);
  sc.door.visible = true; sc.door.rotation.z = 0; sc.door.position.x = LAB.cx; sc.reward.forEach(j => { j.visible = false; }); sc.notes.forEach((p, i) => { if (LAB_NOTES[i].room) p.visible = false; });
  if (sc.caseG) { scene.remove(sc.caseG); sc.caseG = null; }
  if (sc.bar && !keepBarricade) { sc.bar.alive = true; sc.bar.hp = LAB_BAR_HP; sc.bar.g.visible = true; if (colliders.indexOf(sc.bar.col) < 0) colliders.push(sc.bar.col); }
  purgeTendrils('boss'); purgeTendrils('mass');
  if (sc.mass) { scene.remove(sc.mass); sc.mass = null; } if (sc.massCol) { const i = colliders.indexOf(sc.massCol); if (i >= 0) colliders.splice(i, 1); sc.massCol = null; }
}
function labCloseNoteSilent() { labNoteOpen = false; if (labNoteEl) labNoteEl.style.display = 'none'; }

function labPlayerDied() {
  if (lab.retrying) return; lab.retrying = true; state.gameOver = true; unlockPointer(); hudEl.style.display = 'none';
  const tx = document.getElementById('lab-retry-t'); labRetryEl.style.display = 'flex'; lab.retryT = 3; labBarEl.style.display = 'none';
  tx.textContent = 'Ti ribelli automaticamente tra 3...';
  lab.retryInt = setInterval(() => { lab.retryT -= 0.1; tx.textContent = 'Ti ribelli automaticamente tra ' + Math.max(1, Math.ceil(lab.retryT)) + '...'; if (lab.retryT <= 0) labRetry(); }, 100);
}
function labRetry() {
  if (!lab.retrying) return; lab.retrying = false; clearInterval(lab.retryInt); labRetryEl.style.display = 'none';
  // seconda possibilita': boss, porta di fungo, massa e sigillo tornano come all'inizio (la barricata spaccata resta aperta);
  // il giocatore riparte dall'ingresso della miniera, per salire di livello e poi tornare a sfidare il Sovradosato
  labReset(true);
  state.hp = state.maxHp; state.gameOver = false; state.vel.set(0, 0, 0); state.pos.set(cx_(4), 1.75, cz_(13)); state.yaw = -Math.PI / 2; state.pitch = 0;
  hudEl.style.display = 'block'; try { lockPointer(); } catch (e) {} updateHUD(); showToast('Ti ribelli! Il laboratorio e\' tornato com\'era: sali di livello e riprova.');
}
function labExitToMenu() {
  lab.retrying = false; clearInterval(lab.retryInt); labRetryEl.style.display = 'none'; labBarEl.style.display = 'none';
  state.started = false; state.gameOver = false; hudEl.style.display = 'none'; mainMenuEl.style.display = 'flex';
}

function labClampBoss(p) {
  p.x = Math.max(LAB.x0 + 1.6, Math.min(LAB.x1 - 1.6, p.x)); p.z = Math.max(LAB.z0 + 1.6, Math.min(LAB.z1 - 1.6, p.z));
  let hit = false;
  for (const [px, pz] of LAB.pillars) { const dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz), m = 2.4; if (d < m) { const k = d > 0.001 ? m / d : 1; p.x = px + dx * k; p.z = pz + dz * k; hit = true; } }
  return hit;
}
function labPillarBlocks(a, b) {   // una colonna si trova sul segmento a->b?
  const abx = b.x - a.x, abz = b.z - a.z, L2 = abx * abx + abz * abz || 1;
  for (const [px, pz] of LAB.pillars) { const t = Math.max(0, Math.min(1, ((px - a.x) * abx + (pz - a.z) * abz) / L2)); if (Math.hypot(a.x + abx * t - px, a.z + abz * t - pz) < 1.35 && t > 0.05 && t < 0.95) return true; }
  return false;
}
function labFace(dt, tx, tz, rate) {
  const g = lab.g, want = Math.atan2(tx - g.position.x, tz - g.position.z); let d = want - lab.ry; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  lab.ry += d * Math.min(1, dt * rate); g.rotation.y = lab.ry;
}
function labPose(a, b, c, d, e) {   // gambe/torso/braccia
  const u = lab.g.userData; u.armL.rotation.x = a; u.armR.rotation.x = b; u.armL.fore.rotation.x = c; u.armR.fore.rotation.x = d; u.torso.rotation.x = e;
}
function labPickAttack(dist) {
  const r = Math.random(), p2 = lab.phase === 2;
  if (dist < 5.2) { if (p2 && r < 0.3) return 'slam'; return r < 0.75 ? 'swing' : 'spit'; }
  if (dist > 9 && r < 0.45) return 'charge';
  return r < 0.7 ? 'spit' : (p2 && r < 0.85 ? 'slam' : 'walk');
}

function updateLab(dt) {
  if (!labScene) return;
  const t = performance.now() / 1000, sc = labScene;
  // barricata che trema, porta di fungo che si assesta, luce fluorescente che sfarfalla
  if (sc.bar && sc.bar.shake > 0) { sc.bar.shake -= dt; sc.bar.g.position.x = LAB_BAR_X + (Math.random() - 0.5) * 0.1 * (sc.bar.shake / 0.2); if (sc.bar.shake <= 0) sc.bar.g.position.x = LAB_BAR_X; }
  if (sc.door.visible) { sc.door.rotation.z *= Math.max(0, 1 - dt * 5); sc.door.position.x += (LAB.cx - sc.door.position.x) * Math.min(1, dt * 8); }
  if (state.mine && sc.lights[0]) { const fl = Math.random() < 0.04 ? 0.25 : 1; sc.lights[0].intensity = 1.7 * fl; sc.tubes[0].material.color.setHex(fl < 1 ? 0x6b7078 : 0xf2f7ff); }
  // pulsazione del fungo (anche a boss non attivo)
  if (state.mine) { const k = 0.5 + 0.5 * Math.sin(t * 2.2); sc.fungusMat.color.setRGB(0.1 + 0.08 * k, 0.8 + 0.2 * k, 0.3 + 0.1 * k); sc.fungusBlobs.forEach((b, i) => b.scale.setScalar(1 + 0.12 * Math.sin(t * 3 + i))); }
  // massa di sacche che richiude la stanza / appassisce
  if (sc.mass) {
    if (lab.defeated) { sc.massDying += dt; const k = Math.max(0.001, 1 - sc.massDying / 2.2); sc.mass.scale.setScalar(k); if (sc.massDying > 0.2 && sc.massCol) { const i = colliders.indexOf(sc.massCol); if (i >= 0) colliders.splice(i, 1); sc.massCol = null; } if (k <= 0.002) { scene.remove(sc.mass); sc.mass = null; purgeTendrils('mass'); } }
    else if (sc.massT < 1.6) { sc.massT += dt; sc.mass.scale.setScalar(Math.min(1, 0.05 + sc.massT / 1.6)); }
    if (sc.mass) sc.mass.children.forEach((b, i) => { if (b.geometry.type === 'IcosahedronGeometry') b.scale.setScalar(1 + 0.06 * Math.sin(t * 2.5 + i)); });
  }
  // sigillo di fungo O.R. sul corridoio d'ingresso: cresce quando il boss si risveglia, appassisce quando muore
  if (sc.seal) {
    if (lab.defeated) { sc.sealDying += dt; const k = Math.max(0.001, 1 - sc.sealDying / 2.2); sc.seal.scale.setScalar(k); if (sc.sealDying > 0.2 && sc.sealCol) { const i = colliders.indexOf(sc.sealCol); if (i >= 0) colliders.splice(i, 1); sc.sealCol = null; } if (k <= 0.002) labClearSeal(); }
    else if (sc.sealT < 1.2) { sc.sealT += dt; sc.seal.scale.setScalar(Math.min(1, 0.05 + sc.sealT / 1.2)); }
    if (sc.seal) sc.seal.children.forEach((b, i) => { if (b.geometry.type === 'IcosahedronGeometry') b.scale.setScalar(1 + 0.06 * Math.sin(t * 2.5 + i)); });
  }
  if (!state.mine) return;
  // rinculo applicato al giocatore
  if (lab.knock) { const k = lab.knock, s = Math.min(dt, k.t); state.pos.x += k.x * k.v * s; state.pos.z += k.z * k.v * s; state.vel.x = k.x * k.v; state.vel.z = k.z * k.v; k.t -= dt; if (k.t <= 0) lab.knock = null; }
  // veleno
  if (lab.poisonT > 0) { lab.poisonT -= dt; lab.poisonAcc += dt; if (lab.poisonAcc >= 1) { lab.poisonAcc -= 1; labHurt(10); } }
  // rumble prima dello sfondamento
  if (lab.mode === 'rumble') {
    lab.t += dt; state.shakeTimer = Math.max(state.shakeTimer || 0, 0.12);
    if (Math.random() < dt * 14) spawnChips(new THREE.Vector3(LAB.cx + (Math.random() - 0.5) * 14, 5.6, LAB.z1 - 0.6), chipRock, 3, 2);
    if (Math.random() < dt * 4) { sfx.playNoise(0.3, 130, 0.25); }
    if (lab.t > 1.9) labStartBurst();
    return;
  }
  const g = lab.g; if (!g) return;
  const u = g.userData, P = state.pos, bp = g.position, toP = Math.hypot(P.x - bp.x, P.z - bp.z);
  lab.t += dt;
  // sacche: respiro, lampeggio, ricrescita
  const inflate = lab.atk === 'burst' ? Math.min(1, lab.at / 5) : 0;
  lab.sacs.forEach((s, i) => {
    if (!s.alive) return;
    if (s.grow > 0) { s.grow -= dt; s.mesh.scale.setScalar(Math.max(0.2, 1 - s.grow / 1.8)); }
    else { const base = 1 + 0.06 * Math.sin(t * (lab.phase === 2 ? 5.5 : 3.4) + i * 1.7) + inflate * 0.9; s.mesh.scale.setScalar(base); }
    s.flash = Math.max(0, s.flash - dt);
    const blink = inflate > 0 ? (Math.sin(lab.at * (6 + inflate * 26)) > 0) : false;
    s.mesh.material.color.setHex(s.flash > 0 || blink ? 0xffffff : (inflate > 0.7 ? 0xe8ffe0 : (lab.phase === 2 ? 0x8dffae : 0x3fd96e)));
  });
  // scudo verde: si rigenera moltissimo finche' ci sono sacche vive
  const aliveSacs = lab.sacs.filter(s => s.alive && s.grow <= 0).length;
  if (lab.mode === 'fight' || lab.mode === 'phase' || lab.mode === 'intro') lab.shield = Math.min(LAB.SHIELD, lab.shield + aliveSacs * LAB.SAC_REGEN * dt);
  labBarUpdate();

  // ----- arrivo: il boss entra dal buco, posa, "non ruggito"
  if (lab.mode === 'burst') {
    bp.z -= 14 * dt; labPose(-0.2, -0.2, 0, 0, 0.6); labWalk(dt, 12);
    if (bp.z <= LAB.z1 - 2.2) { bp.z = LAB.z1 - 2.2; lab.mode = 'intro'; lab.t = 0; labSealReward(); state.shakeTimer = 0.5; sfx.slam(); }
    return;
  }
  if (lab.mode === 'intro') {
    const it = lab.t;
    if (it < 1.0) { u.head.rotation.x = -0.9 * Math.min(1, it / 0.5); labPose(-0.5, -0.5, -0.3, -0.3, 0.1); }     // testa all'indietro, come per ruggire
    else { labFace(dt, P.x, P.z, 5); }
    if (it > 1.1 && !lab.gurgle) { lab.gurgle = true; labGurgle(); }
    if (lab.gurgle && it > 1.1) { const k = (it - 1.1) / 2.0; lab.sacs.forEach((s, i) => { if (s.alive) s.mesh.scale.setScalar(1 + 0.25 * Math.sin(it * 18 + i)); }); if (Math.random() < dt * 20) labSpores(new THREE.Vector3(bp.x, 3.2, bp.z), 1); if (k > 1) { lab.mode = 'fight'; lab.gurgle = false; u.head.rotation.x = 0; lab.cd = 1.2; } }
    return;
  }
  if (lab.mode === 'phase') {
    const pt = lab.t; labPose(-1.2 + Math.sin(pt * 12) * 0.1, -1.2 + Math.sin(pt * 12 + 1) * 0.1, -0.4, -0.4, 0.15); u.head.rotation.x = -0.7;
    if (pt > 0.5 && !lab.gurgle) { lab.gurgle = true; labGurgle(); }
    if (Math.random() < dt * 25) labSpores(new THREE.Vector3(bp.x, 3.2, bp.z), 1);
    if (pt > 2.3) { lab.mode = 'fight'; lab.gurgle = false; u.head.rotation.x = 0; lab.cd = 1.0; }
    return;
  }
  if (lab.mode === 'dying') {
    lab.dyingT += dt; const k = Math.min(1, lab.dyingT / 2.4);
    g.rotation.x = -1.35 * k * k; bp.y = -0.5 * k; labPose(-0.3, -0.3, -0.3, -0.3, 0.3 + k);
    if (Math.random() < dt * 14) { _lv1.set(bp.x + (Math.random() - 0.5) * 2, 1 + Math.random() * 2.5, bp.z + (Math.random() - 0.5) * 2); labSpores(_lv1.clone(), 2); }
    if (lab.dyingT > 0.4 && lab.dyingT < 2.2 && Math.random() < dt * 4) { sfx.slam(); state.shakeTimer = 0.2; }
    if (lab.dyingT > 3.0) { scene.remove(g); lab.g = null; lab.sacs = []; lab.mode = 'done'; labBarEl.style.display = 'none'; labOpenReward(); }
    return;
  }
  if (lab.mode !== 'fight') return;

  // ----- combattimento
  const p2 = lab.phase === 2, spd = p2 ? 9.6 : 7.4, cdMul = p2 ? 0.65 : 1;
  if (!labInRoom(P, 1.5)) { labFace(dt, P.x, P.z, 3); labPose(0, 0, 0, 0, 0.35); return; }   // il giocatore e' uscito dalla sala: il boss aspetta
  if (lab.stun > 0) { lab.stun -= dt; labPose(-0.4, -0.4, -0.2, -0.2, 0.9); u.head.rotation.x = 0.4; if (lab.stun <= 0) u.head.rotation.x = 0; return; }
  if (lab.tired > 0) { lab.tired -= dt; labPose(0.2, 0.2, 0, 0, 1.0); u.head.rotation.x = 0.5; if (lab.tired <= 0) u.head.rotation.x = 0; return; }
  // macchie di fungo
  for (let i = lab.puddles.length - 1; i >= 0; i--) { const pd = lab.puddles[i]; pd.t -= dt; if (pd.t <= 0) { scene.remove(pd.m); lab.puddles.splice(i, 1); continue; } if (Math.hypot(P.x - pd.x, P.z - pd.z) < pd.r && P.y < 2.6) { pd.acc += dt; if (pd.acc >= 0.5) { pd.acc -= 0.5; labHurt(3); } } }
  // proiettili di spore
  for (let i = lab.proj.length - 1; i >= 0; i--) {
    const pr = lab.proj[i]; pr.m.position.addScaledVector(pr.v, dt); pr.life -= dt; const pp = pr.m.position;
    let gone = pr.life <= 0 || !labInRoom(pp, 0.3);
    if (!gone && baseProjHit(pp, 20)) gone = true;
    for (const [px, pz] of LAB.pillars) if (Math.hypot(pp.x - px, pp.z - pz) < 1.1) gone = true;
    if (!gone && Math.hypot(P.x - pp.x, P.z - pp.z) < 0.95 && Math.abs((P.y - 0.5) - pp.y) < 1.6) { if (labHurt(20)) { lab.poisonT = 3; lab.poisonAcc = 0; showToast('Spore! Veleno'); } gone = true; }
    if (gone) { labSpores(pp.clone(), 4); scene.remove(pr.m); lab.proj.splice(i, 1); }
  }
  // ----- attacchi
  if (!lab.atk) {
    lab.cd -= dt; labFace(dt, P.x, P.z, p2 ? 7 : 5);
    if (toP > 3.4) { const dx = P.x - bp.x, dz = P.z - bp.z, l = Math.hypot(dx, dz) || 1; bp.x += dx / l * spd * dt; bp.z += dz / l * spd * dt; labClampBoss(bp); labWalk(dt, spd * 1.4); labPose(Math.sin(t * 8) * 0.5, -Math.sin(t * 8) * 0.5, -0.3, -0.3, 0.4); }
    else { labPose(0, 0, -0.1, -0.1, 0.35); labWalk(dt, 0); }
    if (p2) { lab.burstCd -= dt; if (lab.burstCd <= 0 && lab.cd <= 0.3) { lab.atk = 'burst'; lab.at = 0; lab.burstCd = 20; lab.sfxT = 0; return; } }
    if (lab.cd <= 0) { const a = labPickAttack(toP); if (a === 'walk') { lab.cd = 0.5; } else { lab.atk = a; lab.at = 0; lab.hit = false; if (a === 'charge') { lab.charge = { dx: (P.x - bp.x) / (toP || 1), dz: (P.z - bp.z) / (toP || 1), hit: false }; labMakeChargeMarker(); } } }
    return;
  }
  lab.at += dt; const a = lab.at;
  if (lab.atk === 'stagger') { labPose(0.3, 0.3, 0, 0, 0.8); if (a > 0.5) { lab.atk = null; lab.cd = 0.4; } return; }
  if (lab.atk === 'swing') {
    labFace(dt, P.x, P.z, a < 0.5 ? 6 : 0);
    if (a < 0.75) { const k = a / 0.75; labPose(-2.4 * k, -0.4, -0.6, 0, 0.2); }
    else { const k = Math.min(1, (a - 0.75) / 0.12); labPose(-2.4 + 3.2 * k, -0.4, -0.2, 0, 0.55);
      if (!lab.hit) { lab.hit = true; sfx.slam(); state.shakeTimer = 0.2;
        const dx = P.x - bp.x, dz = P.z - bp.z, d = Math.hypot(dx, dz), fx = Math.sin(lab.ry), fz = Math.cos(lab.ry);
        labSpores(new THREE.Vector3(bp.x + fx * 3, 0.5, bp.z + fz * 3), 6);
        if (d < 5.0 && (dx * fx + dz * fz) / (d || 1) > 0.25 && P.y < 3.2) { if (labHurt(35)) { state.slowT = Math.max(state.slowT || 0, 1.5); labPush(dx, dz, 3.5, 0.25); } } baseHurtNear(bp.x + fx * 2.4, bp.z + fz * 2.4, 2.6, 35); } }
    if (a > 1.5) { lab.atk = null; lab.cd = (0.9 + Math.random() * 0.6) * cdMul; }
  } else if (lab.atk === 'spit') {
    labFace(dt, P.x, P.z, 6);
    if (a < 0.7) { const k = a / 0.7; u.head.rotation.x = -0.7 * k; labPose(-0.3, -0.3, -0.3, -0.3, 0.2); }
    else { u.head.rotation.x = 0.3;
      if (!lab.hit) { lab.hit = true; sfx.playNoise(0.25, 900, 0.18); sfx.playTone(260, 120, 0.2, 'triangle', 0.08);
        const n = p2 ? 5 : 3, base = Math.atan2(P.x - bp.x, P.z - bp.z);
        for (let i = 0; i < n; i++) { const ang = base + (i - (n - 1) / 2) * 0.24, m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7dff2a }));
          m.position.set(bp.x + Math.sin(ang) * 1.5, 3.0, bp.z + Math.cos(ang) * 1.5); scene.add(m); lab.proj.push({ m, v: new THREE.Vector3(Math.sin(ang) * 16, -0.9, Math.cos(ang) * 16), life: 2.4 }); } } }
    if (a > 1.35) { u.head.rotation.x = 0; lab.atk = null; lab.cd = (0.8 + Math.random() * 0.5) * cdMul; }
  } else if (lab.atk === 'slam') {
    labFace(dt, P.x, P.z, a < 0.6 ? 6 : 0);
    if (a < 0.9) { const k = a / 0.9; labPose(-2.9 * k, -2.9 * k, -0.2, -0.2, 0.1 - 0.2 * k); }
    else { const k = Math.min(1, (a - 0.9) / 0.1); labPose(-2.9 + 3.6 * k, -2.9 + 3.6 * k, 0, 0, 0.7);
      if (!lab.hit) { lab.hit = true; sfx.slam(); state.shakeTimer = 0.45; ringFx(bp.x, 0.1, bp.z, 0x39ff6e, 6.5); spawnChips(new THREE.Vector3(bp.x, 0.6, bp.z), chipRock, 12, 9);
        if (toP < 6.5 && P.y < 2.6) { if (labHurt(35)) labPush(P.x - bp.x, P.z - bp.z, 4, 0.3); }
        baseHurtNear(bp.x, bp.z, 6.5, 35);
        if (lab.puddles.length < 6) for (let i = 0; i < 2; i++) { const ang = Math.random() * 6.28, r = 2.5 + Math.random() * 3, x = bp.x + Math.sin(ang) * r, z = bp.z + Math.cos(ang) * r;
          const m = new THREE.Mesh(new THREE.CircleGeometry(2.0, 12), new THREE.MeshBasicMaterial({ color: 0x1f8f3c, transparent: true, opacity: 0.75 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.09, z); scene.add(m); lab.puddles.push({ m, x, z, r: 2.0, t: 10, acc: 0 }); } } }
    if (a > 1.8) { lab.atk = null; lab.cd = (1.0 + Math.random() * 0.6) * cdMul; }
  } else if (lab.atk === 'charge') {
    const ch = lab.charge;
    if (a < 1.1) { labPose(0.4, 0.4, 0, 0, 1.0); u.head.rotation.x = 0.5; if (Math.random() < dt * 20) spawnChips(new THREE.Vector3(bp.x, 0.2, bp.z), chipRock, 1, 3); if (a < 0.7) labFace(dt, P.x, P.z, 8); }
    else {
      if (a - dt < 1.1) { labChargeMarkerOff(); }
      const sp = 24; bp.x += ch.dx * sp * dt; bp.z += ch.dz * sp * dt; lab.ry = Math.atan2(ch.dx, ch.dz); g.rotation.y = lab.ry; labPose(Math.sin(t * 20) * 0.8, -Math.sin(t * 20) * 0.8, -0.5, -0.5, 0.9); labWalk(dt, 30);
      if (!ch.baseHit && baseHurtNear(bp.x, bp.z, 2.6, 45)) ch.baseHit = true;
      if (!ch.hit && Math.hypot(P.x - bp.x, P.z - bp.z) < 2.6 && P.y < 3) { if (labHurt(45)) { ch.hit = true; labPush(P.x - bp.x, P.z - bp.z, 7, 0.3); } }
      const wall = bp.x < LAB.x0 + 1.7 || bp.x > LAB.x1 - 1.7 || bp.z < LAB.z0 + 1.7 || bp.z > LAB.z1 - 1.7;
      const pil = labClampBoss(bp);
      if (wall || pil) { lab.atk = null; lab.stun = 4; lab.cd = 0.5; state.shakeTimer = 0.6; sfx.slam(); spawnChips(new THREE.Vector3(bp.x, 2, bp.z), chipRock, 18, 10); showToast('Si e schiantato! Le sacche sono scoperte'); labChargeMarkerOff(); }
      else if (a > 2.4) { lab.atk = null; lab.tired = 1.2; lab.cd = 0.5; }
    }
  } else if (lab.atk === 'burst') {
    labPose(-0.9, -0.9, -0.5, -0.5, 0.0 - Math.min(1, a / 5) * 0.2); u.head.rotation.x = -0.4;
    lab.sfxT -= dt; const rate = 0.45 - 0.35 * Math.min(1, a / 5); if (lab.sfxT <= 0) { lab.sfxT = rate; sfx.playTone(220 + a * 160, null, 0.12, 'square', 0.07); }
    if (a >= 5) {
      const R = 8.5; ringFx(bp.x, 0.2, bp.z, 0xc8ff2a, R); const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9dff2a, transparent: true, opacity: 0.8 })); ball.position.set(bp.x, 2, bp.z); addFx(ball, 0.5, R);
      spawnChips(new THREE.Vector3(bp.x, 2, bp.z), chipRock, 22, 12); labSpores(new THREE.Vector3(bp.x, 2, bp.z), 20); sfx.slam(); setTimeout(() => sfx.slam(), 90); state.shakeTimer = 0.8;
      const sp = new THREE.Vector3(bp.x, 1.5, bp.z), pl = new THREE.Vector3(P.x, 1.5, P.z);
      if (toP <= R && !labPillarBlocks(sp, pl) && P.y < 4) { if (labHurt(100)) labPush(P.x - bp.x, P.z - bp.z, 6, 0.3); } else if (toP <= R) showToast('Riparato dalla colonna!');
      baseHurtNear(bp.x, bp.z, R, 100);
      lab.atk = null; lab.tired = 6; lab.cd = 0.8; lab.sacs.forEach(s => { s.mesh.scale.setScalar(1); });
    }
  }
}
function labWalk(dt, speed) {
  const u = lab.g.userData, t = performance.now() / 1000, k = Math.min(1, speed / 9), s = Math.sin(t * speed * 0.9);
  u.legL.rotation.x = s * 0.7 * k; u.legR.rotation.x = -s * 0.7 * k;
}
let labMarker = null;
function labMakeChargeMarker() {
  labChargeMarkerOff(); const ch = lab.charge, bp = lab.g.position;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 34), new THREE.MeshBasicMaterial({ color: 0xc8ff2a, transparent: true, opacity: 0.28, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(ch.dx, ch.dz); m.position.set(bp.x + ch.dx * 17, 0.12, bp.z + ch.dz * 17); scene.add(m); labMarker = m;
}
function labChargeMarkerOff() { if (labMarker) { scene.remove(labMarker); labMarker = null; } }
function labGurgle() {
  // il Sovradosato non puo ruggire (la bocca e' sigillata dal fungo): gorgoglio umido e profondo
  sfx.playNoise(2.0, 380, 0.25); sfx.playTone(70, 48, 2.0, 'sawtooth', 0.13); sfx.playTone(52, 40, 2.0, 'square', 0.07);
  for (let i = 0; i < 8; i++) setTimeout(() => { sfx.playNoise(0.16, 700 - i * 40, 0.12); }, 140 + i * 230);
  state.shakeTimer = 0.4;
}

/* ---------------------------------------------------------------- godmenu */
function labGodGo() {
  if (!state.mine) enterMine(true);
  state.pos.set(LAB.cx, 1.75, LAB.z0 + 3); state.yaw = Math.PI; state.pitch = 0; state.vel.set(0, 0, 0);
  if (state.godMenuOpen) toggleGodmodePanel();
}
function labGodSpawn() {
  labGodGo(); if (lab.mode === 'sealed') { lab.doorHits = 2; labStartBurst(); }
  else if (lab.mode === 'done' || lab.mode === 'dying') showToast('Il Sovradosato e gia stato sconfitto in questa partita.');
}
function labGodKill() {
  if (lab.mode !== 'fight' || !lab.g) { showToast('Il Sovradosato non e in combattimento'); return; }
  if (lab.phase === 1) { lab.shield = 0; lab.hp = LAB.PHASE2_HP + 1; labApplyDamage(5); } else { lab.shield = 0; lab.hp = 1; labApplyDamage(5); }
}
document.getElementById('god-lab-go').addEventListener('click', labGodGo);
document.getElementById('god-lab-spawn').addEventListener('click', labGodSpawn);
document.getElementById('god-lab-kill').addEventListener('click', labGodKill);
