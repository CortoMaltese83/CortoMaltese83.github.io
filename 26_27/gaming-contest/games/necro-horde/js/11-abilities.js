'use strict';
/* === 11-abilities.js - Trappola, bomba, torretta, drone, doppio salto === */
/* ===== ABILITA: trappola [Q], bomba a fiamme [G], torretta [X], drone [V], doppio salto ===== */
const traps = [], bombs = [], turrets = [], fxList = [], droneBombs = [], ZERO = new THREE.Vector3();
let droneMode = 0, droneT = 0, droneObj = null, abilityHudText = '';
const matFlame = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85 });
const abilityHud = document.createElement('div');
abilityHud.style.cssText = 'position:fixed;left:50%;bottom:112px;transform:translateX(-50%);color:#ffd15c;font:bold 13px monospace;text-shadow:1px 1px 0 #000;pointer-events:none;z-index:5;white-space:nowrap;';
document.body.appendChild(abilityHud);

function addFx(mesh, dur, grow) { scene.add(mesh); fxList.push({ mesh, t: 0, dur, grow }); }
function updateFx(dt) {
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i]; f.t += dt; const k = f.t / f.dur;
    if (f.grow) f.mesh.scale.setScalar(Math.max(0.01, f.grow * Math.min(1, k * 2.2)));
    if (f.mesh.material && f.mesh.material.transparent) f.mesh.material.opacity = Math.max(0, 0.8 * (1 - k));
    if (k >= 1) { scene.remove(f.mesh); fxList.splice(i, 1); }
  }
}
function ringFx(x, y, z, color, radius) {
  const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 4, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 }));
  r.rotation.x = Math.PI / 2; r.position.set(x, y, z); addFx(r, 0.5, radius);
}
function igniteSk(sk, dps, t) {
  sk.burnT = Math.max(sk.burnT || 0, t); sk.burnDps = dps; sk.burnAcc = sk.burnAcc || 0;
  if (!sk.fireMesh) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.0, 5), matFlame); f.position.y = 1.3; sk.group.add(f); sk.fireMesh = f; }
}
function explodeAt(p, radius, dmg, burnDps, burnT) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.8 }));
  ball.position.copy(p); addFx(ball, 0.35, radius); spawnChips(p, chipRock, 8, 8); sfx.slam();
  for (let i = skeletons.length - 1; i >= 0; i--) {
    const sk = skeletons[i], dx = sk.group.position.x - p.x, dz = sk.group.position.z - p.z;
    if (Math.hypot(dx, dz) > radius || Math.abs(sk.group.position.y - p.y) > 3.5) continue;
    damageSkeleton(i, dmg, new THREE.Vector3(dx, 0, dz).normalize(), 0.8);
    if (burnDps && sk.hp > 0) igniteSk(sk, burnDps, burnT);
  }
  for (const tb of [...tombs]) if (Math.hypot(tb.x - p.x, tb.z - p.z) <= radius + 0.8) damageTomb(tb, dmg);
  if (boss.active && boss.casters.length) bossHitCasters(p.x, p.z, 1, radius + 1.4, dmg);
  labOnExplosion(p, radius, dmg);
  shadowOnExplosion(p, radius, dmg); aquaOnExplosion(p, radius);
}
function updateStatus(dt) {
  updateClouds(dt);
  for (let i = skeletons.length - 1; i >= 0; i--) {
    const sk = skeletons[i];
    if (sk.vuln > 0) sk.vuln -= dt;
    if (sk.boostT > 0) { sk.boostT -= dt; if (sk.boostT <= 0) sk.speed = sk.spd0; }
    if (sk.burnT > 0) {
      sk.burnT -= dt; sk.burnAcc += dt;
      if (sk.fireMesh) sk.fireMesh.scale.y = 0.8 + 0.4 * Math.sin(performance.now() * 0.02);
      if (sk.burnAcc >= 0.5) { sk.burnAcc -= 0.5; dotMode = true; damageSkeleton(i, sk.burnDps * 0.5, ZERO, 0); dotMode = false; }
      if (sk.burnT <= 0 && sk.fireMesh && skeletons[i] === sk) { sk.group.remove(sk.fireMesh); sk.fireMesh = null; }
    }
  }
}

