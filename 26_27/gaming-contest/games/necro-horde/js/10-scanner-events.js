'use strict';
/* === 10-scanner-events.js - Scanner, suoni misteriosi, lastre === */
/* ===== SCANNER, SUONI MISTERIOSI, LASTRE ===== */
let scanMode = 0, scanZoom = false, scanZ = 0, campEvent = null;
const platePickups = [], TOWER_CHEST = { x: -34.4, z: 7.2 };
const towerChestMesh = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 0.7), new THREE.MeshLambertMaterial({ color: 0x8a5a2b }));
towerChestMesh.position.set(TOWER_CHEST.x, 3.7, TOWER_CHEST.z); scene.add(towerChestMesh);
const scanCanvas = document.createElement('canvas'); scanCanvas.width = scanCanvas.height = 256;
const scanCtx = scanCanvas.getContext('2d');
const scanTex = new THREE.CanvasTexture(scanCanvas); scanTex.magFilter = THREE.NearestFilter; scanTex.minFilter = THREE.NearestFilter;
const scannerGroup = new THREE.Group();
scannerGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.05), matArmor));
const scanScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), new THREE.MeshBasicMaterial({ map: scanTex }));
scanScreen.position.z = 0.03; scannerGroup.add(scanScreen); scannerGroup.visible = false; weaponGroup.add(scannerGroup);

