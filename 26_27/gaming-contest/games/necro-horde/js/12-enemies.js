'use strict';
/* === 12-enemies.js - Scheletri, arcieri, mutanti, corazzati, sussurratori === */
/* ==========================================================================
   7. SKELETON ENEMY SYSTEM (MELEE WARRIORS + FIRST SKELETON ARCHERS!)
   ========================================================================== */
const skeletons = [];
const enemyArrows = [];
let nextSkeletonId = 1;

const matBoneClean = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xe9e2cc }));
const matBoneDark = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x2a2d3a }));
function createSkeletonMesh(isArcher = false) {
  const group = new THREE.Group();
  const bone = matBoneClean, dark = matBoneDark;
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const add = (g, m, x, y, z, parent = group) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o; };
  const glow = new THREE.MeshBasicMaterial({ color: isArcher ? 0xffb02e : 0x39e6c8 });

  add(B(0.5, 0.22, 0.3), dark, 0, 0.95, 0);
  add(B(0.6, 0.07, 0.36), bone, 0, 1.09, 0);
  add(B(0.14, 0.8, 0.14), dark, 0, 1.5, -0.02);
  for (let i = 0; i < 4; i++) add(B(0.68 - i * 0.06, 0.08, 0.36), bone, 0, 1.72 - i * 0.17, 0.02);
  add(B(0.1, 0.7, 0.07), bone, 0, 1.5, 0.2);
  add(B(0.13, 0.13, 0.08), glow, 0, 1.56, 0.14);
  [-1, 1].forEach(sx => add(B(0.34, 0.14, 0.36), bone, sx * 0.46, 1.9, 0));

  add(B(0.44, 0.38, 0.42), bone, 0, 2.12, 0);
  add(B(0.5, 0.08, 0.36), dark, 0, 1.97, 0.02);
  [-1, 1].forEach(sx => {
    add(B(0.14, 0.12, 0.06), dark, sx * 0.1, 2.15, 0.215);
    add(B(0.1, 0.05, 0.05), glow, sx * 0.1, 2.15, 0.24);
  });
  add(B(0.06, 0.1, 0.06), dark, 0, 2.03, 0.215);
  const jaw = add(B(0.3, 0.1, 0.28), bone, 0, 1.9, 0.07);

  const mkLeg = x => {
    const g = new THREE.Group(); g.position.set(x, 0.92, 0);
    add(B(0.17, 0.44, 0.17), bone, 0, -0.22, 0, g); add(B(0.22, 0.12, 0.24), dark, 0, -0.47, 0.02, g);
    add(B(0.15, 0.36, 0.15), bone, 0, -0.68, 0, g); add(B(0.2, 0.1, 0.34), dark, 0, -0.87, 0.07, g);
    group.add(g); return g;
  };
  const legL = mkLeg(-0.18), legR = mkLeg(0.18);
  const mkArm = x => {
    const g = new THREE.Group(); g.position.set(x, 1.82, 0.02); g.rotation.x = -1.1;
    add(B(0.14, 0.4, 0.14), bone, 0, -0.2, 0, g); add(B(0.17, 0.1, 0.17), dark, 0, -0.42, 0, g);
    add(B(0.12, 0.36, 0.12), bone, 0, -0.62, 0, g); add(B(0.14, 0.12, 0.14), dark, 0, -0.84, 0, g);
    group.add(g); return g;
  };
  const armL = mkArm(-0.46), armR = mkArm(0.46);

  let bowGlowMat = null;
  if (isArcher) {
    // Ranger Hood
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.55, 6), matArcherHood);
    hood.position.set(0, 2.42, -0.04);
    hood.rotation.x = -0.2;
    group.add(hood);

    // Quiver with arrows on back
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.85, 5), matDarkWood);
    quiver.position.set(0.15, 1.55, -0.28);
    quiver.rotation.z = -0.35;
    group.add(quiver);

    // Wooden Bow held in left hand
    const bowGroup = new THREE.Group();
    bowGroup.position.set(-0.46, 1.48, 0.62);
    const staveTop = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.65, 0.07), matWood);
    staveTop.position.set(0, 0.28, -0.08);
    staveTop.rotation.x = 0.35;
    const staveBot = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.65, 0.07), matWood);
    staveBot.position.set(0, -0.28, -0.08);
    staveBot.rotation.x = -0.35;
    const bowString = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 1.15, 0.02),
      new THREE.MeshBasicMaterial({ color: 0xe6dec8 })
    );
    bowString.position.set(0, 0, -0.2);

    bowGlowMat = new THREE.MeshBasicMaterial({ color: 0xff9900, transparent: true, opacity: 0.0 });
    const aimTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), bowGlowMat);
    aimTip.position.set(0, 0, 0.12);

    bowGroup.add(staveTop, staveBot, bowString, aimTip);
    group.add(bowGroup);
  }

  return { group, jaw, legL, legR, armL, armR, bowGlowMat };
}

