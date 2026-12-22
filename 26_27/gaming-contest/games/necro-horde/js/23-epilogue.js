'use strict';
/* === 23-epilogue.js - Filmato finale: Dave torna nella lapide, il capo dei necromanti si nasconde === */
/* ==========================================================================
   EPILOGO (parte dopo la morte della Mietitrice, al posto della vecchia schermata di vittoria)
   1. Alba nel cimitero, silenzio, spore che salgono.
   2. Dave risale dalla sua lapide (quella nascosta) e ringrazia il giocatore.
   3. Accende le quattro fiamme chimiche (rame, boro, stronzio, potassio) e rientra nella tomba.
   4. Compaiono le statistiche ("I NONMORTI RIPOSANO"); dietro un cespuglio c'e' il capo dei
      necromanti: dopo 2 secondi si tuffa nel cespuglio per nascondersi (non e' la fine).
   5. Dissolvenza e ritorno al menu principale.
   Durante il filmato il giocatore puo muoversi, la telecamera resta bloccata sulla scena.
   Salto: tasto Interagisci o Invio (avanza di una battuta / salta alla fine).
   ========================================================================== */
const EPI = { active: false, test: false, t: 0, stage: 0, skip: false, built: false };
const EPI_GRAVE = SECRET_GRAVE_POS;                              // lapide di Dave (quella nascosta)
const EPI_PLAYER = new THREE.Vector3(EPI_GRAVE.x + 0.4, 1.75, EPI_GRAVE.z + 7.0);
const EPI_DAVE = new THREE.Vector3(EPI_GRAVE.x, 0.3, EPI_GRAVE.z + 2.6);
const EPI_BUSH = new THREE.Vector3(EPI_GRAVE.x + 8.6, 0, EPI_GRAVE.z - 0.8);
const EPI_LINES = [
  { t: "Ce l'hai fatta, ragazzo... Senti? Silenzio. Non lo sentivo da tantissimo." },
  { t: "Ti devo una confessione: io non sono mai stato vivo. Sono il custode di questo cimitero... un morto a guardia dei morti." },
  { t: "Quelli là fuori erano i miei fratelli. Non odiavo loro: odiavo chi li comandava come burattini." },
  { t: "Il fungo doveva solo curarli. Il Vuoto ne ha fatto un guinzaglio." },
  { t: "Grazie. Adesso possono riposare... e anch'io." },
  { t: "Un'ultima cosa: le mie fiamme.", cue: 'lanterns' }
];
const EPI_FLAMES = [0x4aa3ff, 0x4dff7a, 0xff4d4d, 0xb06bff];   // rame, boro, stronzio, potassio
const EPI_FLAME_HZ = [523, 587, 659, 784];
let epiObj = null, epiSubEl = null, epiStatsEl = null, epiFadeEl = null, epiHintEl = null;
let epiSaved = null, epiLine = 0, epiChars = 0, epiLineT = 0, epiLanternT = 0, epiLit = 0, epiSinkT = 0, epiLeaderT = 0, epiDived = false, epiEndT = 0, epiDawnT = 0;

function epiMakeUI() {
  if (epiSubEl) return;
  const mk = (id, css) => { const d = document.createElement('div'); d.id = id; d.style.cssText = css; document.body.appendChild(d); return d; };
  epiSubEl = mk('epi-sub', 'position:fixed;left:50%;bottom:9%;transform:translateX(-50%);width:min(780px,90vw);z-index:80;display:none;background:rgba(10,8,16,.88);border:3px solid #6c6180;box-shadow:6px 6px 0 #000;padding:14px 20px;color:#f4f1ea;font-size:27px;line-height:1.25;text-align:left;pointer-events:none;');
  epiSubEl.innerHTML = '<div id="epi-name" style="color:#7dff9a;font-family:\'Press Start 2P\',monospace;font-size:13px;margin-bottom:8px;">DAVE</div><div id="epi-txt"></div>';
  epiStatsEl = mk('epi-stats', 'position:fixed;left:50%;bottom:7%;transform:translateX(-50%);width:min(780px,90vw);z-index:80;display:none;opacity:0;transition:opacity 1.2s;background:rgba(10,8,16,.88);border:3px solid #8c879c;box-shadow:6px 6px 0 #000;padding:16px 22px;color:#d8d0e8;text-align:center;pointer-events:none;');
  epiFadeEl = mk('epi-fade', 'position:fixed;inset:0;z-index:95;background:#fff;opacity:0;pointer-events:none;');
  epiHintEl = mk('epi-hint', 'position:fixed;right:16px;bottom:14px;z-index:81;display:none;color:#7c7291;font-size:18px;pointer-events:none;');
  epiHintEl.innerHTML = '[<span data-k="interact">E</span>] SALTA';
}