function drawScanner() {
  const c = scanCtx, cx = 128, R = 118, RANGE = 60, sc = R / RANGE, t = performance.now() * 0.001;
  c.fillStyle = '#021a08'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = 'rgba(60,255,110,0.55)'; c.lineWidth = 1;
  for (let i = 1; i <= 4; i++) { c.beginPath(); c.arc(cx, cx, R * i / 4, 0, 6.283); c.stroke(); }
  for (let a = 0; a < 24; a++) { c.beginPath(); c.moveTo(cx, cx); c.lineTo(cx + Math.cos(a * 0.2618) * R, cx + Math.sin(a * 0.2618) * R); c.stroke(); }
  const sw = (t * 2) % 6.283; c.fillStyle = 'rgba(80,255,130,0.22)'; c.beginPath(); c.moveTo(cx, cx); c.arc(cx, cx, R, sw - 0.5, sw); c.closePath(); c.fill();
  const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw), rx = Math.cos(state.yaw), rz = -Math.sin(state.yaw);
  const P = (x, z) => { const dx = x - state.pos.x, dz = z - state.pos.z; return [cx + (dx * rx + dz * rz) * sc, cx - (dx * fx + dz * fz) * sc, Math.hypot(dx, dz)]; };
  c.font = 'bold 15px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const mark = (x, z, label, col) => {
    const [px, py, d] = P(x, z);
    if (d > RANGE) { const k = R / d; c.globalAlpha = 0.5; c.fillStyle = col; c.fillRect(cx + (px - cx) * k - 2, cx + (py - cx) * k - 2, 4, 4); c.globalAlpha = 1; return; }
    c.fillStyle = col; c.fillRect(px - 6, py - 6, 12, 12); c.fillStyle = '#021a08'; c.fillText(label, px, py + 1);
  };
  if (scanMode === 0) {
    if (!state.mine) {
      mark(CABIN_X, CABIN_Z, 'D', '#7dff9a'); mark(TOWER.x, TOWER.z, 'T', '#7dff9a'); mark(0, -40.5, 'M', '#7dff9a');
      if (campEvent) mark(campEvent.x, campEvent.z, campEvent.kind === 'camp' ? 'S' : '!', '#ffe97a');
    } else { mark(125.4, 0, 'X', '#7dff9a'); mineChests.forEach(q => { if (!q.opened) mark(q.x, q.z, '$', '#ffe97a'); }); }
  } else {
    skeletons.forEach(sk => {
      const [px, py, d] = P(sk.group.position.x, sk.group.position.z); if (d > RANGE) return;
      if (sk.kind === 'demolisher') {
        c.strokeStyle = '#ff3030'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 8, 0, 6.283); c.stroke();
        if (Math.sin(t * (2 + (1 - d / RANGE) * 12) * 6.283) > 0) { c.fillStyle = '#ff3030'; c.beginPath(); c.arc(px, py, 3.5, 0, 6.283); c.fill(); }
        return;
      }
      const pu = (t * 1.5 + sk.id * 0.37) % 1;
      c.strokeStyle = `rgba(255,50,50,${1 - pu})`; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 4 + pu * 10, 0, 6.283); c.stroke();
      c.fillStyle = '#ff3030'; c.beginPath(); c.arc(px, py, 3, 0, 6.283); c.fill();
    });
    tombs.forEach(tb => { const [px, py, d] = P(tb.x, tb.z); if (d > RANGE) return; c.fillStyle = '#ff2020'; c.fillRect(px - 5, py - 5, 10, 10); });
  }
  c.fillStyle = '#7dff9a'; c.beginPath(); c.moveTo(cx, cx - 7); c.lineTo(cx - 5, cx + 5); c.lineTo(cx + 5, cx + 5); c.closePath(); c.fill();
  c.textAlign = 'left'; c.fillStyle = '#7dff9a'; c.fillText(scanMode === 0 ? 'MAPPA [RMB]' : 'NEMICI [RMB]', 6, 12); c.fillText(`LASTRE ${plateCount}`, 6, 246);
  scanTex.needsUpdate = true;
}
function drawCompass() {
  const c = scanCtx, cx = 128, R = 112;
  c.fillStyle = '#2b2118'; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#d9c9a0'; c.beginPath(); c.arc(cx, cx, R, 0, 6.283); c.fill();
  c.strokeStyle = '#4a3a22'; c.lineWidth = 5; c.stroke();
  c.save(); c.translate(cx, cx); c.rotate(state.yaw);
  c.strokeStyle = '#4a3a22'; c.lineWidth = 3;
  for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(0, -R + 6); c.lineTo(0, -R + (i % 2 ? 16 : 26)); c.stroke(); }
  c.fillStyle = '#a02020'; c.beginPath(); c.moveTo(0, -R + 30); c.lineTo(-10, 0); c.lineTo(10, 0); c.closePath(); c.fill();
  c.fillStyle = '#2b2118'; c.beginPath(); c.moveTo(0, R - 30); c.lineTo(-10, 0); c.lineTo(10, 0); c.closePath(); c.fill();
  c.restore();
  c.font = 'bold 20px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (campEvent) {   // teschio bianco: direzione dei suoni misteriosi
    const dx = campEvent.x - state.pos.x, dz = campEvent.z - state.pos.z, d = Math.hypot(dx, dz);
    const fwd = dx * -Math.sin(state.yaw) + dz * -Math.cos(state.yaw), rgt = dx * Math.cos(state.yaw) + dz * -Math.sin(state.yaw), th = Math.atan2(rgt, fwd);
    const px = cx + Math.sin(th) * R * 0.62, py = cx - Math.cos(th) * R * 0.62, sz = 9 + 7 * Math.max(0, 1 - d / 80);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px, py, sz, 0, 6.283); c.fill(); c.fillRect(px - sz * 0.55, py + sz * 0.5, sz * 1.1, sz * 0.7);
    c.fillStyle = '#222'; c.beginPath(); c.arc(px - sz * 0.38, py - sz * 0.1, sz * 0.24, 0, 6.283); c.arc(px + sz * 0.38, py - sz * 0.1, sz * 0.24, 0, 6.283); c.fill();
  }
  c.fillStyle = '#d9c9a0'; c.font = 'bold 13px monospace'; c.fillText('BUSSOLA  -  UPGRADE SCANNER: DAVE', cx, 244);
  scanTex.needsUpdate = true;
}
function updateScanner(dt) {
  const on = inventory[currentSlotIndex] && inventory[currentSlotIndex].id === 'compass_slot';
  scannerGroup.visible = !!on; rightArmMesh.visible = !on;
  towerChestMesh.material.color.setHex(towerChestOpen ? 0x3a2a18 : 0x8a5a2b);
  if (!on) { scanZoom = false; scanZ = 0; return; }
  scanZ = THREE.MathUtils.lerp(scanZ, scanZoom ? 1 : 0, Math.min(1, dt * 10));
  const bob = Math.sin(performance.now() * 0.003) * 0.01 * (1 - scanZ);
  scannerGroup.position.set(0, THREE.MathUtils.lerp(-0.4, -0.02, scanZ) + bob, THREE.MathUtils.lerp(-0.65, -0.37, scanZ));
  scannerGroup.rotation.set(THREE.MathUtils.lerp(-0.4, 0, scanZ), 0, 0);
  scannerGroup.children[0].material = scannerOwned ? matArmor : matWood;
  if (scannerOwned) drawScanner(); else drawCompass();
}