function buildFireArrow() {
  const g = new THREE.Group();
  const glowOpt = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false };
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 6), matWood); shaft.rotation.x = Math.PI / 2;
  const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.34), matBone); fletch.position.z = -0.65;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xff7a1a })); flame.rotation.x = Math.PI / 2; flame.position.z = 1.05;
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a })); core.rotation.x = Math.PI / 2; core.position.z = 0.98;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff9a30, opacity: 0.3, ...glowOpt })); halo.position.z = 1.0;
  const trail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.6), new THREE.MeshBasicMaterial({ color: 0xff8a2a, opacity: 0.35, ...glowOpt })); trail.position.z = -1.4;
  g.add(shaft, fletch, flame, core, halo, trail);
  return g;
}
const arrowLights = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xff8a2a, 0, 16, 1.4); scene.add(l); return l; });
function updateArrowLights() {
  const list = [...playerArrows, ...enemyArrows], v = new THREE.Vector3();
  arrowLights.forEach((l, i) => {
    const a = list[i];
    if (a) { l.position.copy(a.mesh.position).addScaledVector(v.copy(a.vel).normalize(), 0.9); l.intensity = 2.4; } else l.intensity = 0;
  });
}

function spawnEnemyArrow(origin, dir, damage) {
  const arrowGroup = new THREE.Group();
  arrowGroup.position.copy(origin);

  arrowGroup.add(buildFireArrow());
  arrowGroup.lookAt(origin.clone().add(dir));
  scene.add(arrowGroup);

  enemyArrows.push({
    mesh: arrowGroup,
    vel: dir.clone().multiplyScalar(25.0),
    damage,
    life: 3.5
  });
}

