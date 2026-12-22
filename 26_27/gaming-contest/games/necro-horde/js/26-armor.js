'use strict';
/* === 26-armor.js - Armatura di titanio O.R.: braccio sinistro e stivali (ricompensa del Sovradosato) === */
/* ==========================================================================
   BRACCIO (sinistro, cambia anche il braccio che vedi)
   - Il tasto F diventa il PUGNO, in stile Feedbacker di Ultrakill: fa sempre danno e, se colpisci
     un attacco nei primi istanti, lo PARRI (nemici, frecce, sfere di spore, viticci, fendenti del boss).
     Il parry da' un attimo di invulnerabilita', ricarica uno scatto e fa danno a chi attacca.
   - Il fungo O.R. nel braccio fa da lanterna (la lanterna normale non serve piu e si vende a Dave).
   STIVALI
   - Salto un po' piu alto. CTRL (o C) in aria = ground pound veloce; se CTRL resta premuto all'atterraggio
     parte anche una shockwave (raggio max 4 m) che danneggia e fa saltare i nemici attorno.
   ========================================================================== */
const armor = { arm: false, boots: false, built: false, punch: null, punchCd: 0, parryWin: 0, invuln: 0, parried: false, pounding: false, poundT: 0, poundCd: 0 };
const matTi = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xa6b0bb })), matTiD = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x59626c }));
let armorArm = null, armorCoreMat = null;

// modello del braccio (lungo -z). display = true per la teca nella stanza della ricompensa
function armorMakeArm(display) {
  const g = new THREE.Group(), bx = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  bx(0.2, 0.2, 0.56, 0, 0, -0.15, matTi); bx(0.24, 0.06, 0.3, 0, 0.12, -0.1, matTiD); bx(0.24, 0.06, 0.2, 0, -0.12, -0.12, matTiD);
  bx(0.23, 0.23, 0.07, 0, 0, -0.43, matTiD); bx(0.22, 0.22, 0.2, 0, 0, 0.18, matTiD);
  bx(0.18, 0.15, 0.2, 0, 0, -0.56, matTi); [-0.06, 0, 0.06].forEach(x => bx(0.045, 0.05, 0.06, x, 0, -0.68, matTiD));
  const core = new THREE.MeshBasicMaterial({ color: 0x6bff9a }); const c = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), core); c.position.set(0, 0.14, -0.22); g.add(c);
  const veinM = new THREE.MeshBasicMaterial({ color: 0x39ff6e }); bx(0.02, 0.02, 0.42, -0.107, 0.03, -0.17, veinM); bx(0.02, 0.02, 0.42, 0.107, 0.03, -0.17, veinM); bx(0.4 * 0.5, 0.02, 0.02, 0, 0.105, -0.3, veinM);
  for (let i = 0; i < 4; i++) { const td = makeTendril(g, (i - 1.5) * 0.06, 0.12, -0.05 - i * 0.07, (i - 1.5) * 0.4, 1, 0.5, 0.2 + Math.random() * 0.12, 0.02, 'always'); td.owner = display ? 'display' : 'arm'; }
  const bb = makeSlimeBulb(g, 0.04, 0.12, 0.02, 0.05); bb.userData.owner = display ? 'display' : 'arm';
  g.userData.core = core; return g;
}
function armorBuildView() {
  armorArm = armorMakeArm(false); armorArm.position.set(0, 0, 0.02); leftArmPivot.add(armorArm);
  armorCoreMat = armorArm.userData.core; armor.built = true;
  armorArm.add(playerLanternLight); playerLanternLight.position.set(0, 0.22, -0.25);   // la luce passa dalla lanterna al braccio
}

function armorReset() {
  armor.arm = armor.boots = false; armor.punch = null; armor.punchCd = armor.parryWin = armor.invuln = armor.poundCd = 0; armor.pounding = false;
  if (armor.built) { armorArm.visible = false; handLanternGroup.add(playerLanternLight); playerLanternLight.position.set(0, 0.1, 0); }
  leftGauntlet.visible = true; lanternHook.visible = true; handLanternGroup.visible = true;
}

