'use strict';
/* === 08-tower-lake.js - Torre del giocatore, laghetto, fiammifero === */
/* ===== TORRE DEL GIOCATORE + LAGHETTO + FIAMMIFERO ===== */
const TOWER = { x: -34, z: 6 }, BED = { x: -35, z: 4.9 }, STAIR_BOT = { x: -24, z: 6 }, LAKE = { x: -31, z: 21, r: 10 };
function lakeR(x, z) { const a = Math.atan2(z - LAKE.z, x - LAKE.x); return LAKE.r * (1 + 0.13 * Math.sin(3 * a + 1) + 0.08 * Math.sin(5 * a + 2) + 0.05 * Math.sin(9 * a)); }
(function buildTowerAndLake() {
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); return o; };
  box(4, 3.4, 4, TOWER.x, 1.7, TOWER.z, matStone);
  addBoxCollider(TOWER.x, TOWER.z, 4, 4, { h: 3.4 });
  for (let i = 0; i < 12; i++) {
    const h = (i + 1) * 0.28, x = -31.7 + (11 - i) * 0.6;
    box(0.6, h, 2, x, h / 2, 6, matWood);
    addBoxCollider(x, 6, 0.6, 2, { h });
  }
  const walls = [[4, 0.3, TOWER.x, 4.15], [4, 0.3, TOWER.x, 7.85], [0.3, 3.4, -35.85, 6], [0.3, 1, -32.15, 4.5], [0.3, 1, -32.15, 7.5]];
  walls.forEach(([w, d, x, z]) => { box(w, 1.2, d, x, 4.0, z, matDarkWood); addBoxCollider(x, z, w, d); });
  box(1.4, 0.35, 0.8, BED.x, 3.58, BED.z, matWood);
  box(0.4, 0.15, 0.6, BED.x - 0.45, 3.82, BED.z, matBone);
  const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const polar = (rings, segs, radFn, colFn, y, opacity) => {
    const pos = [], col = [], idx = [], c = new THREE.Color();
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++) {
      const th = j / segs * Math.PI * 2, R = lakeR(LAKE.x + Math.cos(th) * LAKE.r, LAKE.z + Math.sin(th) * LAKE.r), rad = radFn(R, i / rings);
      pos.push(LAKE.x + Math.cos(th) * rad, y, LAKE.z + Math.sin(th) * rad); colFn(c, i / rings); col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const k = i * (segs + 1) + j; idx.push(k, k + segs + 1, k + 1, k + 1, k + segs + 1, k + segs + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const lm = applyPS1Shader(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: opacity < 1, opacity }));
    lm.polygonOffset = true; lm.polygonOffsetFactor = lm.polygonOffsetUnits = -(y > 0.06 ? 4 : 3);
    const m = new THREE.Mesh(g, lm);
    scene.add(m);
  };
  const deep = new THREE.Color(0x0b2f4d), shal = new THREE.Color(0x5aa7bd), sandW = new THREE.Color(0x9c8a63), sandD = new THREE.Color(0xcdb67f);
  polar(10, 56, (R, t) => R * t, (c, t) => c.lerpColors(deep, shal, ss(0.2, 1, t)), 0.08, 0.94);
  polar(5, 56, (R, t) => R + 0.4 + 2.6 * t, (c, t) => c.lerpColors(sandW, sandD, ss(0, 0.5, t)), 0.05, 1);
})();

const matchGroup = new THREE.Group();
matchGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.34), matWood));
const matchFlame = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff7a1a }));
matchFlame.position.z = -0.19; matchGroup.add(matchFlame);
matchGroup.visible = false; camera.add(matchGroup);

