'use strict';
/* === 28-abyss.js - L'ABISSO VERDE (terza zona segreta, sott'acqua) ===
   Ingresso: nel lago grande della miniera un ponticello rotto -> massi su cui saltare -> ammucchio di sassi sospetti.
   Spaccati i sassi (piccone o bomba) vengono risucchiati e si apre un vortice ([E], solo di giorno).
   Dentro: 4 stanze spaziose in fila (con 2 nicchie segrete), nemici acquatici con occhi verdi (fungo O.R.), nuoto 3D,
   niente fuoco/frecce/esplosivi. Si esce in una corrente che ti sputa nel lago iniziale vicino alla torre
   (la prima volta, e mai dalla notte 49 in poi, salta la notte successiva). */

const ABY = { x: 4000, z: 4000, W: 15, ROOM: 30, GAP: 10, H: 13 };           // origine della zona; stanze lungo +z
const ABY_IN = { x: 222, z: -2 };                                            // vortice: centro del lago grande della miniera
const ABY_EXIT = { x: ABY.x, z: ABY.z + 3 * 40 + 24 };                       // colonna di risalita nell'ultima stanza
const aqua = { active: false, built: false, root: null, vortexOpen: false, vortex: null, rings: [], pile: [], enemies: [], chests: [], clouds: [], bubbles: [],
  skipUsed: false, visited: false, strokeCd: 0, dashApplied: false, ball: null, t: 0, wipeT: 0 };

const aqMat = c => applyPS1Shader(new THREE.MeshLambertMaterial({ color: c }));
const aqScale = aqMat(0x2a7a72), aqDark = aqMat(0x14302f), aqBone = aqMat(0xd8e8d0), aqEye = new THREE.MeshBasicMaterial({ color: 0x39ff6a });
const aqVortexBlack = new THREE.MeshBasicMaterial({ color: 0x000000 });

/* ------------------------------------------------------------------ ingresso: ponte rotto, massi, ammucchio, vortice */
(function buildAbyssEntrance() {
  const wood = aqMat(0x6a4a2a), stone = aqMat(0x8a8478);
  for (let k = 0; k < 4; k++) {                      // ponticello: 4 assi dalla riva ovest, poi e' spezzato
    const x = 204.7 + k * 0.95, p = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 1.5), wood); p.position.set(x, 0.1, ABY_IN.z); p.rotation.y = (k % 2 ? 1 : -1) * 0.04; scene.add(p);
    addBoxCollider(x, ABY_IN.z, 0.85, 1.5, { h: 0.16 });
  }
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), wood); post.position.set(208.6, 0.35, ABY_IN.z - 0.7); post.rotation.z = 0.5; scene.add(post);
  [[209.4, -3.0, 1.15], [212.8, -1.4, 1.2], [216.2, -3.1, 1.1], [219.0, -1.2, 1.05]].forEach(s => {       // massi su cui saltare
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s[2], 0), stone); m.position.set(s[0], -0.75, s[1]); m.rotation.set(0.3, s[0], 0.2); scene.add(m);
    addBoxCollider(s[0], s[1], s[2] * 1.6, s[2] * 1.6, { h: 0.38 });
  });
  [[221.5, -2.0, 1.1], [222.9, -1.1, 0.9], [222.6, -3.0, 0.95], [221.2, -0.6, 0.8]].forEach(s => {          // ammucchio di sassi sospetti
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s[2], 0), stone); m.position.set(s[0], s[2] * 0.45 - 0.2, s[1]); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); scene.add(m);
    addBoxCollider(s[0], s[1], s[2] * 1.5, s[2] * 1.5); regBreakable(m, colliders[colliders.length - 1], s[0], s[1], s[2]); aqua.pile.push(mineBreakables[mineBreakables.length - 1]);
  });
  const v = new THREE.Group(); v.position.set(ABY_IN.x + 0.4, 0.06, ABY_IN.z); v.visible = false;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.3, 24), aqVortexBlack); disc.rotation.x = -Math.PI / 2; v.add(disc);
  [1.2, 1.7, 2.2, 2.6].forEach((r, i) => { const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.16, 20, 1, 0, Math.PI * 1.55), new THREE.MeshBasicMaterial({ color: [0xbfe9ff, 0xffffff, 0x8fd4ff, 0xe8f7ff][i], side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02 + i * 0.01; v.add(ring); aqua.rings.push(ring); });
  scene.add(v); aqua.vortex = v;
})();
function aquaOpenVortex() {
  if (aqua.vortexOpen) return; aqua.vortexOpen = true; aqua.vortex.visible = true; sfx.slam(); state.shakeTimer = 0.4;
  showToast("I sassi vengono risucchiati: nel lago si e aperto un vortice!");
}
function aquaOnExplosion(p, radius) {            // le bombe rompono l'ammucchio come il piccone
  if (!state.mine) return;
  for (const r of aqua.pile) if (r.alive && Math.hypot(r.x - p.x, r.z - p.z) <= radius + r.r) breakBoulder(r, 2);
}

