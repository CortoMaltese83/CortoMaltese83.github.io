'use strict';
/* === 27-shadow.js - L'Ombra (boss segreto) ===
   Rituale dei tre fuochi nel villaggio in rovina (angolo sud-est) -> vuoto bianco -> duello contro la propria ombra.
   - Dave ha un foglio con tre cerchi e un numero accanto a ciascuno: e' l'ordine in cui accendere i bracieri (casuale a ogni partita).
   - L'Ombra ha 6 volte la tua vita massima (ogni 2 "vite" una fase, quindi 3 fasi), barra nera senza nome.
   - Fase 1: spada (anche colpi caricati) e salti. Fase 2: + arco e bombe. Fase 3: + i tuoi 3 scatti (ricarica piu' lenta).
   - Ricompensa: vinto il duello si libera una prigione-cubo con la spada ??? (vedi sotto). */

const SHADOW_C = { vx: 3000, vz: 3000, R: 30 };                       // centro e raggio del vuoto bianco
const RITUAL_HOUSES = [{ x: 26, z: 28 }, { x: 35, z: 27 }, { x: 30, z: 37 }];   // le tre case in rovina del villaggio

const shadow = {
  active: false, void: false, mode: null, t: 0, phase: 1, hp: 0, max: 0,
  g: null, body: null, armR: null, armL: null, legL: null, legR: null, bow: null,
  reward: null, x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, ry: 0, inv: 0, stun: 0, hurtT: 0,
  atk: null, cd: 1, shootCd: 3, bombCd: 6, jumpCd: 2, strafe: 1, strafeT: 1,
  dashes: 3, dashT: 0, dashX: 0, dashZ: 0, after: false, t2: 0, walk: 0,
  var: null, dmg: 35, reach: 5.4, ret: null, saved: null, arrows: [], bombs: [], floor: null, nextPhase: 2
};
const ritual = { order: [0, 1, 2], lit: [], done: false, braziers: [] };
const shBlack = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x000000 }));

function ritualShuffle() {
  const a = [0, 1, 2];
  for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  ritual.order = a;
}
ritualShuffle();

/* ------------------------------------------------------------------ interfaccia */
(function buildShadowUI() {
  const bar = document.createElement('div'); bar.id = 'shadow-bar';
  bar.style.cssText = 'position:fixed;top:22px;left:50%;transform:translateX(-50%);width:min(640px,70vw);height:20px;border:3px solid #000;background:#fff;box-shadow:0 0 0 2px #fff;z-index:50;display:none;pointer-events:none;';
  bar.innerHTML = '<div id="shadow-bar-fill" style="height:100%;width:100%;background:#000;"></div>';
  document.body.appendChild(bar);
  const fade = document.createElement('div'); fade.id = 'shadow-fade';
  fade.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:95;transition:opacity .9s;';
  document.body.appendChild(fade);
})();
function shadowBarUpdate() { const f = document.getElementById('shadow-bar-fill'); if (f) f.style.width = Math.max(0, shadow.hp / Math.max(1, shadow.max) * 100) + '%'; }
function shadowFlash() {       // bianco pieno subito, poi dissolvenza
  const f = document.getElementById('shadow-fade'); f.style.transition = 'none'; f.style.opacity = '1'; void f.offsetWidth; f.style.transition = 'opacity 1s'; f.style.opacity = '0';
}

/* ------------------------------------------------------------------ bracieri nel villaggio */
(function buildBraziers() {
  const stone = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x4a4650 })), ember = new THREE.MeshBasicMaterial({ color: 0x2a0d08 });
  const fl1 = new THREE.MeshBasicMaterial({ color: 0xff7a1a }), fl2 = new THREE.MeshBasicMaterial({ color: 0xffd35c });
  RITUAL_HOUSES.forEach(h => {
    const g = new THREE.Group(); g.position.set(h.x, 0, h.z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), stone); base.position.y = 0.35;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.38, 0.34, 8), stone); bowl.position.y = 0.87;
    const coal = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 8), ember); coal.position.y = 1.02;
    const flame = new THREE.Group(); flame.position.y = 1.04; flame.visible = false;
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.25, 6), fl1); f1.position.y = 0.62;
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.9, 6), fl2); f2.position.y = 0.45;
    flame.add(f1, f2); g.add(base, bowl, coal, flame); scene.add(g);
    addBoxCollider(h.x, h.z, 0.9, 0.9, { h: 0.7 });
    ritual.braziers.push({ g, flame, f1, f2, lit: false, x: h.x, z: h.z });
  });
})();

function shadowHasFire() {      // fonte di fuoco: lanterna accesa in mano o spada di fuoco in mano
  const sl = inventory[currentSlotIndex]; if (!sl) return false;
  if (sl.id === 'lantern_slot') return !!lanternLit;
  const v = sl.variants && sl.variants[sl.variantIndex]; return !!(v && v.fire);
}
function ritualReset(silent) {
  ritual.braziers.forEach(b => { b.lit = false; b.flame.visible = false; }); ritual.lit = [];
  if (!silent) { sfx.playNoise(0.7, 300, 0.3); }
}
function ritualLight(i) {
  const br = ritual.braziers[i]; if (br.lit) return;
  if (!shadowHasFire()) { showToast('Serve una fiamma: tieni in mano la lanterna accesa o la spada di fuoco'); return; }
  if (i !== ritual.order[ritual.lit.length]) { ritualReset(false); showToast("I fuochi si spengono: l'ordine non era giusto."); return; }
  br.lit = true; br.flame.visible = true; ritual.lit.push(i);
  shadow.ret = { x: state.pos.x, y: state.pos.y, z: state.pos.z, yaw: state.yaw, pitch: state.pitch };
  sfx.playNoise(0.5, 900, 0.25); sfx.playTone(260, 520, 0.5, 'triangle', 0.1); state.shakeTimer = 0.15;
  if (ritual.lit.length >= 3) { showToast('Il terzo fuoco prende... il mondo si fa bianco.'); startShadowFight(); }
  else showToast('Il fuoco prende.');
}
function shadowInteract() {
  if (state.mine) return false;
  if (shadow.active) return shadow.mode === 'open' ? shadowRewardTake() : false;
  if (ritual.done) return false;
  const P = state.pos;
  for (let i = 0; i < ritual.braziers.length; i++) { const b = ritual.braziers[i]; if (!b.lit && Math.hypot(P.x - b.x, P.z - b.z) < 2.6) { ritualLight(i); return true; } }
  return false;
}
function shadowPromptText() {
  if (state.mine) return null; const P = state.pos;
  if (shadow.active) return (shadow.mode === 'open' && shadow.reward && Math.hypot(P.x - shadow.reward.x, P.z - shadow.reward.z) < 3.6) ? 'PRENDI ???' : null;
  if (ritual.done) return null;
  for (const b of ritual.braziers) if (!b.lit && Math.hypot(P.x - b.x, P.z - b.z) < 2.6) return 'ACCENDI IL FUOCO';
  return null;
}