// --- Trappola per ossa
function placeTrap() {
  if (trapCount <= 0) { showToast('Non hai trappole (Dave > Upgrade)'); return; }
  trapCount--;
  const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.08, 5, 12), matBoneClean); ring.rotation.x = Math.PI / 2; g.add(ring);
  for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 4), matBoneClean), a = i * 0.785; c.position.set(Math.cos(a) * 0.6, 0.15, Math.sin(a) * 0.6); g.add(c); }
  g.position.set(state.pos.x, state.pos.y - 1.75 + 0.06, state.pos.z); scene.add(g);
  traps.push({ g, armed: true, t: 0 }); sfx.pickup();
}
function updateTraps(dt) {
  for (let i = traps.length - 1; i >= 0; i--) {
    const tr = traps[i], px = tr.g.position.x, pz = tr.g.position.z;
    if (tr.armed) {
      if (!skeletons.some(sk => Math.hypot(sk.group.position.x - px, sk.group.position.z - pz) < 1.1)) continue;
      tr.armed = false; tr.t = 5; tr.g.scale.set(1, 2.2, 1); sfx.slam();
      skeletons.filter(sk => Math.hypot(sk.group.position.x - px, sk.group.position.z - pz) < 2.6)
        .sort((a, b) => Math.hypot(a.group.position.x - px, a.group.position.z - pz) - Math.hypot(b.group.position.x - px, b.group.position.z - pz)).slice(0, 3)
        .forEach(sk => { damageSkeleton(skeletons.indexOf(sk), 35, ZERO, 0); if (sk.hp > 0) { sk.frozenT = 5; sk.vuln = 5; } });
    } else { tr.t -= dt; if (tr.t <= 0) { scene.remove(tr.g); traps.splice(i, 1); } }
  }
}

// --- Bomba a fiamme
function throwBomb() {
  if (bombCount <= 0) { showToast('Non hai bombe a fiamme (Dave > Upgrade)'); return; }
  bombCount--;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a1a })), dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  m.position.copy(camera.getWorldPosition(new THREE.Vector3())).addScaledVector(dir, 0.8); scene.add(m);
  bombs.push({ m, vel: dir.multiplyScalar(24).add(new THREE.Vector3(0, 3, 0)), mine: false, t: 2 }); sfx.swing(false);
}
function updateBombs(dt) {
  const touches = (pos, r) => skeletons.some(sk => Math.hypot(sk.group.position.x - pos.x, sk.group.position.z - pos.z) < r && pos.y > sk.group.position.y - 0.2 && pos.y < sk.group.position.y + 2.4);
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i], pos = b.m.position; let boom = false;
    if (!b.mine) {
      const px = pos.x, pz = pos.z; b.vel.y -= 22 * dt; pos.addScaledVector(b.vel, dt);
      if (touches(pos, 0.9)) boom = true;
      else if (pointHitsWall(pos)) { pos.x = px; pos.z = pz; b.vel.x = b.vel.z = 0; }
      if (!boom && pos.y <= 0.25) { b.mine = true; pos.y = 0.25; b.vel.set(0, 0, 0); }
    } else { b.t -= dt; b.m.scale.setScalar(1 + 0.15 * Math.sin(b.t * 20)); if (b.t <= 0 || touches(pos, 1.2)) boom = true; }
    if (boom) { explodeAt(pos, 4, 30, 10, 5); scene.remove(b.m); bombs.splice(i, 1); }
  }
}