/* ------------------------------------------------------------------ costruzione della zona */
function abyssBuild() {
  if (aqua.built) return; aqua.built = true;
  const g = aqua.root = new THREE.Group(); scene.add(g);
  const rockM = aqMat(0x1d4a4a), glow = new THREE.MeshBasicMaterial({ color: 0x39ff6a }), total = 3 * 40 + 30, H = ABY.H;
  const plane = (y, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(64, total + 40), new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(ABY.x, y, ABY.z + total / 2); g.add(m); };
  plane(0, 0x12393a); plane(H, 0x0e2a2c);
  const wall = (x0, z0, x1, z1) => { const w = x1 - x0, d = z1 - z0, m = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), rockM); m.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); g.add(m); addBoxCollider((x0 + x1) / 2, (z0 + z1) / 2, w, d); };
  const xl = ABY.x - ABY.W, xr = ABY.x + ABY.W;
  for (let i = 0; i < 4; i++) {
    const zs = ABY.z + i * 40, zf = zs + ABY.ROOM, alc = i === 1 || i === 2;
    wall(xl - 1, zs, xl, zf);                                                          // parete ovest
    if (alc) { wall(xr, zs, xr + 1, zs + 10); wall(xr, zs + 16, xr + 1, zf); } else wall(xr, zs, xr + 1, zf);   // parete est (con varco per la nicchia)
    if (i === 0) wall(xl - 1, zs - 1, xr + 1, zs); else { wall(xl - 1, zs - 1, ABY.x - 3, zs); wall(ABY.x + 3, zs - 1, xr + 1, zs); }
    if (i === 3) wall(xl - 1, zf, xr + 1, zf + 1); else { wall(xl - 1, zf, ABY.x - 3, zf + 1); wall(ABY.x + 3, zf, xr + 1, zf + 1); wall(ABY.x - 4, zf + 1, ABY.x - 3, zf + 10); wall(ABY.x + 3, zf + 1, ABY.x + 4, zf + 10); }
    if (alc) {                                                                           // nicchia segreta con una cassa
      wall(xr, zs + 9, xr + 9, zs + 10); wall(xr, zs + 16, xr + 9, zs + 17); wall(xr + 8, zs + 10, xr + 9, zs + 16);
      aquaMakeChest(xr + 5, zs + 13);
    }
    [[-7, 8], [7, 8], [-7, 21], [7, 21]].forEach((p, k) => {                              // colonne
      if (i === 3 && k > 1) return; const px = ABY.x + p[0] + (i % 2 ? 2 : -2), pz = zs + p[1] + (i === 2 ? (k % 2 ? 3 : -2) : 0);
      const m = new THREE.Mesh(new THREE.BoxGeometry(2, H, 2), rockM); m.position.set(px, H / 2, pz); g.add(m); addBoxCollider(px, pz, 2, 2);
    });
    for (let k = 0; k < 46; k++) {                                                       // funghetti O.R. luminosi sul fondale e sulle pareti
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.12 + Math.random() * 0.14, 6, 5), glow);
      s.position.set(ABY.x + (Math.random() - 0.5) * 28, 0.2 + (Math.random() < 0.3 ? Math.random() * 7 : 0), zs + 1 + Math.random() * 28); g.add(s);
    }
    for (let k = 0; k < 9; k++) {                                                        // stalattiti
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.5 + Math.random() * 0.6, 2 + Math.random() * 2.5, 5), rockM); c.rotation.x = Math.PI;
      c.position.set(ABY.x + (Math.random() - 0.5) * 26, H - 1.2, zs + 2 + Math.random() * 26); g.add(c);
    }
  }
  const col = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, H, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide }));
  col.position.set(ABY_EXIT.x, H / 2, ABY_EXIT.z); g.add(col);                           // la corrente di risalita
  for (let i = 0; i < 60; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06 + Math.random() * 0.05, 5, 4), new THREE.MeshBasicMaterial({ color: 0xcffff0 })); b.position.set(ABY.x, 5, ABY.z); g.add(b); aqua.bubbles.push(b); }
  aqua.plugs = []; for (let i = 0; i < 3; i++) aquaMakePlug(i, ABY.z + i * 40 + ABY.ROOM);
  aquaPodSync();
  abyssSpawnEnemies();
  g.visible = false;
}
const AQ_PLUG_HP = 10;                    // colpi leggeri col piccone di ossa
function aquaMakePlug(room, zf) {         // diga di massi che chiude il tunnel verso la stanza successiva
  const g = new THREE.Group(), mat = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.stone, color: 0x5d706d }));
  const cx = ABY.x, cz = zf + 1;
  for (let c = 0; c < 3; c++) for (let r = 0; r < 4; r++) {
    const m = new THREE.Mesh(makeBoulderGeometry(room * 31 + c * 7 + r), mat), sx = 1.5 + ((c + r) % 2) * 0.12, sy = 1.95 + ((c * 3 + r) % 3) * 0.1;
    m.scale.set(sx, sy, 1.25); m.position.set(cx + (c - 1) * 2.05 + (r % 2 ? 0.2 : -0.2), 1.65 + r * 3.3, cz + ((c + r) % 2 ? 0.25 : -0.25)); m.rotation.set(0.3 * c, r * 1.1, 0.2 * r); g.add(m);
  }
  aqua.root.add(g); addBoxCollider(cx, cz, 6.4, 2.6);
  aqua.plugs.push({ g, mat, col: colliders[colliders.length - 1], hp: AQ_PLUG_HP, alive: true, room, zf, shake: 0, unlocked: false });
}
function aquaPlugLocked(p) { return aqua.enemies.some(e => e.alive && e.room === p.room); }
let aquaPlugHint = 0;
function aquaPlugMelee(slotId, variant, heavy, look) {        // colpo contro un tappo: true se ne ha colpito uno
  const P = state.pos;
  for (const p of aqua.plugs || []) {
    if (!p.alive) continue;
    const t = labRayBox(P, look, ABY.x - 3.2, ABY.x + 3.2, 0, ABY.H, p.zf - 0.1, p.zf + 2.3);
    if (t < 0 || t > 5.8) continue;
    if (slotId !== 'pick_slot') { if (performance.now() - aquaPlugHint > 2500) { aquaPlugHint = performance.now(); showToast('Serve un piccone per spaccare i massi!'); } sfx.deflectArrow(); return true; }
    if (aquaPlugLocked(p)) { if (performance.now() - aquaPlugHint > 2500) { aquaPlugHint = performance.now(); showToast('I massi non cedono: ci sono ancora nemici nella stanza'); } sfx.playNoise(0.1, 2400, 0.2); sfx.playTone(900, 700, 0.12, 'square', 0.08); return true; }
    const power = ((variant && PICK_ROCK_POWER[variant.id]) || 1) * (heavy ? 2 : 1); p.hp -= power; p.shake = 0.2;
    spawnChips(new THREE.Vector3(ABY.x + (Math.random() - 0.5) * 5, 2 + Math.random() * 9, p.zf - 0.3), chipRock, 6, 4); sfx.playNoise(0.1, 600, 0.22); sfx.playTone(140, 55, 0.1, 'square', 0.12); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.08);
    if (p.hp <= 0) {
      p.alive = false; aqua.root.remove(p.g); const i = colliders.indexOf(p.col); if (i >= 0) colliders.splice(i, 1);
      for (let k = 0; k < 6; k++) spawnChips(new THREE.Vector3(ABY.x + (Math.random() - 0.5) * 5, 2 + Math.random() * 9, p.zf + 1), chipRock, 8, 8);
      sfx.slam(); state.shakeTimer = 0.4; showToast('I massi crollano: la strada e aperta!');
    }
    return true;
  }
  return false;
}
function aquaPlugsTick(dt) {
  for (const p of aqua.plugs || []) {
    if (!p.alive) continue;
    const un = !aquaPlugLocked(p);
    if (un !== p.unlocked) { p.unlocked = un; p.mat.color.setHex(un ? 0x9fb8b2 : 0x5d706d); if (un) { sfx.playTone(300, 500, 0.3, 'triangle', 0.08); showToast('I massi si sono crepati: spaccali col piccone'); } }
    if (p.shake > 0) { p.shake -= dt; p.g.position.x = (Math.random() - 0.5) * 0.12 * (p.shake / 0.2); if (p.shake <= 0) p.g.position.x = 0; }
  }
  const room = Math.floor((state.pos.z - ABY.z) / 40), el = document.getElementById('aqua-count');
  if (el) { if (room >= 0 && room <= 3) { const n = aqua.enemies.filter(e => e.alive && e.room === room).length; el.textContent = 'STANZA ' + (room + 1) + '/4 - NEMICI RIMASTI: ' + n; el.style.display = 'block'; } else el.style.display = 'none'; }
}
function aquaMakeChest(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 0.7), aqMat(0x4a3a2a)); b.position.y = 0.3;
  const lid = new THREE.Group(); lid.position.set(0, 0.6, -0.35); const lm = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.22, 0.74), aqMat(0x4a3a2a)); lm.position.set(0, 0.11, 0.35); lid.add(lm);
  const gl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), aqEye); gl.position.y = 1.0;
  g.add(b, lid, gl); aqua.root.add(g); aqua.chests.push({ g, lid, x, z, open: false });
}