/* ---------------------------------------------------------------- aggiornamento per frame */
function updateArmor(dt) {
  updateFungus(dt);
  armor.punchCd = Math.max(0, armor.punchCd - dt); armor.invuln = Math.max(0, armor.invuln - dt); armor.parryWin = Math.max(0, armor.parryWin - dt); armor.poundCd = Math.max(0, armor.poundCd - dt);
  if (armor.arm && !armor.built) armorBuildView();
  if (armor.arm) lanternLit = true;           // il fungo del braccio non si spegne mai: immune a qualunque acqua
  const on = armor.arm && armor.built;
  leftGauntlet.visible = !on; lanternHook.visible = !on; handLanternGroup.visible = !on; if (armor.built) armorArm.visible = on;
  if (on) {
    // la luce segue la variante di lanterna scelta (verde O.R. di base)
    const lv = lanternSlot().variants[lanternSlot().variantIndex] || LANTERN_STUB.variants[0], col = (lv.id === 'normal_lantern' || lv.id === 'arm_light') ? 0x9dffbf : lv.lightColor;
    playerLanternLight.color.setHex(col);
    const lit = leftArmRaiseProgress > 0.05; armorCoreMat.color.setHex(lit ? col : 0x1f5a35);
    armorArm.userData.core.color; const pulse = 1 + Math.sin(performance.now() * 0.006) * 0.12; armorArm.children.forEach(c => { if (c.geometry && c.geometry.type === 'SphereGeometry') c.scale.setScalar(pulse); });
  }
  // animazione del pugno (sulla posa gia calcolata dal ciclo principale)
  if (armor.punch) {
    const p = armor.punch; p.t += dt; const k = Math.min(1, p.t / p.dur), ph = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
    leftArmPivot.position.x += 0.3 * ph; leftArmPivot.position.y += 0.34 * ph; leftArmPivot.position.z -= 0.6 * ph; leftArmPivot.rotation.x += -0.95 * ph; leftArmPivot.rotation.y -= 0.3 * ph;
    if (!p.hit && p.t >= 0.06) { p.hit = true; armorPunchHit(); }
    if (p.t >= p.dur) armor.punch = null;
  }
  // parry preventivo: frecce nemiche e sfere di spore vicine, davanti a te, durante la finestra
  if (armor.parryWin > 0 && armor.arm) armorScanProjectiles();
  // demolitori "lanciati": volano via e scoppiano lontano da te
  for (let i = skeletons.length - 1; i >= 0; i--) {
    const sk = skeletons[i]; if (!sk.punt || sk.punt <= 0) continue;
    sk.punt -= dt; sk.frozenT = 0.4; sk.group.position.addScaledVector(sk.puntDir, 26 * dt * Math.max(0.2, sk.punt / 0.55)); resolveCircleWorldCollisions(sk.group.position, 0.52);
    if (sk.punt <= 0) { sk.punt = 0; damageSkeleton(i, 99999, ZERO, 0); }
  }
  // ground pound
  if (armor.pounding) {
    armor.poundT += dt;
    if (!state.onGround) { if (state.vel.y > -44) state.vel.y = -44; }
    else if (armor.poundT > 0.05) armorPoundLand();
    if (armor.poundT > 3) armor.pounding = false;
  }
}