/* ------------------------------------------------------------------ il foglio di Dave */
let shadowPaperEl = null;
function drawRitualPaper(c) {
  const x = c.getContext('2d'); x.fillStyle = '#e8dcb4'; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = '#a08a50'; x.lineWidth = 4; x.strokeRect(6, 6, c.width - 12, c.height - 12);
  const mx = v => 40 + (v - 20) / 22 * 340, mz = v => 40 + (v - 22) / 20 * 230;
  const seg = (a, b, c2, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); };
  x.strokeStyle = '#3a2d14'; x.lineWidth = 3; x.fillStyle = '#2a2008'; x.font = 'bold 34px "Courier New", monospace';
  RITUAL_HOUSES.forEach((h, i) => {
    const px = mx(h.x), pz = mz(h.z), w = 84, d = 64, l = px - w / 2, t = pz - d / 2;
    seg(l, t, l + w * 0.38, t); seg(l + w * 0.6, t, l + w, t); seg(l + w, t, l + w, t + d * 0.45);   // pareti a pezzi: edificio distrutto
    seg(l + w, t + d * 0.7, l + w, t + d); seg(l + w, t + d, l + w * 0.34, t + d); seg(l, t + d, l, t + d * 0.4); seg(l, t + d * 0.15, l, t);
    x.beginPath(); x.arc(px, pz, 11, 0, Math.PI * 2); x.stroke();                                       // il cerchio
    x.fillText(String(ritual.order.indexOf(i) + 1), px + 22, pz + 12);                                   // il numero accanto
  });
}
function openRitualPaper() {
  if (!shadowPaperEl) {
    shadowPaperEl = document.createElement('div'); shadowPaperEl.id = 'shadow-paper';
    shadowPaperEl.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.78);z-index:120;display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;';
    shadowPaperEl.innerHTML = '<canvas id="shadow-paper-c" width="420" height="320" style="max-width:88vw;border:4px solid #5a4a20;box-shadow:8px 8px 0 #000;image-rendering:pixelated;"></canvas><button class="retro-btn small" id="shadow-paper-x">CHIUDI [E / ESC]</button>';
    document.body.appendChild(shadowPaperEl);
    document.getElementById('shadow-paper-x').addEventListener('click', closeRitualPaper);
    window.addEventListener('keydown', e => { if (shadowPaperEl.style.display !== 'none' && (e.code === 'Escape' || e.code === KB.interact)) { e.stopImmediatePropagation(); e.preventDefault(); closeRitualPaper(); } }, true);
  }
  drawRitualPaper(document.getElementById('shadow-paper-c')); shadowPaperEl.style.display = 'flex';
}
function closeRitualPaper() { if (shadowPaperEl) shadowPaperEl.style.display = 'none'; }
(function addDavePaperButton() {
  const menu = document.getElementById('dave-talk-menu'), back = document.getElementById('btn-dave-back-2'); if (!menu || !back) return;
  const b = document.createElement('button'); b.className = 'retro-btn small'; b.id = 'btn-talk-paper'; b.style.cssText = 'color:#e8dcb4;border-color:#e8dcb4;';
  b.textContent = '"Cos\'e\' quel foglio tra i tuoi libri?"';
  b.addEventListener('click', () => {
    daveDialogueEl.textContent = '"Frugando tra i miei libri ho ritrovato questo foglio. Tre cerchi in mezzo a edifici distrutti, e accanto a ognuno un numero. Non so cosa significhi... ma mi da i brividi."';
    openRitualPaper();
  });
  menu.insertBefore(b, back);
})();

/* ------------------------------------------------------------------ vuoto bianco */
function shadowBuildVoid() {
  if (shadow.floor) { shadow.floor.visible = true; return; }
  const g = shadow.floor = new THREE.Group(); g.position.set(SHADOW_C.vx, 0, SHADOW_C.vz);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(SHADOW_C.R + 6, 48), applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xeeeef2 })));
  fl.rotation.x = -Math.PI / 2; g.add(fl);
  const lm = new THREE.LineBasicMaterial({ color: 0xbfc3cc });
  for (let r = 5; r <= SHADOW_C.R; r += 5) { const pts = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0.02, Math.sin(a) * r)); } g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lm)); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(Math.cos(a) * SHADOW_C.R, 0.02, Math.sin(a) * SHADOW_C.R)]), lm)); }
  scene.add(g);
}
function shadowSetEnv() {
  shadow.saved = { bg: scene.background.getHex(), fog: scene.fog.color.getHex(), d: scene.fog.density, amb: ambientLight.intensity, ambc: ambientLight.color.getHex(), sun: sunLight.intensity, moon: (typeof moonLight !== 'undefined' ? moonLight.intensity : 0) };
  scene.background.setHex(0xffffff); scene.fog.color.setHex(0xffffff); scene.fog.density = 0.006;
  ambientLight.color.setHex(0xffffff); ambientLight.intensity = 1.25; sunLight.intensity = 0; if (typeof moonLight !== 'undefined') moonLight.intensity = 0;
}
function shadowRestoreEnv() {
  const s = shadow.saved; if (!s) return;
  scene.background.setHex(s.bg); scene.fog.color.setHex(s.fog); scene.fog.density = s.d; ambientLight.color.setHex(s.ambc); ambientLight.intensity = s.amb; sunLight.intensity = s.sun; if (typeof moonLight !== 'undefined') moonLight.intensity = s.moon;
  shadow.saved = null;
}

