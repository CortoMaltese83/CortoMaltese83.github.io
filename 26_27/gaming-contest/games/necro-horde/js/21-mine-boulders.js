'use strict';
/* === 21-mine-boulders.js - Massi dell'entrata (in fila, vanno distrutti TUTTI) e rocce della miniera distruttibili === */
/* ==========================================================================
   MASSI DELL'ENTRATA
   Una gola di roccia lunga 10 m davanti all'entrata, riempita da 5 grandi massi in fila:
   per arrivare alla porta bisogna distruggerli tutti, uno dopo l'altro (col piccone).
   ROCCE DELLA MINIERA
   Ogni masso/roccia/pietra della miniera (non i muri) si spacca con i picconi, come quelli fuori.
   ========================================================================== */
const BOULDER_CENTER = { x: 0, z: -40.5 };   // centro della porta della miniera
const BOULDER_HP = 7.5;                      // 8 colpi leggeri col piccone di ossa
const PICK_ROCK_POWER = { pick_base: 1, pick_coal: 1.5, pick_cu: 2, pick_cube: 2.5, pick_crystal: 3 };
const mineBoulders = [];
let boulderHintShown = false;

function boulderNoise(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function makeBoulderGeometry(seed) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.8 + boulderNoise(Math.round(x * 50) + seed, Math.round(y * 50), Math.round(z * 50)) * 0.4;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

(function buildBoulders() {
  // --- la gola: due pareti di roccia alte 7 m (non si scavalcano) ---
  const wallTex = textures.stone.clone(); wallTex.repeat.set(3, 2); wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.needsUpdate = true;
  const wallMat = applyPS1Shader(new THREE.MeshLambertMaterial({ map: wallTex, color: 0xcfcac2 }));
  const GZ0 = -40.5, GZ1 = -30.5, GW = 1.6, GT = 3.0;
  [-1, 1].forEach(sd => {
    const x = sd * (GW + GT / 2), z = (GZ0 + GZ1) / 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(GT, 7.2, GZ1 - GZ0), wallMat); w.position.set(x, 3.6, z); scene.add(w);
    addBoxCollider(x, z, GT, GZ1 - GZ0);
    for (let i = 0; i < 6; i++) {   // massi decorativi sulla cima e lungo il bordo esterno
      const r = 0.9 + Math.random() * 1.1, m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), wallMat);
      m.position.set(x + sd * (0.4 + Math.random() * 1.2), 7.0 + Math.random() * 0.6, GZ0 + 0.8 + i * 1.7 + Math.random() * 0.8); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); scene.add(m);
    }
  });
  // --- i 5 massi in fila ---
  const N = 5;
  for (let i = 0; i < N; i++) {
    const z = GZ0 + 1.1 + i * 1.85, x = (i % 2 ? 0.25 : -0.2);
    const mat = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.stone, color: 0xb4b4b4 }));
    const mesh = new THREE.Mesh(makeBoulderGeometry(i * 17), mat);
    const sx = 1.95 + (i % 3) * 0.1, sy = 1.75 + (i % 2) * 0.25, sz = 1.2 + (i % 2) * 0.12;
    mesh.scale.set(sx, sy, sz); mesh.position.set(x, sy * 0.8, z); mesh.rotation.set(0.12 * (i - 2), i * 1.3, 0.1 * (2 - i));
    scene.add(mesh);
    addBoxCollider(0, z, 3.8, 2.1);
    mineBoulders.push({ mesh, mat, col: colliders[colliders.length - 1], x, z, r: 1.7, hp: BOULDER_HP, alive: true, baseScale: new THREE.Vector3(sx, sy, sz), baseY: sy * 0.8, shake: 0 });
  }
})();

function boulderAlive() { return mineBoulders.some(b => b.alive); }

function resetBoulders() {
  for (const b of mineBoulders) {
    b.alive = true; b.hp = BOULDER_HP; b.shake = 0;
    b.mesh.visible = true; b.mesh.scale.copy(b.baseScale); b.mesh.position.set(b.x, b.baseY, b.z);
    b.mat.color.setHex(0xb4b4b4);
    if (colliders.indexOf(b.col) === -1) colliders.push(b.col);
  }
  for (const r of mineBreakables) {
    r.alive = true; r.hp = r.maxHp; r.shake = 0; r.mesh.visible = true; r.mesh.scale.copy(r.base); r.mesh.position.y = r.by;
    if (r.col && colliders.indexOf(r.col) === -1) colliders.push(r.col);
    if (mineRocks.indexOf(r.mesh) === -1) mineRocks.push(r.mesh);
  }
}