/* ---------------------------------------------------------------- pugno e parry */
function armorPunch() {
  if (!armor.arm || !state.started || state.paused || state.gameOver || EPI.active || labNoteOpen) return;
  if (armor.punchCd > 0) return;
  armor.punchCd = 0.5; armor.punch = { t: 0, dur: 0.32, hit: false }; armor.parryWin = 0.22; armor.parried = false;
  sfx.playNoise(0.08, 1300, 0.14); sfx.playTone(240, 110, 0.1, 'triangle', 0.08);
}
function armorFwd() { return camera.getWorldDirection(new THREE.Vector3()); }
function armorPunchHit() {
  const f = armorFwd(), fh = new THREE.Vector3(f.x, 0, f.z).normalize(), REACH = 2.9, P = state.pos, heavy = armor.parried, dmg = heavy ? 100 : 32;
  let bi = -1, bd = 1e9;
  for (let i = 0; i < skeletons.length; i++) {
    const sk = skeletons[i]; if (!sk.group.visible) continue;
    const dx = sk.group.position.x - P.x, dz = sk.group.position.z - P.z, d = Math.hypot(dx, dz);
    if (d > REACH + 0.5 || d > bd || (dx * fh.x + dz * fh.z) / (d || 1) < 0.45 || Math.abs(sk.group.position.y - (P.y - 1.75)) > 2.4) continue;
    bd = d; bi = i;
  }
  let hit = false;
  if (bi >= 0) {
    const sk = skeletons[bi]; hit = true;
    if (sk.kind === 'demolisher') { sk.punt = 0.55; sk.puntDir = fh.clone(); sk.frozenT = 0.6; sfx.slam(); }
    else { meleeLight = !heavy; damageSkeleton(bi, dmg, fh, 2.6); meleeLight = false; }
  }
  for (const tb of tombs) { const d = Math.hypot(tb.x - P.x, tb.z - P.z); if (d < REACH + 1.0 && ((tb.x - P.x) * fh.x + (tb.z - P.z) * fh.z) / (d || 1) > 0.4) { damageTomb(tb, heavy ? 80 : 45); hit = true; break; } }
  if (bossOnMelee(dmg, REACH, f)) hit = true;
  if (labOnMelee(dmg, REACH, f, 'punch', null, heavy)) hit = true;
  if (shadowOnMelee(dmg, REACH, f, 'punch', null, heavy)) hit = true;
  if (aquaOnMelee(dmg, REACH, f, 'punch', null, heavy)) hit = true;
  if (hit) { sfx.playNoise(0.1, 600, 0.2); sfx.playTone(130, 60, 0.12, 'square', 0.14); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.15); triggerHitmarker(); }
}
function armorReflectArrow(arr) {
  scene.add(arr.mesh); const vel = arr.vel.clone().multiplyScalar(-1.25); arr.mesh.lookAt(arr.mesh.position.clone().add(vel));
  playerArrows.push({ mesh: arr.mesh, vel, dmg: 70, life: 3 });
}
function armorScanProjectiles() {
  const f = armorFwd(), P = state.pos;
  for (const sk of skeletons) {       // demolitori in corsa verso di te: il pugno li lancia via prima che scoppino
    if (sk.kind !== 'demolisher' || (sk.punt && sk.punt > 0)) continue;
    const dx = sk.group.position.x - P.x, dz = sk.group.position.z - P.z, d = Math.hypot(dx, dz);
    if (d > 5.0 || (dx * f.x + dz * f.z) / (d * Math.hypot(f.x, f.z) || 1) < 0.35) continue;
    sk.punt = 0.55; sk.puntDir = new THREE.Vector3(dx, 0, dz).normalize(); sk.frozenT = 0.6; sfx.slam(); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.2); triggerHitmarker(); showToast('Lanciato!');
  }
  for (let i = enemyArrows.length - 1; i >= 0; i--) {
    const a = enemyArrows[i], d = a.mesh.position.distanceTo(P); if (d > 3.4) continue;
    _av.copy(a.mesh.position).sub(P).normalize(); if (_av.dot(f) < 0.2) continue;
    enemyArrows.splice(i, 1); armorReflectArrow(a); armorParryFx(); return;
  }
  for (let i = lab.proj.length - 1; i >= 0; i--) {
    const pr = lab.proj[i], d = pr.m.position.distanceTo(P); if (d > 3.4) continue;
    _av.copy(pr.m.position).sub(P).normalize(); if (_av.dot(f) < 0.2) continue;
    scene.remove(pr.m); lab.proj.splice(i, 1); armorParryFx(); if (lab.mode === 'fight') labApplyDamage(60, true); return;
  }
}
const _av = new THREE.Vector3();
function armorParryFx() {
  armor.parryWin = 0; armor.parried = true; armor.invuln = 0.6; state.dashCharges = Math.min(3, state.dashCharges + 1);
  sfx.playTone(880, 1320, 0.2, 'square', 0.12); sfx.playNoise(0.12, 3200, 0.15); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.25); triggerHitmarker(); showToast('PARRY!');
}
// chiamata da tutti i punti in cui il giocatore subirebbe un colpo; true = colpo parato/annullato
function armorParryHit(kind, obj) {
  if (!armor.arm) return false;
  if (armor.invuln > 0) return true;
  if (armor.parryWin <= 0) return false;
  armorParryFx();
  if (kind === 'skeleton' && obj) { const i = skeletons.indexOf(obj); if (i >= 0) { const d = new THREE.Vector3(obj.group.position.x - state.pos.x, 0, obj.group.position.z - state.pos.z).normalize(); meleeLight = false; damageSkeleton(i, 110, d, 3.4); obj.attackCooldown = 1.3; } }
  else if (kind === 'arrow' && obj) armorReflectArrow(obj);
  else if (kind === 'boss') damageBoss(70);
  else if (kind === 'shadow') shadowParried();
  else if (kind === 'aqua') aquaParried();
  else if (kind === 'lab' && lab.mode === 'fight') { if (lab.atk === 'charge') { lab.atk = null; lab.stun = 2.5; labChargeMarkerOff(); } else { lab.atk = 'stagger'; lab.at = 0; } labApplyDamage(160, true); }
  return true;
}