/* ------------------------------------------------------------------ modello dell'Ombra */
function shadowBuildModel() {
  shadowClearModel();
  const M = shBlack, g = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(0.92); g.add(body);
  const box = (w, h, d, x, y, z, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M); m.position.set(x, y, z); (p || body).add(m); return m; };
  const leg = x => { const p = new THREE.Group(); p.position.set(x, 0.95, 0); box(0.3, 0.95, 0.32, 0, -0.47, 0, p); body.add(p); return p; };
  shadow.legL = leg(-0.22); shadow.legR = leg(0.22);
  box(0.78, 0.9, 0.42, 0, 1.4, 0); box(0.4, 0.42, 0.4, 0, 2.1, 0);
  const arm = x => { const p = new THREE.Group(); p.position.set(x, 1.78, 0); box(0.24, 0.85, 0.24, 0, -0.42, 0, p); body.add(p); return p; };
  shadow.armR = arm(0.54); shadow.armL = arm(-0.54);
  box(0.09, 2.7, 0.07, 0, -2.15, 0, shadow.armR);             // la lama, in linea con il braccio
  box(0.5, 0.08, 0.14, 0, -0.9, 0, shadow.armR);              // elsa
  shadow.bow = box(0.06, 1.3, 0.16, 0, -0.95, 0.12, shadow.armL); shadow.bow.visible = false;
  shadow.g = g; shadow.body = body; scene.add(g);
}
function shadowClearModel() {
  shadowRewardClear();
  if (shadow.g) { scene.remove(shadow.g); shadow.g = null; }
  shadow.arrows.forEach(a => scene.remove(a.m)); shadow.arrows.length = 0; shadow.bombs.forEach(b => scene.remove(b.m)); shadow.bombs.length = 0;
}

/* ------------------------------------------------------------------ inizio / fine del duello */
function startShadowFight() {
  if (shadow.active) return;
  if (!shadow.ret) shadow.ret = { x: state.pos.x, y: state.pos.y, z: state.pos.z, yaw: state.yaw, pitch: state.pitch };
  shadow.active = true; shadow.void = false; shadow.mode = 'fadein'; shadow.t = 0;
  const f = document.getElementById('shadow-fade'); f.style.transition = 'opacity .9s'; f.style.opacity = '1';
}
function shadowEnterVoid() {
  wipeMinions(); closeRitualPaper();
  shadowSetEnv(); shadowBuildVoid(); shadowBuildModel();
  const v = inventory[0].variants[inventory[0].variantIndex] || {};
  Object.assign(shadow, { void: true, mode: 'intro', t: 0, phase: 1, max: Math.round(state.maxHp * 6), var: v, dmg: state.swordDamage, reach: 5.4 + (v.reachBonus || 0),
    x: SHADOW_C.vx, z: SHADOW_C.vz - 7, y: 0, vx: 0, vz: 0, vy: 0, inv: 99, stun: 0, hurtT: 0, atk: null, cd: 1.2, shootCd: 3.5, bombCd: 7, jumpCd: 2, dashes: 3, dashT: 0, after: false, t2: 0, nextPhase: 2 });
  shadow.hp = shadow.max; shadow.ry = Math.PI;       // di spalle rispetto al giocatore
  state.pos.set(SHADOW_C.vx, 1.75, SHADOW_C.vz + 12); state.vel.set(0, 0, 0); state.yaw = 0; state.pitch = 0;
  shadowBarUpdate(); document.getElementById('shadow-bar').style.display = 'block';
  shadowFlash();
}
function shadowFightActive() { return shadow.active && shadow.void && (shadow.mode === 'intro' || shadow.mode === 'fight' || shadow.mode === 'reform'); }
function shadowLeaveVoid() {
  shadowRestoreEnv(); shadowClearModel(); if (shadow.floor) shadow.floor.visible = false;
  document.getElementById('shadow-bar').style.display = 'none';
  const r = shadow.ret || { x: 30, y: 1.75, z: 31, yaw: 0, pitch: 0 };
  state.pos.set(r.x, 1.75, r.z); state.vel.set(0, 0, 0); state.yaw = r.yaw; state.pitch = r.pitch;
  shadow.active = false; shadow.void = false; shadow.mode = null;
  shadowFlash();
}
function shadowVictory() {       // l'Ombra e' sconfitta: nel vuoto si libera una piccola prigione-cubo con la ricompensa
  shadowClearModel(); document.getElementById('shadow-bar').style.display = 'none';
  shadow.mode = 'cage'; shadow.t2 = 0; shadowRewardBuild(); shadowFlash();
}

/* ------------------------------------------------------------------ danni: dal giocatore all'Ombra */
function shadowApplyDamage(d) {
  if (shadow.mode !== 'fight' || shadow.inv > 0 || shadow.dashT > 0) return false;
  shadow.hp -= d; shadow.hurtT = 0.1; shadowBarUpdate();
  const t1 = shadow.max * 2 / 3, t2 = shadow.max / 3;
  if (shadow.phase === 1 && shadow.hp <= t1) { shadow.hp = t1; shadowStartReform(2); }
  else if (shadow.phase === 2 && shadow.hp <= t2) { shadow.hp = t2; shadowStartReform(3); }
  else if (shadow.hp <= 0) { shadow.hp = 0; shadowBarUpdate(); shadow.mode = 'dying'; shadow.t2 = 0; shadow.atk = null; shadow.inv = 99; sfx.slam(); state.shakeTimer = 0.6; }
  return true;
}
function shadowStartReform(next) {       // si scioglie in una macchia nera e si ricompone
  shadow.mode = 'reform'; shadow.t2 = 0; shadow.nextPhase = next; shadow.atk = null; shadow.inv = 99; shadow.dashT = 0; sfx.slam(); state.shakeTimer = 0.4;
}
function shadowOnMelee(dmg, reach, forward, slotId, variant, heavy) {
  if (!shadow.void || shadow.mode !== 'fight') return false;
  const P = state.pos, dx = shadow.x - P.x, dz = shadow.z - P.z, dist = Math.hypot(dx, dz);
  if (dist > reach + 0.9) return false;
  const fl = Math.hypot(forward.x, forward.z) || 1;
  if (dist > 2.6 && (forward.x * dx + forward.z * dz) / (fl * dist) < 0.35) return false;
  if (Math.abs(shadow.y - (P.y - 1.75)) > 3.2) return false;
  if (shadow.phase === 3 && shadow.dashes >= 1 && shadow.dashT <= 0 && Math.random() < 0.6) {   // schiva con uno scatto, come faresti tu
    const side = Math.random() < 0.5 ? 1 : -1, nx = dx / (dist || 1), nz = dz / (dist || 1);
    shadowDash(nx * 0.5 - nz * side * 0.85, nz * 0.5 + nx * side * 0.85); return false;
  }
  const ok = shadowApplyDamage(dmg); if (ok) { shadow.vx += forward.x * 7; shadow.vz += forward.z * 7; }
  return ok;
}
function shadowArrowHit(a) {
  if (!shadow.void || shadow.mode !== 'fight') return false; const p = a.mesh.position;
  if (Math.hypot(p.x - shadow.x, p.z - shadow.z) < 1.0 && p.y > shadow.y && p.y < shadow.y + 2.3) return shadowApplyDamage(a.dmg);
  return false;
}
function shadowOnExplosion(p, radius, dmg) {
  if (!shadow.void || shadow.mode !== 'fight') return;
  if (Math.hypot(shadow.x - p.x, shadow.z - p.z) <= radius + 1.1) shadowApplyDamage(dmg * 0.5);
}
function shadowParried() { if (shadow.mode !== 'fight') return; shadow.atk = null; shadow.stun = 1.2; shadowApplyDamage(70); }