/* ------------------------------------------------------------------ nemici acquatici (occhi verdi: infettati dal fungo O.R.) */
function aqEyes(g, x, y, z, s) { [-1, 1].forEach(k => { const m = new THREE.Mesh(new THREE.SphereGeometry(s || 0.07, 6, 5), aqEye); m.position.set(k * x, y, z); g.add(m); }); }
function aqBuild(type) {
  const g = new THREE.Group(); let extra = {};
  if (type === 'sq') {          // Squamato
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), aqScale); b.scale.set(0.8, 0.55, 1.5); g.add(b);
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), aqScale); t.rotation.x = -Math.PI / 2; t.position.z = -1.15; g.add(t); aqEyes(g, 0.28, 0.12, 0.82, 0.07);
  } else if (type === 'lp') {   // Pesce Lanterna
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.2, 9, 7), aqDark); b.scale.set(1, 0.85, 1.4); g.add(b);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 1.3), aqDark); jaw.position.set(0, -0.75, 1.0); g.add(jaw);
    for (let k = 0; k < 7; k++) { const tt = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.38, 4), aqBone); tt.position.set(-0.7 + k * 0.23, -0.5, 1.6); g.add(tt); }
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), aqScale); stalk.position.set(0, 1.3, 0.9); stalk.rotation.x = 1.0; g.add(stalk);
    const lure = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), aqEye); lure.position.set(0, 1.8, 1.55); g.add(lure); extra.lure = lure; aqEyes(g, 0.5, 0.3, 1.5, 0.11);
  } else if (type === 'an') {   // Anguilla d'ossa (testa; il corpo e' fatto di segmenti nel mondo)
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 1.1), aqDark); g.add(h); aqEyes(g, 0.2, 0.12, 0.5, 0.08);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.6), aqBone); jaw.position.set(0, -0.28, 0.35); g.add(jaw);
    extra.segs = []; for (let k = 0; k < 7; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.4 - k * 0.04, 6, 5), k % 2 ? aqBone : aqDark); aqua.root.add(s); extra.segs.push(s); }
  } else {                      // Medusa O.R.
    const d = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a9a6a, transparent: true, opacity: 0.8 })); g.add(d);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.3, 6, 5), aqEye); core.position.y = 0.3; g.add(core); extra.tent = [];
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, t = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 1.5, 4), aqScale); t.position.set(Math.cos(a) * 0.6, -0.7, Math.sin(a) * 0.6); g.add(t); extra.tent.push(t); }
  }
  aqua.root.add(g); return Object.assign({ g }, extra);
}
const AQ_DEF = {
  sq: { hp: 40, rad: 0.95, bones: 3 },     // Squamato: branco di pesci-scheletro, veloci e fragili
  lp: { hp: 180, rad: 1.7, bones: 25 },    // Pesce Lanterna: imboscata, morso forte, l'esca verde e' il punto debole
  an: { hp: 120, rad: 1.0, bones: 15 },    // Anguilla d'ossa: carica in linea retta, si colpisce solo alla testa
  me: { hp: 90, rad: 1.4, bones: 10 }      // Medusa O.R.: lenta, pulsa spore e quando muore le rilascia
};
function aquaSpawn(type, x, y, z, room) {
  const def = AQ_DEF[type], m = aqBuild(type), zs = ABY.z + room * 40;
  const e = Object.assign(m, { type, hp: def.hp, max: def.hp, rad: def.rad, x, y, z, vx: 0, vy: 0, vz: 0, t: Math.random() * 6, cd: 1 + Math.random() * 2, hurtT: 0, st: 'idle', t2: 0, bit: false, ph: Math.random() * 6.28,
    ax: x, ay: y, az: z, dx: 0, dy: 0, dz: 1, room, zs, cx: ABY.x, cz: zs + 15, pulse: 1.5 + Math.random() * 2, alive: true });
  if (e.segs) e.hist = e.segs.map(() => ({ x, y, z }));
  aqua.enemies.push(e); return e;
}
function abyssSpawnEnemies() {
  const R = (i, ox, oz) => [ABY.x + ox, 0, ABY.z + i * 40 + oz], rnd = (a, b) => a + Math.random() * (b - a);
  const sq = (i, n, cxo, czo) => { for (let k = 0; k < n; k++) aquaSpawn('sq', ABY.x + cxo + rnd(-2, 2), rnd(3, 9), ABY.z + i * 40 + czo + rnd(-2, 2), i); };
  sq(0, 3, -6, 18); sq(0, 2, 7, 24); aquaSpawn('me', ABY.x + 5, 6, ABY.z + 12, 0);
  sq(1, 3, -8, 10); sq(1, 3, 8, 22); aquaSpawn('lp', ABY.x - 12, 5, ABY.z + 40 + 6, 1); aquaSpawn('an', ABY.x, 6, ABY.z + 40 + 15, 1);
  sq(2, 2, -6, 8); sq(2, 2, 6, 24); aquaSpawn('lp', ABY.x - 12, 6, ABY.z + 80 + 24, 2); aquaSpawn('lp', ABY.x + 12, 4, ABY.z + 80 + 8, 2);
  aquaSpawn('an', ABY.x - 3, 5, ABY.z + 80 + 12, 2); aquaSpawn('an', ABY.x + 3, 8, ABY.z + 80 + 20, 2); aquaSpawn('me', ABY.x - 8, 7, ABY.z + 80 + 14, 2); aquaSpawn('me', ABY.x + 9, 5, ABY.z + 80 + 18, 2);
  sq(3, 4, 0, 12); aquaSpawn('me', ABY.x + 4, 6, ABY.z + 120 + 8, 3);
}
function aquaKill(e) {
  e.alive = false; aqua.root.remove(e.g); if (e.segs) e.segs.forEach(s => aqua.root.remove(s));
  state.kills = (state.kills || 0) + 1; state.bones += AQ_DEF[e.type].bones; sfx.playNoise(0.2, 600, 0.18);
  if (e.type === 'me') {          // la medusa lascia una nuvola di spore
    const c = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0x39ff6a, transparent: true, opacity: 0.2 })); c.position.set(e.x, e.y, e.z); aqua.root.add(c);
    aqua.clouds.push({ m: c, x: e.x, y: e.y, z: e.z, t: 3, dmgT: 0 });
  }
}
function aquaHurt(d) {
  if (state.godInvincible || state.gameOver || state.dashActiveTimer > 0) return;
  if (armorParryHit('aqua', null)) return;
  state.hp = Math.max(0, state.hp - d); sfx.hurt(); state.shakeTimer = 0.2; updateHUD(); if (state.hp <= 0) triggerGameOver();
}
function aquaParried() {        // la parata dell'armatura colpisce il nemico piu' vicino
  let best = null, bd = 9; for (const e of aqua.enemies) { if (!e.alive) continue; const d = Math.hypot(e.x - state.pos.x, e.y - state.pos.y, e.z - state.pos.z); if (d < bd) { bd = d; best = e; } }
  if (best) aquaDamage(best, 70, false);
}
function aquaDamage(e, d, weak) {
  if (!e.alive) return false; e.hp -= weak ? d * 2 : d; e.hurtT = 0.12; sfx.hitBone && sfx.hitBone(false);
  if (e.hp <= 0) aquaKill(e); return true;
}
function aqHitPoint(e, out) {
  if (e.type === 'lp' && e.lure) return e.lure.getWorldPosition(out);
  return out.set(e.x, e.y, e.z);
}
const _aqP = new THREE.Vector3(), _aqL = new THREE.Vector3(), _aqD = new THREE.Vector3();
function aqLook(out) { return out.set(-Math.sin(state.yaw) * Math.cos(state.pitch), Math.sin(state.pitch), -Math.cos(state.yaw) * Math.cos(state.pitch)); }
function aquaOnMelee(dmg, reach, forward, slotId, variant, heavy) {         // i colpi del giocatore sott'acqua (spada, piccone, pugno)
  if (!aqua.active) return false;
  const P = state.pos, look = aqLook(_aqL), cands = [];
  if (aquaPlugMelee(slotId, variant, heavy, look) || aquaPodMelee(slotId, variant, heavy, look)) return true;
  for (const e of aqua.enemies) {
    if (!e.alive) continue;
    const dx = e.x - P.x, dy = e.y - (P.y - 0.2), dz = e.z - P.z, d = Math.hypot(dx, dy, dz);
    if (d > reach + e.rad) continue;
    if (d > 2.4 && (dx * look.x + dy * look.y + dz * look.z) / d < 0.5) continue;
    cands.push({ e, d });
  }
  cands.sort((a, b) => a.d - b.d); let any = false;
  cands.slice(0, 3).forEach(c => {
    const e = c.e; let weak = false;
    if (e.type === 'lp' && e.lure) {          // l'esca verde e' il punto debole: danno doppio se miri li'
      aqHitPoint(e, _aqP); _aqD.set(_aqP.x - P.x, _aqP.y - P.y, _aqP.z - P.z); const t = _aqD.dot(look); if (t > 0 && _aqD.addScaledVector(look, -t).length() < 0.9) weak = true;
    }
    if (aquaDamage(e, dmg, weak)) { any = true; e.vx += look.x * 5; e.vy += look.y * 5; e.vz += look.z * 5; }
  });
  return any;
}
function aquaEnemyTick(e, dt, P) {
  const dx = P.x - e.x, dy = (P.y - 0.3) - e.y, dz = P.z - e.z, d = Math.hypot(dx, dy, dz) || 0.001, nx = dx / d, ny = dy / d, nz = dz / d;
  e.t += dt; e.cd -= dt; e.hurtT -= dt; let tvx = 0, tvy = 0, tvz = 0, k = 3;
  if (e.type === 'sq') {
    if (e.st === 'idle') { tvx = Math.sin(e.t + e.ph) * 1.5; tvz = Math.cos(e.t * 0.8 + e.ph) * 1.5; if (d < 26) { e.st = 'circle'; e.cd = 1 + Math.random() * 2.5; } }
    else if (e.st === 'circle') {
      const a = e.ph + e.t * 0.9, tx = P.x + Math.cos(a) * 7 - e.x, ty = P.y + Math.sin(e.t * 1.3 + e.ph) * 1.2 - e.y, tz = P.z + Math.sin(a) * 7 - e.z, l = Math.hypot(tx, ty, tz) || 1;
      tvx = tx / l * 8; tvy = ty / l * 8; tvz = tz / l * 8; k = 4;
      if (e.cd <= 0 && d < 20) { e.st = 'dart'; e.t2 = 0.55; e.dx = nx; e.dy = ny; e.dz = nz; e.bit = false; }
    } else if (e.st === 'dart') {
      tvx = e.dx * 20; tvy = e.dy * 20; tvz = e.dz * 20; k = 12; e.t2 -= dt;
      if (!e.bit && d < 1.5) { e.bit = true; aquaHurt(8); }
      if (e.t2 <= 0) { e.st = 'retreat'; e.t2 = 1.1; }
    } else { tvx = -e.dx * 8; tvy = -e.dy * 8; tvz = -e.dz * 8; e.t2 -= dt; if (e.t2 <= 0) { e.st = 'circle'; e.cd = 1.5 + Math.random() * 2.5; } }
  } else if (e.type === 'lp') {
    if (e.st === 'idle') {
      tvx = (e.ax - e.x) * 1.2 + Math.sin(e.t * 0.7) * 0.6; tvy = (e.ay - e.y) * 1.2 + Math.sin(e.t) * 0.4; tvz = (e.az - e.z) * 1.2;
      if (e.lure) e.lure.scale.setScalar(1 + 0.25 * Math.sin(e.t * (d < 16 ? 7 : 2.5)));
      if (d < 13 && e.cd <= 0) { e.st = 'tell'; e.t2 = 0.9; }
    } else if (e.st === 'tell') {
      e.t2 -= dt; tvx = tvy = tvz = 0; k = 6; if (e.lure) e.lure.scale.setScalar(1.8 + 0.6 * Math.sin(e.t * 30));
      if (e.t2 <= 0) { e.st = 'lunge'; e.t2 = 0.75; e.dx = nx; e.dy = ny; e.dz = nz; e.bit = false; }
    } else if (e.st === 'lunge') {
      tvx = e.dx * 15; tvy = e.dy * 15; tvz = e.dz * 15; k = 8; e.t2 -= dt; if (e.lure) e.lure.scale.setScalar(1);
      if (!e.bit && d < 2.4) { e.bit = true; aquaHurt(30); }
      if (e.t2 <= 0) { e.st = 'back'; }
    } else {
      const bx = e.ax - e.x, by = e.ay - e.y, bz = e.az - e.z, l = Math.hypot(bx, by, bz) || 1; tvx = bx / l * 5; tvy = by / l * 5; tvz = bz / l * 5;
      if (l < 1) { e.st = 'idle'; e.cd = 3.5; }
    }
  } else if (e.type === 'an') {
    if (e.st === 'idle' || e.st === 'patrol') {
      const a = e.ph + e.t * 0.5, tx = e.cx + Math.cos(a) * 9 - e.x, ty = 5 + Math.sin(e.t * 0.9) * 2 - e.y, tz = e.cz + Math.sin(a) * 9 - e.z, l = Math.hypot(tx, ty, tz) || 1;
      tvx = tx / l * 7; tvy = ty / l * 7; tvz = tz / l * 7; k = 3;
      if (d < 24 && e.cd <= 0) { e.st = 'tell'; e.t2 = 0.7; }
    } else if (e.st === 'tell') {
      e.t2 -= dt; tvx = tvy = tvz = 0; k = 8; if (e.t2 <= 0) { e.st = 'charge'; e.t2 = 1.1; e.dx = nx; e.dy = ny; e.dz = nz; e.bit = false; }
    } else {
      tvx = e.dx * 23; tvy = e.dy * 23; tvz = e.dz * 23; k = 10; e.t2 -= dt;
      if (!e.bit && d < 1.6) { e.bit = true; aquaHurt(22); }
      if (e.t2 <= 0) { e.st = 'patrol'; e.cd = 2.5; }
    }
  } else {   // medusa
    if (d < 24) { tvx = nx * 2.4; tvy = ny * 1.2; tvz = nz * 2.4; } else { tvy = Math.sin(e.t) * 0.8; }
    k = 2; e.pulse -= dt;
    if (e.pulse <= 0) { e.pulse = 2.6; if (d < 4.6) aquaHurt(6); if (e.g) { e.g.scale.setScalar(1.3); } }
    if (e.g.scale.x > 1) e.g.scale.setScalar(Math.max(1, e.g.scale.x - dt * 0.8));
    e.tent.forEach((t, i) => { t.rotation.z = Math.sin(e.t * 3 + i) * 0.35; t.rotation.x = Math.cos(e.t * 2.5 + i) * 0.35; });
  }
  const kk = Math.min(1, dt * k); e.vx += (tvx - e.vx) * kk; e.vy += (tvy - e.vy) * kk; e.vz += (tvz - e.vz) * kk;
  e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
  e.x = Math.max(ABY.x - 14, Math.min(ABY.x + 14, e.x)); e.y = Math.max(1, Math.min(ABY.H - 1, e.y)); e.z = Math.max(e.zs + 1, Math.min(e.zs + ABY.ROOM - 1, e.z));
  const sp = Math.hypot(e.vx, e.vy, e.vz);
  if (sp > 0.3 || e.st === 'tell') { const fx = sp > 0.3 && e.st !== 'tell' ? e.vx : nx, fy = sp > 0.3 && e.st !== 'tell' ? e.vy : ny, fz = sp > 0.3 && e.st !== 'tell' ? e.vz : nz; e.g.rotation.order = 'YXZ'; e.g.rotation.y = Math.atan2(fx, fz); e.g.rotation.x = e.type === 'me' ? 0 : -Math.asin(Math.max(-1, Math.min(1, fy / (Math.hypot(fx, fy, fz) || 1)))); }
  e.g.position.set(e.x, e.y, e.z);
  if (e.hist) {      // il corpo dell'anguilla segue la testa
    let px = e.x, py = e.y, pz = e.z;
    e.segs.forEach((s, i) => { const h = e.hist[i], dx2 = px - h.x, dy2 = py - h.y, dz2 = pz - h.z, l = Math.hypot(dx2, dy2, dz2) || 1, gap = 0.85; if (l > gap) { h.x = px - dx2 / l * gap; h.y = py - dy2 / l * gap; h.z = pz - dz2 / l * gap; } s.position.set(h.x, h.y, h.z); px = h.x; py = h.y; pz = h.z; });
  }
}