// --- Torretta (30 colpi da 14 in 10,5 s, pausa 3 s, raggio 25 m)
function turretKey() {
  const near = turrets.find(t => Math.hypot(t.x - state.pos.x, t.z - state.pos.z) < 3);
  if (near) { scene.remove(near.g); turrets.splice(turrets.indexOf(near), 1); turretCount++; showToast('Torretta raccolta'); sfx.pickup(); return; }
  if (turretCount <= 0) { showToast('Non hai torrette (Dave > Upgrade)'); return; }
  turretCount--;
  const g = new THREE.Group(), hg = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 6), matArmor); base.position.y = 0.25;
  hg.position.y = 0.65; hg.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.5), matArmor));
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.6), matBoneDark); br.position.z = 0.45; hg.add(br);
  const heat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0x35ff6b })); heat.position.y = 1.15;
  g.add(base, hg, heat); g.position.set(state.pos.x, state.pos.y - 1.75, state.pos.z); scene.add(g);
  turrets.push({ g, hg, heat, x: state.pos.x, z: state.pos.z, shots: 30, cool: 0, cd: 0, idle: 0 });
}
function updateTurrets(dt) {
  const few = turrets.length <= 30;
  for (const t of turrets) {
    if (t.cool > 0) { t.cool -= dt; t.heat.material.color.setHex(0xff3030); t.heat.scale.x = 1; if (t.cool <= 0) { t.shots = 30; t.heat.material.color.setHex(0x35ff6b); } continue; }
    t.cd -= dt; let best = null, bd = 25;
    for (const sk of skeletons) { const d = Math.hypot(sk.group.position.x - t.x, sk.group.position.z - t.z); if (d < bd) { bd = d; best = sk; } }
    if (!best) { const tbt = tombNear(t.x, t.z, 25) || bossTargetNear(t.x, t.z, 25); if (tbt) { t.idle = 0; t.hg.rotation.y = Math.atan2(tbt.x - t.x, tbt.z - t.z); if (t.cd <= 0) { t.cd = 0.35; t.shots--; t.heat.scale.x = Math.max(0.02, t.shots / 30); damageTomb(tbt, 14); if (t.shots <= 0) t.cool = 3; } continue; } t.idle += dt; if (t.idle >= 5) t.shots = 30; t.heat.scale.x = Math.max(0.02, t.shots / 30); continue; }
    t.idle = 0; const bx = best.group.position.x - t.x, bz = best.group.position.z - t.z;
    t.hg.rotation.y = Math.atan2(bx, bz);
    if (t.cd > 0) continue;
    t.cd = 0.35; t.shots--; t.heat.scale.x = Math.max(0.02, t.shots / 30);
    if (few) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8 })), to = best.group.position.clone(); to.y = 1.2;
      m.position.set(t.x + bx / 2, 0.75 + (to.y - 0.75) / 2, t.z + bz / 2); m.scale.z = Math.hypot(bx, bz); m.lookAt(to); addFx(m, 0.1, 0);
    }
    damageSkeleton(skeletons.indexOf(best), 14, new THREE.Vector3(bx, 0, bz).normalize(), 0.3);
    if (t.shots <= 0) t.cool = 3;
  }
}

// --- Drone: rosso bombarda, blu respinge, verde cura
function cycleDrone() {
  if (!droneOwned) { showToast('Non hai il drone (Dave > Upgrade)'); return; }
  droneMode = (droneMode + 1) % 3; droneT = 0; sfx.switchWeapon();
  showToast(['Drone: ROSSO (bombarda)', 'Drone: BLU (respinge)', 'Drone: VERDE (cura)'][droneMode]);
}
function updateDrone(dt) {
  if (!droneOwned) { if (droneObj) { scene.remove(droneObj); droneObj = null; } return; }
  if (!droneObj) {
    droneObj = new THREE.Group(); droneObj.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), matArmor));
    droneObj.userData.core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3030 })); droneObj.add(droneObj.userData.core);
    droneObj.position.set(state.pos.x, state.pos.y, state.pos.z); scene.add(droneObj);
  }
  droneObj.userData.core.material.color.setHex([0xff3030, 0x3a7bff, 0x35ff6b][droneMode]);
  const k = Math.min(1, dt * 6), tx = state.pos.x + Math.cos(state.yaw), tz = state.pos.z - Math.sin(state.yaw), ty = state.pos.y - 1.75 + 2.3 + Math.sin(performance.now() * 0.004) * 0.12;
  droneObj.position.x += (tx - droneObj.position.x) * k; droneObj.position.y += (ty - droneObj.position.y) * k; droneObj.position.z += (tz - droneObj.position.z) * k; droneObj.rotation.y += dt * 2;
  droneT += dt;
  const dp = droneObj.position, byDist = (x, z) => Math.hypot(x - state.pos.x, z - state.pos.z);
  if (droneMode === 0 && droneT >= 3) {
    droneT = 0;
    skeletons.filter(sk => Math.hypot(sk.group.position.x - dp.x, sk.group.position.z - dp.z) < 30).sort((a, b) => byDist(a.group.position.x, a.group.position.z) - byDist(b.group.position.x, b.group.position.z)).slice(0, 3)
      .forEach(sk => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3030 })); m.position.copy(dp); scene.add(m); droneBombs.push({ m, from: dp.clone(), to: sk.group.position.clone(), t: 0 }); });
  } else if (droneMode === 1 && droneT >= 3) {
    droneT = 0; ringFx(state.pos.x, state.pos.y - 1.7, state.pos.z, 0x3a7bff, 6);
    skeletons.filter(sk => !sk.armored && byDist(sk.group.position.x, sk.group.position.z) < 6).sort((a, b) => byDist(a.group.position.x, a.group.position.z) - byDist(b.group.position.x, b.group.position.z)).slice(0, 8)
      .forEach(sk => damageSkeleton(skeletons.indexOf(sk), 15, new THREE.Vector3(sk.group.position.x - state.pos.x, 0, sk.group.position.z - state.pos.z).normalize(), 4));
  } else if (droneMode === 2 && droneT >= 2) {
    droneT = 0; if (state.hp < state.maxHp) { state.hp = Math.min(state.maxHp, state.hp + 10); ringFx(state.pos.x, state.pos.y - 1.7, state.pos.z, 0x35ff6b, 2); updateHUD(); }
  }
  for (let i = droneBombs.length - 1; i >= 0; i--) {
    const b = droneBombs[i]; b.t += dt / 0.35; b.m.position.lerpVectors(b.from, b.to, Math.min(1, b.t));
    if (b.t >= 1) { explodeAt(b.to, 2.5, 30, 10, 2); scene.remove(b.m); droneBombs.splice(i, 1); }
  }
}