/* ------------------------------------------------------------------ danni: dall'Ombra al giocatore */
function shadowDmg(heavy) {
  const base = Math.round(shadow.dmg * (shadow.var.dmgMult || 1)), d = heavy ? base * 2 : base;
  return Math.max(1, Math.round(Math.min(d, state.maxHp * (heavy ? 0.34 : 0.25))));
}
function shadowHurt(d) {
  if (state.godInvincible || state.gameOver || state.dashActiveTimer > 0) return;
  if (armorParryHit('shadow', null)) return;
  state.hp = Math.max(0, state.hp - d); sfx.hurt(); state.shakeTimer = 0.2; updateHUD(); if (state.hp <= 0) triggerGameOver();
}

/* ------------------------------------------------------------------ intelligenza e movimento */
function shadowDash(dx, dz) {
  const l = Math.hypot(dx, dz) || 1; shadow.dashX = dx / l; shadow.dashZ = dz / l; shadow.dashT = 0.16; shadow.dashes -= 1; sfx.dash();
}
function shadowStartAttack(heavy) {
  const sp = shadow.var.speedMult || 1;
  shadow.atk = { type: heavy ? 'heavy' : 'light', t: 0, wind: (heavy ? 0.85 : 0.28) / sp, swing: 0.14, rec: heavy ? 0.6 : 0.35, hit: false };
}
function shadowShoot() {
  const P = state.pos, o = new THREE.Vector3(shadow.x, shadow.y + 1.5, shadow.z), d = new THREE.Vector3(P.x, P.y - 0.3, P.z).sub(o).normalize();
  const geo = new THREE.CylinderGeometry(0.04, 0.04, 1.2, 5); geo.rotateX(Math.PI / 2); const m = new THREE.Mesh(geo, shBlack); m.position.copy(o).addScaledVector(d, 1); m.lookAt(m.position.clone().add(d)); scene.add(m);
  shadow.arrows.push({ m, vel: d.multiplyScalar(42), dmg: Math.round(Math.min(45, state.maxHp * 0.15)), life: 3 }); sfx.playTone(420, 200, 0.12, 'square', 0.05);
}
function shadowThrowBomb() {
  const P = state.pos, T = 0.75, g = 24, y0 = shadow.y + 1.4, m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), shBlack);
  m.position.set(shadow.x, y0, shadow.z); scene.add(m);
  shadow.bombs.push({ m, vx: (P.x - shadow.x) / T, vz: (P.z - shadow.z) / T, vy: (0.5 * g * T * T - y0 + 0.28) / T, fuse: -1 });
}
function shadowUpdateProjectiles(dt) {
  const P = state.pos;
  for (let i = shadow.arrows.length - 1; i >= 0; i--) {
    const a = shadow.arrows[i]; a.m.position.addScaledVector(a.vel, dt); a.life -= dt;
    const p = a.m.position; let gone = a.life <= 0 || p.y < 0;
    if (!gone && Math.hypot(p.x - P.x, p.z - P.z) < 0.85 && Math.abs(p.y - (P.y - 0.4)) < 1.2) { shadowHurt(a.dmg); gone = true; }
    if (gone) { scene.remove(a.m); shadow.arrows.splice(i, 1); }
  }
  for (let i = shadow.bombs.length - 1; i >= 0; i--) {
    const b = shadow.bombs[i], p = b.m.position;
    if (b.fuse < 0) { b.vy -= 24 * dt; p.x += b.vx * dt; p.z += b.vz * dt; p.y += b.vy * dt; if (p.y <= 0.28) { p.y = 0.28; b.fuse = 0.8; } }
    else { b.fuse -= dt; b.m.scale.setScalar(1 + 0.18 * Math.sin(b.fuse * 40)); if (b.fuse <= 0) {
      ringFx(p.x, 0.1, p.z, 0x000000, 4); sfx.slam(); state.shakeTimer = 0.25;
      if (Math.hypot(p.x - P.x, p.z - P.z) < 4 && P.y - 1.75 < 1.6) shadowHurt(Math.round(state.maxHp * 0.22));
      scene.remove(b.m); shadow.bombs.splice(i, 1); } }
  }
}
function shadowThink(dt) {
  const sh = shadow, P = state.pos;
  const dx = P.x - sh.x, dz = P.z - sh.z, dist = Math.hypot(dx, dz) || 0.001, nx = dx / dist, nz = dz / dist, p3 = sh.phase === 3;
  sh.cd -= dt; sh.shootCd -= dt; sh.bombCd -= dt; sh.jumpCd -= dt; sh.strafeT -= dt; sh.stun -= dt;
  if (p3) sh.dashes = Math.min(3, sh.dashes + dt * 0.36);        // ricarica piu' lenta della tua (0,72/s)
  if (sh.strafeT <= 0) { sh.strafe = Math.random() < 0.5 ? 1 : -1; sh.strafeT = 1 + Math.random() * 1.6; }
  if (sh.dashT > 0) { sh.dashT -= dt; sh.vx = sh.dashX * 38; sh.vz = sh.dashZ * 38; if (sh.dashT <= 0) { sh.vx *= 0.15; sh.vz *= 0.15; if (sh.after && dist < sh.reach + 1.5) { shadowStartAttack(false); sh.atk.wind = 0.12; } sh.after = false; } }
  else if (sh.stun > 0) { sh.vx *= 0.85; sh.vz *= 0.85; }
  else if (sh.atk) {
    const a = sh.atk; a.t += dt; sh.vx *= 0.9; sh.vz *= 0.9;
    if (!a.hit && a.t >= a.wind) {
      a.hit = true; const fx = Math.sin(sh.ry), fz = Math.cos(sh.ry);
      if (dist < sh.reach + (a.type === 'heavy' ? 1.1 : 0) + 0.6 && (fx * nx + fz * nz) > 0.25 && Math.abs(sh.y - (P.y - 1.75)) < 3.2) shadowHurt(shadowDmg(a.type === 'heavy'));
      sfx.playNoise(0.15, 500, 0.12);
    }
    if (a.t >= a.wind + a.swing + a.rec) { sh.atk = null; sh.cd = (p3 ? 0.25 : 0.5) + Math.random() * (p3 ? 0.35 : 0.6); }
  } else {
    if (p3 && sh.dashes >= 1 && dist > 7 && Math.random() < dt * 0.9) { shadowDash(nx, nz); sh.after = true; }
    else if (sh.phase >= 2 && sh.bombCd <= 0 && dist > 5 && dist < 16) { shadowThrowBomb(); sh.bombCd = (p3 ? 4.5 : 7) + Math.random() * 2.5; sh.cd = Math.max(sh.cd, 0.6); }
    else if (sh.phase >= 2 && sh.shootCd <= 0 && dist > 8) { shadowShoot(); sh.shootCd = (p3 ? 2.2 : 3.5) + Math.random() * 1.2; sh.cd = Math.max(sh.cd, 0.5); }
    else if (sh.cd <= 0 && dist < sh.reach * 0.95) shadowStartAttack(Math.random() < (p3 ? 0.3 : sh.phase === 2 ? 0.26 : 0.2));
    // movimento: avvicinati alla distanza di colpo, con un po' di laterale
    const pref = sh.reach * 0.72, sp = 14 * (p3 ? 1.12 : 1), fwd = dist > pref ? 1 : -0.35;
    const tvx = nx * sp * fwd - nz * sh.strafe * sp * 0.45, tvz = nz * sp * fwd + nx * sh.strafe * sp * 0.45;
    sh.vx += (tvx - sh.vx) * Math.min(1, dt * 7); sh.vz += (tvz - sh.vz) * Math.min(1, dt * 7);
    if (sh.y <= 0.001 && sh.jumpCd <= 0 && dist > 4 && Math.random() < dt * 0.6) { sh.vy = 11.2; sh.jumpCd = 1.8 + Math.random() * 2.4; }   // salta come te
  }
  // fisica
  sh.x += sh.vx * dt; sh.z += sh.vz * dt; sh.vy -= 28 * dt; sh.y += sh.vy * dt; if (sh.y <= 0) { sh.y = 0; sh.vy = 0; }
  const ex = sh.x - SHADOW_C.vx, ez = sh.z - SHADOW_C.vz, ed = Math.hypot(ex, ez); if (ed > SHADOW_C.R - 1.2) { sh.x = SHADOW_C.vx + ex / ed * (SHADOW_C.R - 1.2); sh.z = SHADOW_C.vz + ez / ed * (SHADOW_C.R - 1.2); }
  const want = Math.atan2(dx, dz); let da = want - sh.ry; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832;
  if (sh.dashT <= 0) sh.ry += da * Math.min(1, dt * (sh.atk ? 4 : 10));
}
function shadowAnimate(dt) {
  const sh = shadow; if (!sh.g) return;
  sh.g.position.set(sh.x, sh.y, sh.z); sh.g.rotation.y = sh.ry;
  const sp = Math.hypot(sh.vx, sh.vz); sh.walk += dt * Math.min(18, sp * 0.9);
  const sw = Math.sin(sh.walk) * Math.min(0.9, sp * 0.06);
  sh.legL.rotation.x = sw; sh.legR.rotation.x = -sw; sh.armL.rotation.x = -0.25 - sw * 0.5;
  let ar = -0.45 + Math.sin(sh.walk * 0.5) * 0.05, bow = false;
  const a = sh.atk;
  if (a) {
    const up = a.type === 'heavy' ? -2.85 : -2.4;
    if (a.t < a.wind) { const k = Math.min(1, a.t / a.wind); ar = -0.45 + (up + 0.45) * k + (a.type === 'heavy' ? Math.sin(a.t * 60) * 0.04 : 0); }   // alza la spada (si legge: e' il tuo stesso caricamento)
    else if (a.t < a.wind + a.swing) { const k = (a.t - a.wind) / a.swing; ar = up + (-0.15 - up) * k; }
    else ar = -0.15;
  } else if (sh.mode === 'fight' && sh.phase >= 2 && sh.shootCd < 0.5 && sh.shootCd > 0) { bow = true; sh.armL.rotation.x = -1.5; ar = -0.2; }
  sh.armR.rotation.x = ar; sh.bow.visible = bow;
  sh.hurtT -= dt; shBlack.color.setHex(sh.hurtT > 0 ? 0x666666 : 0x000000);
  if (sh.mode === 'reform') { const k = sh.t2 < 0.7 ? 1 - sh.t2 / 0.7 : sh.t2 > 1.5 ? Math.min(1, (sh.t2 - 1.5) / 0.7) : 0; sh.body.scale.set(0.92 + (1 - k) * 0.9, 0.92 * Math.max(0.05, k), 0.92 + (1 - k) * 0.9); }
  else if (sh.mode === 'dying') { const k = Math.max(0.02, 1 - sh.t2 / 2.2); sh.body.scale.set(0.92 + (1 - k) * 0.7, 0.92 * k, 0.92 + (1 - k) * 0.7); }
  else sh.body.scale.setScalar(0.92);
}