/* ------------------------------------------------------------------ nuoto 3D (sostituisce il movimento a terra) */
function aquaStroke() {      // [salto] = bracciata nella direzione in cui guardi
  if (aqua.strokeCd > 0) return; aqua.strokeCd = 0.42; const look = aqLook(_aqL), v = state.vel;
  v.x += look.x * 9; v.y += look.y * 9; v.z += look.z * 9; sfx.jump && sfx.jump();
}
function aquaMove(dt, wish) {
  const v = state.vel, look = aqLook(_aqL), base = 7.5; aqua.strokeCd -= dt;
  let tx = 0, ty = 0, tz = 0;
  if (keys[KB.forward]) { tx += look.x; ty += look.y; tz += look.z; }
  if (keys[KB.back]) { tx -= look.x; ty -= look.y; tz -= look.z; }
  if (keys[KB.right]) { tx += Math.cos(state.yaw); tz -= Math.sin(state.yaw); }
  if (keys[KB.left]) { tx -= Math.cos(state.yaw); tz += Math.sin(state.yaw); }
  const tl = Math.hypot(tx, ty, tz); if (tl > 0) { tx = tx / tl * base; ty = ty / tl * base; tz = tz / tl * base; }
  if (state.dashActiveTimer > 0) {         // scatto = accelerazione (invulnerabile per la durata dello scatto, come a terra)
    if (!aqua.dashApplied) { aqua.dashApplied = true; v.x += look.x * 17; v.y += look.y * 17; v.z += look.z * 17; }
    state.dashActiveTimer -= dt; camera.fov = THREE.MathUtils.lerp(camera.fov, 96, 0.35);
  } else { aqua.dashApplied = false; camera.fov = THREE.MathUtils.lerp(camera.fov, 82, 0.18); }
  const k = Math.min(1, dt * (tl > 0 ? 1.1 : 0.9));       // l'acqua frena: la velocita' extra decade lentamente
  v.x += (tx - v.x) * k; v.y += (ty - v.y) * k; v.z += (tz - v.z) * k;
  const sp = Math.hypot(v.x, v.y, v.z);
  if (sp > base * 1.15 && (v.x * look.x + v.y * look.y + v.z * look.z) / sp < 0.5) { const f = Math.exp(-5 * dt); v.x *= f; v.y *= f; v.z *= f; }   // girare di colpo = perdi la spinta extra
  const dxE = state.pos.x - ABY_EXIT.x, dzE = state.pos.z - ABY_EXIT.z;
  if (dxE * dxE + dzE * dzE < 10) v.y += 26 * dt;                                                                                                  // corrente di risalita
  if (Math.abs(state.pos.x - ABY.x) < 3.2) { for (let i = 0; i < 3; i++) { const zf = ABY.z + i * 40 + ABY.ROOM; if (state.pos.z > zf - 1 && state.pos.z < zf + 11) v.z += 8 * dt; } }   // corrente nei tunnel
  state.onGround = false;
}

