'use strict';
/* === 13-boss-reaper.js - La Mietitrice (boss finale) === */
/* ===== LA MIETITRICE (boss finale, ondata 50) ===== */
const bossProj = [], BOSS_R = 34; let arenaG = null;
function ensureBossUI() {
  if (boss.ui) return; boss.ui = true;
  const d = document.createElement('div');
  d.innerHTML = '<div id="boss-bar" style="position:fixed;top:18px;left:50%;transform:translateX(-50%);width:min(640px,70vw);z-index:50;display:none;pointer-events:none;text-align:center;color:#e9d9ff;"><div style="font-size:18px;letter-spacing:3px;margin-bottom:4px;">LA MIETITRICE</div><div id="boss-bar-track" style="position:relative;height:16px;border:2px solid #e9d9ff;background:#8a3bd6;"><div id="boss-bar-mask" style="position:absolute;right:0;top:0;bottom:0;width:0%;background:#120a1c;"></div></div></div>'
    + '<div id="boss-fade" style="position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .9s;z-index:90;"></div>'
    + '<div id="boss-retry" style="position:fixed;inset:0;background:rgba(10,0,16,.82);z-index:100;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#e9d9ff;text-align:center;"><div style="font-size:34px;letter-spacing:3px;color:#d94cff;">LA MIETITRICE TI HA ABBATTUTO</div><div id="boss-retry-t" style="font-size:22px;"></div><div style="display:flex;gap:14px;"><button class="retro-btn" id="boss-retry-btn">RIBELLATI</button><button class="retro-btn" id="boss-exit-btn">ESCI</button></div></div>';
  document.body.append(...d.children);
  document.getElementById('boss-retry-btn').addEventListener('click', () => bossRetry());
  document.getElementById('boss-exit-btn').addEventListener('click', () => bossExit());
}
function updateCamKeys(dt) {
  if (camMode !== 'keys' || !state.started) return;
  const sp = 2.4 * sensMul * dt;
  if (keys.ArrowLeft) state.yaw += sp; if (keys.ArrowRight) state.yaw -= sp;
  if (keys.ArrowUp) state.pitch += sp; if (keys.ArrowDown) state.pitch -= sp;
  state.pitch = Math.max(-Math.PI * 0.47, Math.min(Math.PI * 0.47, state.pitch));
}
window.addEventListener('keydown', e => { if (state.started && camMode === 'keys' && e.code.startsWith('Arrow')) e.preventDefault(); }, true);
function bossHud(hide) { const h = document.getElementById('hud-top'); if (h) h.style.display = hide ? 'none' : ''; }
function bossBarUpdate() {
  const tr = document.getElementById('boss-bar-track'), mk = document.getElementById('boss-bar-mask'); if (!tr) return;
  tr.style.background = boss.phase === 2 ? 'linear-gradient(to right,#ff2a2a,#8a3bd6)' : '#8a3bd6';
  mk.style.width = (100 - Math.max(0, boss.hp) / boss.maxHp * 100) + '%';
}
function buildArena() {
  if (arenaG) { arenaG.visible = true; return; }
  const g = arenaG = new THREE.Group(); g.position.set(boss.cx, 0, boss.cz);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(BOSS_R + 4, BOSS_R + 7, 3, 24), applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x343b4f }))); top.position.y = -1.5;
  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(BOSS_R + 7, 6, 60, 10), applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x46506b }))); cliff.position.y = -33;
  g.add(top, cliff);
  const dark = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x15131f })), stoneM = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x6a7088 }));
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.283 + Math.random() * 0.3, r = BOSS_R + 1 - Math.random() * 4, tr = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.6, 5 + Math.random() * 3, 6), dark); trunk.position.y = 3; tr.add(trunk);
    for (let k = 0; k < 4; k++) { const br = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 0.18), dark); br.position.set(0, 4.5 + k * 0.7, 0); br.rotation.set(0, k * 1.6, 0.9 * (k % 2 ? 1 : -1)); tr.add(br); }
    tr.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(tr);
  }
  for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, r = 8 + Math.random() * 20, st = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.25), stoneM); st.position.set(Math.cos(a) * r, 0.6, Math.sin(a) * r); st.rotation.y = Math.random() * 3; g.add(st); }
  scene.add(g);
}
function bossSpawn(x, z) {
  const g = new THREE.Group(), M = new THREE.Group(); M.scale.setScalar(1.5); g.add(M);
  const L = c => applyPS1Shader(new THREE.MeshLambertMaterial({ color: c }));
  const cloak = L(0x1f2a5e), boneM = L(0xe6d0aa), darkM = L(0x0b0e22), woodM = L(0x5a4a44), bladeM = L(0xb9ada0);
  [-0.2, 0.2].forEach(sx => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 5), boneM); leg.position.set(sx, 0.5, 0.05); const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.34), boneM); foot.position.set(sx, 0.05, 0.14); M.add(leg, foot); });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.85, 1.6, 8), cloak); body.position.y = 1.7; M.add(body);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, t = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 4), cloak); t.rotation.x = Math.PI; t.position.set(Math.cos(a) * 0.8, 0.82, Math.sin(a) * 0.8); M.add(t); }
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 6), cloak); hood.scale.set(1, 1.1, 1); hood.position.set(0, 2.62, -0.05); M.add(hood);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 8, 6), boneM); skull.position.set(0, 2.55, 0.2); M.add(skull);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.24), boneM); jaw.position.set(0, 2.3, 0.2); M.add(jaw);
  [-0.12, 0.12].forEach(sx => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshBasicMaterial({ color: 0x000000 })); e.scale.set(1, 1.3, 0.6); e.position.set(sx, 2.58, 0.48); M.add(e); });
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.2, 8), cloak); scarf.position.set(0, 2.2, 0.05); M.add(scarf);
  // braccia + falce (gruppo che ruota intorno al petto)
  const sw = new THREE.Group(); sw.position.set(0, 2.0, 0.3); M.add(sw);
  const sc = new THREE.Group(), handR = new THREE.Vector3(0.62, -0.3, 0.3); sc.position.copy(handR); sc.rotation.z = -0.75;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.6, 6), woodM); shaft.position.y = 1.0;
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.13, 0.4), bladeM); b1.position.set(0.65, 3.3, 0);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.13, 0.4), bladeM); b2.position.set(1.5, 3.0, 0); b2.rotation.z = -0.7;
  const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.35), bladeM); b3.position.set(2.0, 2.55, 0); b3.rotation.z = -1.2;
  const hR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), boneM), hL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), boneM); hL.position.y = -0.9;
  sc.add(shaft, b1, b2, b3, hR, hL); sw.add(sc);
  const handL = new THREE.Vector3(-0.9 * Math.sin(0.75), -0.9 * Math.cos(0.75), 0).add(handR);
  const limb = (p, q, r) => { const d = q.clone().sub(p), len = d.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, len, 6), cloak); m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  sw.add(limb(new THREE.Vector3(0.45, 0.15, -0.1), handR, 0.13), limb(new THREE.Vector3(-0.45, 0.15, -0.1), handL, 0.13));
  // viticci lunghi e animati
  const vines = [];
  for (let i = 0; i < 8; i++) {
    const segs = []; for (let j = 0; j < 12; j++) { const geo = new THREE.CylinderGeometry(1, 1, 1, 5); geo.rotateX(Math.PI / 2); const m = new THREE.Mesh(geo, darkM); M.add(m); segs.push(m); }
    vines.push({ segs, phi: (i / 7 - 0.5) * 2.7, el: 0.45 + 0.25 * Math.sin(i * 2.1), ph: i * 1.3, L: 9 + (i % 3) * 2.5 });
  }
  g.position.set(x, 0, z); scene.add(g);
  Object.assign(boss, { g, M, mat: cloak, sc, sg: sw, vines, hx: x, hz: z, hp: 1500, maxHp: 1500, phase: 1, st: 'idle', stT: 0, cd: 1.5, summonT: 18, atk: null, flash: 0, combo: [], revive: [], swingDir: 1, swingSide: 1, swingT: 0, swingDur: 0.2, swingA: null, hitT: 0, hitA: null, fx: [], vineK: 0, vineHold: 0 });
}
const BMELEE = ['slash', 'thrust', 'tp2', 'steal', 'slam', 'throw'];
const _vp = [], _Z = new THREE.Vector3(0, 0, 1);
function bossAnimVines(tm) {
  boss.M.position.y = 0.7 + Math.sin(tm * 2.1) * 0.16;
  const k = boss.vineK || 0, base = new THREE.Vector3(0, 2.2, -0.35), rest = new THREE.Vector3(), fwd = new THREE.Vector3(0, 0.25, 1), d = new THREE.Vector3(), side = new THREE.Vector3(), dd = new THREE.Vector3();
  boss.vines.forEach(v => {
    rest.set(Math.sin(v.phi) * Math.cos(v.el), Math.sin(v.el), -Math.cos(v.phi) * Math.cos(v.el));
    d.copy(rest).lerp(fwd, k).normalize(); side.set(d.z, 0, -d.x).normalize();
    const N = v.segs.length;
    for (let j = 0; j <= N; j++) {
      const t = j / N, w = Math.sin(tm * (1.6 + k * 3) + t * 5 + v.ph) * (0.9 + k * 0.4) * t * 2.2, u = Math.cos(tm * 1.3 + t * 4 + v.ph) * 1.2 * t;
      const p = _vp[j] || (_vp[j] = new THREE.Vector3());
      p.copy(base).addScaledVector(d, t * v.L).addScaledVector(side, w); p.y += u + t * 1.4 - t * t * 2.6 * (1 - k); if (p.y < 0.1) p.y = 0.1;
    }
    for (let j = 0; j < N; j++) {
      const a = _vp[j], b = _vp[j + 1], m = v.segs[j]; dd.copy(b).sub(a); const len = dd.length(), r = 0.16 * (1 - j / N * 0.8) + 0.02;
      m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_Z, dd.normalize()); m.scale.set(r, r, len * 1.05);
    }
  });
}
function bossSlashFx() {
  const m = new THREE.Mesh(new THREE.RingGeometry(1.4, 4.2, 18, 1, -Math.PI / 2 - 1.1, 2.2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 1.4, 0.2); boss.M.add(m); boss.fx.push({ m });
}
function bossStartSwing(a) {
  boss.swingA = a; boss.swingDur = a === 'slam' ? 0.3 : 0.2; boss.swingT = boss.swingDur; boss.swingSide = boss.swingDir; boss.swingDir = -boss.swingDir;
  if (a === 'slash' || a === 'tp2' || a === 'steal') bossSlashFx();
}
function bossPose(dt) {
  const sg = boss.sg, k = Math.min(1, dt * 10);
  boss.vineK += ((boss.st === 'tele' && boss.atk === 'vines' ? 1 : (boss.vineHold > 0 ? 1 : 0)) - boss.vineK) * Math.min(1, dt * 7); boss.vineHold = Math.max(0, boss.vineHold - dt);
  bossAnimVines(performance.now() * 0.001);
  if (boss.hitT > 0) { boss.hitT -= dt; if (boss.hitT <= 0) bossResolveHit(boss.hitA); }
  for (let i = boss.fx.length - 1; i >= 0; i--) { const f = boss.fx[i]; f.m.material.opacity -= dt * 4.5; f.m.scale.multiplyScalar(1 + dt * 2); if (f.m.material.opacity <= 0) { boss.M.remove(f.m); boss.fx.splice(i, 1); } }
  if (boss.swingT > 0) {
    boss.swingT -= dt; const u = 1 - Math.max(0, boss.swingT) / boss.swingDur, a = boss.swingA;
    sg.rotation.x = -0.9 + (a === 'slam' ? 2.7 : a === 'thrust' ? 2.4 : 2.1) * u; sg.rotation.y = a === 'thrust' ? 0 : boss.swingSide * (0.9 - 1.8 * u); sg.position.z = 0.3 + (a === 'thrust' ? 1.3 * u : 0);
  } else {
    const wind = boss.st === 'tele' && BMELEE.includes(boss.atk), tx = wind ? -0.9 : 0.15, ty = wind && boss.atk !== 'thrust' && boss.atk !== 'slam' ? boss.swingDir * 0.9 : 0;
    sg.rotation.x += (tx - sg.rotation.x) * k; sg.rotation.y += (ty - sg.rotation.y) * k; sg.position.z += (0.3 - sg.position.z) * k;
  }
}
function bossResolveHit(a) {
  if (!boss.g || boss.mode !== 'fight' || boss.st === 'absorb' || boss.st === 'dead') return;
  const bp = boss.g.position, P = state.pos, dx = P.x - bp.x, dz = P.z - bp.z, d = Math.hypot(dx, dz) || 0.01;
  if (!(state.dashActiveTimer <= 0 && Math.abs(P.y - 1.75) < 2.6)) return;
  if (a === 'slash') { if (d < 5.6) bossHurt(45); }
  else if (a === 'tp2') { if (d < 5.8) bossHurt(55); }
  else if (a === 'thrust') { if (d < 5.0) bossHurt(60); }
  else if (a === 'steal' && d < 6.0) {
    bossHurt(70); const stolen = Math.min(state.bones, Math.max(15, Math.round(state.bones * 0.3)));
    if (stolen > 0) {
      state.bones -= stolen; updateHUD(); showToast('La falce ti ruba ' + stolen + ' ossa!');
      if (tombs.length + 2 <= TOMB_MAX) { const lx = -dz / d, lz = dx / d, cx = bp.x + dx / d * 3, cz = bp.z + dz / d * 3; makeTomb(cx + lx * 4, cz + lz * 4, 'yellow'); makeTomb(cx - lx * 4, cz - lz * 4, 'red'); }
    }
  }
}
function bossHurt(d) {
  if (state.godInvincible || state.gameOver) return;
  if (armorParryHit('boss', null)) return;
  state.hp = Math.max(0, state.hp - d); sfx.hurt(); state.shakeTimer = 0.2; updateHUD(); if (state.hp <= 0) triggerGameOver();
}
function damageBoss(dmg) {
  if (!boss.active || boss.mode !== 'fight' || !boss.g || boss.st === 'absorb' || boss.st === 'dead') return;
  if (boss.st === 'summon' || boss.st === 'stun') dmg *= 1.5;
  boss.hp -= dmg; boss.flash = 0.1; sfx.hitBone(false);
  if (boss.hp <= 0) { boss.hp = 0; bossBarUpdate(); if (boss.phase === 1) bossAbsorb(); else bossDie(); } else bossBarUpdate();
}
function bossTargetNear(x, z, r) { const lt = labTargetNear(x, z, r); if (lt) return lt; if (boss.mode !== 'fight' || !boss.g || boss.st === 'absorb') return null; const bp = boss.g.position; return Math.hypot(bp.x - x, bp.z - z) < r ? { isBoss: true, x: bp.x, z: bp.z } : null; }
function clearProj() { bossProj.forEach(p => { scene.remove(p.m); if (p.c) scene.remove(p.c); if (p.marker) scene.remove(p.marker); }); bossProj.length = 0; if (boss.sc) boss.sc.visible = true; }
function removeCasters() { boss.casters.forEach(c => { scene.remove(c.g); if (c.ped) scene.remove(c.ped); if (c.mk) scene.remove(c.mk); const ci = colliders.indexOf(c.col); if (ci >= 0) colliders.splice(ci, 1); }); boss.casters.length = 0; }
function wipeMinions() { for (const sk of skeletons) { spawnBoneExplosion(sk.group.position); scene.remove(sk.group); } skeletons.length = 0; [...tombs].forEach(removeTomb); }
function bossAbsorb() {
  boss.st = 'absorb'; boss.stT = 3.5; boss.combo = []; boss.g.visible = true; boss.sc.visible = true; clearProj(); wipeMinions(); state.shakeTimer = 0.6; sfx.slam(); showToast('La Mietitrice assorbe i suoi servi...');
}
function makeCaster(side) {
  boss.casters = boss.casters.filter(c => !(c.side === side && c.st === 'dead'));
  const x = boss.cx + side * 22, z = boss.cz - 8;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.7, 9, 10), applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x59607a }))); ped.position.set(x, 4.5, z); scene.add(ped);
  const col = { minX: x - 1.5, maxX: x + 1.5, minZ: z - 1.5, maxZ: z + 1.5, h: 9 }; colliders.push(col);
  const g = new THREE.Group(), rm = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x3b1f5a })), glow = new THREE.MeshBasicMaterial({ color: 0xb36bff });
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.7, 1.6, 8), rm); robe.position.y = 0.8;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.7, 8), rm); hood.position.y = 1.95;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), glow); orb.position.set(0.6, 1.5, 0.3);
  g.add(robe, hood, orb); g.position.set(x, 9, z); scene.add(g);
  boss.casters.push({ g, ped, col, px: x, pz: z, side, st: 'up', pedHp: 150, hp: 60, t: 3 + Math.random() * 3, vy: 0, to: null, mk: null });
}
function makeCasters() { removeCasters(); makeCaster(-1); makeCaster(1); }
function damagePed(c, dmg) {
  if (c.st !== 'up') return; c.pedHp -= dmg; sfx.hitBone(false); c.ped.material.color.lerp(new THREE.Color(0x201a22), 0.12); spawnChips(new THREE.Vector3(c.px, 1.5, c.pz), chipRock, 4, 5);
  if (c.pedHp <= 0) {
    scene.remove(c.ped); const ci = colliders.indexOf(c.col); if (ci >= 0) colliders.splice(ci, 1);
    c.st = 'fall'; c.vy = 0; if (c.mk) { scene.remove(c.mk); c.mk = null; c.to = null; }
    spawnChips(new THREE.Vector3(c.px, 2, c.pz), chipRock, 14, 9); sfx.slam(); showToast('Il piedistallo crolla!');
  }
}
function damageCaster(c, dmg) {
  if (c.st !== 'down') return; c.hp -= dmg; sfx.hitBone(false);
  if (c.hp <= 0) { c.st = 'dead'; spawnBoneExplosion(c.g.position.clone().setY(1)); scene.remove(c.g); if (c.mk) { scene.remove(c.mk); c.mk = null; } boss.revive.push({ side: c.side, t: 35 }); showToast('Necromante sconfitto!'); }
}
function bossHitCasters(x, z, y, rad, dmg) {
  let hit = false;
  for (const c of boss.casters) {
    if (c.st === 'dead' || c.st === 'fall' || Math.hypot(x - c.px, z - c.pz) > rad) continue;
    if (c.st === 'up') { if (y < 9) { damagePed(c, dmg); hit = true; } } else if (y < 2.8) { damageCaster(c, dmg); hit = true; }
  }
  return hit;
}
function bossDie() {
  boss.dx = boss.g.position.x; boss.dz = boss.g.position.z; boss.st = 'dead'; boss.mode = 'ending'; boss.g.visible = true; boss.sc.visible = true; boss.ct = 0; boss.skip = false; boss.whited = false; boss.revive = []; clearProj(); removeCasters(); wipeMinions();
  const bar = document.getElementById('boss-bar'); if (bar) bar.style.display = 'none';
  sfx.slam(); state.shakeTimer = 0.8; buildEnding(); showToast('LA MIETITRICE E CADUTA!');
}
function buildEnding() {
  const g = new THREE.Group(); g.position.set(boss.dx, 0, boss.dz); scene.add(g);
  const bm = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xe9e2cc })), hm = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xc89a78 })), figs = [];
  for (let i = 0; i < 40; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, 0.4), i % 3 ? bm : hm); f.visible = false; f.userData = { a: Math.random() * 6.283, r: 4 + Math.random() * 14, d: 1.5 + Math.random() * 2.5 }; g.add(f); figs.push(f); }
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd8a8ff, transparent: true, opacity: 0.75 })); core.position.y = 3.4; core.scale.setScalar(0.2); g.add(core);
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.6, 8), applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x4b2a6e }))); robe.visible = false; robe.position.set(-3, 0.5, 3); robe.rotation.z = 1.4; g.add(robe);
  boss.end = { g, figs, core, robe, c0: new THREE.Color(0x808690), c1: new THREE.Color(0xe0b9a8) };
}
function finishEnding() {
  if (boss.end) { scene.remove(boss.end.g); boss.end = null; }
  if (boss.g) { scene.remove(boss.g); boss.g = null; }
  state.paused = false; const fade = document.getElementById('boss-fade');
  if (boss.god) bossReturnFromGod();
  else { boss.mode = 'done'; triggerVictory(); fade.style.transition = 'opacity 1.5s'; fade.style.opacity = 0; }
}
function bossReturnFromGod() {
  const r = boss.ret; bossCleanup(); state.paused = false; state.gameOver = false; state.vel.set(0, 0, 0);
  if (r) { state.pos.set(r.x, r.y, r.z); state.yaw = r.yaw; state.pitch = r.pitch; } camera.rotation.set(0, 0, 0); showToast('Mietitrice sconfitta: torni dove eri');
}
const _cp = [], _bv = new THREE.Vector3(), _cd = new THREE.Vector3();
function bossBack(out) { boss.g.updateMatrixWorld(true); return boss.M.localToWorld(out.set(0, 2.2, -0.35)); }
function makeChain(n) {
  const grp = new THREE.Group(), mat = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x0b0e22 })), segs = [];
  for (let j = 0; j < n; j++) { const geo = new THREE.CylinderGeometry(1, 1, 1, 5); geo.rotateX(Math.PI / 2); const m = new THREE.Mesh(geo, mat); grp.add(m); segs.push(m); }
  scene.add(grp); return { grp, segs };
}
function chainUpdate(segs, a, b, arch, wig, tm, ph, rad) {
  const N = segs.length;
  for (let j = 0; j <= N; j++) {
    const t = j / N, sn = Math.sin(t * Math.PI), q = _cp[j] || (_cp[j] = new THREE.Vector3());
    q.lerpVectors(a, b, t); q.y += sn * arch + sn * Math.sin(tm * 9 + t * 7 + ph) * wig; q.x += sn * Math.cos(tm * 8 + t * 5 + ph) * wig; if (q.y < 0.08) q.y = 0.08;
  }
  for (let j = 0; j < N; j++) {
    const A = _cp[j], B = _cp[j + 1], m = segs[j]; _cd.copy(B).sub(A); const len = _cd.length(), r = rad * (1 - j / N * 0.6) + 0.03;
    if (len < 0.001) { m.scale.set(0, 0, 0); continue; }
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_Z, _cd.normalize()); m.scale.set(r, r, len * 1.05);
  }
}
function bossVines() {
  const bp = boss.g.position, a0 = Math.atan2(state.pos.x - bp.x, state.pos.z - bp.z), v = 26 * (boss.phase === 2 ? 1.2 : 1), base = bossBack(new THREE.Vector3());
  [-0.45, -0.22, 0, 0.22, 0.45].forEach((o, i) => {
    const ch = makeChain(12), a = a0 + o;
    bossProj.push({ kind: 'vine', m: ch.grp, segs: ch.segs, head: base.clone(), dx: Math.sin(a), dz: Math.cos(a), v, dist: 0, life: 1.6, ph: i * 1.7 });
  });
}
function bossThrow() {
  const bp = boss.g.position, to = state.pos.clone(); to.y = 1.2;
  const m = new THREE.Group(), mm = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xb8b2ae }));
  m.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.4), mm), new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.6), mm));
  m.position.set(bp.x, 1.2, bp.z); scene.add(m); boss.sc.visible = false;
  bossProj.push({ kind: 'scythe', m, from: new THREE.Vector3(bp.x, 1.2, bp.z), to, t: 0, dur: 0.85, hits: [false, false] });
}
function bossSlam() {
  const bp = boss.g.position, m = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.25, 32), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(bp.x, 0.12, bp.z); scene.add(m); state.shakeTimer = 0.3; spawnChips(new THREE.Vector3(bp.x, 0.4, bp.z), chipRock, 10, 8);
  bossProj.push({ kind: 'wave', m, x: bp.x, z: bp.z, r: 1.1, hit: false });
}
function bossErupt() {
  const n = boss.phase === 2 ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const x = state.pos.x + (i ? (Math.random() - 0.5) * 12 : 0), z = state.pos.z + (i ? (Math.random() - 0.5) * 12 : 0);
    const m = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.3, 20), new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.1, z); scene.add(m);
    const ch = makeChain(14); bossProj.push({ kind: 'mark', m, c: ch.grp, segs: ch.segs, head: new THREE.Vector3(), x, z, t: 0, delay: 1.0 + i * 0.18, ph: i * 2.1 });
  }
}
function bossOrb(c) {
  const from = c.g.position.clone(); from.y += 1.6; const to = c.to ? c.to.clone() : state.pos.clone(); to.y = 0.2;
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9dff2a })); m.position.copy(from); scene.add(m);
  bossProj.push({ kind: 'orb', m, from, to, t: 0, dur: 1.3, marker: c.mk });
}
function updateBossProj(dt) {
  const P = state.pos, canHit = state.dashActiveTimer <= 0;
  for (let i = bossProj.length - 1; i >= 0; i--) {
    const p = bossProj[i]; let done = false;
    if (p.kind === 'vine') {
      p.dist += p.v * dt; p.life -= dt; const base = bossBack(_bv);
      p.head.set(base.x + p.dx * p.dist, 0.9, base.z + p.dz * p.dist);
      chainUpdate(p.segs, base, p.head, 1.2, 0.35, performance.now() * 0.001, p.ph, 0.2);
      if (canHit) for (let j = 1; j <= p.segs.length; j++) { const q = _cp[j]; if (Math.hypot(q.x - P.x, q.z - P.z) < 0.95 && q.y > P.y - 1.95 && q.y < P.y + 0.3) { bossHurt(30); p.life = 0; break; } }
      if (p.life <= 0 || p.dist > 26) done = true;
    } else if (p.kind === 'orb') {
      p.t += dt; const k = Math.min(1, p.t / p.dur); p.m.position.lerpVectors(p.from, p.to, k); p.m.position.y += Math.sin(k * 3.1416) * 5;
      if (k >= 1) {
        ringFx(p.to.x, 0.1, p.to.z, 0x9dff2a, 3); sfx.slam();
        if (Math.hypot(P.x - p.to.x, P.z - p.to.z) < 3 && P.y < 3.5) { state.poisonT = 3; state.poisonAcc = 0; showToast('Infezione! Veleno'); }
        done = true;
      }
    } else if (p.kind === 'scythe') {
      p.t += dt; const bp = boss.g ? boss.g.position : p.from;
      if (p.t < p.dur) p.m.position.lerpVectors(p.from, p.to, p.t / p.dur); else p.m.position.lerpVectors(p.to, new THREE.Vector3(bp.x, 1.2, bp.z), Math.min(1, (p.t - p.dur) / p.dur));
      p.m.rotation.y += dt * 18; const idx = p.t < p.dur ? 0 : 1;
      if (!p.hits[idx] && canHit && Math.hypot(p.m.position.x - P.x, p.m.position.z - P.z) < 1.7 && Math.abs(P.y - 1.75) < 2.2) { p.hits[idx] = true; bossHurt(40); }
      if (p.t >= p.dur * 2) { done = true; if (boss.sc) boss.sc.visible = true; }
    } else if (p.kind === 'wave') {
      p.r += 15 * dt; p.m.scale.setScalar(p.r / 1.1); p.m.material.opacity = Math.max(0.2, 0.85 - p.r / 40);
      if (!p.hit && canHit && Math.abs(Math.hypot(P.x - p.x, P.z - p.z) - p.r) < 1.3 && P.y - 1.75 < 0.9) { p.hit = true; bossHurt(40); }
      if (p.r > 34) done = true;
    } else if (p.kind === 'mark') {
      p.t += dt; p.m.material.opacity = 0.35 + 0.45 * Math.abs(Math.sin(p.t * 12));
      const base = bossBack(_bv), kk = Math.min(1, p.t / 0.5); p.head.set(base.x + (p.x - base.x) * kk, 0.1, base.z + (p.z - base.z) * kk);
      chainUpdate(p.segs, base, p.head, 3.4 * (1 - kk * 0.35), 0.3 * (1 - kk), performance.now() * 0.001, p.ph, 0.17);
      if (p.t >= p.delay) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 1.4), applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x0b0e22 }))); sp.position.set(p.x, 0, p.z); scene.add(sp);
        bossProj.push({ kind: 'spike', m: sp, life: 0.5, t: 0 }); ringFx(p.x, 0.1, p.z, 0xff3030, 2.2); sfx.slam();
        if (canHit && Math.hypot(P.x - p.x, P.z - p.z) < 2.3 && P.y - 1.75 < 2.5) bossHurt(35);
        done = true;
      }
    } else if (p.kind === 'spike') { p.t += dt; p.m.scale.y = Math.min(5, p.t * 40) + 0.01; p.m.position.y = p.m.scale.y / 2; if (p.t >= p.life) done = true; }
    if (done) { scene.remove(p.m); if (p.c) scene.remove(p.c); if (p.marker) scene.remove(p.marker); bossProj.splice(i, 1); }
  }
}
function bossSummon() {
  boss.st = 'summon'; boss.stT = 10; const bp = boss.g.position;
  [['armored', 2], ['archer', 3]].forEach(([k, n]) => { for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, r = 5 + Math.random() * 4;
    const sk = spawnSkeleton(Math.max(state.waveNumber, 50), k, { x: bp.x + Math.cos(a) * r, z: bp.z + Math.sin(a) * r }); if (sk) sk.bossMinion = true;
  } });
  showToast('La Mietitrice evoca i suoi servi!'); sfx.slam();
}
const BATK = { slash: { t: 0.45, c: 0xff3030 }, thrust: { t: 0.55, c: 0xffe03a }, tp1: { t: 0.4, c: 0x8d929c }, tp2: { t: 0.35, c: 0xff3030 }, vines: { t: 0.65, c: 0xff3030 }, steal: { t: 0.85, c: 0xff3030 }, throw: { t: 0.6, c: 0xff3030 }, slam: { t: 0.8, c: 0xff3030 }, erupt: { t: 0.5, c: 0xff3030 } };
function bossStartAtk(a) {
  const sp = boss.phase === 2 ? 1.35 : 1; boss.atk = a; boss.st = 'tele'; boss.stT = BATK[a].t / sp;
  if (a === 'tp1') { ringFx(boss.g.position.x, 0.1, boss.g.position.z, 0x0b0e22, 2.5); boss.g.visible = false; sfx.dash(); }
}
function bossPick(dist) {
  const p2 = boss.phase === 2, L = [];
  if (dist < 6.5) {
    L.push([35, () => p2 ? (Math.random() < 0.5 ? ['slash', 'slash', 'slash', 'thrust'] : ['slash', 'slash', 'slash', 'slash', 'thrust']) : ['slash', 'slash', 'thrust']]);
    L.push([18, () => p2 ? ['tp1', 'tp1'] : ['tp1']]); L.push([18, () => ['slam']]); L.push([14, () => ['erupt']]); if (p2) L.push([15, () => ['steal']]);
  } else { L.push([28, () => ['vines']]); L.push([24, () => ['throw']]); L.push([24, () => p2 ? ['tp1', 'tp1'] : ['tp1']]); L.push([24, () => ['erupt']]); }
  let x = Math.random() * L.reduce((a, b) => a + b[0], 0); for (const [w, f] of L) { x -= w; if (x <= 0) return f(); } return L[0][1]();
}
function bossStrike() {
  const bp = boss.g.position, P = state.pos, sp = boss.phase === 2 ? 1.35 : 1, a = boss.atk;
  let dx = P.x - bp.x, dz = P.z - bp.z, d = Math.hypot(dx, dz) || 0.01;
  if (a === 'tp1') {
    const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw); let nx = P.x - fx * 3.2, nz = P.z - fz * 3.2;
    if (boss.inArena) { const ex = nx - boss.cx, ez = nz - boss.cz, ed = Math.hypot(ex, ez); if (ed > BOSS_R - 2) { nx = boss.cx + ex / ed * (BOSS_R - 2); nz = boss.cz + ez / ed * (BOSS_R - 2); } }
    bp.x = nx; bp.z = nz; boss.g.visible = true; ringFx(nx, 0.1, nz, 0x0b0e22, 2.5); sfx.dash(); bossStartAtk('tp2'); return;
  }
  if (a === 'slash') { const st = Math.max(0, Math.min(1.8, d - 2.5)); bp.x += dx / d * st; bp.z += dz / d * st; }
  else if (a === 'thrust') { const st = Math.max(0, Math.min(6, d - 1.5)); bp.x += dx / d * st; bp.z += dz / d * st; }
  if (a === 'slash' || a === 'thrust' || a === 'tp2' || a === 'steal') { bossStartSwing(a); boss.hitT = 0.1; boss.hitA = a; }
  else if (a === 'vines') { bossVines(); boss.vineHold = 0.35; }
  else if (a === 'throw') { bossThrow(); bossStartSwing('throw'); }
  else if (a === 'slam') { bossSlam(); bossStartSwing('slam'); }
  else if (a === 'erupt') { bossErupt(); bossStartSwing('slam'); }
  sfx.slam();
  if (boss.combo.length) bossStartAtk(boss.combo.shift());
  else { boss.st = 'recover'; boss.stT = 0.5 / sp; boss.cd = (a === 'thrust' || a === 'tp2' ? 1.1 : 0.8) / sp; }
}
function bossOnMelee(dmg, reach, forward) {
  if (!boss.active || boss.mode !== 'fight' || !boss.g) return false;
  let hit = false; const P = state.pos;
  for (let i = bossProj.length - 1; i >= 0; i--) {
    const p = bossProj[i]; if (p.kind !== 'vine') continue;
    const dx = p.head.x - P.x, dz = p.head.z - P.z, d = Math.hypot(dx, dz) || 0.01;
    if (d <= reach + 1.2 && (d < 2.2 || (forward.x * dx + forward.z * dz) / d > 0.1)) { scene.remove(p.m); bossProj.splice(i, 1); damageBoss(80); showToast('PARATA!'); hit = true; }
  }
  for (const c of boss.casters) {
    if (c.st === 'dead' || c.st === 'fall') continue;
    const cx = c.px - P.x, cz = c.pz - P.z, cd = Math.hypot(cx, cz) || 0.01;
    if (cd <= reach + 1.8 && (cd < 3 || (forward.x * cx + forward.z * cz) / cd > 0.25)) { if (c.st === 'up') damagePed(c, dmg); else damageCaster(c, dmg); hit = true; }
  }
  const bx = boss.g.position.x - P.x, bz = boss.g.position.z - P.z, bd = Math.hypot(bx, bz) || 0.01;
  if (boss.g.visible && bd <= reach + 2.0 && (bd < 3.2 || (forward.x * bx + forward.z * bz) / bd > 0.2)) {
    if (boss.st === 'tele' && boss.atk === 'thrust') { boss.st = 'stun'; boss.stT = 1.6; boss.combo = []; damageBoss(120); showToast('PARATA PERFETTA!'); } else damageBoss(dmg);
    hit = true;
  }
  return hit;
}
function updateBoss(dt) {
  if (!boss.active || boss.mode !== 'fight' || !boss.g) return;
  const g = boss.g, P = state.pos, sp = boss.phase === 2 ? 1.35 : 1, bp = g.position;
  if (state.poisonT > 0) { state.poisonT -= dt; state.poisonAcc = (state.poisonAcc || 0) + dt; if (state.poisonAcc >= 1) { state.poisonAcc -= 1; bossHurt(10); } }
  if (boss.inArena) {
    let dx = P.x - boss.cx, dz = P.z - boss.cz, d = Math.hypot(dx, dz); if (d > BOSS_R) { P.x = boss.cx + dx / d * BOSS_R; P.z = boss.cz + dz / d * BOSS_R; }
    dx = bp.x - boss.cx; dz = bp.z - boss.cz; d = Math.hypot(dx, dz); if (d > BOSS_R - 2) { bp.x = boss.cx + dx / d * (BOSS_R - 2); bp.z = boss.cz + dz / d * (BOSS_R - 2); }
  }
  updateBossProj(dt);
  const dxp = P.x - bp.x, dzp = P.z - bp.z, dist = Math.hypot(dxp, dzp) || 0.01, ux = dxp / dist, uz = dzp / dist;
  boss.casters.forEach(c => {
    if (c.st === 'dead') return;
    if (c.st === 'fall') {
      c.vy -= 28 * dt; c.g.position.y += c.vy * dt;
      if (c.g.position.y <= 0) { c.g.position.y = 0; c.st = 'down'; state.shakeTimer = Math.max(state.shakeTimer, 0.25); spawnChips(new THREE.Vector3(c.px, 0.5, c.pz), chipRock, 8, 6); sfx.slam(); }
      return;
    }
    c.g.lookAt(P.x, c.g.position.y, P.z);
    if (boss.st === 'absorb') return;
    c.t -= dt;
    if (c.t <= 1 && !c.to) {
      c.to = P.clone(); c.to.y = 0.2;
      const mk = new THREE.Mesh(new THREE.RingGeometry(2.4, 3, 24), new THREE.MeshBasicMaterial({ color: 0x9dff2a, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
      mk.rotation.x = -Math.PI / 2; mk.position.set(c.to.x, 0.08, c.to.z); scene.add(mk); c.mk = mk;
    }
    if (c.t <= 0) { c.t = 7 + Math.random() * 3; bossOrb(c); c.to = null; c.mk = null; }
  });
  for (let i = boss.revive.length - 1; i >= 0; i--) { const r = boss.revive[i]; r.t -= dt; if (r.t <= 0 && boss.phase === 2) { boss.revive.splice(i, 1); makeCaster(r.side); showToast('La Mietitrice rievoca un necromante'); } }
  bossPose(dt);
  boss.flash = Math.max(0, boss.flash - dt); if (g.visible) g.lookAt(P.x, 0, P.z);
  let col = 0x1f2a5e;
  if (boss.st === 'absorb') {
    boss.stT -= dt; col = Math.sin(performance.now() * 0.03) > 0 ? 0xb36bff : 0x1f2a5e;
    if (boss.stT <= 0) { boss.phase = 2; boss.maxHp = 750; boss.hp = 750; bossBarUpdate(); makeCasters(); boss.st = 'idle'; boss.cd = 1; boss.summonT = 6; state.shakeTimer = 0.4; }
  } else if (boss.st === 'summon') { boss.stT -= dt; col = 0x7fd8ff; if (boss.stT <= 0) { boss.st = 'idle'; boss.cd = 0.6; boss.summonT = 18; } }
  else if (boss.st === 'stun') { boss.stT -= dt; col = 0x7fd8ff; if (boss.stT <= 0) { boss.st = 'idle'; boss.cd = 0.5; } }
  else if (boss.st === 'tele') { boss.stT -= dt; col = BATK[boss.atk].c; if (boss.stT <= 0) bossStrike(); }
  else if (boss.st === 'recover') { boss.stT -= dt; if (boss.stT <= 0) boss.st = 'idle'; }
  else {
    if (dist > 3.2) { bp.x += ux * 6.5 * sp * dt; bp.z += uz * 6.5 * sp * dt; }
    boss.cd -= dt; boss.summonT -= dt;
    if (boss.phase === 2 && boss.summonT <= 0 && !skeletons.some(s => s.bossMinion)) bossSummon();
    else if (boss.cd <= 0) { boss.combo = bossPick(dist); bossStartAtk(boss.combo.shift()); }
  }
  if (boss.flash > 0) col = 0xffffff; boss.mat.color.setHex(col);
}
function bossStartFight(x, z, arena) {
  if (boss.g) { Object.assign(boss, { hx: x, hz: z, hp: 1500, maxHp: 1500, phase: 1, st: 'idle', stT: 0, cd: 1.5, summonT: 18, atk: null, flash: 0, combo: [], revive: [] }); boss.g.position.set(x, 0, z); boss.g.scale.setScalar(1); boss.g.visible = true; }
  else bossSpawn(x, z);
  boss.mode = 'fight'; boss.inArena = arena; bossBarUpdate(); document.getElementById('boss-bar').style.display = 'block';
}
function startBossGod() {
  if (boss.active) { showToast('La Mietitrice e gia presente (max 1)'); return; }
  boss.ret = { x: state.pos.x, y: state.pos.y, z: state.pos.z, yaw: state.yaw, pitch: state.pitch };
  state.godMenuOpen = false; godPanelEl.style.display = 'none'; state.paused = false; try { lockPointer(); } catch (e) {}
  startBossIntro(true);
}
function bossGodKill() {
  if (!boss.active || boss.mode !== 'fight' || !boss.g) { showToast('Nessuna Mietitrice da eliminare'); return; }
  if (boss.st === 'absorb') { showToast('Sta cambiando fase, riprova'); return; }
  damageBoss(boss.phase === 1 ? 1500 : 750);
}
function startBossIntro(god) {
  ensureBossUI(); boss.active = true; boss.mode = 'grab'; boss.ct = 0; boss.god = !!god; boss.inArena = true; boss.skip = false;
  if (!god) state.waveToSpawn = 0; boss.vm = []; bossHud(true);
  const vm = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x0b0e22 }));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 1, 6), vm); m.geometry.translate(0, 0.5, 0); m.position.set(state.pos.x + Math.cos(a) * 1.8, 0, state.pos.z + Math.sin(a) * 1.8); m.scale.y = 0.01; scene.add(m); boss.vm.push({ m, a }); }
  showToast('Qualcosa si muove sotto i tuoi piedi...');
}
function buildCine() {
  const g = new THREE.Group(); g.position.set(boss.cx, 0, boss.cz); scene.add(g);
  const bm = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xe9e2cc })), hm = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xc89a78 })), figs = [];
  for (let i = 0; i < 40; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, 0.4), i % 3 ? bm : hm); f.userData = { a: Math.random() * 6.283, r: 16 + Math.random() * 14, y: 0.9 + Math.random() * 2, d: Math.random() * 1.5 }; g.add(f); figs.push(f); }
  const nec = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.6, 8), applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x4b2a6e }))); nec.position.set(-14, 1.3, 6); g.add(nec);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xb36bff, transparent: true, opacity: 0.8 })); core.position.y = 4; core.scale.setScalar(0.1); g.add(core);
  boss.cine = { g, figs, nec, core, spawned: false };
}
function bossEnterArena() {
  wipeMinions();
  boss.saved = { bg: scene.background.getHex(), fog: scene.fog.color.getHex(), d: scene.fog.density };
  scene.background.setHex(0x808690); scene.fog.color.setHex(0x808690); scene.fog.density = 0.016;
  buildArena(); state.pos.set(boss.cx, 1.75, boss.cz + 24); state.vel.set(0, 0, 0); state.yaw = 0; state.pitch = 0;
  boss.mode = 'cutscene'; boss.ct = 0; buildCine(); document.getElementById('boss-fade').style.opacity = 0;
}
function endCutscene() {
  scene.remove(boss.cine.g); boss.cine = null; if (!boss.g) bossSpawn(boss.cx, boss.cz); boss.g.scale.setScalar(1);
  const P = state.pos, dx = P.x - boss.cx, dz = P.z - boss.cz, d = Math.hypot(dx, dz);
  if (d < 8) { if (d > 0.01) { P.x = boss.cx + dx / d * 8; P.z = boss.cz + dz / d * 8; } else P.z = boss.cz + 8; }
  bossStartFight(boss.cx, boss.cz, true); showToast('LA MIETITRICE');
}
function bossClampPlayer() { const P = state.pos, dx = P.x - boss.cx, dz = P.z - boss.cz, d = Math.hypot(dx, dz); if (d > BOSS_R) { P.x = boss.cx + dx / d * BOSS_R; P.z = boss.cz + dz / d * BOSS_R; } }
function bossLookAt(x, y, z) { const P = state.pos, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 0.01; state.yaw = Math.atan2(-dx, -dz); state.pitch = Math.max(-1.3, Math.min(1.3, Math.atan2(y - P.y, d))); }
function updateBossCine(dt) {
  const fade = document.getElementById('boss-fade'); boss.ct += dt; const T = boss.ct;
  if (boss.mode === 'grab') {
    const k = Math.min(1, T / 1.8);
    boss.vm.forEach(o => { const r = 1.8 - k * 1.3; o.m.scale.y = 0.2 + k * 5; o.m.position.x = state.pos.x + Math.cos(o.a) * r; o.m.position.z = state.pos.z + Math.sin(o.a) * r; o.m.rotation.z = Math.cos(o.a) * k * 0.7; o.m.rotation.x = -Math.sin(o.a) * k * 0.7; });
    if (T > 1.5) { fade.style.background = '#000'; fade.style.opacity = 1; }
    if (T > 2.6) { boss.vm.forEach(o => scene.remove(o.m)); boss.vm = []; bossEnterArena(); }
  } else if (boss.mode === 'cutscene' && boss.cine) {
    bossClampPlayer(); bossLookAt(boss.cx, 4, boss.cz);
    const c = boss.cine;
    c.figs.forEach(f => { const u = f.userData, k = Math.min(1, Math.max(0, (T - u.d) / 5)), kk = k * k, a = u.a + kk * 5, r = u.r * (1 - kk); f.position.set(Math.cos(a) * r, u.y + kk * (4 - u.y), Math.sin(a) * r); f.scale.setScalar(1 - kk * 0.85); f.rotation.y = a; });
    if (T > 5) { const k = Math.min(1, (T - 5) / 1.5); c.nec.position.set(-14 * (1 - k), 1.3 + k * 2.7, 6 * (1 - k)); c.nec.scale.setScalar(1 - k * 0.9); }
    c.core.scale.setScalar(0.1 + Math.pow(Math.min(1, T / 6), 2) * 3.2);
    if (T > 6.6 && !c.spawned) {
      c.spawned = true; c.figs.forEach(f => f.visible = false); c.nec.visible = false; c.core.visible = false; bossSpawn(boss.cx, boss.cz); boss.g.scale.setScalar(0.2);
      fade.style.transition = 'none'; fade.style.background = '#fff'; fade.style.opacity = 1; void fade.offsetWidth; fade.style.transition = 'opacity 1s'; fade.style.opacity = 0; sfx.slam();
    }
    if (c.spawned && boss.g) { boss.g.scale.setScalar(Math.min(1, boss.g.scale.x + dt * 1.2)); bossAnimVines(performance.now() * 0.001); }
    if (T >= 9.5 || boss.skip) endCutscene();
  } else if (boss.mode === 'ending' && boss.end) {
    bossClampPlayer(); bossLookAt(boss.dx, 3.4, boss.dz); if (skeletons.length || tombs.length) wipeMinions();
    const e = boss.end; let T2 = T; if (boss.skip && boss.ct < 10) { boss.ct = 10; T2 = 10; }
    if (boss.g) {
      bossAnimVines(performance.now() * 0.001);
      if (T2 < 4) { boss.g.position.x = boss.dx + (Math.random() - 0.5) * 0.2; boss.mat.color.setHex(Math.sin(T2 * 25) > 0 ? 0xffffff : 0xb36bff); }
      else { boss.g.position.x = boss.dx; boss.g.scale.setScalar(Math.max(0.01, 1 - (T2 - 4) / 1.8)); if (T2 > 5.8) boss.g.visible = false; }
    }
    e.core.scale.setScalar(Math.min(T2, 4) * 0.6 + 0.2); e.core.material.opacity = T2 > 5 ? Math.max(0, 0.75 - (T2 - 5) * 0.4) : 0.75; if (T2 > 7) e.core.visible = false;
    e.figs.forEach(f => {
      const u = f.userData; if (T2 < u.d) return; f.visible = true; const k = Math.min(1, (T2 - u.d) / 2.2);
      f.position.set(Math.cos(u.a) * u.r * k, 3.4 + Math.sin(k * 3.14) * 3 - k * 3.2, Math.sin(u.a) * u.r * k); f.rotation.set(k * 6, u.a, k * 4);
      const sc = T2 > u.d + 3.4 ? Math.max(0, 1 - (T2 - u.d - 3.4) / 1.2) : 1; f.scale.setScalar(Math.max(0.001, sc)); if (sc <= 0) f.visible = false;
    });
    if (T2 > 5.6) e.robe.visible = true;
    if (T2 > 5.5) { const k = Math.min(1, (T2 - 5.5) / 3.5); scene.background.copy(e.c0).lerp(e.c1, k); scene.fog.color.copy(scene.background); scene.fog.density = 0.016 - k * 0.012; }
    if (T2 > 9 && !boss.whited) { boss.whited = true; fade.style.transition = 'opacity 2s'; fade.style.background = '#fff'; fade.style.opacity = 1; }
    if (T2 >= 12) finishEnding();
  }
}
function bossPlayerDied() {
  if (boss.retrying) return; boss.retrying = true; state.gameOver = true; unlockPointer(); hudEl.style.display = 'none';
  const ov = document.getElementById('boss-retry'), tx = document.getElementById('boss-retry-t'); ov.style.display = 'flex'; boss.retryT = 3;
  tx.textContent = 'Ti ribelli automaticamente tra 3...';
  boss.retryInt = setInterval(() => { boss.retryT -= 0.1; tx.textContent = 'Ti ribelli automaticamente tra ' + Math.max(1, Math.ceil(boss.retryT)) + '...'; if (boss.retryT <= 0) bossRetry(); }, 100);
}
function bossRetry() {
  if (!boss.retrying) return; boss.retrying = false; clearInterval(boss.retryInt);
  document.getElementById('boss-retry').style.display = 'none';
  clearProj(); removeCasters(); wipeMinions(); if (boss.g) scene.remove(boss.g);
  bossSpawn(boss.hx, boss.hz); boss.mode = 'fight'; bossBarUpdate(); document.getElementById('boss-bar').style.display = 'block';
  state.hp = state.maxHp; state.poisonT = 0; state.gameOver = false; state.vel.set(0, 0, 0); state.pos.set(boss.hx, 45, boss.hz + 20); state.yaw = 0; state.pitch = 0;
  hudEl.style.display = 'block'; try { lockPointer(); } catch (e) {} updateHUD(); showToast('Ti ribelli!');
}
function bossCleanup() {
  clearInterval(boss.retryInt); boss.retrying = false; clearProj(); removeCasters();
  if (boss.g) { scene.remove(boss.g); boss.g = null; }
  if (boss.vm) { boss.vm.forEach(o => scene.remove(o.m)); boss.vm = []; }
  if (boss.cine) { scene.remove(boss.cine.g); boss.cine = null; }
  if (boss.end) { scene.remove(boss.end.g); boss.end = null; }
  boss.revive = []; boss.combo = [];
  if (arenaG) arenaG.visible = false;
  if (boss.saved) { scene.background.setHex(boss.saved.bg); scene.fog.color.setHex(boss.saved.fog); scene.fog.density = boss.saved.d; boss.saved = null; }
  boss.active = false; boss.mode = null; boss.inArena = false; state.poisonT = 0; bossHud(false);
  ['boss-bar', 'boss-retry'].forEach(id => { const e = document.getElementById(id); if (e) e.style.display = 'none'; });
  const f = document.getElementById('boss-fade'); if (f) f.style.opacity = 0;
}
function bossExit() {
  boss.retrying = false; bossCleanup(); state.started = false; state.gameOver = false; hudEl.style.display = 'none'; mainMenuEl.style.display = 'flex';
}
document.addEventListener('keydown', e => { if ((boss.mode === 'cutscene' || boss.mode === 'ending') && (e.code === KB.interact || e.code === 'Enter')) boss.skip = true; });