const EV_TYPES = [['dottore', 0xe8e8f0], ['civile', 0x8a6a4a], ['soldato', 0x4f5d3a], ['sacerdote', 0x1c1c26], ['studioso', 0x3a4a6a]];
function makeSurvivor(color) {
  const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color }), dk = new THREE.MeshLambertMaterial({ color: 0x2b2b33 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); };
  add(new THREE.BoxGeometry(0.55, 0.9, 0.35), mat, 0, 1.0, 0); add(new THREE.BoxGeometry(0.34, 0.36, 0.34), new THREE.MeshLambertMaterial({ color: 0xd9b08c }), 0, 1.65, 0);
  add(new THREE.BoxGeometry(0.2, 0.6, 0.2), dk, -0.14, 0.3, 0); add(new THREE.BoxGeometry(0.2, 0.6, 0.2), dk, 0.14, 0.3, 0);
  return g;
}
function clearEvent() { if (campEvent) { campEvent.meshes.forEach(m => scene.remove(m)); campEvent = null; } }
function maybeSpawnMorningEvent() {
  clearEvent();
  if (Math.random() > 0.65) return;
  let x = 0, z = 0, ok = false;
  for (let t = 0; t < 80 && !ok; t++) {
    x = (Math.random() - 0.5) * 80; z = (Math.random() - 0.5) * 80;
    const dxp = x - state.pos.x, dzp = z - state.pos.z, dp = Math.hypot(dxp, dzp) || 1;
    ok = (t >= 60 || (dp > 30 && ((dxp * -Math.sin(state.yaw) + dzp * -Math.cos(state.yaw)) / dp < 0.25 || dp > 48))) && Math.hypot(x, z) > 14 && Math.hypot(x - CABIN_X, z - CABIN_Z) > 14 && Math.hypot(x - TOWER.x, z - TOWER.z) > 12 && Math.hypot(x - LAKE.x, z - LAKE.z) > 18 && Math.hypot(x, z + 40) > 10
      && !colliders.some(b => x > b.minX - 3 && x < b.maxX + 3 && z > b.minZ - 3 && z < b.maxZ + 3);
  }
  if (!ok) return;
  const kind = Math.random() < 0.6 ? 'camp' : 'loot', meshes = [], survivors = [];
  if (kind === 'camp') {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.0, 4), new THREE.MeshLambertMaterial({ color: 0x5b6b4a })); tent.position.set(x, 1.0, z - 2.2); tent.rotation.y = Math.PI / 4;
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 5), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); fire.position.set(x, 0.5, z + 0.5);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.15, 5, 8), new THREE.MeshLambertMaterial({ color: 0x555560 })); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.15, z + 0.5);
    meshes.push(tent, fire, ring);
    EV_TYPES.slice().sort(() => Math.random() - 0.5).slice(0, 2 + ((Math.random() * 2) | 0)).forEach(([name, col], i) => {
      const m = makeSurvivor(col), a = i * 1.7 + 0.4; m.position.set(x + Math.cos(a) * 2.0, 0, z + 0.5 + Math.sin(a) * 2.0); m.rotation.y = -a + Math.PI / 2;
      meshes.push(m); survivors.push({ name, mesh: m, used: false });
    });
  } else {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.9), new THREE.MeshLambertMaterial({ color: 0x8a5a2b })); crate.position.set(x, 0.45, z);
    const gl = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), new THREE.MeshBasicMaterial({ color: 0xffe97a })); gl.position.set(x, 1.4, z);
    meshes.push(crate, gl); survivors.push({ name: 'bottino', mesh: crate, used: false });
  }
  meshes.forEach(m => scene.add(m)); campEvent = { kind, x, z, meshes, survivors };
  sfx.playTone(95, 60, 1.6, 'sine', 0.2); sfx.playNoise(1.4, 260, 0.1); setTimeout(() => sfx.playTone(140, 90, 1.2, 'triangle', 0.12), 900);
  setTimeout(() => { if (campEvent) showToast(kind === 'camp' ? 'Senti voci e un fuoco in lontananza...' : 'Senti uno strano rumore in lontananza...'); }, 2500);
}
const SURV_LINES = {
  dottore: ['Dottore: "Quel fungo... Osteogenesis Reanimativa. Doveva curare i morti, non svegliarli."', 'Dottore: "Ho visto i Discepoli del Vuoto portarsi via le casse del laboratorio."'],
  civile: ['Civile: "Mia moglie e sepolta qui... e ora i morti camminano."', 'Civile: "Di notte sento sempre lo stesso ronzio. Come una frequenza."'],
  soldato: ['Soldato: "Il mio plotone e sparito alla prima ondata. Resisti, ragazzo."', 'Soldato: "Il custode, Dave? Odia i necromanti. Tienilo a mente."'],
  sacerdote: ['Sacerdote: "Non e magia, e un incantesimo a frequenza. Qualcuno canta ai morti."', 'Sacerdote: "Questo cimitero era sacro. I Discepoli lo hanno profanato."'],
  studioso: ['Studioso: "Il fungo O.R. reagisce ai suoni: una frequenza coordina gli scheletri."', 'Studioso: "I vecchi registri parlano di un custode che non invecchia."']
};
function eventInteract() {
  if (!campEvent) return false;
  for (const sv of campEvent.survivors) {
    if (sv.used) continue;
    const p = sv.mesh.position; if (Math.hypot(p.x - state.pos.x, p.z - state.pos.z) > 3.2) continue;
    sv.used = true;
    if (sv.name === 'bottino') { state.bones += 20; arrowCount += 5; sv.mesh.material.color.setHex(0x3a2a18); showToast('Bottino! +20 ossa, +5 frecce'); }
    else if (Math.random() < 0.5) { const L = SURV_LINES[sv.name]; showToast(L[(Math.random() * L.length) | 0]); }
    else if (sv.name === 'dottore') { state.hp = Math.min(state.maxHp, state.hp + 20); showToast('Dottore: "Tieni, una fasciatura." +20 HP'); }
    else if (sv.name === 'civile') { state.bones += 15; showToast('Civile: "E tutto quello che ho." +15 ossa'); }
    else if (sv.name === 'soldato') { arrowCount += 5; showToast('Soldato: "Qualche freccia per te." +5 frecce'); }
    else if (sv.name === 'sacerdote') { state.maxHp += 5; state.hp = Math.min(state.maxHp, state.hp + 5); showToast('Sacerdote: "Che la luce ti protegga." +5 salute massima'); }
    else { lanternNamesDecoded = true; showToast('Studioso: "Questi nomi chimici... li decifro io." Nomi delle lanterne decifrati'); }
    sfx.buy(); updateHUD(); return true;
  }
  return false;
}
function destroyCampEvent() {
  if (!campEvent) return;
  const { x, z } = campEvent; clearEvent();
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), new THREE.MeshLambertMaterial({ color: 0xaab4c0 }));
    m.position.set(x + (Math.random() - 0.5) * 3, 0.1, z + (Math.random() - 0.5) * 3); m.rotation.y = Math.random() * 6; scene.add(m); platePickups.push(m);
  }
  setTimeout(() => showToast('Gli scheletri hanno distrutto il campo... restano 5 lastre di metallo!'), 2500);
}
const WAVE_LIMIT = 50;   // il gioco finisce all'ondata 50 (qui arrivera la boss fight)
const AGGRO_MULT = 1.5;   // la scheda dice "1,5%": interpretato come x1.5 (+50% nemici), cambia qui se serve
let aggroP = 5, aggroPending = false, aggroWarned = false;
function rollAggroWave() {   // ogni mattina, solo dall'ondata 5: 5% base, +1,5% ogni volta che NON succede, azzera al 5% se succede
  aggroPending = false; aggroWarned = false;
  if (state.waveNumber < 5) return;
  if (Math.random() * 100 < aggroP) { aggroPending = true; aggroP = 5; } else aggroP += 1.5;
}
function updateEvents(dt) {
  if (!state.isNight && aggroPending && !aggroWarned && (state.dayClock || 0) > 45) { aggroWarned = true; showToast('Senti l\'infezione ribollire... la prossima ondata sarà più aggressiva!'); sfx.playTone(70, 40, 1.5, 'sawtooth', 0.15); }
  if (state.burnT > 0 && !state.gameOver) {
    if (state.inLake) { state.burnT = 0; showToast('Le fiamme si sono spente nell\'acqua'); }
    else {
      state.burnT -= dt;
      if (!state.godInvincible) { state.hp = Math.max(0, state.hp - 2 * dt); if (state.hp <= 0) { state.burnT = 0; triggerGameOver(); } }
    }
  }
  if (campEvent) campEvent.meshes.forEach(m => { if (m.geometry && m.geometry.type === 'OctahedronGeometry') m.rotation.y += dt * 2; });
  for (let i = platePickups.length - 1; i >= 0; i--) {
    const m = platePickups[i]; m.rotation.y += dt;
    if (Math.hypot(m.position.x - state.pos.x, m.position.z - state.pos.z) < 2.2 && Math.abs(state.pos.y - 1.75) < 1.5) {
      scene.remove(m); platePickups.splice(i, 1); plateCount++; sfx.pickup(); showToast(`+1 lastra di metallo (${plateCount})`); updateHUD();
    }
  }
}
