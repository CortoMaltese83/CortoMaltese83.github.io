'use strict';
/* === 24-fungus.js - Fungo O.R. viscido: tentacoli, grumi lucidi, gocce === */
/* ==========================================================================
   FUNGO O.R. "VIVO"
   - Tentacoli fatti a catena di segmenti che si assottigliano (come i viticci della Mietitrice),
     che ondeggiano lentamente; superficie lucida e bagnata (materiale Phong con riflesso).
   - Grumi/bulbi lucidi, gocce che cadono dai tentacoli.
   ========================================================================== */
const slimeTex = (function () {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#25b052'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 60; i++) { g.fillStyle = ['#1c9645', '#34cf68', '#147a37', '#46e07a'][i % 4]; g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 4 + Math.random() * 14, 0, 6.3); g.fill(); }
  g.lineCap = 'round';
  for (let k = 0; k < 16; k++) {
    let x = Math.random() * 128, y = Math.random() * 128, a = Math.random() * 6.3; g.strokeStyle = k % 3 ? 'rgba(210,255,215,0.5)' : 'rgba(10,70,30,0.6)'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 8; s++) { a += (Math.random() - 0.5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t;
})();
const slimeMat = applyPS1Shader(new THREE.MeshPhongMaterial({ color: 0x2fc15c, map: slimeTex, emissive: 0x0d6a2c, specular: 0xeaffee, shininess: 90 }));
const slimeDark = applyPS1Shader(new THREE.MeshPhongMaterial({ color: 0x178a3a, emissive: 0x07401c, specular: 0xb4ffc8, shininess: 70 }));
const slimeGlow = new THREE.MeshBasicMaterial({ color: 0x6bff9a });
const fungusTendrils = [], fungusDrips = [];
const _fvd = new THREE.Vector3(), _fva = new THREE.Vector3(), _fvb = new THREE.Vector3(), _fvs = new THREE.Vector3(), _fvz = new THREE.Vector3(0, 0, 1), _fvp = [];

// zone: 'lab' (si anima solo con il giocatore nella miniera), 'always' (braccio, boss)
function makeTendril(parent, px, py, pz, dx, dy, dz, len, r0, zone, mat) {
  const N = 8, segs = [];
  for (let j = 0; j < N; j++) { const geo = new THREE.CylinderGeometry(1, 1, 1, 6); geo.rotateX(Math.PI / 2); const m = new THREE.Mesh(geo, mat || slimeMat); m.visible = false; parent.add(m); segs.push(m); }   // nascosto finche' updateFungus non lo posiziona (prima restava un cilindro da 2 m all'origine)
  const dir = new THREE.Vector3(dx, dy, dz).normalize();
  const side = new THREE.Vector3(dir.z, 0, -dir.x); if (side.lengthSq() < 0.01) side.set(1, 0, 0); side.normalize();
  const td = { parent, segs, base: new THREE.Vector3(px, py, pz), dir, side, len, r0, ph: Math.random() * 6.3, zone: zone || 'lab', sag: 0.3 + Math.random() * 0.5, amp: 0.25 + Math.random() * 0.35, tip: new THREE.Vector3() };
  fungusTendrils.push(td); return td;
}
function purgeTendrils(owner) { for (let i = fungusTendrils.length - 1; i >= 0; i--) if (fungusTendrils[i].owner === owner) fungusTendrils.splice(i, 1); }
function makeSlimeBulb(parent, x, y, z, r) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), slimeMat); m.position.set(x, y, z); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); parent.add(m); return m;
}
function makeSacMaterial() {
  return applyPS1Shader(new THREE.MeshPhongMaterial({ color: 0x3fd96e, map: slimeTex, emissive: 0x138a3c, specular: 0xffffff, shininess: 100 }));
}
function updateFungus(dt) {
  const tm = performance.now() * 0.001, inLab = state.mine && state.pos.x > 100;
  for (const td of fungusTendrils) {
    if (td.zone === 'lab' && !inLab) continue;
    if (!td.parent.visible) continue;
    const N = td.segs.length;
    for (let j = 0; j <= N; j++) {
      const t = j / N, w = Math.sin(tm * 1.1 + t * 4.2 + td.ph) * td.amp * t * td.len * 0.5, u = Math.cos(tm * 0.8 + t * 3 + td.ph) * td.amp * 0.4 * t * td.len * 0.4;
      const p = _fvp[j] || (_fvp[j] = new THREE.Vector3());
      p.copy(td.base).addScaledVector(td.dir, t * td.len).addScaledVector(td.side, w); p.y += u - t * t * td.sag * td.len * 0.5;
    }
    for (let j = 0; j < N; j++) {
      const a = _fvp[j], b = _fvp[j + 1], m = td.segs[j]; _fvd.copy(b).sub(a); const len = _fvd.length() || 0.001, r = td.r0 * (1 - j / N * 0.85) + 0.008;
      m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_fvz, _fvd.normalize()); m.scale.set(r, r, len * 1.08); m.visible = true;
    }
    td.tip.copy(_fvp[N]);
  }
  // gocce (solo nel laboratorio)
  for (let i = fungusDrips.length - 1; i >= 0; i--) {
    const d = fungusDrips[i]; d.vy -= 9 * dt; d.m.position.y += d.vy * dt;
    if (d.m.position.y <= 0.07) { ringFx(d.m.position.x, 0.08, d.m.position.z, 0x6bff9a, 0.45); scene.remove(d.m); fungusDrips.splice(i, 1); }
  }
  if (inLab && fungusDrips.length < 8 && Math.random() < dt * 2.2) {
    const labT = fungusTendrils.filter(t => t.zone === 'lab' && t.parent.visible);
    if (labT.length) { const td = labT[(Math.random() * labT.length) | 0]; td.parent.updateWorldMatrix(true, false); _fvs.copy(td.tip); td.parent.localToWorld(_fvs);
      if (Math.hypot(_fvs.x - state.pos.x, _fvs.z - state.pos.z) < 24 && _fvs.y > 0.4) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), slimeGlow); m.position.copy(_fvs); scene.add(m); fungusDrips.push({ m, vy: 0 }); } }
  }
}