function updateAbilities(dt) {
  if (state.onGround) state.djUsed = false;
  updateTraps(dt); updateBombs(dt); updateTurrets(dt); updateDrone(dt); updateStatus(dt); updateFx(dt); updateTombs(dt); updateBlasts(dt); updateBoss(dt); updateCamKeys(dt);
  const parts = [];
  if (trapCount) parts.push(`[${kn('trap')}] TRAPPOLE ${trapCount}`);
  if (bombCount) parts.push(`[${kn('bomb')}] BOMBE ${bombCount}`);
  if (turretCount || turrets.length) parts.push(`[${kn('turret')}] TORRETTE ${turretCount}`);
  if (droneOwned) parts.push(`[${kn('drone')}] DRONE ${['ROSSO', 'BLU', 'VERDE'][droneMode]}`);
  if (doubleJumpOwned) parts.push('DOPPIO SALTO');
  const txt = parts.join('    '); if (txt !== abilityHudText) { abilityHudText = txt; abilityHud.textContent = txt; }
}
function clearAbilities() {
  [...traps, ...turrets].forEach(o => scene.remove(o.g)); traps.length = 0; turrets.length = 0;
  bombs.splice(0).forEach(b => scene.remove(b.m)); droneBombs.splice(0).forEach(b => scene.remove(b.m)); fxList.splice(0).forEach(f => scene.remove(f.mesh)); clouds.splice(0).forEach(c => scene.remove(c.m)); state.slowT = 0;
  if (droneObj) { scene.remove(droneObj); droneObj = null; } droneMode = 0;
}