/* ------------------------------------------------------------------ palla nera (il "buco nero" sott'acqua) */
function aquaBallCast() {
  if (voidHole.cd > 0) { showToast('Buco nero: ancora ' + Math.ceil(voidHole.cd) + 's'); return; }
  const look = aqLook(new THREE.Vector3()), P = state.pos; let t = 10;
  const c = { x: P.x + look.x * t, y: Math.max(1.5, Math.min(ABY.H - 1.5, P.y + look.y * t)), z: P.z + look.z * t };
  const cand = aqua.enemies.filter(e => e.alive && Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z) <= 13).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z) - Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z)).slice(0, 10);
  if (!cand.length) { showToast('Nessun bersaglio vicino al punto: la palla nera non si apre'); return; }
  voidHole.cd = VOID_CD;
  const g = new THREE.Group(); g.position.set(c.x, c.y, c.z);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), aqVortexBlack), rim = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide })); rim.scale.setScalar(1.16); g.add(rim, core); g.scale.setScalar(0.05); scene.add(g);
  const n = cand.length;
  aqua.ball = { t: 0, c, g, n, dmg: voidDmgFor(n), released: false, T: cand.map((e, i) => ({ e, tend: voidTendril(), struck: false, start: { x: e.x, y: e.y, z: e.z }, ang: i / n * Math.PI * 2 })) };
  sfx.playTone(70, 30, 0.9, 'sawtooth', 0.12);
}
function aquaBallTick(dt) {
  const a = aqua.ball; if (!a) return; a.t += dt; const t = a.t, c = a.c;
  a.g.scale.setScalar(Math.max(0.05, t < 0.35 ? t / 0.35 : (t > 2.1 ? 1 - (t - 2.1) / 0.35 : 1)));
  _aqP.set(c.x, c.y, c.z);
  a.T.forEach((T, i) => {
    const e = T.e; if (!e.alive) { T.tend.g.visible = false; return; }
    if (t >= 0.2 && t < 2.0) {      // trascinato verso la palla e tenuto fermo
      const q = Math.min(1, (t - 0.2) / 0.9), ee = q * q * (3 - 2 * q), tx = c.x + Math.cos(T.ang) * 1.9, tz = c.z + Math.sin(T.ang) * 1.9;
      e.x = T.start.x + (tx - T.start.x) * ee; e.y = T.start.y + (c.y - T.start.y) * ee; e.z = T.start.z + (tz - T.start.z) * ee; e.vx = e.vy = e.vz = 0; e.g.position.set(e.x, e.y, e.z); e.cd = Math.max(e.cd, 0.3); e.st = e.st === 'dart' || e.st === 'lunge' || e.st === 'charge' ? 'patrol' : e.st;
    }
    if (t >= 0.2 && t < 2.1) { aqHitPoint(e, _aqD); T.tend.g.visible = true; voidTendrilSet(T.tend, _aqP, _aqD, t >= 1.2 && t < 1.6 ? 0.2 : 0.11); } else T.tend.g.visible = false;
    if (!T.struck && t >= 1.2 + i * 0.05) { T.struck = true; aquaDamage(e, a.dmg, false); sfx.slam(); }
  });
  if (!a.released && t >= 2.0) { a.released = true; a.T.forEach(T => { const e = T.e; if (!e.alive) return; const dx = e.x - c.x, dy = e.y - c.y, dz = e.z - c.z, l = Math.hypot(dx, dy, dz) || 1; e.vx = dx / l * 9; e.vy = dy / l * 9; e.vz = dz / l * 9; }); sfx.slam(); }
  if (t >= 2.45) aquaBallClear();
}
function aquaBallClear() { const a = aqua.ball; if (!a) return; scene.remove(a.g); a.T.forEach(T => scene.remove(T.tend.g)); aqua.ball = null; }