function updateShadow(dt) {
  const t = performance.now() / 1000;
  ritual.braziers.forEach((b, i) => { if (b.lit) { b.f1.scale.y = 1 + 0.16 * Math.sin(t * 13 + i * 2); b.f2.scale.y = 1 + 0.22 * Math.sin(t * 17 + i); b.f2.rotation.y += dt * 3; } });
  shadowSwordTick(dt);
  if (!shadow.active) return;
  shadow.t += dt;
  if (shadow.mode === 'fadein') { if (shadow.t >= 1.0) shadowEnterVoid(); return; }
  if (!shadow.void) return;
  const P = state.pos, ex = P.x - SHADOW_C.vx, ez = P.z - SHADOW_C.vz, ed = Math.hypot(ex, ez);
  if (ed > SHADOW_C.R - 0.8) { P.x = SHADOW_C.vx + ex / ed * (SHADOW_C.R - 0.8); P.z = SHADOW_C.vz + ez / ed * (SHADOW_C.R - 0.8); }
  shadowUpdateProjectiles(dt);
  if (shadow.mode === 'intro') {
    if (shadow.t > 3.0) { shadow.mode = 'fight'; shadow.inv = 0; }
    else if (shadow.t > 2.3) { const want = Math.atan2(P.x - shadow.x, P.z - shadow.z); shadow.ry += (want - shadow.ry) * Math.min(1, dt * 4); }
  } else if (shadow.mode === 'reform') {
    shadow.t2 += dt;
    if (shadow.t2 > 2.2) { shadow.phase = shadow.nextPhase; shadow.mode = 'fight'; shadow.inv = 0.5; shadow.cd = 0.6; shadow.vx = shadow.vz = 0; if (shadow.phase === 3) shadow.dashes = 3; }
  } else if (shadow.mode === 'dying') {
    shadow.t2 += dt; if (shadow.t2 > 2.6) { shadowVictory(); return; }
  } else if (shadow.mode === 'cage' || shadow.mode === 'open') { shadowRewardTick(dt); } else if (shadow.mode === 'fight') { shadow.inv -= dt; shadowThink(dt); }
  shadowAnimate(dt);
}