// --- Godmode: dai qualsiasi cosa (nessun limite di quantita')
const SWORD_NAMES = { normal_sword: 'Spada normale', heavy_sword: 'Spada pesante', bone_sword: 'Spada in ossa', reinforced_sword: 'Spada in ossa rinforzata', fire_sword: 'Spada di fuoco', shadow_sword: '???' };
const BAG_NAMES = { normal_sword: 'Baguette', heavy_sword: 'Baguette gigante', bone_sword: 'Baguette ammuffita', reinforced_sword: 'Baguette di ferro', fire_sword: 'Baguette a fuoco', shadow_sword: '???' };
const SWORD_DEFS = {
  bone_sword: { id: 'bone_sword', name: 'Spada in ossa', dmgMult: 25 / 35, reachBonus: 0, speedMult: 1.3, color: 0xe9e2cc },
  reinforced_sword: { id: 'reinforced_sword', name: 'Spada in ossa rinforzata', dmgMult: 45 / 35, reachBonus: 0.2, speedMult: 0.9, kb: 1.8, color: 0xb8c4d0 },
  fire_sword: { id: 'fire_sword', name: 'Spada di fuoco', dmgMult: 30 / 35, reachBonus: 0, speedMult: 1.0, fire: true, color: 0xff8a2a },
  shadow_sword: { id: 'shadow_sword', name: '???', dmgMult: 1.9, reachBonus: 0.9, speedMult: 0.8, kb: 2.0, color: 0x23232e }   // ricompensa dell'Ombra: la spada che fa piu' danno
};
// aspetto di ???: tutta nera, solo il contorno ESTERNO bianco (guscio rovesciato dietro la forma)
const matShadowBlack = new THREE.MeshBasicMaterial({ color: 0x000000 }), matShadowRim = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide });
const shBladeOutline = new THREE.Mesh(bladeGeo, matShadowRim); shBladeOutline.scale.set(1.3, 1.04, 2.0); bladeMesh.add(shBladeOutline); shBladeOutline.visible = false;
// impugnatura di ???: nera con contorno bianco, cosi' non si vede piu' il modello della spada normale sotto
const shHilt = [[grip, 1.5, 1.12, 1.5], [guard, 1.25, 1.5, 1.5], [pommel, 1.4, 1.4, 1.4]].map(([src, x, y, z]) => { const m = new THREE.Mesh(src.geometry, matShadowBlack); m.position.copy(src.position); const r = new THREE.Mesh(src.geometry, matShadowRim); r.scale.set(x, y, z); m.add(r); swordVisualGroup.add(m); m.visible = false; return { m, src }; });
const shBagOutline = new THREE.Mesh(fpBagBody.geometry, matShadowRim); shBagOutline.scale.set(1.55, 1.03, 1.55); fpBagBody.add(shBagOutline); shBagOutline.visible = false;
function skinSwordNames() {   // con la baguette raccolta, TUTTE le spade diventano baguette (stesse statistiche)
  inventory[0].variants.forEach(v => { if (!v.baseName) v.baseName = v.name; v.name = baguetteCollected ? (BAG_NAMES[v.id] || v.baseName) : (SWORD_NAMES[v.id] || v.baseName); });
}
function grantSword(id, equip) {
  const sl = inventory[0];
  if (!sl.variants.some(v => v.id === id)) sl.variants.push({ ...SWORD_DEFS[id] });
  skinSwordNames();
  if (equip) { sl.variantIndex = sl.variants.findIndex(v => v.id === id); equipSlot(0, false); }
}
function renderSwordShop() {
  const menu = document.getElementById('dave-buy-menu');
  let el = document.getElementById('dave-sword-shop-list');
  if (!el) { el = document.createElement('div'); el.id = 'dave-sword-shop-list'; menu.insertBefore(el, document.getElementById('btn-dave-back-1')); }
  el.innerHTML = '';
  if (daveSwordsGone) { const n = document.createElement('div'); n.textContent = 'Dave non ha piu spade da venderti.'; n.style.cssText = 'color:#7c7291;font-size:18px;margin:6px 0;'; el.appendChild(n); applyShopCat(); return; }
  [['bone_sword', '25 danno, colpi molto veloci. Si cambia con il tasto 1.', { b: 10 }], ['reinforced_sword', '45 danno, un po piu lenta, spinge indietro i nemici.', { b: 100, p: 10 }], ['fire_sword', '30 danno + fuoco: 5 al secondo per 5 s.', { b: 40, a: 30 }]].forEach(([id, desc, c]) => {
    const own = inventory[0].variants.some(v => v.id === id);
    shopRow(el, { title: (baguetteCollected ? BAG_NAMES : SWORD_NAMES)[id].toUpperCase(), desc, c, off: own, offText: 'ACQUISTATO', buy() { grantSword(id, true); } });
  });
  applyShopCat();
}
function ensureBow() {
  let b = inventory.find(x => x.id === 'bow_slot');
  if (!b) { b = { id: 'bow_slot', variantIndex: 0, variants: [{ id: 'bone_bow', name: 'Arco di ossa', doubleShot: false, tripleShot: false, fastDraw: false }] }; addWeaponSlot(b); }
  return b.variants[0];
}
function godSpawn(kind, n) {
  n = Math.min(200, Math.max(1, n | 0));
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0; dir.normalize();
  const probe = new THREE.Vector3(); let d = 0;
  for (; d < 10; d += 0.5) { probe.set(state.pos.x + dir.x * (d + 0.5), 1, state.pos.z + dir.z * (d + 0.5)); if (pointHitsWall(probe)) break; }
  const dist = Math.max(1.5, Math.min(10, d) - 0.8), cx = state.pos.x + dir.x * dist, cz = state.pos.z + dir.z * dist;
  if (kind === 'reaper') { startBossGod(); return; }
  if (kind.startsWith('tomb_')) {
    const q = Math.min(n, TOMB_MAX - tombs.length);
    for (let i = 0; i < q; i++) makeTomb(cx + (i - (q - 1) / 2) * 3.5, cz, kind.slice(5));
    if (q <= 0) showToast('Limite di ' + TOMB_MAX + ' lapidi raggiunto'); return;
  }
  const wave = Math.max(state.waveNumber, ENEMY_FIRST[kind]), rad = 1 + 0.5 * Math.ceil(Math.sqrt(n));
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * rad; spawnSkeleton(wave, kind, { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r }); }
  showToast(`Spawnati: ${n}`);
}
function godGive(what, q) {
  let msg = `Dato: ${what}`;
  if (what === 'bones') state.bones += q; else if (what === 'plates') plateCount += q; else if (what === 'arrows') arrowCount += q;
  else if (what === 'hp') state.hp = Math.min(state.maxHp, state.hp + q);
  else if (what === 'heavy_sword') { if (!inventory[0].variants.some(v => v.id === 'heavy_sword')) inventory[0].variants.push({ id: 'heavy_sword', name: 'Spada pesante', dmgMult: 1.4, reachBonus: 0.65, speedMult: 0.85, color: 0xff4455 }); }
  else if (what === 'baguette') { baguetteCollected = true; skinSwordNames(); applyWeaponVisuals(); }
  else if (SWORD_DEFS[what]) grantSword(what, false);
  else if (what === 'bow') ensureBow();
  else if (what === 'bow2') ensureBow().doubleShot = true;
  else if (what === 'bow3') { const v = ensureBow(); v.doubleShot = v.tripleShot = true; }
  else if (what === 'bowfast') ensureBow().fastDraw = true;
  else if (what.startsWith('pick_')) {
    const pk = PICKS.find(x => x.id === what);
    let sl = inventory.find(x => x.id === 'pick_slot'); const v = { id: pk.id, name: pk.name, dmgMult: 0.15, reachBonus: 0, speedMult: pk.speed, color: 0xb9c4cc, freeze: pk.freeze || 0 };
    if (!sl) { sl = { id: 'pick_slot', variantIndex: 0, variants: [v] }; addWeaponSlot(sl); } else if (!sl.variants.some(x => x.id === pk.id)) sl.variants.push(v);
  }
  else if (what === 'trap') trapCount += q; else if (what === 'bomb') bombCount += q; else if (what === 'turret') turretCount += q;
  else if (what === 'drone') droneOwned = true; else if (what === 'djump') doubleJumpOwned = true;
  else if (what === 'scanner') { scannerOwned = true; inventory.find(x => x.id === 'compass_slot').variants[0].name = 'Scanner digitale'; }
  else if (what === 'lanterns') LANTERN_SHOP_CATALOG.forEach(item => { if (!lanternSlot().variants.some(v => v.id === item.id)) lanternSlot().variants.push({ id: item.id, chemName: item.chemName, simpleName: item.simpleName, lightColor: item.lightColor, rangeMult: item.rangeMult }); });
  sfx.pickup(); renderDaveShopButtons(); updateHUD(); showToast(msg);
}