function startRelight() {
  if (aqua.active && !armor.arm) { showToast("Sott'acqua il fiammifero si spegne: non puoi accendere la lanterna"); sfx.playNoise(0.15, 1800, 0.1); return; }
  if (relightT > 0 || lanternLit) return;
  relightT = 0.7; matchGroup.visible = true; sfx.switchWeapon();
  showToast('Accendi un fiammifero...');
}
const matchHand = new THREE.Vector3(0.36, -0.26, -0.62), REST_HAND = new THREE.Vector3(0.36, -0.26, -0.62), LANT_PT = new THREE.Vector3(-0.18, -0.4, -0.88);
const _sh = new THREE.Vector3(0.58, -0.8, -0.02), _hd = new THREE.Vector3(), _dr = new THREE.Vector3(), _fw = new THREE.Vector3(0, 0, -1);
function updateRightArm() {
  _hd.copy(relightT > 0 ? matchHand : swordPivot.position); _hd.z += 0.05;
  _dr.subVectors(_hd, _sh); const len = _dr.length();
  rightArmMesh.position.copy(_sh).addScaledVector(_dr, 0.5);
  rightArmMesh.quaternion.setFromUnitVectors(_fw, _dr.normalize());
  rightArmMesh.scale.set(1, 1, len / 0.56);
}
function updateLakeAndMatch(dt) {
  let inL, sw;
  if (aqua.active) { inL = true; sw = false; }
  else if (state.mine) { const d = mineLakeDepth(state.pos.x, state.pos.z); inL = d < -0.25; sw = d < -1.2; if (state.pos.y - 1.75 > -0.3) { inL = false; sw = false; } }   // in piedi su ponte/massi non sei in acqua
  else { const dL = Math.hypot(state.pos.x - LAKE.x, state.pos.z - LAKE.z), rL = lakeR(state.pos.x, state.pos.z); inL = dL < rL && state.pos.y < 2.5; sw = inL && dL < rL * 0.5; }
  if (!state.inLake && inL && !armor.arm) { lanternLit = false; relightT = 0; matchGroup.visible = false; showToast(aqua.active ? "Sott'acqua il fiammifero si spegne: la lanterna non si riaccende qui" : 'Sei entrato in acqua: la lanterna si e spenta! Equipaggiala [2] e clicca fuori dall acqua'); }
  if (sw && !state.swim) showToast('Acqua profonda: stai nuotando');
  state.swim = sw; state.inLake = inL;
  if (sw) { const dmp = Math.max(0, 1 - 4 * dt); state.vel.x *= dmp; state.vel.z *= dmp; }
  if (relightT > 0) {
    relightT -= dt;
    const k = Math.min(1, 1 - relightT / 0.7), e = k < 0.65 ? (k / 0.65) * (k / 0.65) * (3 - 2 * k / 0.65) : 1;
    matchHand.lerpVectors(REST_HAND, LANT_PT, e);
    matchGroup.position.copy(matchHand).add(new THREE.Vector3(-0.02, 0.03, -0.12));
    matchGroup.rotation.set(0.1, 0.35 * e, 0.15);
    matchFlame.scale.setScalar(0.8 + 0.4 * Math.sin(k * 30));
    if (relightT <= 0) { lanternLit = true; matchGroup.visible = false; sfx.buy(); showToast('Lanterna riaccesa'); }
  }
}

(function buildForestVillageMine() {
  const og = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.MeshLambertMaterial({ color: 0x1b2a19 }));
  og.rotation.x = -Math.PI / 2; og.position.y = -0.03; scene.add(og);
  const N = 1500, mk = (g, m) => { const o = new THREE.InstancedMesh(g, m, N); o.frustumCulled = false; scene.add(o); return o; };
  const trunks = mk(new THREE.CylinderGeometry(0.35, 0.55, 5, 5), new THREE.MeshLambertMaterial({ map: textures.bark }));
  const leafMat = new THREE.MeshLambertMaterial({ map: textures.pineFoliage });
  const l1 = mk(new THREE.ConeGeometry(3.0, 8, 6), leafMat), l2 = mk(new THREE.ConeGeometry(2.1, 6, 6), leafMat);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  for (let i = 0; i < N;) {
    const x = (Math.random() - 0.5) * 200, z = (Math.random() - 0.5) * 200;
    if (Math.abs(x) < 47 && Math.abs(z) < 47) continue;
    const sc = 0.8 + Math.random() * 0.9; S.set(sc, sc, sc);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28);
    m4.compose(P.set(x, 2.5 * sc, z), q, S); trunks.setMatrixAt(i, m4);
    m4.compose(P.set(x, 8 * sc, z), q, S); l1.setMatrixAt(i, m4);
    m4.compose(P.set(x, 12.5 * sc, z), q, S); l2.setMatrixAt(i, m4);
    i++;
  }
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); };
  // Villaggio in rovina (angolo sud-est)
  [[26, 28], [35, 27], [30, 37]].forEach(([cx, cz]) => {
    [[0, -2.5, 6, 0.35], [0, 2.5, 6, 0.35], [-3, 0, 0.35, 5], [3, 0, 0.35, 5]].forEach(([dx, dz, w, d], k) => {
      for (const half of [-1, 1]) {
        const len = (w > d ? w : d) * 0.36, hgt = 0.9 + Math.random() * 2.1;
        const off = half * (w > d ? w : d) * 0.32;
        const px = cx + dx + (w > d ? off : 0), pz = cz + dz + (w > d ? 0 : off);
        const ww = w > d ? len : w, dd = w > d ? d : len;
        box(ww, hgt, dd, px, hgt / 2, pz, k % 2 ? matStone : matDarkWood);
        addBoxCollider(px, pz, ww, dd, hgt < 1.8 ? { h: hgt } : {});
      }
    });
  });
  // Entrata della miniera (muro nord, dietro la cabina)
  box(4.4, 7, 3, -3.8, 3.5, -42, matStone); addBoxCollider(-3.8, -42, 4.4, 3);
  box(4.4, 7, 3, 3.8, 3.5, -42, matStone); addBoxCollider(3.8, -42, 4.4, 3);
  box(3.2, 3.6, 3, 0, 5.2, -42, matStone);
  box(3.2, 3.4, 0.2, 0, 1.7, -43.3, new THREE.MeshBasicMaterial({ color: 0x000000 }));
  box(0.35, 3.4, 0.35, -1.7, 1.7, -40.6, matWood); box(0.35, 3.4, 0.35, 1.7, 1.7, -40.6, matWood); box(4.0, 0.35, 0.4, 0, 3.55, -40.6, matWood);
})();