/* ------------------------------------------------------------------ la ricompensa: la spada ??? */
function shadowSwordOwned() { return inventory[0].variants.some(v => v.id === 'shadow_sword'); }
function voidHoldingSword() { const sl = inventory[currentSlotIndex]; return !!sl && sl.id === 'sword_slot' && sl.variants[sl.variantIndex].id === 'shadow_sword'; }
function voidDashAvailable() { return voidHoldingSword() && (state.voidDash || 0) >= 1; }
function grantShadowSword() {       // prendere ??? distrugge OGNI altra spada: resta solo lei
  const sl = inventory[0]; sl.variants = [{ ...SWORD_DEFS.shadow_sword }]; sl.variantIndex = 0;
  skinSwordNames(); state.voidDash = 2; voidHole.cd = 0; equipSlot(0, false); updateHUD();
}

/* gabbia-cubo nel vuoto: si crepa, si apre e libera la spada sospesa; prenderla (con conferma) riporta sulla mappa */
function shadowRewardBuild() {
  shadowRewardClear();
  const g = new THREE.Group(); g.position.set(SHADOW_C.vx, 0, SHADOW_C.vz);
  const black = new THREE.MeshBasicMaterial({ color: 0x000000 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });
  const S = 2.4, H = 2.6, e = 0.14, ex = S / 2, edges = [], panels = [];
  const mkEdge = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), black); const o = new THREE.Mesh(m.geometry, white); o.scale.set(1.9, 1.9, 1.9); m.add(o); m.position.set(x, y, z); g.add(m); edges.push({ m, x, y, z }); };
  [-ex, ex].forEach(x => [-ex, ex].forEach(z => mkEdge(e, H, e, x, H / 2, z)));
  [0, H].forEach(y => { [-ex, ex].forEach(z => mkEdge(S, e, e, 0, y, z)); [-ex, ex].forEach(x => mkEdge(e, e, S, x, y, 0)); });
  [[0, H / 2, -ex, S, H, 0.05], [0, H / 2, ex, S, H, 0.05], [-ex, H / 2, 0, 0.05, H, S], [ex, H / 2, 0, 0.05, H, S], [0, H, 0, S, 0.05, S]].forEach(a => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(a[3], a[4], a[5]), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55 })); m.position.set(a[0], a[1], a[2]); g.add(m); panels.push(m);
  });
  const sw = new THREE.Group(); sw.position.y = 1.3;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.5, 0.05), black); blade.position.y = 0.2; const bo = new THREE.Mesh(blade.geometry, white); bo.scale.set(1.5, 1.07, 3.2); blade.add(bo);
  const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.08), black); hilt.position.y = -0.75; const ho = new THREE.Mesh(hilt.geometry, white); ho.scale.set(1.9, 1.15, 1.9); hilt.add(ho);
  sw.add(blade, hilt); g.add(sw); scene.add(g);
  shadow.reward = { g, edges, panels, sw, t: 0, armed: -1e9, x: SHADOW_C.vx, z: SHADOW_C.vz };
}
function shadowRewardClear() { if (shadow.reward) { scene.remove(shadow.reward.g); shadow.reward = null; } }
function shadowRewardTick(dt) {
  const R = shadow.reward; if (!R) return; R.t += dt; const k = R.t;
  R.sw.position.y = 1.3 + Math.sin(k * 2) * 0.12; R.sw.rotation.y += dt * 1.2;
  R.panels.forEach((p, i) => { p.material.opacity = k < 1.6 ? 0.55 + 0.25 * Math.sin(k * 18 + i) : Math.max(0, 0.55 * (1 - (k - 1.6) / 1.0)); p.visible = k < 2.7; });   // crepe che lampeggiano, poi il vetro sparisce
  if (k > 1.9) R.edges.forEach(e => { const d = Math.hypot(e.x, e.z) || 1; e.m.position.x += (e.x / d) * dt * 2.2; e.m.position.z += (e.z / d) * dt * 2.2; e.m.position.y += dt * (e.y > 1 ? 1.4 : -0.6); e.m.rotation.x += dt * 2.5; e.m.rotation.z += dt * 1.8; e.m.visible = k < 3.4; });
  if (k > 2.6 && shadow.mode === 'cage') shadow.mode = 'open';
}
function shadowRewardTake() {
  const R = shadow.reward; if (!R) return false; const P = state.pos;
  if (Math.hypot(P.x - R.x, P.z - R.z) > 3.6) return false;
  if (performance.now() - R.armed > 7000) { R.armed = performance.now(); showToast('Prendere ??? distrugge TUTTE le altre tue spade. Premi ancora [' + kn('interact') + '] per confermare.'); return true; }
  grantShadowSword(); shadowLeaveVoid(); ritual.done = true;
  showToast('Hai preso ???. Le altre tue spade non esistono piu.');
  return true;
}

