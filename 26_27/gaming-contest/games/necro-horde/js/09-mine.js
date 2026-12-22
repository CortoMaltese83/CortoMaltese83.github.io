'use strict';
/* === 09-mine.js - Miniera grande === */
/* ===== MINIERA GRANDE (griglia di celle 4m, x 120..312, z -56..56) ===== */
const MC = 4, MX0 = 120, MZ0 = -56, MW = 48, MH = 30;
const mineGrid = Array.from({ length: MH }, () => Array(MW).fill('#'));
const mineChests = [], mineStals = [], mineSpawns = [], mineTorchLights = [], mineRocks = [], mineProps = [];
const mineBreakables = [];   // rocce che i picconi possono distruggere (vedi 21-mine-boulders.js)
function regBreakable(mesh, col, x, z, size) { mineBreakables.push({ mesh, col: col || null, x, z, r: Math.max(0.45, size), hp: 1.5 + size * 2.2, maxHp: 1.5 + size * 2.2, alive: true, base: mesh.scale.clone(), by: mesh.position.y, shake: 0 }); }
function inLabCell(c, r) { return c >= 1 && c <= 8 && r >= 19 && r <= 27; }
let mineSaved = null, mineSpawnT = 20, mineStalT = 3;
const cx_ = c => MX0 + (c + 0.5) * MC, cz_ = r => MZ0 + (r + 0.5) * MC;
function mineLakeDepth(x, z) {
  const c = Math.floor((x - MX0) / MC), r = Math.floor((z - MZ0) / MC);
  if (c < 0 || r < 0 || c >= MW || r >= MH || mineGrid[r][c] !== 'L') return 0;
  let best = 99;
  for (let rr = r - 6; rr <= r + 6; rr++) for (let cc = c - 6; cc <= c + 6; cc++) {
    if (rr < 0 || cc < 0 || rr >= MH || cc >= MW || mineGrid[rr][cc] === 'L') continue;
    const dx = Math.max(MX0 + cc * MC - x, 0, x - (MX0 + (cc + 1) * MC)), dz = Math.max(MZ0 + rr * MC - z, 0, z - (MZ0 + (rr + 1) * MC));
    best = Math.min(best, Math.hypot(dx, dz));
  }
  return -Math.min(3, best * 4);
}
function mineFloorAt(x, z) { return Math.max(mineLakeDepth(x, z), -0.75); }
(function buildMine() {
  const rect = (c0, r0, c1, r1, ch) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) mineGrid[r][c] = ch; };
  rect(1, 11, 7, 16, '.'); rect(8, 13, 17, 13, '.');                       // ingresso + tunnel
  rect(18, 6, 31, 20, '.'); rect(21, 9, 28, 17, 'L');                      // caverna con lago enorme
  rect(32, 13, 41, 13, 'S'); rect(42, 8, 46, 18, '.');                     // tunnel con stalattiti -> sala parkour
  rect(24, 5, 24, 5, '.'); rect(15, 1, 33, 4, '.'); rect(16, 3, 32, 3, 'S'); // ramo nord (stalattiti)
  rect(24, 21, 24, 22, '.'); rect(10, 23, 40, 26, '.'); rect(16, 24, 34, 25, 'L'); // ramo sud con lago lungo
  rect(4, 17, 4, 18, '.'); rect(1, 19, 8, 24, '.'); rect(3, 25, 6, 25, '.'); rect(3, 26, 6, 27, '.'); // laboratorio O.R. (corridoio, sala, muro da sfondare, stanza della ricompensa)
  [[43, 10], [45, 10], [44, 12], [43, 15], [45, 15], [44, 17], [17, 2], [20, 1], [23, 4], [27, 4], [30, 2], [12, 24], [38, 24]].forEach(([c, r]) => { mineGrid[r][c] = 'b'; });
  [[46, 9, 40], [16, 1, 70], [11, 26, 90]].forEach(([c, r, b]) => { mineGrid[r][c] = '.'; const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.8), new THREE.MeshLambertMaterial({ color: 0x8a5a2b })); m.position.set(cx_(c), 0.35, cz_(r)); scene.add(m); mineChests.push({ mesh: m, x: cx_(c), y: 0, z: cz_(r), bones: b, opened: false }); });
  [[19, 7], [30, 19], [44, 17], [30, 3], [18, 4], [14, 24], [38, 26], [36, 13], [19, 19], [32, 8]].forEach(([c, r]) => mineSpawns.push({ x: cx_(c), z: cz_(r) }));

  const rock = new THREE.MeshLambertMaterial({ color: 0x77695c }), floorM = new THREE.MeshLambertMaterial({ color: 0x54483d });
  const bx = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || rock); o.position.set(x, y, z); scene.add(o); return o; };
  const at = (c, r) => (r < 0 || c < 0 || r >= MH || c >= MW) ? '#' : mineGrid[r][c];
  const nearOpen = (c, r) => { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (at(c + dc, r + dr) !== '#') return true; return false; };
  const runs = (r, test, fn) => { let c = 0; while (c < MW) { if (!test(c, r)) { c++; continue; } let e = c; while (e + 1 < MW && test(e + 1, r)) e++; fn(c, e); c = e + 1; } };
  for (let r = 0; r < MH; r++) {
    runs(r, (c, rr) => at(c, rr) !== '#' && at(c, rr) !== 'L', (c0, c1) => bx((c1 - c0 + 1) * MC, 0.2, MC, MX0 + (c0 + c1 + 1) * MC / 2, -0.1, cz_(r), floorM));
    runs(r, (c, rr) => at(c, rr) === '#' && nearOpen(c, rr), (c0, c1) => { const w = (c1 - c0 + 1) * MC, x = MX0 + (c0 + c1 + 1) * MC / 2; mineRocks.push(bx(w, 6.9, MC, x, 3.2, cz_(r))); addBoxCollider(x, cz_(r), w, MC); });
    runs(r, (c, rr) => at(c, rr) === 'L', (c0, c1) => {
      const w = (c1 - c0 + 1) * MC, x = MX0 + (c0 + c1 + 1) * MC / 2;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, MC), new THREE.MeshLambertMaterial({ color: 0x1f5c7a, transparent: true, opacity: 0.82 }));
      pl.rotation.x = -Math.PI / 2; pl.position.set(x, -0.05, cz_(r)); scene.add(pl);
      addBoxCollider(x, cz_(r), w, MC, { so: true });
    });
  }
  // fondale del lago in pendenza (stessa funzione usata per il giocatore)
  const pos = [], SUB = 4, st = MC / SUB;
  for (let r = 0; r < MH; r++) for (let c = 0; c < MW; c++) if (mineGrid[r][c] === 'L') {
    const x0 = MX0 + c * MC, z0 = MZ0 + r * MC;
    for (let i = 0; i < SUB; i++) for (let j = 0; j < SUB; j++) {
      const xa = x0 + i * st, za = z0 + j * st, P = (x, z) => [x, mineLakeDepth(x, z) - 0.02, z];
      pos.push(...P(xa, za), ...P(xa, za + st), ...P(xa + st, za), ...P(xa + st, za), ...P(xa, za + st), ...P(xa + st, za + st));
    }
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.computeVertexNormals();
  scene.add(new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ color: 0x6f6650, side: THREE.DoubleSide })));
  for (let n = 0, tries = 0; n < 16 && tries < 500; tries++) {   // rocce nei laghi
    const x = MX0 + Math.random() * MW * MC, z = MZ0 + Math.random() * MH * MC;
    if (mineLakeDepth(x, z) > -2.6) continue;
    const rr = 0.7 + Math.random() * 0.9, m = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), rock);
    m.position.set(x, rr * 0.45 - 0.3, z); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); scene.add(m);
    addBoxCollider(x, z, rr * 1.5, rr * 1.5); regBreakable(m, colliders[colliders.length - 1], x, z, rr); n++;
  }
  const corridor = (c, r) => (at(c - 1, r) === '#' && at(c + 1, r) === '#') || (at(c, r - 1) === '#' && at(c, r + 1) === '#');
  const ceilH = (c, r) => corridor(c, r) ? 4.0 : 5.2 + ((c * 5 + r * 11) % 7) * 0.18;
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rk = (x, y, z, sx, sy, sz, ry) => { const m = new THREE.Mesh(rockGeo, rock); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(Math.random() * 0.6, ry, Math.random() * 0.6); scene.add(m); mineRocks.push(m); return m; };
  for (let r = 0; r < MH; r++) for (let c = 0; c < MW; c++) if (at(c, r) !== '#') mineRocks.push(bx(MC + 0.1, 0.6, MC + 0.1, cx_(c), ceilH(c, r) + 0.3, cz_(r)));               // soffitto
  // blocchi parkour, stalagmiti, stalattiti che cadono
  for (let r = 0; r < MH; r++) for (let c = 0; c < MW; c++) {
    const ch = mineGrid[r][c];
    if (ch === 'b') { const h = 1.0 + ((c * 7 + r * 13) % 5) * 0.4; bx(3.2, h, 3.2, cx_(c), h / 2, cz_(r)); addBoxCollider(cx_(c), cz_(r), 3.2, 3.2, { h }); }
    else if (ch === 'S') for (let k = 0; k < 2; k++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 5), new THREE.MeshLambertMaterial({ color: 0x5a5a62 }));
      m.rotation.x = Math.PI; const x = cx_(c) + (Math.random() - 0.5) * 2.5, z = cz_(r) + (Math.random() - 0.5) * 2.5;
      m.position.set(x, ceilH(c, r) - 1.2, z); scene.add(m); mineStals.push({ mesh: m, x, st: 'hang', t: 0, vy: 0 });
    }
    else if (ch === '.' && !inLabCell(c, r) && Math.random() < 0.05) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8 + Math.random() * 1.5, 5), rock); m.position.set(cx_(c) + 1, 1, cz_(r) + 1); scene.add(m); addBoxCollider(cx_(c) + 1, cz_(r) + 1, 0.6, 0.6); regBreakable(m, colliders[colliders.length - 1], cx_(c) + 1, cz_(r) + 1, 0.7); }
  }
  // arco di uscita + luci
  bx(0.35, 3.4, 0.35, 125.4, 1.7, -1.7, matWood); bx(0.35, 3.4, 0.35, 125.4, 1.7, 1.7, matWood); bx(0.4, 0.35, 4, 125.4, 3.5, 0, matWood);
  const post = (x, z, h = 3.6) => bx(0.3, h, 0.3, x, h / 2, z, matWood);
  [[8, 17], [32, 41]].forEach(([c0, c1]) => { for (let c = c0 + 1; c <= c1; c += 2) { const h = ceilH(c, 13); post(cx_(c), cz_(13) - 1.75, h); post(cx_(c), cz_(13) + 1.75, h); bx(0.35, 0.3, 4, cx_(c), h - 0.12, cz_(13), matWood); } });
  const lastCol = () => colliders[colliders.length - 1];
  const scaffold = (x, z) => {
    const ms = [bx(4, 0.2, 3, x, 1.6, z, matDarkWood), bx(0.9, 0.9, 0.9, x + 1, 2.15, z, matDarkWood), bx(0.2, 2.4, 0.2, x - 1.8, 1.1, z + 1.3, matWood)];
    ms[2].rotation.z = 0.7; addBoxCollider(x, z, 4, 3, { h: 1.7 }); const col = lastCol();
    [[-1.8, -1.3], [1.8, -1.3], [-1.8, 1.3], [1.8, 1.3]].forEach(([dx, dz]) => ms.push(post(x + dx, z + dz, 1.6)));
    mineProps.push({ meshes: ms, x, z, hp: 140, col });
  };
  scaffold(cx_(5), cz_(11) + 0.4); scaffold(cx_(19), cz_(8));
  const wallDir = (c, r) => [[0, -1], [0, 1], [-1, 0], [1, 0]].find(([dc, dr]) => at(c + dc, r + dr) === '#');
  const chestCells = new Set([[46, 9], [16, 1], [11, 26]].map(a => a.join(',')));
  for (let r = 0; r < MH; r++) for (let c = 0; c < MW; c++) {
    if (at(c, r) !== '.' || chestCells.has(c + ',' + r)) continue;
    const wd = wallDir(c, r); if (!wd || Math.random() > (c < 8 ? 0.5 : 0.1)) continue;
    const x = cx_(c) + wd[0] * 1.4 + (Math.random() - 0.5) * (wd[0] ? 0.4 : 2), z = cz_(r) + wd[1] * 1.4 + (Math.random() - 0.5) * (wd[1] ? 0.4 : 2), k = Math.random();
    if (k < 0.4) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 8), matWood); b.position.set(x, 0.45, z); scene.add(b); addBoxCollider(x, z, 0.8, 0.8, { h: 0.9 }); mineProps.push({ meshes: [b], x, z, hp: 45, col: lastCol() }); }
    else if (k < 0.75) { const b = bx(0.9, 0.9, 0.9, x, 0.45, z, matDarkWood); addBoxCollider(x, z, 0.9, 0.9, { h: 0.9 }); mineProps.push({ meshes: [b], x, z, hp: 45, col: lastCol() }); }
    else { const ms = [bx(1.6, 0.1, 0.9, x, 0.8, z, matWood)]; [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]].forEach(([dx, dz]) => ms.push(bx(0.1, 0.8, 0.1, x + dx, 0.4, z + dz, matWood))); addBoxCollider(x, z, 1.6, 0.9, { h: 0.85 }); mineProps.push({ meshes: ms, x, z, hp: 60, col: lastCol() }); }
  }
  // rocce che sporgono dai muri (forme irregolari), massi in mezzo alle sale, rocce sul soffitto
  for (let r = 0; r < MH; r++) for (let c = 0; c < MW; c++) {
    const ch = at(c, r); if (ch === '#' || ch === 'L' || chestCells.has(c + ',' + r)) continue;
    const wd = wallDir(c, r), cor = corridor(c, r);
    if (wd && !inLabCell(c, r) && Math.random() < (cor ? 0.5 : 0.75)) {
      const n = cor ? 1 : 1 + ((Math.random() * 2) | 0);
      for (let k = 0; k < n; k++) {
        const sx = cor ? 0.3 + Math.random() * 0.35 : 0.9 + Math.random() * 1.0, sy = cor ? sx : 0.8 + Math.random() * 1.1;
        const off = MC / 2 - 0.35 - Math.random() * 0.5, lat = (Math.random() - 0.5) * (MC - 1.5);
        const x = cx_(c) + wd[0] * off + (wd[0] ? 0 : lat), z = cz_(r) + wd[1] * off + (wd[1] ? 0 : lat);
        const rm = rk(x, sy * 0.55 - 0.1, z, sx, sy, sx, Math.random() * 6);
        if (!cor) addBoxCollider(x, z, sx * 1.5, sx * 1.5, sy >= 1.1 ? {} : { h: sy });
        regBreakable(rm, cor ? null : colliders[colliders.length - 1], x, z, Math.max(sx, sy));
      }
    }
    if (!cor && c > 7 && !inLabCell(c, r) && ch === '.' && Math.random() < 0.15) {
      const sx = 0.9 + Math.random() * 0.7, sy = 0.7 + Math.random() * 1.0, x = cx_(c) + (Math.random() - 0.5) * 1.5, z = cz_(r) + (Math.random() - 0.5) * 1.5;
      const rm2 = rk(x, sy * 0.55 - 0.1, z, sx, sy, sx, Math.random() * 6); addBoxCollider(x, z, sx * 1.5, sx * 1.5, sy >= 1.1 ? {} : { h: sy }); regBreakable(rm2, colliders[colliders.length - 1], x, z, Math.max(sx, sy));
    }
  }
  for (let i = 0; i < 150; i++) {
    const c = (Math.random() * MW) | 0, r = (Math.random() * MH) | 0; if (at(c, r) === '#' || at(c, r) === 'L') continue;
    const sz = 0.5 + Math.random() * 0.8; rk(cx_(c) + (Math.random() - 0.5) * MC, ceilH(c, r) - 0.1, cz_(r) + (Math.random() - 0.5) * MC, sz, sz * 0.8, sz, Math.random() * 6);
  }
  // torce a muro: solo alcune hanno luce, il resto della miniera resta buio
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
  const torchAt = (c, r, dir, lit) => {
    const dx = { W: -1, E: 1, N: 0, S: 0 }[dir], dz = { N: -1, S: 1, W: 0, E: 0 }[dir];
    const x = cx_(c) + dx * (MC / 2 - 0.2), z = cz_(r) + dz * (MC / 2 - 0.2);
    bx(0.12, 0.9, 0.12, x, 2.4, z, matWood);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 5), flameMat); f.position.set(x, 3.05, z); scene.add(f);
    if (lit) { const l = new THREE.PointLight(0xff9a3c, 1.4, 15, 1.3); l.position.set(x - dx * 0.4, 3.2, z - dz * 0.4); scene.add(l); mineTorchLights.push(l); }
  };
  [[1, 12, 'W'], [1, 15, 'W'], [9, 13, 'N'], [20, 6, 'N'], [30, 6, 'N'], [46, 8, 'N'], [16, 1, 'N'], [11, 26, 'S']].forEach(([c, r, d]) => torchAt(c, r, d, true));
  [[46, 18, 'S'], [32, 1, 'N'], [33, 13, 'S'], [22, 20, 'S']].forEach(([c, r, d]) => torchAt(c, r, d, false));
})();