const LANTERN_SHOP_CATALOG = [
  {
    id: 'copper_lantern',
    chemName: 'Lanterna a base di Rame',
    simpleName: 'Lanterna con fuoco blu',
    cost: 25,
    lightColor: 0x38b6ff,
    rangeMult: 1.25
  },
  {
    id: 'boron_lantern',
    chemName: 'Lanterna a base di Boro',
    simpleName: 'Lanterna con fuoco verde',
    cost: 25,
    lightColor: 0x4dff6b,
    rangeMult: 1.25
  },
  {
    id: 'strontium_lantern',
    chemName: 'Lanterna a base di Stronzio',
    simpleName: 'Lanterna con fuoco rosso',
    cost: 30,
    lightColor: 0xff4242,
    rangeMult: 1.3
  },
  {
    id: 'potassium_lantern',
    chemName: 'Lanterna a base di Potassio',
    simpleName: 'Lanterna con fuoco viola',
    cost: 30,
    lightColor: 0xc85cff,
    rangeMult: 1.3
  }
];

function getLanternDisplayName(variantObj) {
  if (variantObj.id === 'normal_lantern') return 'Lanterna normale';
  return lanternNamesDecoded ? variantObj.simpleName : variantObj.chemName;
}

// Inventory: Starts ONLY with [1] Spada normale and [2] Lanterna normale
let inventory = [];
let currentSlotIndex = 0;