// Un colpo di mischia: il piccone danneggia il masso/roccia piu' vicino davanti a te; le altre armi no.
function boulderSwing(slotId, variant, wasHeavy, forward) {
  const REACH = 4.4, fx = forward.x, fz = forward.z, fl = Math.hypot(fx, fz) || 1;
  let best = null, bd = 1e9, kind = 0;
  const consider = (o, k) => {
    const dx = o.x - state.pos.x, dz = o.z - state.pos.z, dist = Math.hypot(dx, dz);
    if (dist - o.r * 1.1 > REACH || dist > bd) return;
    if ((dx * fx + dz * fz) / (dist * fl) < 0.5) return;
    if (Math.abs(state.pos.y - 1.75 - (o.baseY !== undefined ? 0 : 0)) > 4) return;
    best = o; bd = dist; kind = k;
  };
  for (const b of mineBoulders) if (b.alive) consider(b, 1);
  if (state.mine) for (const r of mineBreakables) if (r.alive) consider(r, 2);
  if (!best) return;
  if (slotId !== 'pick_slot') {
    sfx.deflectArrow();
    if (!boulderHintShown) { boulderHintShown = true; showToast('Serve un piccone per spaccare le rocce!'); }
    return;
  }
  const power = (PICK_ROCK_POWER[variant.id] || 1) * (wasHeavy ? 2 : 1);
  best.hp -= power; best.shake = 0.18;
  const maxHp = kind === 1 ? BOULDER_HP : best.maxHp, frac = Math.max(0, best.hp / maxHp);
  if (kind === 1) {
    best.mat.color.setHex(frac > 0.66 ? 0xb4b4b4 : frac > 0.33 ? 0x988f86 : 0x7a6c60);
    const s = 1 - (1 - frac) * 0.14; best.mesh.scale.set(best.baseScale.x * s, best.baseScale.y * s, best.baseScale.z * s);
  } else { const s = 1 - (1 - frac) * 0.18; best.mesh.scale.set(best.base.x * s, best.base.y * s, best.base.z * s); }
  const hp = new THREE.Vector3(best.x - (best.x - state.pos.x) * 0.25, (kind === 1 ? best.baseY : best.by) + 0.4, best.z - (best.z - state.pos.z) * 0.25);
  spawnChips(hp, chipRock, wasHeavy ? 8 : 5, 4);
  sfx.playNoise(0.1, 700, 0.22); sfx.playTone(150, 55, 0.09, 'square', 0.12);
  state.shakeTimer = Math.max(state.shakeTimer || 0, 0.08);
  if (best.hp <= 0) breakBoulder(best, kind);
}

function breakBoulder(b, kind) {
  b.alive = false; b.mesh.visible = false;
  const i = colliders.indexOf(b.col); if (i !== -1) colliders.splice(i, 1);
  if (kind === 2) { const j = mineRocks.indexOf(b.mesh); if (j !== -1) mineRocks.splice(j, 1); }
  spawnChips(new THREE.Vector3(b.x, (kind === 1 ? b.baseY : b.by) + 0.5, b.z), chipRock, kind === 1 ? 22 : 12, kind === 1 ? 7 : 6);
  sfx.slam(); state.shakeTimer = kind === 1 ? 0.3 : 0.15;
  if (kind === 1) { const left = mineBoulders.filter(x => x.alive).length; showToast(left ? `Masso spaccato! Ne restano ${left}` : 'L\'entrata della miniera e libera!'); }
}

function updateBoulders(dt) {
  for (const b of mineBoulders) {
    if (!b.alive || b.shake <= 0) continue;
    b.shake -= dt; b.mesh.position.x = b.x + (Math.random() - 0.5) * 0.12 * (b.shake / 0.18); if (b.shake <= 0) b.mesh.position.x = b.x;
  }
  if (state.mine) for (const r of mineBreakables) {
    if (!r.alive || r.shake <= 0) continue;
    r.shake -= dt; r.mesh.position.y = r.by + (Math.random() - 0.5) * 0.06 * (r.shake / 0.18); if (r.shake <= 0) r.mesh.position.y = r.by;
  }
}