function epiBuild() {
  if (epiObj) return;
  epiMakeUI();
  const root = new THREE.Group(); scene.add(root);
  // --- lanterne chimiche (solo materiali basic: nessuna luce in piu', cosi' i materiali non si ricompilano) ---
  const lamps = [];
  const offs = [[-2.3, -0.6], [-1.2, 0.5], [1.2, 0.5], [2.3, -0.6]];
  const poleMat = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x3a2f28 })), cageMat = new THREE.MeshBasicMaterial({ color: 0x2a2230, wireframe: true });
  offs.forEach(([ox, oz], i) => {
    const g = new THREE.Group(); g.position.set(EPI_DAVE.x + ox, 0, EPI_DAVE.z + oz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 6), poleMat); pole.position.y = 0.75;
    const cage = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.42), cageMat); cage.position.y = 1.78;
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: EPI_FLAMES[i] })); flame.position.y = 1.78; flame.visible = false;
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: EPI_FLAMES[i], transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.y = 1.78; halo.visible = false;
    g.add(pole, cage, flame, halo); root.add(g); lamps.push({ g, flame, halo });
  });
  // --- cespuglio ---
  const bush = new THREE.Group(); bush.position.copy(EPI_BUSH);
  [[0, 0.7, 0, 1.5], [1.2, 0.55, 0.3, 1.1], [-1.2, 0.6, -0.2, 1.2], [0.4, 0.55, 1.0, 1.0], [-0.5, 0.5, -1.0, 1.0], [0.3, 1.25, -0.2, 1.0]].forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), matFoliage); m.position.set(x, y, z); m.rotation.set(x, z, y); bush.add(m);
  });
  root.add(bush);
  // --- capo dei necromanti (stesso stile dei necromanti sui piedistalli, ma piu' grande e con la corona) ---
  const rm = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x3b1f5a })), rm2 = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x241238 }));
  const glow = new THREE.MeshBasicMaterial({ color: 0xc58bff }), gold = new THREE.MeshBasicMaterial({ color: 0xd9b44a }), eyeM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const leader = new THREE.Group();
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.0, 2.1, 9), rm); robe.position.y = 1.05;
  const cape = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.7, 0.12), rm2); cape.position.set(0, 1.25, -0.5); cape.rotation.x = 0.18;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.95, 9), rm); hood.position.y = 2.55;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), eyeM), eyeR = eyeL.clone(); eyeL.position.set(-0.16, 2.4, 0.38); eyeR.position.set(0.16, 2.4, 0.38);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 6), poleMat); staff.position.set(0.85, 1.45, 0.35);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), glow); orb.position.set(0.85, 3.0, 0.35);
  leader.add(robe, cape, hood, eyeL, eyeR, staff, orb);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI - Math.PI / 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), gold); sp.position.set(Math.sin(a) * 0.36, 3.02, Math.cos(a) * 0.28 + 0.05); leader.add(sp); }
  leader.visible = false; root.add(leader);
  // --- spore del fungo O.R. che salgono ---
  const N = 150, pos = new Float32Array(N * 3), sp = [];
  for (let i = 0; i < N; i++) { pos[i * 3] = EPI_GRAVE.x + (Math.random() - 0.5) * 40; pos[i * 3 + 1] = Math.random() * 7; pos[i * 3 + 2] = EPI_GRAVE.z + 2 + (Math.random() - 0.5) * 36; sp.push(0.5 + Math.random() * 1.1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const spores = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x9dffb4, size: 0.14, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
  spores.frustumCulled = false; root.add(spores);
  epiObj = { root, lamps, bush, leader, spores, sp, pos, bushHome: bush.position.clone() };
  root.visible = false;
}

function epiAngleDelta(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
function epiLook(tx, ty, tz, dt, rate) {
  const dx = tx - state.pos.x, dz = tz - state.pos.z, hd = Math.hypot(dx, dz);
  const yawT = Math.atan2(-dx, -dz), pitchT = Math.atan2(ty - state.pos.y, hd);
  state.yaw += epiAngleDelta(state.yaw, yawT) * Math.min(1, dt * rate);
  state.pitch += (pitchT - state.pitch) * Math.min(1, dt * rate);
}

function startEpilogue(test) {
  if (EPI.active) return;
  epiBuild();
  EPI.active = true; EPI.test = !!test; EPI.t = 0; EPI.stage = 0; EPI.skip = false;
  epiLine = 0; epiChars = 0; epiLineT = 0; epiLanternT = 0; epiLit = 0; epiSinkT = 0; epiLeaderT = 0; epiDived = false; epiEndT = 0; epiDawnT = 0;
  epiSaved = { x: state.pos.x, y: state.pos.y, z: state.pos.z, yaw: state.yaw, pitch: state.pitch, mine: state.mine, dp: daveGroup.position.clone(), ry: daveGroup.rotation.y, sunC: sunLight.color.getHex() };
  // dissolvenza bianca (continua il bagliore dell'esplosione), mentre il mondo viene preparato
  epiFadeEl.style.transition = 'none'; epiFadeEl.style.background = '#fff'; epiFadeEl.style.opacity = 1;
  if (state.mine && typeof exitMine === 'function') exitMine();
  if (boss.active || boss.mode || boss.g) bossCleanup();
  skeletons.forEach(s => scene.remove(s.group)); skeletons.length = 0; clearTombs();
  enemyArrows.forEach(a => scene.remove(a.mesh)); enemyArrows.length = 0;
  state.paused = false; state.gameOver = false; state.vel.set(0, 0, 0); state.isCharging = false; state.chargeTime = 0;
  clearEvent();
  // alba
  state.isNight = false;
  scene.background.setHex(0xd8a07c); scene.fog.color.setHex(0xd8a07c); scene.fog.density = 0.011;
  ambientLight.color.setHex(0xb8a090); ambientLight.intensity = 0.85; sunLight.color.setHex(0xffc48a); sunLight.intensity = 1.15; moonLight.intensity = 0;
  // scena
  epiObj.root.visible = true; epiObj.leader.visible = false; epiObj.bush.position.copy(epiObj.bushHome); epiObj.bush.scale.setScalar(1);
  epiObj.lamps.forEach(l => { l.flame.visible = false; l.halo.visible = false; });
  daveGroup.position.set(EPI_DAVE.x, -2.6, EPI_DAVE.z); daveGroup.rotation.y = 0;
  state.pos.copy(EPI_PLAYER); state.yaw = 0; state.pitch = 0;
  epiSubEl.style.display = 'none'; epiStatsEl.style.display = 'none'; epiStatsEl.style.opacity = 0; epiHintEl.style.display = 'block';
  document.body.classList.add('epi'); hudEl.style.display = 'none';
  void epiFadeEl.offsetWidth; epiFadeEl.style.transition = 'opacity 2.6s'; epiFadeEl.style.opacity = 0;
  applyKeyLabels();
}

function epiSetLine(i) {
  epiLine = i; epiChars = 0; epiLineT = 0;
  epiSubEl.style.display = 'block'; document.getElementById('epi-txt').textContent = '';
}
function epiShowStats() {
  epiSubEl.style.display = 'none';
  epiStatsEl.innerHTML = '<div style="font-family:\'Press Start 2P\',monospace;font-size:17px;color:#ffd15c;margin-bottom:12px;">I NONMORTI RIPOSANO</div>'
    + `<div style="font-size:24px;">Notti sopravvissute: ${Math.min(state.waveNumber, WAVE_LIMIT)} &nbsp;•&nbsp; Scheletri abbattuti: ${state.kills} &nbsp;•&nbsp; Ossa: ${state.bones}</div>`;
  epiStatsEl.style.display = 'block'; void epiStatsEl.offsetWidth; epiStatsEl.style.opacity = 1;
  epiObj.leader.visible = true; epiLeaderT = 0; epiDived = false;
  const lp = epiLeaderPos(0); epiObj.leader.position.copy(lp);
}
function epiLeaderPos(k) {   // k: 0 = fermo davanti al cespuglio, 1 = dentro il cespuglio
  const b = EPI_BUSH, x0 = b.x - 1.6, z0 = b.z + 2.0;
  const x = x0 + (b.x - x0) * k, z = z0 + (b.z - z0) * k;
  return new THREE.Vector3(x, 0 + Math.sin(Math.PI * k) * 0.9 - k * 0.45, z);
}

function epilogueExit() {
  if (!EPI.active) return;
  EPI.active = false;
  document.body.classList.remove('epi');
  epiObj.root.visible = false; epiObj.leader.visible = false;
  daveGroup.position.copy(epiSaved.dp); daveGroup.rotation.y = epiSaved.ry; sunLight.color.setHex(epiSaved.sunC);
  epiSubEl.style.display = 'none'; epiStatsEl.style.display = 'none'; epiHintEl.style.display = 'none';
  if (EPI.test) {
    state.pos.set(epiSaved.x, epiSaved.y, epiSaved.z); state.yaw = epiSaved.yaw; state.pitch = epiSaved.pitch; state.vel.set(0, 0, 0);
    hudEl.style.display = 'block'; setPhase(false);
  } else {
    state.started = false; state.gameOver = false; unlockPointer(); hudEl.style.display = 'none'; mainMenuEl.style.display = 'flex';
  }
  epiFadeEl.style.transition = 'opacity 1.2s'; epiFadeEl.style.opacity = 0;
}

function updateEpilogue(dt) {
  if (!EPI.active) return;
  EPI.t += dt; const t = EPI.t;
  weaponGroup.visible = false;
  const skip = EPI.skip; EPI.skip = false;
  // spore
  const o = epiObj, P = o.pos;
  for (let i = 0; i < o.sp.length; i++) { P[i * 3 + 1] += o.sp[i] * dt; if (P[i * 3 + 1] > 8) P[i * 3 + 1] = 0; P[i * 3] += Math.sin(t * 0.8 + i) * dt * 0.25; }
  o.spores.geometry.attributes.position.needsUpdate = true;
  o.spores.material.opacity = Math.min(0.8, t * 0.4);
  // fluttuazione fiamme
  o.lamps.forEach((l, i) => { if (l.flame.visible) { const s = 1 + Math.sin(t * 9 + i * 2) * 0.12; l.flame.scale.setScalar(s); l.halo.scale.setScalar(1 + Math.sin(t * 5 + i) * 0.1); } });
  const dave = daveGroup;

  if (EPI.stage === 0) {                    // alba e silenzio
    epiLook(EPI_DAVE.x, 1.6, EPI_DAVE.z, dt, 2);
    if (t > 0.6 && !EPI.chime) { EPI.chime = true; sfx.playTone(392, null, 1.2, 'sine', 0.07); setTimeout(() => sfx.playTone(523, null, 1.4, 'sine', 0.06), 450); }
    if (t > 3.2 || skip) { EPI.stage = 1; EPI.t = 0; EPI.chime = false; sfx.playNoise(0.7, 500, 0.12); state.shakeTimer = 0.2; }
  } else if (EPI.stage === 1) {             // Dave risale dalla tomba
    const k = Math.min(1, t / 2.4), e = 1 - Math.pow(1 - k, 3);
    dave.position.y = -2.6 + (0.3 + 2.6) * e;
    dave.position.x = EPI_DAVE.x + Math.sin(t * 30) * 0.03 * (1 - k);
    epiLook(EPI_DAVE.x, 1.9, EPI_DAVE.z, dt, 3);
    if (k >= 1) { dave.position.x = EPI_DAVE.x; EPI.stage = 2; EPI.t = 0; epiSetLine(0); }
  } else if (EPI.stage === 2) {             // dialogo
    epiLook(EPI_DAVE.x, 1.9, EPI_DAVE.z, dt, 3);
    const L = EPI_LINES[epiLine], full = L.t.length;
    epiLineT += dt; epiChars = Math.min(full, Math.floor(epiLineT * 34));
    document.getElementById('epi-txt').textContent = L.t.slice(0, epiChars);
    if (daveHead) daveHead.rotation.x = epiChars < full ? Math.sin(t * 14) * 0.05 : 0;
    const done = epiChars >= full;
    if (skip && !done) { epiLineT = 999; }
    else if ((done && epiLineT > full / 34 + 1.9 + full * 0.012) || (skip && done)) {
      if (L.cue === 'lanterns') { EPI.stage = 3; EPI.t = 0; epiLanternT = 0; epiLit = 0; epiSubEl.style.display = 'none'; }
      else if (epiLine + 1 < EPI_LINES.length) epiSetLine(epiLine + 1);
    }
  } else if (EPI.stage === 3) {             // le quattro fiamme
    epiLook(EPI_DAVE.x, 1.7, EPI_DAVE.z + 1.5, dt, 2.5);
    epiLanternT += dt;
    while (epiLit < 4 && (epiLanternT > 0.6 + epiLit * 0.9 || skip)) {
      const l = o.lamps[epiLit]; l.flame.visible = true; l.halo.visible = true;
      sfx.playTone(EPI_FLAME_HZ[epiLit], null, 0.9, 'sine', 0.08); sfx.playNoise(0.12, 2500, 0.05); epiLit++;
    }
    if (epiLit >= 4 && (epiLanternT > 0.6 + 4 * 0.9 + 0.6 || skip)) { EPI.stage = 4; EPI.t = 0; epiSinkT = 0; }
  } else if (EPI.stage === 4) {             // Dave si gira e rientra nella lapide
    epiSinkT += dt;
    const turn = Math.min(1, epiSinkT / 0.9); dave.rotation.y = Math.PI * turn;
    if (epiSinkT > 0.9) {
      const k = Math.min(1, (epiSinkT - 0.9) / 2.4), e = k * k;
      dave.position.z = EPI_DAVE.z - (EPI_DAVE.z - (EPI_GRAVE.z + 0.9)) * Math.min(1, k * 1.4);
      dave.position.y = 0.3 - 2.9 * e;
      if (k >= 1 || skip) { dave.position.y = -3; EPI.stage = 5; EPI.t = 0; sfx.slam(); state.shakeTimer = 0.25; epiShowStats(); }
    } else if (skip) { dave.position.y = -3; EPI.stage = 5; EPI.t = 0; epiShowStats(); }
    epiLook(EPI_GRAVE.x, 1.4, EPI_GRAVE.z, dt, 3);
  } else if (EPI.stage === 5) {             // statistiche e capo dei necromanti nel cespuglio
    const lead = o.leader;
    // la telecamera passa lentamente dal luogo della tomba al capo
    const k = Math.min(1, t / 1.6), tx = EPI_GRAVE.x + (EPI_BUSH.x - 1.6 - EPI_GRAVE.x) * k, tz = EPI_GRAVE.z + (EPI_BUSH.z + 2.0 - EPI_GRAVE.z) * k;
    epiLook(tx, 1.7 + k * 0.5, tz, dt, 3);
    if (!epiDived) {
      lead.position.copy(epiLeaderPos(0)); lead.rotation.y = Math.atan2(state.pos.x - lead.position.x, state.pos.z - lead.position.z);
      if (t > 2.0) { epiDived = true; epiLeaderT = 0; sfx.playTone(300, 180, 0.25, 'triangle', 0.05); }
    } else {
      epiLeaderT += dt;
      const kk = Math.min(1, epiLeaderT / 0.55);
      if (kk < 1) {
        lead.position.copy(epiLeaderPos(kk)); lead.rotation.x = kk * 0.9; lead.rotation.y = Math.atan2(EPI_BUSH.x - lead.position.x, EPI_BUSH.z - lead.position.z);
      } else if (lead.visible) {
        lead.visible = false; lead.rotation.x = 0;
        for (let i = 0; i < 14; i++) spawnChips(new THREE.Vector3(EPI_BUSH.x, 1.1, EPI_BUSH.z), epiLeafMat(), 1, 4);
        sfx.playNoise(0.45, 2200, 0.16); epiEndT = 0;
      }
      if (!lead.visible) {
        epiEndT += dt;
        if (epiEndT < 1.3) { const s = (1 - epiEndT / 1.3); o.bush.position.set(o.bushHome.x + (Math.random() - 0.5) * 0.18 * s, 0, o.bushHome.z + (Math.random() - 0.5) * 0.18 * s); o.bush.scale.setScalar(1 + Math.sin(epiEndT * 30) * 0.05 * s); }
        else o.bush.position.copy(o.bushHome);
        if (epiEndT > 4.2 || skip) { EPI.stage = 6; EPI.t = 0; epiFadeEl.style.background = '#000'; epiFadeEl.style.transition = 'opacity 1.6s'; epiFadeEl.style.opacity = 1; }
      }
    }
  } else if (EPI.stage === 6) {             // dissolvenza e ritorno
    if (t > 1.9) epilogueExit();
  }
}
let _epiLeaf = null;
function epiLeafMat() { return _epiLeaf || (_epiLeaf = new THREE.MeshLambertMaterial({ color: 0x2f6b34 })); }

document.getElementById('god-epilogue').addEventListener('click', () => { if (typeof toggleGodmodePanel === 'function' && state.godMenuOpen) toggleGodmodePanel(); startEpilogue(true); });