const dents = [], digRay = new THREE.Raycaster(), dentGeo = new THREE.SphereGeometry(1, 8, 6);
const dentMat = new THREE.MeshLambertMaterial({ color: 0x15100c }), chipRock = new THREE.MeshLambertMaterial({ color: 0x8a7c6e }), chipWood = new THREE.MeshLambertMaterial({ color: 0x7a5530 });
const DIG = { pick_base: 0.05, pick_coal: 0.2, pick_cu: 0.3, pick_cube: 0.42, pick_crystal: 0.7 };
function spawnChips(pos, mat, n, spd) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), mat); m.position.copy(pos); scene.add(m);
    boneDebris.push({ mesh: m, vel: new THREE.Vector3((Math.random() - 0.5) * spd, 2 + Math.random() * spd * 0.6, (Math.random() - 0.5) * spd), rotVel: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0), life: 1.2 });
  }
}
function clearDents() { dents.splice(0).forEach(d => d.meshes.forEach(m => scene.remove(m))); }
function tryDig(variant) {
  const d = DIG[variant.id]; if (!d || !state.mine) return;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  digRay.set(camera.getWorldPosition(new THREE.Vector3()), dir); digRay.far = 4.2;
  const hit = digRay.intersectObjects(mineRocks, false)[0]; if (!hit) return;
  const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
  let e = dents.find(q => q.p.distanceTo(hit.point) < 0.5);
  if (!e) {
    if (dents.length > 90) dents.shift().meshes.forEach(m => scene.remove(m));
    const m = new THREE.Mesh(dentGeo, dentMat); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); scene.add(m);
    e = { p: hit.point.clone(), n, r: d * 0.5, max: d * 2.2, meshes: [m], dm: m }; dents.push(e);
  } else e.r = Math.min(e.r + d * 0.35, e.max);
  e.dm.scale.set(e.r, e.r * (0.8 + Math.random() * 0.4), e.r * 0.55); e.dm.position.copy(e.p).addScaledVector(n, -e.r * 0.3);
  if (e.r > 0.2 && e.meshes.length < 2 + Math.floor(e.r * 6)) {   // bordo irregolare di schegge
    const t = new THREE.Vector3(n.y, -n.x, 0).normalize(), u = new THREE.Vector3().crossVectors(n, t), a = Math.random() * 6.28;
    const ch = new THREE.Mesh(rockGeo0(), chipRock); ch.scale.setScalar(e.r * (0.12 + Math.random() * 0.15));
    ch.position.copy(e.p).addScaledVector(t, Math.cos(a) * e.r * 1.05).addScaledVector(u, Math.sin(a) * e.r * 1.05).addScaledVector(n, 0.03); scene.add(ch); e.meshes.push(ch);
  }
  spawnChips(hit.point.clone().addScaledVector(n, 0.1), chipRock, 2 + Math.round(d * 8), 3 + d * 6);
}
let _rg0 = null; function rockGeo0() { return _rg0 || (_rg0 = new THREE.DodecahedronGeometry(1, 0)); }
function breakProps(dmg, reach, forward) {
  for (let i = mineProps.length - 1; i >= 0; i--) {
    const q = mineProps[i], dx = q.x - state.pos.x, dz = q.z - state.pos.z, dist = Math.hypot(dx, dz);
    if (dist > Math.min(reach, 4.8) || dist < 0.05) continue;
    if (dist > 2 && (dx * forward.x + dz * forward.z) / dist < 0.3) continue;
    q.hp -= dmg;
    if (q.hp <= 0) {
      q.meshes.forEach(m => scene.remove(m)); const ci = colliders.indexOf(q.col); if (ci >= 0) colliders.splice(ci, 1);
      spawnChips(new THREE.Vector3(q.x, 0.8, q.z), chipWood, 10, 7); mineProps.splice(i, 1); sfx.slam();
    } else { q.meshes.forEach(m => { m.position.x += (Math.random() - 0.5) * 0.06; }); spawnChips(new THREE.Vector3(q.x, 0.9, q.z), chipWood, 3, 4); }
  }
}
const fbLight = new THREE.AmbientLight(0xffffff, 0); scene.add(fbLight);
let fbSaved = null;
function updateFullbright() {
  const on = !!state.godFullbright; fbLight.intensity = on ? 2.4 : 0;
  if (on) { if (fbSaved === null) fbSaved = scene.fog.density; scene.fog.density = 0.0015; }
  else if (fbSaved !== null) { scene.fog.density = state.mine ? 0.026 : fbSaved; fbSaved = null; }
}