let arrowCount = 0, hitFreeze = 0, plateCount = 0, towerChestOpen = false, scannerOwned = false, dotMode = false, meleeLight = false, armorHint = false;
let trapCount = 0, bombCount = 0, turretCount = 0, droneOwned = false, doubleJumpOwned = false;
let lanternLit = true, relightT = 0;
function resetInventoryToStart() {
  arrowCount = 0; plateCount = 0; towerChestOpen = false; scannerOwned = false; trapCount = 0; bombCount = 0; turretCount = 0; droneOwned = false; doubleJumpOwned = false; lanternLit = true; relightT = 0;
  lanternNamesDecoded = false;
  inventory = [
    {
      id: 'sword_slot',
      variantIndex: 0,
      variants: [
        {
          id: 'normal_sword',
          name: 'Spada normale',
          dmgMult: 1.0,
          reachBonus: 0.0,
          speedMult: 1.0,
          color: 0x66f0ff
        }
      ]
    },
    {
      id: 'lantern_slot',
      variantIndex: 0,
      variants: [
        {
          id: 'normal_lantern',
          chemName: 'Lanterna normale',
          simpleName: 'Lanterna normale',
          lightColor: 0xffb04a,
          rangeMult: 1.0
        }
      ]
    },
    { id: 'compass_slot', variantIndex: 0, variants: [{ id: 'scanner', name: 'Bussola' }] }
  ];
  currentSlotIndex = 0;
}
resetInventoryToStart();

function getActiveItemVariant() {
  const slot = inventory[currentSlotIndex];
  return slot.variants[slot.variantIndex];
}

function getActiveItemDisplayName() {
  const slot = inventory[currentSlotIndex];
  const v = slot.variants[slot.variantIndex];
  if (slot.id === 'lantern_slot') return getLanternDisplayName(v);
  return v.name;
}

function equipSlot(idx, cycleVariantIfSame = false) {
  if (idx < 0 || idx >= inventory.length) return;
  if (idx === currentSlotIndex && cycleVariantIfSame) {
    const item = inventory[currentSlotIndex];
    if (item.variants.length > 1) {
      item.variantIndex = (item.variantIndex + 1) % item.variants.length;
      sfx.switchWeapon();
      showToast(`Equipaggiato: ${getActiveItemDisplayName()}`);
    }
  } else if (idx !== currentSlotIndex) {
    currentSlotIndex = idx;
    sfx.switchWeapon();
  }
  applyWeaponVisuals();
  updateHUD();
}