/* ------------------------------------------------------------------ abilita' di ???: il buco nero (ricarica 35 s) */
const VOID_CD = 35;
const voidHole = { cd: 0, a: null };
const vGeo = new THREE.CylinderGeometry(1, 1, 1, 6), vBlk = new THREE.MeshBasicMaterial({ color: 0x000000 }), vWht = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });
const _vUp = new THREE.Vector3(0, 1, 0), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vd = new THREE.Vector3();
function voidTendril() { const g = new THREE.Group(), w = new THREE.Mesh(vGeo, vWht), b = new THREE.Mesh(vGeo, vBlk); g.add(w, b); g.visible = false; scene.add(g); return { g, w, b }; }
function voidTendrilSet(t, a, b, r) {
  _vd.subVectors(b, a); const len = Math.max(0.01, _vd.length());
  t.g.position.copy(a).addScaledVector(_vd, 0.5); t.g.quaternion.setFromUnitVectors(_vUp, _vd.normalize()); t.w.scale.set(r * 1.7, len, r * 1.7); t.b.scale.set(r, len, r);
}
function voidDmgFor(n) { return (n <= 1 ? 150 : n === 2 ? 100 : n <= 4 ? 50 : n <= 6 ? 40 : 20) + 10 * state.shadowLvl; }   // meno bersagli = piu' danno a ciascuno (1 solo: pensato per i boss)
function voidTargets(cx, cz) {
  const R = 14, out = [];
  for (const sk of skeletons) { if (sk.hp <= 0) continue; const p = sk.group.position, d = Math.hypot(p.x - cx, p.z - cz); if (d <= R) out.push({ k: 'sk', sk, d }); }
  if (lab.mode === 'fight' && lab.g) {          // Sovradosato: contano le sacche presenti; senza sacche, il corpo
    let n = 0;
    for (const s of lab.sacs) { if (!s.alive || s.grow > 0) continue; labSacWorld(s, _va); const d = Math.hypot(_va.x - cx, _va.z - cz); if (d <= R + 6) { out.push({ k: 'sac', s, d }); n++; } }
    if (!n) { const bp = lab.g.position, d = Math.hypot(bp.x - cx, bp.z - cz); if (d <= R + 6) out.push({ k: 'lab', d }); }
  }
  if (boss.active && boss.mode === 'fight' && boss.g) { const bp = boss.g.position, d = Math.hypot(bp.x - cx, bp.z - cz); if (d <= R + 8) out.push({ k: 'reaper', d }); }
  out.sort((a, b) => a.d - b.d); return out.slice(0, 10);
}
function voidTargetPos(t, out) {
  if (t.k === 'sk') return out.set(t.sk.group.position.x, t.sk.group.position.y + 1.0, t.sk.group.position.z);
  if (t.k === 'sac') return labSacWorld(t.s, out);
  if (t.k === 'lab') return out.set(lab.g.position.x, lab.g.position.y + 2.2, lab.g.position.z);
  return out.set(boss.g.position.x, boss.g.position.y + 2.5, boss.g.position.z);
}
function voidStrike(T, dmg) {
  if (T.k === 'sk') { const idx = skeletons.indexOf(T.sk); if (idx >= 0) { meleeLight = false; damageSkeleton(idx, dmg, ZERO, 0); } }
  else if (T.k === 'sac') labDamageSac(T.s, dmg);
  else if (T.k === 'lab') labApplyDamage(dmg);
  else if (boss.active && boss.mode === 'fight') damageBoss(dmg);
  sfx.slam();
}
function voidHoleCast() {
  if (!shadowSwordOwned() || state.paused || state.gameOver || shadow.active) return;
  if (!voidHoldingSword()) { showToast('Impugna ??? per usare il buco nero'); return; }
  if (voidHole.a) return;
  if (aqua.active) { aquaBallCast(); return; }      // sott'acqua il buco nero diventa una palla nera in 3D
  if (voidHole.cd > 0) { showToast('Buco nero: ancora ' + Math.ceil(voidHole.cd) + 's'); return; }
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const t = dir.y < -0.05 ? Math.min(16, 1.75 / -dir.y) : 11;
  let cx = state.pos.x + dir.x * t, cz = state.pos.z + dir.z * t;
  const hd = Math.hypot(cx - state.pos.x, cz - state.pos.z); if (hd > 15) { cx = state.pos.x + (cx - state.pos.x) / hd * 15; cz = state.pos.z + (cz - state.pos.z) / hd * 15; }
  const hy = state.mine ? mineFloorAt(cx, cz) : 0, targets = voidTargets(cx, cz);
  if (!targets.length) { showToast('Nessun bersaglio vicino al punto: il buco nero non si apre'); return; }
  voidHole.cd = VOID_CD;
  const g = new THREE.Group(); g.position.set(cx, hy + 0.05, cz);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), vBlk); disc.rotation.x = -Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.85, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); ring.rotation.x = -Math.PI / 2; ring.position.y = -0.004;
  g.add(disc, ring); g.scale.setScalar(0.05); scene.add(g);
  const n = targets.length;
  voidHole.a = { t: 0, cx, cz, hy, g, n, dmg: voidDmgFor(n), released: false, T: targets.map((tg, i) => Object.assign(tg, { ang: i / n * Math.PI * 2, tend: voidTendril(), start: null, struck: false })) };
  sfx.playTone(70, 30, 0.9, 'sawtooth', 0.12); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.2);
}
function voidHoleTick(dt) {
  const a = voidHole.a; if (!a) return; a.t += dt; const t = a.t;
  a.g.scale.setScalar(Math.max(0.05, t < 0.35 ? t / 0.35 : (t > 2.1 ? 1 - (t - 2.1) / 0.35 : 1)));
  _va.set(a.cx, a.hy + 0.6, a.cz);
  a.T.forEach((T, i) => {
    if (T.k === 'sk' && skeletons.indexOf(T.sk) < 0) { T.tend.g.visible = false; return; }    // gia' morto
    if (T.k === 'sk' && t >= 0.2 && t < 2.0) {        // trascinato verso il centro e tenuto fermo
      const p = T.sk.group.position; if (!T.start) T.start = p.clone();
      const e = Math.min(1, (t - 0.2) / 0.9), ee = e * e * (3 - 2 * e), tx = a.cx + Math.cos(T.ang) * 1.5, tz = a.cz + Math.sin(T.ang) * 1.5;
      p.x = T.start.x + (tx - T.start.x) * ee; p.z = T.start.z + (tz - T.start.z) * ee; T.sk.frozenT = 0.5;
    }
    if (t >= 0.2 && t < 2.1) { voidTargetPos(T, _vb); T.tend.g.visible = true; voidTendrilSet(T.tend, _va, _vb, t >= 1.2 && t < 1.6 ? 0.2 : 0.11); } else T.tend.g.visible = false;
    if (!T.struck && t >= 1.2 + i * 0.05) { T.struck = true; voidStrike(T, a.dmg); }
  });
  if (!a.released && t >= 2.0) {                      // chi sopravvive viene rilasciato con uno scoppio
    a.released = true;
    a.T.forEach(T => { if (T.k !== 'sk' || skeletons.indexOf(T.sk) < 0) return; const p = T.sk.group.position, dx = p.x - a.cx, dz = p.z - a.cz, d = Math.hypot(dx, dz) || 1; p.x += dx / d * 3.2; p.z += dz / d * 3.2; resolveCircleWorldCollisions(p, 0.52); T.sk.frozenT = 0.4; });
    ringFx(a.cx, a.hy + 0.1, a.cz, 0x000000, 5); sfx.slam();
  }
  if (t >= 2.45) voidHoleClear();
}
function voidHoleClear() {
  const a = voidHole.a; if (!a) return;
  scene.remove(a.g); a.T.forEach(T => scene.remove(T.tend.g)); voidHole.a = null;
}
(function buildVoidHud() {
  const c = document.getElementById('dash-pips'); if (!c) return;
  for (let i = 0; i < 2; i++) { const p = document.createElement('div'); p.className = 'dash-pip'; p.id = 'vdash-pip-' + i; p.style.cssText = 'display:none;border-color:#ffffff;background:#4a4a58;'; p.innerHTML = '<div class="dash-pip-fill" id="vdash-fill-' + i + '" style="background:#000;width:0%;"></div>'; c.appendChild(p); }
  const cd = document.createElement('div'); cd.id = 'void-cd'; cd.style.cssText = 'display:none;margin-top:6px;font-size:12px;color:#fff;';
  cd.innerHTML = '<div style="margin-bottom:2px;">BUCO NERO [<span data-k="blackhole">B</span>]</div><div style="height:8px;border:2px solid #fff;background:#000;"><div id="void-cd-fill" style="height:100%;width:0%;background:#fff;"></div></div>';
  c.parentNode.appendChild(cd); if (typeof applyKeyLabels === 'function') applyKeyLabels();
})();
function shadowSwordTick(dt) {         // ogni frame: buco nero, ricarica (35 s esatti), scatti neri e relativo HUD
  voidHoleTick(dt);
  if (voidHole.cd > 0) voidHole.cd = Math.max(0, voidHole.cd - dt);
  const owned = shadowSwordOwned(), holding = owned && voidHoldingSword();
  if (owned) state.voidDash = Math.min(2, (state.voidDash || 0) + dt * 0.5);     // ricarica 0,5/s: piu' lenta dei tuoi scatti blu (0,72/s)
  for (let i = 0; i < 2; i++) {
    const p = document.getElementById('vdash-pip-' + i), f = document.getElementById('vdash-fill-' + i); if (!p) continue;
    const v = state.voidDash || 0; p.style.display = owned ? '' : 'none'; p.style.opacity = holding ? '1' : '0.4'; f.style.width = (v >= i + 1 ? 100 : v > i ? (v - i) * 100 : 0) + '%';
  }
  const c = document.getElementById('void-cd'); if (c) { c.style.display = owned ? 'block' : 'none'; document.getElementById('void-cd-fill').style.width = (100 - voidHole.cd / VOID_CD * 100) + '%'; }
}