function spawnMineSkeleton() {
  const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw);
  const cands = mineSpawns.filter(p => { const d = Math.hypot(p.x - state.pos.x, p.z - state.pos.z); const dot = ((p.x - state.pos.x) * fx + (p.z - state.pos.z) * fz) / (d || 1); return d >= 36 || (d >= 24 && dot < 0.2); });
  if (!cands.length) return;
  const p = cands[(Math.random() * cands.length) | 0];
  if (Math.random() < 0.25) spawnSkeleton(5, 'archer', p); else spawnSkeleton(3, 'warrior', p);
}
function enterMine(force) {
  if (!force && state.isNight) { showToast('Troppo pericoloso entrare di notte!'); return; }
  if (!force && boulderAlive()) { showToast('Dei massi bloccano l\'entrata: serve un piccone!'); return; }
  mineSaved = { bg: scene.background.getHex(), fog: scene.fog.color.getHex(), d: scene.fog.density, amb: ambientLight.intensity, sun: sunLight.intensity };
  state.mine = true; state.pos.set(cx_(4), 1.75, cz_(13)); state.vel.set(0, 0, 0); state.yaw = -Math.PI / 2; state.pitch = 0;
  scene.background.setHex(0x050507); scene.fog.color.setHex(0x050507); scene.fog.density = 0.026; ambientLight.intensity = 0.4; sunLight.intensity = 0;
  mineSpawnT = 20; for (let i = 0; i < 6; i++) spawnMineSkeleton();
  showToast('Miniera: scheletri, stalattiti e laghi... di giorno qui sotto non passa il tempo');
}
function exitMine() {
  state.mine = false; state.pos.set(0, 1.75, boulderAlive() ? -28.2 : -38.5); state.vel.set(0, 0, 0); state.yaw = Math.PI; state.pitch = 0;
  for (let i = skeletons.length - 1; i >= 0; i--) if (skeletons[i].group.position.x > 100) { scene.remove(skeletons[i].group); skeletons.splice(i, 1); }
  if (mineSaved) { scene.background.setHex(mineSaved.bg); scene.fog.color.setHex(mineSaved.fog); scene.fog.density = mineSaved.d; ambientLight.intensity = mineSaved.amb; sunLight.intensity = mineSaved.sun; }
}
function mineInteract() {
  if (labInteract()) return;
  if (Math.hypot(state.pos.x - 125.4, state.pos.z) < 4.5) { exitMine(); return; }
  for (const c of mineChests) {
    if (!c.opened && Math.hypot(state.pos.x - c.x, state.pos.z - c.z) < 2.8 && Math.abs(state.pos.y - 1.75 - c.y) < 1.6) {
      c.opened = true; c.mesh.material.color.setHex(0x3a2a18); state.bones += c.bones; sfx.buy(); showToast(`Baule: +${c.bones} ossa`); updateHUD(); return;
    }
  }
}
function updateMine(dt) {
  if (!state.mine) return;
  const tn = performance.now() * 0.01; mineTorchLights.forEach((l, i) => { l.intensity = 1.4 + Math.sin(tn + i * 2.1) * 0.25 + Math.sin(tn * 2.7 + i) * 0.1; });
  mineSpawnT -= dt; if (labBusy()) mineSpawnT = 25;
  if (mineSpawnT <= 0) { mineSpawnT = 25; if (skeletons.filter(k => k.group.position.x > 100).length < 8) spawnMineSkeleton(); }
  mineStalT -= dt;
  if (mineStalT <= 0) {
    mineStalT = 2.5 + Math.random() * 3;
    const cand = mineStals.filter(m => m.st === 'hang' && Math.hypot(m.mesh.position.x - state.pos.x, m.mesh.position.z - state.pos.z) < 20);
    if (cand.length) { const m = cand[(Math.random() * cand.length) | 0]; m.st = 'warn'; m.t = 1.0; m.mesh.material.emissive.setHex(0x663311); }
  }
  for (const m of mineStals) {
    if (m.st === 'warn') { m.t -= dt; m.mesh.position.x = m.x + (Math.random() - 0.5) * 0.1; if (m.t <= 0) { m.st = 'fall'; m.vy = 0; } }
    else if (m.st === 'fall') {
      m.vy -= 32 * dt; m.mesh.position.y += m.vy * dt;
      const py = m.mesh.position.y;
      if (Math.hypot(m.mesh.position.x - state.pos.x, m.mesh.position.z - state.pos.z) < 1.0 && py - 1.2 < state.pos.y + 0.2 && py + 1.2 > state.pos.y - 1.7) {
        m.st = 'done'; scene.remove(m.mesh); sfx.hurt(); state.shakeTimer = 0.25; showToast('Una stalattite ti ha colpito! -20 HP');
        if (!state.godInvincible) { state.hp = Math.max(0, state.hp - 20); if (state.hp <= 0) triggerGameOver(); }
      } else if (py <= 1.2) { m.st = 'done'; scene.remove(m.mesh); }
    }
  }
}
