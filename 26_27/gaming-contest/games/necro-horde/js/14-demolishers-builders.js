'use strict';
/* === 14-demolishers-builders.js - Demolitori, costruttori e lapidi === */
/* ===== DEMOLITORI, COSTRUTTORI E LAPIDI ===== */
const tombs = [], pendingBlasts = [], HELM = { yellow: 0xf2c21b, orange: 0xf27a1b, red: 0xd92b2b, green: 0x3fcf4a };
const TOMB_MAX = 5, TOMB_SKELETON_CAP = 40;
const DAVE_TIPS = {
  armored: '"Hai visto quelli con la corazza? I colpi leggeri rimbalzano: tieni premuto il tasto sinistro per il colpo pesante e spezza le piastre."',
  whisper: '"I sussurratori stanno nelle retrovie e curano gli altri. Cercali e abbattili per primi, sono fragili."',
  demolisher: '"Quelli col fungo verde sul petto esplodono! Quando senti il sibilo scatta col dash, oppure faglieli scoppiare da lontano, magari in mezzo agli altri scheletri."',
  builder: '"Quando un costruttore muore lascia una lapide che genera scheletri. Distruggila con bombe, torrette o esplosioni, o la notte non finira."'
};
const TIP_NAMES = { armored: 'CORAZZATI', whisper: 'SUSSURRATORI', demolisher: 'DEMOLITORI', builder: 'COSTRUTTORI' };
function renderControlsTips() {
  const el = document.getElementById('controls-tips'); if (!el) return;
  const t = state.unlockedTips || [];
  el.style.display = t.length ? 'block' : 'none';
  el.innerHTML = t.length ? '<div style="color:#7dff9a;margin-bottom:6px;">CONSIGLI DI DAVE</div>' + t.map(k => '<div style="margin-bottom:6px;"><b>' + TIP_NAMES[k] + ':</b> ' + DAVE_TIPS[k].replace(/"/g, '') + '</div>').join('') : '';
}
function unlockTip(k) { state.unlockedTips = state.unlockedTips || []; if (!state.unlockedTips.includes(k)) state.unlockedTips.push(k); renderControlsTips(); }
function newEnemyForWave(w) { for (const k of ['armored', 'whisper', 'demolisher', 'builder']) if (ENEMY_FIRST[k] === w) return k; return null; }
const LANTERN_STUB = { id: 'lantern_slot', variantIndex: 0, variants: [{ id: 'arm_light', lightColor: 0x6bff9a, rangeMult: 1, name: 'Braccio O.R.' }] };
function lanternSlot() { return inventory.find(x => x.id === 'lantern_slot') || LANTERN_STUB; }
function isLanternActive() { return !!inventory[currentSlotIndex] && inventory[currentSlotIndex].id === 'lantern_slot'; }
const WEAPON_IDS = ['sword_slot', 'baguette_slot', 'bow_slot', 'pick_slot'];
function addWeaponSlot(slot) {   // ogni arma nuova va subito dopo le altre armi (spada 1, arco 2, ...)
  const cur = inventory[currentSlotIndex]; let last = 0;
  inventory.forEach((s, i) => { if (WEAPON_IDS.includes(s.id)) last = i; });
  inventory.splice(last + 1, 0, slot);
  currentSlotIndex = Math.max(0, inventory.indexOf(cur));
  return inventory.indexOf(slot);
}
function demolishize(rig) {
  const g = rig.group, upper = new THREE.Group();
  [...g.children].forEach(ch => { if (ch !== rig.legL && ch !== rig.legR) upper.add(ch); });
  g.add(upper); rig.upper = upper; upper.rotation.x = 0.5; upper.scale.set(0.78, 1, 0.78);
  g.traverse(o => { if (o.isMesh && o.material && o.material.isMeshBasicMaterial) o.material.color.setHex(0xa6ff1a); });
  const sackMat = new THREE.MeshBasicMaterial({ color: 0x35ff4a }), veinMat = new THREE.MeshBasicMaterial({ color: 0x0d5a1a });
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), sackMat); sack.position.set(0, 1.55, 0.3); sack.scale.set(1, 1.15, 0.8); upper.add(sack);
  for (let i = 0; i < 4; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), veinMat); v.position.set(-0.2 + i * 0.13, 1.55, 0.5); v.rotation.z = (i - 1.5) * 0.35; upper.add(v); }
  [-1, 1].forEach(sx => { [[0.5, 2.1, 0], [0.42, 2.05, -0.12]].forEach(([x, y, z]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 5), sackMat); m.position.set(sx * x, y, z); upper.add(m); }); });
  rig.sackMat = sackMat; rig.sack = sack;
}
function rollHelm() { const r = Math.random(); return r < 0.35 ? 'yellow' : r < 0.70 ? 'orange' : r < 0.95 ? 'red' : 'green'; }
function builderize(rig, key) {
  const g = rig.group, hm = applyPS1Shader(new THREE.MeshLambertMaterial({ color: HELM[key] }));
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.31, 8, 5, 0, 6.283, 0, 1.57), hm); helm.position.set(0, 2.2, 0);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.5), hm); brim.position.set(0, 2.2, 0.03);
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.7, 0.44), applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x6b4a2b }))); vest.position.set(0, 1.58, 0.02);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.4), matBoneDark); belt.position.set(0, 1.02, 0.02);
  g.add(helm, brim, vest, belt);
  [-0.28, 0.28].forEach(x => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), matBoneClean); t.position.set(x, 0.9, 0.24); t.rotation.z = x * 0.6; g.add(t); });
  const tool = new THREE.Group(), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 5), matBoneClean); shaft.position.y = -0.95; tool.add(shaft);
  const head = Math.random() < 0.5 ? new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.05), matBoneClean) : new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), matBoneClean);
  head.position.y = -1.5; tool.add(head); rig.armR.add(tool); g.scale.setScalar(1.08);
}
function demolisherAI(sk, dt, dist, toPlayer) {
  sk.group.position.addScaledVector(toPlayer, sk.speed * dt);
  sk.animPhase += dt * 20;
  sk.legL.rotation.x = Math.sin(sk.animPhase) * 0.9; sk.legR.rotation.x = -Math.sin(sk.animPhase) * 0.9;
  const near = Math.max(0, Math.min(1, 1 - dist / 30));
  sk.flashPh = (sk.flashPh || 0) + dt * (3 + near * 22);
  const on = Math.sin(sk.flashPh * 6.283) > 0;
  sk.sackMat.color.setHex(dist < 3 ? (on ? 0xffffff : 0xd8ffd8) : (on ? 0x7dff3a : 0x1f9a2a));
  sk.sack.scale.set(1 + 0.08 * Math.sin(sk.flashPh * 6.283), 1.15, 0.8);
  sk.hissT = (sk.hissT || 0) - dt;
  if (sk.hissT <= 0 && dist < 40) { sk.hissT = 0.5 - near * 0.38; sfx.playTone(500 + near * 1500, 560 + near * 1700, 0.09, 'sawtooth', 0.05); }
  if (dist <= 2.5) { const i = skeletons.indexOf(sk); if (i >= 0) damageSkeleton(i, 99999, ZERO, 0); }
}
function queueBlast(p) { pendingBlasts.push({ x: p.x, y: p.y, z: p.z, t: 0.12 }); }
function doBlast(b) {
  const R = 3.5; cabinDoorBlast(b.x, b.z, R); baseHurtNear(b.x, b.z, R, 80);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9dff2a, transparent: true, opacity: 0.8 }));
  ball.position.set(b.x, b.y + 1, b.z); addFx(ball, 0.45, R); spawnChips(ball.position.clone(), chipRock, 12, 9); sfx.slam();
  ringFx(b.x, b.y + 0.1, b.z, 0x9dff2a, R);
  const d = Math.hypot(state.pos.x - b.x, state.pos.z - b.z);
  if (d <= R && Math.abs(state.pos.y - 1.75 - b.y) < 3.5 && state.dashActiveTimer <= 0 && !state.godInvincible && !state.gameOver) {
    state.hp = Math.max(0, state.hp - 80); sfx.hurt(); state.shakeTimer = 0.4; updateHUD(); if (state.hp <= 0) triggerGameOver();
  }
  for (let i = skeletons.length - 1; i >= 0; i--) {
    const sk = skeletons[i], dx = sk.group.position.x - b.x, dz = sk.group.position.z - b.z;
    if (Math.hypot(dx, dz) > R || Math.abs(sk.group.position.y - b.y) > 3.5) continue;
    damageSkeleton(i, 80, new THREE.Vector3(dx, 0, dz).normalize(), 1.0);
  }
  for (const tb of [...tombs]) if (Math.hypot(tb.x - b.x, tb.z - b.z) <= R + 0.8) damageTomb(tb, 80);
}
function updateBlasts(dt) {
  let guard = 0;
  for (let i = pendingBlasts.length - 1; i >= 0 && guard < 80; i--) {
    const b = pendingBlasts[i]; b.t -= dt; if (b.t > 0) continue;
    pendingBlasts.splice(i, 1); guard++; doBlast(b);
  }
}
function demoSpawnPos() {   // 3 modi: da una lapide, fuori dalla vista, dall'altra parte della mappa
  const r = Math.random();
  if (r < 0.34 && tombs.length) { const tb = tombs[Math.floor(Math.random() * tombs.length)]; return { x: tb.x, z: tb.z }; }
  if (r < 0.67) {
    const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw);
    for (let k = 0; k < 6; k++) {
      const a = Math.atan2(-fz, -fx) + (Math.random() - 0.5) * 1.6, d = 26 + Math.random() * 10;
      const x = state.pos.x + Math.cos(a) * d, z = state.pos.z + Math.sin(a) * d;
      if (Math.abs(x) < 85 && Math.abs(z) < 85) return { x, z };
    }
  }
  const pts = [{ x: CABIN_X, z: CABIN_Z }, { x: TOWER.x, z: TOWER.z }, { x: LAKE.x, z: LAKE.z + 12 }, ...gravestones.map(g => ({ x: g.x, z: g.z }))];
  pts.sort((a, b) => Math.hypot(b.x - state.pos.x, b.z - state.pos.z) - Math.hypot(a.x - state.pos.x, a.z - state.pos.z));
  return pts[Math.floor(Math.random() * Math.min(3, pts.length))];
}
function makeTomb(x, z, key) {
  const g = new THREE.Group(), col = HELM[key];
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2 + Math.random() * 0.25, 0.14, 1.1 + Math.random() * 0.6), i % 2 ? matBoneDark : matBoneClean); b.position.set((Math.random() - 0.5) * 0.9, 0.1 + Math.floor(i / 3) * 0.2, (Math.random() - 0.5) * 0.5); b.rotation.y = Math.random() * 3.14; g.add(b); }
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.0), matBoneDark); base.position.y = 0.45; g.add(base);
  const stone = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 0.4), matBoneClean); stone.position.y = 1.4; g.add(stone);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.45), matBoneClean); skull.position.y = 2.25; g.add(skull);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 5, 0, 6.283, 0, 1.57), applyPS1Shader(new THREE.MeshLambertMaterial({ color: col }))); hm.position.set(0.05, 2.45, 0); hm.rotation.z = 0.15; g.add(hm);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  const bar = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.16), new THREE.MeshBasicMaterial({ color: 0x220000 })), fg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.16), new THREE.MeshBasicMaterial({ color: 0xff3030 }));
  fg.position.z = 0.01; bar.add(bg, fg); bar.position.y = 3.2; g.add(bar);
  g.position.set(x, 0, z); g.scale.y = 0.1; scene.add(g);
  const collider = { minX: x - 0.9, maxX: x + 0.9, minZ: z - 0.65, maxZ: z + 0.65, h: 1.0 }; colliders.push(collider);
  const tb = { g, x, z, helm: key, hp: 300, maxHp: 300, spawnT: 3, spawnInt: key === 'green' ? 7 : 5, mult: 1, ring, bar, fg, col: collider, born: 0, pulse: 0 };
  tombs.push(tb); spawnBoneExplosion(new THREE.Vector3(x, 0.5, z)); sfx.slam(); showToast('Una lapide di ossa si e formata!');
  return tb;
}
function tombNear(x, z, r) { let best = null, bd = r; for (const tb of tombs) { const d = Math.hypot(tb.x - x, tb.z - z); if (d < bd) { bd = d; best = tb; } } return best; }
function removeTomb(tb) { scene.remove(tb.g); const ci = colliders.indexOf(tb.col); if (ci >= 0) colliders.splice(ci, 1); const ti = tombs.indexOf(tb); if (ti >= 0) tombs.splice(ti, 1); }
function clearTombs() { [...tombs].forEach(removeTomb); pendingBlasts.length = 0; }
function damageTomb(tb, dmg) {
  if (tb && tb.isBoss) { if (tb.lab) labTurretHit(tb, dmg); else damageBoss(dmg); return; }
  if (tombs.indexOf(tb) < 0) return;
  tb.hp -= dmg; tb.pulse = 0.2; sfx.hitBone(false);
  if (tb.hp <= 0) {
    const p = new THREE.Vector3(tb.x, 0.5, tb.z); removeTomb(tb); spawnBoneExplosion(p); sfx.slam();
    for (let i = 0; i < 4; i++) spawnBonePickup(p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.4, 0, (Math.random() - 0.5) * 2.4)));
    showToast('Lapide distrutta! Ossa extra');
  }
}
function builderDeath(sk) {
  const p = sk.group.position, key = sk.helm;
  if (tombs.length < TOMB_MAX) { makeTomb(p.x, p.z, key); return; }
  let best = null, bd = 1e9, same = null, sd = 1e9;
  for (const tb of tombs) { const d = Math.hypot(tb.x - p.x, tb.z - p.z); if (d < bd) { bd = d; best = tb; } if (tb.helm === key && d < sd) { sd = d; same = tb; } }
  const tb = same || best; if (!tb) return;
  const to = new THREE.Vector3(tb.x, 1, tb.z), dx = tb.x - p.x, dz = tb.z - p.z;
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1), new THREE.MeshBasicMaterial({ color: HELM[key], transparent: true, opacity: 0.85 }));
  m.position.set(p.x + dx / 2, 1, p.z + dz / 2); m.scale.z = Math.hypot(dx, dz); m.lookAt(to); addFx(m, 0.7, 0);
  if (tb.hp < tb.maxHp) { tb.hp = Math.min(tb.maxHp, tb.hp + tb.maxHp * (same ? 0.30 : 0.15)); showToast('Le ossa del costruttore curano la lapide'); }
  else if (same) { tb.mult = 2; tb.ring.scale.setScalar(1.3); showToast('La lapide si e potenziata: genera il doppio!'); }
}
function updateTombs(dt) {
  if (!tombs.length) return;
  let fromTomb = 0; for (const s of skeletons) if (s.fromTomb) fromTomb++;
  for (const tb of tombs) {
    if (tb.born < 0.5) { tb.born += dt; tb.g.scale.y = Math.min(1, 0.1 + tb.born * 1.8); }
    tb.bar.lookAt(camera.position); const k = Math.max(0, tb.hp / tb.maxHp); tb.fg.scale.x = Math.max(0.001, k); tb.fg.position.x = -(1 - k) * 0.8;
    if (tb.pulse > 0) tb.pulse -= dt; tb.ring.material.opacity = tb.pulse > 0 ? 1 : 0.55;
    tb.spawnT -= dt;
    if (tb.spawnT <= 0 && (state.isNight || boss.active)) {
      tb.spawnT = tb.spawnInt;
      const kind = tb.helm === 'red' ? 'archer' : tb.helm === 'green' ? 'armored' : 'warrior';
      for (let n = 0; n < tb.mult; n++) {
        if (fromTomb >= TOMB_SKELETON_CAP) break;
        const sk = spawnSkeleton(Math.max(state.waveNumber, ENEMY_FIRST[kind]), kind, { x: tb.x, z: tb.z });
        if (sk) { sk.fromTomb = true; fromTomb++; }
      }
      ringFx(tb.x, 0.1, tb.z, HELM[tb.helm], 3); tb.pulse = 0.4;
    }
  }
}
function spawnSkeleton(waveNum, forceType = null, at = null) {
  const spawnPos = at ? new THREE.Vector3(at.x, 0, at.z) : gravestones[Math.floor(Math.random() * gravestones.length)].clone();
  spawnPos.x += (Math.random() - 0.5) * 1.4;
  spawnPos.z += (Math.random() - 0.5) * 1.4;

  let kind = forceType;
  if (kind === null) {
    const table = [];
    if (waveNum >= 40) table.push(['builder', 0.05]);
    if (waveNum >= 35) table.push(['demolisher', 0.06]);
    if (waveNum >= 25) table.push(['whisper', 0.05]);
    if (waveNum >= 15) table.push(['armored', 0.10]);
    if (waveNum >= 12) table.push(['legs', 0.08]);
    if (waveNum >= 8) table.push(['arms', 0.08]);
    if (waveNum >= 5) table.push(['archer', waveNum >= 15 ? 0.22 : waveNum >= 8 ? 0.33 : 0.45]);
    const r = Math.random(); let acc = 0; kind = 'warrior';
    for (const [k, pr] of table) { acc += pr; if (r < acc) { kind = k; break; } }
  }
  if (waveNum < ENEMY_FIRST[kind]) kind = 'warrior';
  if (kind === 'demolisher' && !at) { const q = demoSpawnPos(); spawnPos.set(q.x, 0, q.z); }
  const isArcher = kind === 'archer', B = ENEMY_BASE[kind], m = enemyScale(kind, waveNum);

  let builderHelm = null;
  const rig = createSkeletonMesh(isArcher);
  if (kind === 'arms' || kind === 'legs') mutateRig(rig, kind);
  else if (kind === 'armored') armorize(rig);
  else if (kind === 'whisper') robeify(rig);
  else if (kind === 'demolisher') demolishize(rig);
  else if (kind === 'builder') { builderHelm = rollHelm(); builderize(rig, builderHelm); }
  rig.group.position.set(spawnPos.x, -2.2, spawnPos.z);
  scene.add(rig.group);

  const maxHp = Math.round(B.hp * m * ((kind === 'warrior' || kind === 'arms') ? enemyHpMult(waveNum) : 1));
  const nsk = {
    id: nextSkeletonId++,
    isArcher, kind, armored: kind === 'armored', helm: builderHelm,
    ...rig,
    hp: maxHp,
    maxHp,
    speed: B.spd,
    damage: Math.round(B.dmg * m * 10) / 10,
    atkCd: B.cd, reach: B.reach,
    velY: 0,
    emergeTimer: 0.75,
    attackCooldown: isArcher ? (1.2 + Math.random() * 1.0) : 0,
    aimTimer: 0,
    strafeDir: Math.random() < 0.5 ? 1 : -1,
    flashTimer: 0,
    animPhase: Math.random() * 6
  };
  skeletons.push(nsk);
  return nsk;
}