/* ------------------------------------------------------------------ entrare e uscire */
function aquaNearVortex() { return state.mine && aqua.vortexOpen && Math.hypot(state.pos.x - (ABY_IN.x + 0.4), state.pos.z - ABY_IN.z) < 3.6 && state.pos.y - 1.75 > -1.5; }
function aquaInteract() {
  if (aqua.active) {
    for (const c of aqua.chests) if (!c.open && Math.hypot(state.pos.x - c.x, state.pos.z - c.z) < 3.0 && Math.abs(state.pos.y - 1.5) < 3.5) { c.open = true; c.lid.rotation.x = -1.2; plateCount += 25; sfx.buy(); updateHUD(); showToast('Cassa sommersa: +25 lastre di metallo'); return true; }
    return false;
  }
  if (!aquaNearVortex()) return false;
  aquaEnter(false); return true;
}
function aquaPromptText() {
  if (aqua.active) { for (const c of aqua.chests) if (!c.open && Math.hypot(state.pos.x - c.x, state.pos.z - c.z) < 3.0) return 'APRI LA CASSA'; return null; }
  return aquaNearVortex() ? 'SALTA NEL VORTICE (o premi qui)' : null;
}
function aquaEnter(force) {
  if (!force) {
    if (state.isNight) { showToast('Il vortice e inerte di notte... torna di giorno'); return; }
    if (boss.active || shadow.active || labFightActive()) { showToast('Non ora'); return; }
  }
  abyssBuild(); wipeMinions();
  aqua.active = true; aqua.visited = true; aqua.root.visible = true; aqua.dashApplied = false; aqua.strokeCd = 0;
  scene.background.setHex(0x062a2e); scene.fog.color.setHex(0x0b4a4c); scene.fog.density = 0.03;
  ambientLight.color.setHex(0x6fe0c8); ambientLight.intensity = 0.9; sunLight.intensity = 0; if (typeof moonLight !== 'undefined') moonLight.intensity = 0;
  state.pos.set(ABY.x, 8, ABY.z + 4); state.vel.set(0, 0, 0); state.yaw = Math.PI; state.pitch = 0;
  document.getElementById('aqua-tint').style.display = 'block'; sfx.playNoise(0.8, 200, 0.3);
  showToast("L'ABISSO VERDE: salta per nuotare dove guardi, scatta per accelerare");
}
function aquaExit() {
  aquaBallClear(); aqua.active = false; if (aqua.root) aqua.root.visible = false; document.getElementById('aqua-tint').style.display = 'none';
  exitMine();                                                   // ripristina l'ambiente della superficie
  state.pos.set(LAKE.x + 3, 1.75, LAKE.z); state.vel.set(0, 8, 0); state.yaw = 0; state.pitch = 0;   // sputato dal lago iniziale, vicino alla torre
  shadowFlash(); wipeMinions();
  if (!aqua.skipUsed) {
    aqua.skipUsed = true;
    if (!state.isNight && state.waveNumber <= WAVE_LIMIT - 2) { state.waveNumber++; setPhase(false); showToast('Hai perso il senso del tempo: la notte e gia passata...'); }
  } else showToast('Sei riemerso nel lago vicino alla torre');
}