/* ---------------------------------------------------------------- stivali: ground pound */
function isPoundKey(code) { return code === KB.pound || (KB.pound === 'ControlLeft' && (code === 'ControlRight' || code === 'KeyC')); }
function armorPoundHeld() { return !!(keys[KB.pound] || (KB.pound === 'ControlLeft' && (keys.ControlRight || keys.KeyC))); }
function armorPoundKey() {
  if (!armor.boots || !state.started || state.paused || state.gameOver || EPI.active || armor.pounding || armor.poundCd > 0 || state.onGround) return;
  armor.pounding = true; armor.poundT = 0; state.vel.y = -46; state.vel.x *= 0.3; state.vel.z *= 0.3; sfx.playTone(320, 90, 0.25, 'sawtooth', 0.1);
}
function armorPoundLand() {
  armor.pounding = false; armor.poundCd = 2.4;
  const P = state.pos, held = armorPoundHeld(), done = new Set();
  for (let i = skeletons.length - 1; i >= 0; i--) {     // colpo diretto sotto i piedi (rompe anche le corazze)
    const sk = skeletons[i]; if (Math.hypot(sk.group.position.x - P.x, sk.group.position.z - P.z) < 1.8 && Math.abs(sk.group.position.y - (P.y - 1.75)) < 2.2) { done.add(sk); meleeLight = false; damageSkeleton(i, 110, ZERO, 0); }
  }
  for (const tb of tombs) if (Math.hypot(tb.x - P.x, tb.z - P.z) < 2.6) damageTomb(tb, 60);
  labOnExplosion(P, 1.8, 60); shadowOnExplosion(P, 1.8, 60);
  if (held) {                                            // shockwave: danneggia e fa saltare i nemici attorno (max 4 m)
    for (let i = skeletons.length - 1; i >= 0; i--) {
      const sk = skeletons[i]; if (done.has(sk)) continue;
      const dx = sk.group.position.x - P.x, dz = sk.group.position.z - P.z, d = Math.hypot(dx, dz); if (d > 4.0) continue;
      const dir = new THREE.Vector3(dx, 0, dz).normalize(); meleeLight = true; damageSkeleton(i, 25, dir, 2.2); meleeLight = false;
      if (skeletons[i] === sk) { sk.velY = 8.5; sk.attackCooldown = Math.max(sk.attackCooldown, 1.3); sk.group.position.y = Math.max(sk.group.position.y, 0.2); }
    }
    for (const tb of tombs) { const d = Math.hypot(tb.x - P.x, tb.z - P.z); if (d >= 2.6 && d < 4.4) damageTomb(tb, 25); }
    labOnExplosion(P, 4.0, 25); shadowOnExplosion(P, 4.0, 25);
    ringFx(P.x, 0.1, P.z, 0x9dffb4, 4.0); setTimeout(() => ringFx(P.x, 0.1, P.z, 0xffffff, 2.6), 60);
  } else ringFx(P.x, 0.1, P.z, 0x9dffb4, 2.0);
  spawnChips(new THREE.Vector3(P.x, 0.3, P.z), chipRock, held ? 18 : 10, 8); sfx.slam(); state.shakeTimer = held ? 0.55 : 0.35;
}

/* ---------------------------------------------------------------- Dave: vendere la lanterna */
function armorSellLanternRow(el) {
  if (!armor.arm) return;
  const ls = inventory.find(x => x.id === 'lantern_slot'); if (!ls) return;
  const b = document.createElement('button'); b.className = 'retro-btn small';
  if (ls.variants.some(v => v.id !== 'normal_lantern')) { b.textContent = 'LANTERNA: le tue lanterne colorate cambiano il bagliore del braccio'; b.disabled = true; el.appendChild(b); return; }
  b.textContent = 'VENDI LA LANTERNA (+10 OSSA): il fungo del braccio fa luce';
  b.addEventListener('click', () => {
    const i = inventory.findIndex(x => x.id === 'lantern_slot'); if (i < 0) return;
    const wasCur = currentSlotIndex === i; inventory.splice(i, 1); if (wasCur) equipSlot(0, false); else if (currentSlotIndex > i) currentSlotIndex--;
    state.bones += 10; sfx.buy(); renderInventorySlotsHUD(); daveDialogueEl.textContent = '"Quel braccio vale piu di cento lanterne. Eccoti 10 ossa."'; renderDaveShopButtons(); updateHUD();
  });
  el.appendChild(b);
}
/* ---------------------------------------------------------------- godmenu e tasti */
window.addEventListener('keydown', e => {   // niente scorciatoie del browser con Ctrl durante la partita (Ctrl+W/T/N non si possono bloccare)
  if (state.started && e.ctrlKey && !['KeyW', 'KeyT', 'KeyN', 'KeyQ'].includes(e.code)) e.preventDefault();
}, true);
document.getElementById('god-armor').addEventListener('click', () => {
  const on = !armor.arm; armor.arm = armor.boots = on; showToast(on ? 'Armatura O.R. attivata' : 'Armatura O.R. rimossa');
  if (!on) { armorReset(); }
});