const ENEMY_FIRST = { warrior: 1, archer: 5, arms: 8, legs: 12, armored: 15, whisper: 25, demolisher: 35, builder: 40 };
const ENEMY_BASE = {   // hp, danno, velocita, ricarica attacco, portata
  warrior: { hp: 50, dmg: 15, spd: 7.5, cd: 1.1, reach: 2.0 },
  archer: { hp: 20, dmg: 10, spd: 4.6, cd: 1.1, reach: 2.0 },
  arms: { hp: 60, dmg: 40, spd: 3.0, cd: 1.6, reach: 2.8 },
  legs: { hp: 30, dmg: 5, spd: 13, cd: 0.5, reach: 2.0 },
  armored: { hp: 150, dmg: 30, spd: 4.0, cd: 1.4, reach: 2.2 },
  whisper: { hp: 40, dmg: 0, spd: 7.5, cd: 9, reach: 0 },
  demolisher: { hp: 25, dmg: 0, spd: 15, cd: 99, reach: 0 },
  builder: { hp: 80, dmg: 20, spd: 7.5, cd: 1.1, reach: 2.0 }
};
const matMutantA = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xc9b68a }));
const matMutantL = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xb5c49a }));
function enemyHpMult(w) { return w < 5 ? 1 : 1 + 0.094 * (w - 5); }
function enemyScale(kind, wave) { return Math.pow(1.0125, Math.max(0, Math.floor((wave - ENEMY_FIRST[kind]) / 5))); }
function mutateRig(rig, kind) {
  const g = rig.group, upper = new THREE.Group();
  [...g.children].forEach(ch => { if (ch !== rig.legL && ch !== rig.legR) upper.add(ch); });
  g.add(upper); rig.upper = upper;
  const tint = kind === 'arms' ? matMutantA : matMutantL;
  g.traverse(o => { if (!o.isMesh) return; if (o.material === matBoneClean) o.material = tint; else if (o.material.isMeshBasicMaterial) o.material.color.setHex(kind === 'arms' ? 0xff8a2a : 0xd8ff2a); });
  if (kind === 'arms') {            // gorilla: spalle enormi, braccia fino a terra, gambe corte e tozze
    upper.position.y = -0.4; upper.scale.set(1.4, 1.15, 1.4);
    [rig.legL, rig.legR].forEach(l => l.scale.set(1.3, 0.62, 1.3));
    [rig.armL, rig.armR].forEach(a => {
      a.scale.set(2.3, 1.75, 2.3); a.rotation.x = -0.9;
      const fist = new THREE.Mesh(rockGeo0(), matMutantA); fist.scale.setScalar(0.17); fist.position.y = -0.95; a.add(fist);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); gl.position.set(0, -0.95, 0.12); a.add(gl);
    });
  } else {                          // cavalletta: gambe lunghissime con anelli neri, busto piccolo e piegato in avanti
    upper.position.y = 0.8; upper.scale.setScalar(0.85); upper.rotation.x = 0.35;
    [rig.legL, rig.legR].forEach(l => {
      l.position.y += 0.8; l.scale.set(1.1, 1.9, 1.1);
      [-0.47, -0.8].forEach(y => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 8), matBoneDark); r.position.y = y; l.add(r); });
    });
    [rig.armL, rig.armR].forEach(a => a.scale.set(0.7, 0.9, 0.7));
  }
}
function mutantArmsPose(sk, dt) {   // si trascina spingendosi con le braccia; prima del colpo le alza
  sk.animPhase += dt * 4.5;
  const pp = Math.sin(sk.animPhase);
  if (sk.windT !== undefined) { const k = 1 - Math.max(0, sk.windT) / 0.5; sk.armL.rotation.x = sk.armR.rotation.x = -0.5 - 2.3 * k; }
  else sk.armL.rotation.x = sk.armR.rotation.x = -0.95 + pp * 0.6;
  sk.legL.rotation.x = 0.85 + Math.sin(sk.animPhase * 2) * 0.08; sk.legR.rotation.x = 0.8 + Math.sin(sk.animPhase * 2 + 1) * 0.08;
  sk.upper.rotation.x = 0.35 + pp * 0.1; sk.upper.position.z = 0.15 * Math.max(0, pp);
}
const matPlate = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x7f8996 }));
const clouds = [];
function armorize(rig) {   // corazzato: piastre di metallo su busto, spalle, elmo e ginocchia
  const g = rig.group, ms = [];
  const add = (geo, x, y, z, parent) => { const m = new THREE.Mesh(geo, matPlate); m.position.set(x, y, z); (parent || g).add(m); ms.push(m); };
  add(new THREE.BoxGeometry(0.8, 0.95, 0.5), 0, 1.55, 0.04);
  add(new THREE.BoxGeometry(0.46, 0.22, 0.46), -0.55, 1.98, 0); add(new THREE.BoxGeometry(0.46, 0.22, 0.46), 0.55, 1.98, 0);
  add(new THREE.BoxGeometry(0.52, 0.32, 0.5), 0, 2.3, 0);
  [rig.legL, rig.legR].forEach(l => add(new THREE.BoxGeometry(0.26, 0.32, 0.28), 0, -0.47, 0.02, l));
  g.traverse(o => { if (o.isMesh && o.material && o.material.isMeshBasicMaterial) o.material.color.setHex(0xcfe8ff); });
  g.scale.setScalar(1.15); rig.armorMeshes = ms;
}
function robeify(rig) {    // sussurratore: veste viola con cappuccio, ossa nascoste tranne le gambe
  const g = rig.group, robeMat = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x4b2a6e }));
  g.children.forEach(ch => { if (ch !== rig.legL && ch !== rig.legR) ch.visible = false; });
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.68, 1.55, 8), robeMat); robe.position.y = 1.5;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 8), robeMat); hood.position.y = 2.35;
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.1), new THREE.MeshLambertMaterial({ color: 0x120a1c })); face.position.set(0, 2.1, 0.3);
  const glow = new THREE.MeshBasicMaterial({ color: 0xb36bff });
  const eL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.04), glow), eR = eL.clone(); eL.position.set(-0.09, 2.12, 0.36); eR.position.set(0.09, 2.12, 0.36);
  const wand = new THREE.Group(), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 5), matWood), orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), glow);
  orb.position.y = 0.7; wand.add(shaft, orb); wand.position.set(0.55, 1.45, 0.3); wand.rotation.x = 0.4;
  g.add(robe, hood, face, eL, eR, wand);
}
function dropPlates(p, n) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), new THREE.MeshLambertMaterial({ color: 0xaab4c0 }));
    m.position.set(p.x + (Math.random() - 0.5) * 1.6, 0.1, p.z + (Math.random() - 0.5) * 1.6); m.rotation.y = Math.random() * 6; scene.add(m); platePickups.push(m);
  }
}
function breakArmor(sk) {   // seconda vita: la corazza si spezza, torna con 50 HP come scheletro normale
  sk.armored = false; const hb = Math.round(50 * enemyHpMult(state.waveNumber)); sk.hp = hb; sk.maxHp = hb; sk.damage = 15; sk.speed = 7.5; sk.atkCd = 1.1; sk.reach = 2.0; sk.frozenT = 0.5; sk.flashTimer = 0.15;
  (sk.armorMeshes || []).forEach(m => m.parent && m.parent.remove(m)); sk.armorMeshes = []; sk.group.scale.setScalar(1);
  const c = sk.group.position.clone(); c.y = 1.2; spawnChips(c, chipRock, 10, 8); sfx.slam();
  dropPlates(sk.group.position, 1 + (Math.random() < 0.5 ? 1 : 0)); showToast('Corazza spezzata!');
}
function whisperPulse(sk) {
  const heal = Math.random() < 0.5, p = sk.group.position;
  ringFx(p.x, 0.15, p.z, heal ? 0x35ff6b : 0xffd15c, 12);
  skeletons.forEach(o => {
    if (o === sk || Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z) > 12) return;
    if (heal) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.5);
    else { o.spd0 = o.spd0 || o.speed; o.speed = o.spd0 * 1.6; o.boostT = 3; }
  });
  if (Math.hypot(p.x - state.pos.x, p.z - state.pos.z) < 40) sfx.playTone(heal ? 330 : 520, heal ? 440 : 700, 0.45, 'sine', 0.08);
}
function whisperAI(sk, dt, dist, toPlayer) {   // resta dietro le linee a circa 14 m, ogni 15 s cura (meta vita) o accelera gli alleati
  if (dist < 11) sk.group.position.addScaledVector(toPlayer, -sk.speed * dt);
  else if (dist > 17) sk.group.position.addScaledVector(toPlayer, sk.speed * dt);
  sk.animPhase += dt * 9; sk.legL.rotation.x = Math.sin(sk.animPhase) * 0.5; sk.legR.rotation.x = -Math.sin(sk.animPhase) * 0.5;
  sk.waveT = (sk.waveT === undefined ? 6 + Math.random() * 6 : sk.waveT) - dt;
  if (sk.waveT <= 0) { sk.waveT = 15; whisperPulse(sk); }
}
function spawnInfectCloud(p) {   // alla morte del sussurratore: nube infetta che rallenta
  const m = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9a5cff, transparent: true, opacity: 0.35, depthWrite: false }));
  m.position.set(p.x, 1.1, p.z); scene.add(m); clouds.push({ m, t: 6 });
}
function updateClouds(dt) {
  if (state.slowT > 0) state.slowT -= dt;
  for (let i = clouds.length - 1; i >= 0; i--) {
    const c = clouds[i]; c.t -= dt; c.m.scale.setScalar(1 + 0.08 * Math.sin(c.t * 6)); c.m.material.opacity = Math.min(0.35, c.t * 0.12);
    if (Math.hypot(c.m.position.x - state.pos.x, c.m.position.z - state.pos.z) < 2.3 && state.pos.y - 1.75 < 2.5) { if (!(state.slowT > 0)) showToast('Nube infetta: sei rallentato!'); state.slowT = 5; }
    if (c.t <= 0) { scene.remove(c.m); clouds.splice(i, 1); }
  }
}