/* ------------------------------------------------------------------ aggiornamento per frame */
(function buildAquaTint() {
  const cnt = document.createElement('div'); cnt.id = 'aqua-count'; cnt.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:45;display:none;color:#bfe9ff;font-size:22px;letter-spacing:2px;text-shadow:2px 2px 0 #000;pointer-events:none;'; document.body.appendChild(cnt);
  const d = document.createElement('div'); d.id = 'aqua-tint'; d.style.cssText = 'position:fixed;inset:0;background:radial-gradient(ellipse at center, rgba(20,120,110,0.10) 40%, rgba(5,60,60,0.45) 100%);pointer-events:none;z-index:40;display:none;'; document.body.appendChild(d);
  const menu = document.getElementById('dave-talk-menu'), back = document.getElementById('btn-dave-back-2');
  if (menu && back) {
    const b = document.createElement('button'); b.className = 'retro-btn small'; b.id = 'btn-talk-breath'; b.style.cssText = 'display:none;color:#6fe0c8;border-color:#6fe0c8;';
    b.textContent = '"Come fai a respirare sott\'acqua?"';
    b.addEventListener('click', () => { daveDialogueEl.textContent = '"...Ci ho pensato anche io. Quell\'elmetto sembra cosi stretto che forse davvero tiene fuori l\'acqua. Non ne ho idea nemmeno io."'; });
    menu.insertBefore(b, back);
  }
})();
function updateAbyss(dt) {
  const vb = document.getElementById('btn-talk-breath'); if (vb) vb.style.display = 'block';
  if (!aqua.vortexOpen && aqua.pile.length && aqua.pile.every(r => !r.alive)) aquaOpenVortex();
  if (aqua.vortexOpen) aqua.rings.forEach((r, i) => { r.rotation.z += dt * (1.2 + i * 0.6) * (i % 2 ? -1 : 1); });
  if (!aqua.active) { if (state.mine && aqua.vortexOpen && !state.paused && !state.gameOver && Math.hypot(state.pos.x - (ABY_IN.x + 0.4), state.pos.z - ABY_IN.z) < 2.2 && state.pos.y - 1.75 > -1.5) aquaEnter(false); const ce = document.getElementById('aqua-count'); if (ce) ce.style.display = 'none'; return; }
  const P = state.pos; aqua.t += dt; aquaPlugsTick(dt); aquaPodTick(dt);
  P.y = Math.max(1.75, Math.min(ABY.H - 0.9, P.y)); aqua.wipeT -= dt; if (aqua.wipeT <= 0) { aqua.wipeT = 3; if (skeletons.length) wipeMinions(); }
  aquaBallTick(dt);
  for (const e of aqua.enemies) if (e.alive) aquaEnemyTick(e, dt, P);
  for (let i = aqua.clouds.length - 1; i >= 0; i--) {             // nuvole di spore: veleno nel tempo
    const c = aqua.clouds[i]; c.t -= dt; c.dmgT -= dt; c.m.material.opacity = 0.2 * Math.min(1, c.t / 1);
    if (c.dmgT <= 0 && Math.hypot(P.x - c.x, P.y - c.y, P.z - c.z) < 3.6) { c.dmgT = 0.5; aquaHurt(2); }
    if (c.t <= 0) { aqua.root.remove(c.m); aqua.clouds.splice(i, 1); }
  }
  aqua.bubbles.forEach((b, i) => { b.position.y += dt * (0.8 + (i % 5) * 0.25); if (b.position.y > P.y + 7 || b.position.y > ABY.H - 0.3 || Math.hypot(b.position.x - P.x, b.position.z - P.z) > 14) b.position.set(P.x + (Math.random() - 0.5) * 18, Math.max(0.3, P.y - 4 - Math.random() * 3), P.z + (Math.random() - 0.5) * 18); });
  if (Math.hypot(P.x - ABY_EXIT.x, P.z - ABY_EXIT.z) < 3.2 && P.y > ABY.H - 1.8) aquaExit();         // risalita completata
}