/* ------------------------------------------------------------------ nuova partita e godmenu */
function shadowReset() {
  if (shadow.void) { shadowRestoreEnv(); if (shadow.floor) shadow.floor.visible = false; }
  shadowClearModel(); closeRitualPaper();
  document.getElementById('shadow-bar').style.display = 'none'; document.getElementById('shadow-fade').style.opacity = 0;
  Object.assign(shadow, { active: false, void: false, mode: null, ret: null, saved: null });
  ritualReset(true); ritual.done = false; ritualShuffle(); daveSwordsGone = false; voidHoleClear(); voidHole.cd = 0; state.voidDash = 0;
}
function shadowGodGo() {
  if (state.mine) exitMine(); if (shadow.active) return;
  state.pos.set(30, 1.75, 32); state.vel.set(0, 0, 0); state.yaw = 0; state.pitch = 0;
  if (state.godMenuOpen) toggleGodmodePanel();
}
function shadowGodSpawn() {
  if (shadow.active) { showToast("L'Ombra e' gia in corso"); return; }
  if (state.mine) exitMine();
  shadow.ret = { x: state.pos.x, y: state.pos.y, z: state.pos.z, yaw: state.yaw, pitch: state.pitch };
  ritualReset(true); ritual.done = false; startShadowFight(); if (state.godMenuOpen) toggleGodmodePanel();
}
function shadowGodKill() { if (shadow.mode !== 'fight' && shadow.mode !== 'reform') { showToast('Nessuna Ombra da eliminare'); return; } shadow.mode = 'fight'; shadow.inv = 0; shadow.dashT = 0; shadow.hp = 1; shadow.phase = 3; shadowApplyDamage(5); }
document.getElementById('god-shadow-go').addEventListener('click', shadowGodGo);
document.getElementById('god-shadow-spawn').addEventListener('click', shadowGodSpawn);
document.getElementById('god-shadow-sword').addEventListener('click', () => { grantShadowSword(); showToast('Hai ??? (godmode): le altre spade sono sparite'); });