function applyWeaponVisuals() {
  skinSwordNames();
  const slot = inventory[currentSlotIndex];
  const v = slot.variants[slot.variantIndex];
  const isSword = slot.id === 'sword_slot', isPick = slot.id === 'pick_slot', isBag = isSword && baguetteCollected;
  swordPivot.visible = isSword || isPick || slot.id === 'baguette_slot';
  swordVisualGroup.visible = isSword && !isBag;
  baguetteVisualGroup.visible = isBag || slot.id === 'baguette_slot';
  pickVisualGroup.visible = isPick;
  swordFlame.visible = false; shBladeOutline.visible = false; shBagOutline.visible = false;
  shHilt.forEach(h => { h.src.visible = true; h.m.visible = false; });
  if (isBag) {
    const mat = { bone_sword: matBagMold, reinforced_sword: matBagIron, fire_sword: matBagFire, shadow_sword: matShadowBlack }[v.id] || matBaguette;
    [fpBagBody, fpBagTip1, fpBagTip2].forEach(m => { m.material = mat; }); shBagOutline.visible = v.id === 'shadow_sword';
    fpBagFlame.visible = v.id === 'fire_sword'; baguetteVisualGroup.scale.setScalar(v.id === 'heavy_sword' ? 1.35 : 1);
  } else if (isSword) {
    if (v.id === 'heavy_sword') { bladeMesh.material = matCrimsonMetal; bladeMesh.scale.set(1.38, 1.18, 0.45); }
    else if (v.id === 'bone_sword') { bladeMesh.material = matBladeBone; bladeMesh.scale.set(1.1, 0.95, 0.5); }
    else if (v.id === 'reinforced_sword') { bladeMesh.material = matBladeIron; bladeMesh.scale.set(1.25, 1.05, 0.5); }
    else if (v.id === 'fire_sword') { bladeMesh.material = matBladeFire; bladeMesh.scale.set(1, 1, 0.35); swordFlame.visible = true; }
    else if (v.id === 'shadow_sword') { bladeMesh.material = matShadowBlack; bladeMesh.scale.set(2.1, 1.25, 0.5); shBladeOutline.visible = true; shHilt.forEach(h => { h.src.visible = false; h.m.visible = true; }); }
    else { bladeMesh.material = matMetal; bladeMesh.scale.set(1, 1, 0.35); }
  } else if (isPick) {
    pkParts.forEach(m => { m.material = PICK_HEAD[v.id] || PICK_HEAD.pick_base; });
  }

  const lSlotNow = lanternSlot();
  const lVar = lSlotNow.variants[lSlotNow.variantIndex];
  playerLanternLight.color.setHex(lVar.lightColor);
  if (state.isNight || isLanternActive()) {
    hlCoreMat.color.setHex(lVar.lightColor);
  }
}

function renderInventorySlotsHUD() {
  skinSwordNames();
  const container = document.getElementById('inv-slots-bar');
  container.innerHTML = '';
  inventory.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'inv-slot' + (idx === currentSlotIndex ? ' active' : '');
    const v = item.variants[item.variantIndex];
    const label = item.id === 'lantern_slot' ? getLanternDisplayName(v) : v.name;
    const bowInfo = item.id === 'bow_slot' ? ` | FRECCE: ${arrowCount}` : '';
    const countSuffix = item.variants.length > 1 ? ` (${item.variantIndex + 1}/${item.variants.length})` : '';
    div.textContent = `[${idx + 1}] ${label}${countSuffix}${bowInfo}`;
    container.appendChild(div);
  });
}

const slashArc = new THREE.Mesh(
  new THREE.RingGeometry(0.65, 1.35, 10, 1, -Math.PI / 2 - 0.8, 1.6),
  new THREE.MeshBasicMaterial({ color: 0x66f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0 })
);
slashArc.position.set(0, -0.15, -0.55);
slashArc.rotation.x = Math.PI / 2;
camera.add(slashArc);

const boneDebris = [];
const bonePickups = [];

function spawnBoneExplosion(pos) {
  for (let i = 0; i < 11; i++) {
    const isSkull = i === 0;
    const mesh = new THREE.Mesh(
      isSkull ? new THREE.OctahedronGeometry(0.24, 0) : new THREE.BoxGeometry(0.12, 0.42, 0.12),
      matBone
    );
    mesh.position.copy(pos).add(new THREE.Vector3((Math.random()-0.5)*0.6, 0.6 + Math.random()*0.9, (Math.random()-0.5)*0.6));
    scene.add(mesh);
    boneDebris.push({
      mesh,
      vel: new THREE.Vector3((Math.random()-0.5)*14, 5 + Math.random()*9, (Math.random()-0.5)*14),
      rotVel: new THREE.Vector3(Math.random()*12, Math.random()*12, Math.random()*12),
      life: 2.2
    });
  }
}

function spawnBonePickup(pos) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.22), matBone);
  mesh.position.set(pos.x, 0.65, pos.z);
  mesh.rotation.z = 0.5;
  scene.add(mesh);
  bonePickups.push({ mesh, time: Math.random() * 5, life: 50 });
}