/* ------------------------------------------------------------------ nuova partita e godmenu */
function aquaReset() {
  aquaBallClear(); aqua.active = false; if (aqua.root) aqua.root.visible = false;
  aquaPodSync();
  const t = document.getElementById('aqua-tint'); if (t) t.style.display = 'none';
  aqua.vortexOpen = false; if (aqua.vortex) aqua.vortex.visible = false; aqua.skipUsed = false; aqua.visited = false;
  if (aqua.root) { aqua.enemies.forEach(e => { aqua.root.remove(e.g); if (e.segs) e.segs.forEach(s => aqua.root.remove(s)); }); aqua.enemies.length = 0; aqua.clouds.forEach(c => aqua.root.remove(c.m)); aqua.clouds.length = 0; aqua.chests.forEach(c => { c.open = false; c.lid.rotation.x = 0; }); (aqua.plugs || []).forEach(p => { if (!p.alive) { aqua.root.add(p.g); colliders.push(p.col); p.alive = true; } p.hp = AQ_PLUG_HP; p.unlocked = false; p.mat.color.setHex(0x5d706d); }); abyssSpawnEnemies(); }
}
function abyGodGo() { if (!state.mine) enterMine(true); state.pos.set(205.4, 1.95, ABY_IN.z); state.vel.set(0, 0, 0); state.yaw = -Math.PI / 2; state.pitch = 0; if (state.godMenuOpen) toggleGodmodePanel(); }
function abyGodEnter() { if (!state.mine) enterMine(true); aquaOpenVortex(); if (aqua.active) return; aquaEnter(true); if (state.godMenuOpen) toggleGodmodePanel(); }
document.getElementById('god-aby-go').addEventListener('click', abyGodGo);
document.getElementById('god-aby-enter').addEventListener('click', abyGodEnter);
