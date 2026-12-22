'use strict';
/* === 30-v35.js - v35: livelli di "affila arma", porta della cabina sfondabile, Base che segue ovunque === */

/* ------------------------------------------------------------------ AFFILA ARMA
   Solo le spade (o la baguette) si affilano: massimo 10 livelli, +10 danni ciascuno.
   "???" si affila al suo posto: massimo 5 livelli, +30 danni a colpo e +10 per viticcio del buco nero. */
const SWORD_UP_COST = [40, 60, 90, 130, 180, 240, 320, 420, 540, 700];          // ossa
const SHADOW_UP_COST = [[500, 20], [800, 40], [1200, 60], [1700, 90], [2400, 130]];   // ossa + lastre di metallo
function sharpenIsShadow() { const sl = inventory.find(x => x.id === 'sword_slot'); return !!sl && sl.variants[sl.variantIndex].id === 'shadow_sword'; }
function sharpenMaxed() { return sharpenIsShadow() ? state.shadowLvl >= 5 : state.swordLvl >= 10; }
function sharpenLabel() {
  if (sharpenIsShadow()) return state.shadowLvl >= 5 ? "AFFILA '???' (LIVELLO MASSIMO 5/5)" : "AFFILA '???' +30 DMG, +10 VITICCI (" + SHADOW_UP_COST[state.shadowLvl][0] + ' OSSA + ' + SHADOW_UP_COST[state.shadowLvl][1] + ' LASTRE) [' + state.shadowLvl + '/5]';
  return state.swordLvl >= 10 ? 'AFFILA SPADA (LIVELLO MASSIMO 10/10)' : 'AFFILA SPADA +10 DMG (' + SWORD_UP_COST[state.swordLvl] + ' OSSA) [' + state.swordLvl + '/10]';
}
function sharpenClick() {
  if (sharpenIsShadow()) {
    if (state.shadowLvl >= 5) { daveDialogueEl.textContent = '"Quella lama ha gia troppo potere. Piu di cosi... non voglio nemmeno pensarci."'; return; }
    const [b, p] = SHADOW_UP_COST[state.shadowLvl];
    if (state.bones < b || plateCount < p) { daveDialogueEl.textContent = '"Per toccare quella lama mi servono ' + b + ' ossa e ' + p + ' lastre di metallo."'; return; }
    state.bones -= b; plateCount -= p; state.shadowLvl++; daveDialogueEl.textContent = '"...Senti come vibra? Non so cosa le sto facendo. Ma tiene."'; sfx.buy(); updateHUD(); renderDaveShopButtons(); return;
  }
  if (state.swordLvl >= 10) { daveDialogueEl.textContent = '"Non posso affilarla oltre. Non so cosa succede se si superano i limiti... potrebbe essere molto pericoloso."'; return; }
  const c = SWORD_UP_COST[state.swordLvl];
  if (state.bones < c) { daveDialogueEl.textContent = '"Ti mancano ossa! Raccolgile dagli scheletri di notte."'; return; }
  state.bones -= c; state.swordLvl++; state.swordDamage += 10; daveDialogueEl.textContent = '"Lama affilata con polvere d\'osso antico. Taglia che e una meraviglia!"'; sfx.buy(); updateHUD(); renderDaveShopButtons();
}

/* ------------------------------------------------------------------ PORTA DELLA CABINA SFONDABILE DAI NEMICI
   Il giocatore non la sfonda (si apre e si chiude con [E]); gli scheletri che la premono la sfondano
   (circa 10 colpi in fila, i demolitori la fanno saltare). All'alba Dave la ripara da solo. */
const CABIN_DOOR_HP = 150, CABIN_DOOR_Z = CABIN_Z + 4.25;
let cabinDoorHp = CABIN_DOOR_HP;
function cabinDoorDamage(d) {
  if (cabinDoorBroken || cabinDoorOpen) return;
  cabinDoorHp -= d;
  if (cabinDoorHp <= 0) cabinDoorSmash();
}
function cabinDoorSmash() {
  cabinDoorBroken = true; cabinDoorOpen = true; cabinDoorHp = 0;
  const i = colliders.indexOf(cabinDoorCollider); if (i !== -1) colliders.splice(i, 1);
  cabinDoorPivot.rotation.set(0, -Math.PI * 0.72, 0.4); cabinDoorPivot.position.y = 0.1;
  spawnChips(new THREE.Vector3(CABIN_X, 1.2, CABIN_DOOR_Z + 0.4), matWood, 26, 8); sfx.slam(); state.shakeTimer = 0.45;
  showToast('LA PORTA DELLA CABINA E STATA SFONDATA! Dave: "Ehi! Quella la ripariamo domattina!"');
}
function cabinDoorRepair() {
  if (!cabinDoorBroken && cabinDoorHp >= CABIN_DOOR_HP) return;
  const wasBroken = cabinDoorBroken;
  cabinDoorBroken = false; cabinDoorOpen = false; cabinDoorHp = CABIN_DOOR_HP;
  cabinDoorPivot.rotation.set(0, 0, 0); cabinDoorPivot.position.y = 0.3;
  if (colliders.indexOf(cabinDoorCollider) === -1) colliders.push(cabinDoorCollider);
  if (wasBroken) showToast('Dave ha riparato la porta della cabina');
}
function cabinDoorBlast(x, z, R) { if (Math.hypot(x - CABIN_X, z - CABIN_DOOR_Z) <= R + 1.4) cabinDoorDamage(80); }
function updateCabinDoor(dt) {
  if (cabinDoorBroken || cabinDoorOpen || !state.started || state.paused) return;
  if (state.mine || aqua.active || shadow.active || (boss.active && boss.inArena) || EPI.active) return;
  let n = 0;
  for (const sk of skeletons) {
    if (!sk.group.visible || sk.hp <= 0 || sk.emergeTimer > 0) continue;
    const dx = sk.group.position.x - CABIN_X, dz = sk.group.position.z - CABIN_DOOR_Z;
    if (Math.abs(dx) < 2.2 && dz > -0.4 && dz < 2.6) n += sk.kind === 'arms' ? 3 : sk.kind === 'armored' ? 2 : sk.kind === 'archer' ? 0 : 1;
  }
  if (n > 0) {
    cabinDoorDamage(n * 15 * dt); cabinDoorPivot.rotation.y = (Math.random() - 0.5) * 0.03;
    if (Math.random() < dt * 4) { sfx.playNoise(0.08, 420, 0.16); spawnChips(new THREE.Vector3(CABIN_X + (Math.random() - 0.5) * 2, 1.0 + Math.random(), CABIN_DOOR_Z + 0.5), matWood, 2, 3); }
  } else if (cabinDoorPivot.rotation.y !== 0) cabinDoorPivot.rotation.y = 0;
}

/* ------------------------------------------------------------------ BASE O.R. CHE SEGUE OVUNQUE
   Con le ruote e "segui" attivo la Base ti segue anche in miniera, nelle arene dei boss e nell'Abisso
   (sul fondale: colpisce anche i nemici che nuotano). Non spara attraverso i muri. Se prende 500 di danno
   va in blocco per 5 secondi. I boss veri e propri (Mietitrice, Ombra, Sovradosato) non sono bersagli suoi:
   ne combatte gli sgherri. */
baseO.stunT = 0; baseO.dmgAcc = 0;
function baseWallDist(ox, oz, dx, dz, maxD) {            // distanza dal primo muro (collider a tutta altezza) lungo un raggio
  let best = maxD;
  for (const b of colliders) {
    if ((b.h !== undefined && b.h < 1.6) || b === baseO.col) continue;
    if (ox > b.minX && ox < b.maxX && oz > b.minZ && oz < b.maxZ) continue;       // l'origine e' dentro: ignora
    let t0 = 0, t1 = best;
    if (Math.abs(dx) < 1e-6) { if (ox < b.minX || ox > b.maxX) continue; } else { let a = (b.minX - ox) / dx, c = (b.maxX - ox) / dx; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-6) { if (oz < b.minZ || oz > b.maxZ) continue; } else { let a = (b.minZ - oz) / dz, c = (b.maxZ - oz) / dz; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) continue; }
    if (t0 < best) best = t0;
  }
  return best;
}
function baseLOS(ox, oz, tx, tz) { const dx = tx - ox, dz = tz - oz, d = Math.hypot(dx, dz); if (d < 0.1) return true; return baseWallDist(ox, oz, dx / d, dz / d, d) >= d - 0.05; }
function baseVulnerable() { const W = baseO.wheel; return baseO.st === 'working' && W.installed && W.follow && !baseO.anim && baseO.g && baseO.g.visible && !(baseO.stunT > 0); }
function baseHurt(d) {
  if (!baseVulnerable()) return false;
  baseO.dmgAcc += d; sfx.playNoise(0.06, 1500, 0.1);
  if (baseO.dmgAcc >= 500) {
    baseO.dmgAcc = 0; baseO.stunT = 5; if (baseO.fire) { scene.remove(baseO.fire.laser); baseO.fire = null; }
    sfx.playTone(320, 60, 0.9, 'sawtooth', 0.12); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.2); showToast('La Base O.R. e andata in blocco per 5 secondi!');
  }
  return true;
}
function baseHurtNear(x, z, r, d) { if (!baseVulnerable()) return false; const p = baseO.g.position; if (Math.hypot(p.x - x, p.z - z) > r + 1.3) return false; return baseHurt(d); }
function baseProjHit(pos, d) { if (!baseVulnerable()) return false; const p = baseO.g.position; if (Math.hypot(p.x - pos.x, p.z - pos.z) > 1.7 || pos.y > 3.4) return false; return baseHurt(d); }
function baseArrowHit(arr) { return baseProjHit(arr.mesh.position, arr.damage); }
function baseSkeletonAttack(sk, distToPlayer) {          // gli scheletri colpiscono la Base se e' lei la piu' vicina a portata
  if (sk.attackCooldown > 0 || !baseVulnerable()) return;
  const p = baseO.g.position, d = Math.hypot(sk.group.position.x - p.x, sk.group.position.z - p.z), reach = (sk.reach || 2.0) + 1.3;
  if (d > reach || (distToPlayer <= (sk.reach || 2.0) && distToPlayer < d)) return;
  sk.attackCooldown = sk.atkCd || 1.1; baseHurt(sk.damage);
}
function baseStunTick(dt) {
  baseO.stunT -= dt; const g = baseO.g; g.rotation.z = Math.sin(performance.now() / 55) * 0.06;
  if (baseO.ring) { baseO.ring.visible = true; baseO.ring.material.color.setHex(0x555555); }
  if (Math.random() < dt * 12) spawnChips(new THREE.Vector3(g.position.x + (Math.random() - 0.5) * 1.5, 1.6 + Math.random() * 1.2, g.position.z + (Math.random() - 0.5) * 1.5), chipRock, 1, 3);
  if (baseO.stunT <= 0) { baseO.stunT = 0; g.rotation.z = 0; showToast('La Base O.R. si e riavviata'); }
}
function baseHitAqua(f, x, z) {                              // le spine colpiscono anche i nemici che nuotano (sul fondale arrivano in alto)
  if (!aqua.active) return;
  for (const e of aqua.enemies) {
    if (!e.alive || f.hit.has(e) || Math.hypot(e.x - x, e.z - z) > 3.3 + e.rad * 0.6) continue;
    f.hit.add(e); aquaDamage(e, f.dmg, false); e.vx += f.dir.x * 6; e.vz += f.dir.z * 6;
  }
}

/* ------------------------------------------------------------------ BASE O.R. NELL'ULTIMA STANZA DELL'ABISSO
   Sul fondale dell'ultima stanza c'e' la Base O.R., ricoperta di fungo O.R.: col piccone si libera
   (10 colpi col piccone di ossa) e, appena libera, te la porti dietro (portala da Dave). */
const AQ_POD_HP = 10;
let aquaPodHint = 0;
function aquaPodBuild() {
  if (aqua.pod || !aqua.root) return;
  const zs = ABY.z + 3 * 40, px = ABY.x - 6, pz = zs + 10, g = new THREE.Group();
  g.position.set(px, 0, pz);
  const model = baseO.g.clone(true); model.visible = true; model.position.set(0, 0, 0); model.rotation.set(0, 0.6, 0); model.scale.setScalar(1); g.add(model);
  const bulbs = [];
  for (let i = 0; i < 34; i++) bulbs.push(makeSlimeBulb(g, (Math.random() - 0.5) * 3.2, 0.15 + Math.random() * 2.7, (Math.random() - 0.5) * 3.2, 0.26 + Math.random() * 0.42));
  for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, td = makeTendril(g, Math.cos(a) * 1.3, 0.3 + Math.random() * 2.2, Math.sin(a) * 1.3, Math.cos(a) * 0.7, 0.3 + Math.random() * 0.8, Math.sin(a) * 0.7, 1.0 + Math.random() * 1.2, 0.09, 'always'); td.owner = 'pod'; }
  const halo = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 9), new THREE.MeshBasicMaterial({ color: 0x39ff6a, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.y = 1.3; g.add(halo);
  aqua.root.add(g);
  aqua.pod = { g, model, bulbs, hp: AQ_POD_HP, max: AQ_POD_HP, alive: true, shake: 0, x: px, z: pz };
}
function aquaPodSync() {                   // la Base e' li' finche' non ce l'hai (o non l'hai gia avuta da altre parti)
  if (!aqua.root) return;
  if (baseO.st === 'none') {
    if (!aqua.pod || !aqua.pod.alive) { if (aqua.pod) { aqua.root.remove(aqua.pod.g); purgeTendrils('pod'); aqua.pod = null; } aquaPodBuild(); }
    else aqua.pod.g.visible = true;
  } else if (aqua.pod) aqua.pod.g.visible = false;
}
function aquaPodMelee(slotId, variant, heavy, look) {
  const pod = aqua.pod; if (!pod || !pod.alive || !pod.g.visible) return false;
  const t = labRaySphere(state.pos, look, pod.x, 1.3, pod.z, 2.3);
  if (t < 0 || t > 5.8) return false;
  if (slotId !== 'pick_slot') { if (performance.now() - aquaPodHint > 2500) { aquaPodHint = performance.now(); showToast('Il fungo e duro: serve un piccone per liberare la base!'); } sfx.deflectArrow(); return true; }
  const power = ((variant && PICK_ROCK_POWER[variant.id]) || 1) * (heavy ? 2 : 1); pod.hp -= power; pod.shake = 0.2;
  const keep = Math.ceil(pod.bulbs.length * Math.max(0, pod.hp) / pod.max); pod.bulbs.forEach((b, i) => { b.visible = i < keep; });
  spawnChips(new THREE.Vector3(pod.x + (Math.random() - 0.5) * 2.5, 1 + Math.random() * 2, pod.z + (Math.random() - 0.5) * 2.5), chipRock, 3, 3); labSpores(new THREE.Vector3(pod.x, 1.8, pod.z), 4);
  sfx.playNoise(0.1, 700, 0.2); sfx.playTone(150, 55, 0.1, 'square', 0.12); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.08);
  if (pod.hp <= 0) aquaPodFree();
  return true;
}
function aquaPodFree() {
  const pod = aqua.pod; pod.alive = false; purgeTendrils('pod'); pod.g.visible = false;
  for (let k = 0; k < 5; k++) { spawnChips(new THREE.Vector3(pod.x, 1.5, pod.z), chipRock, 8, 8); labSpores(new THREE.Vector3(pod.x, 1.8, pod.z), 10); }
  sfx.slam(); sfx.pickup(); sfx.playTone(392, null, 0.8, 'sine', 0.08); setTimeout(() => sfx.playTone(588, null, 1.0, 'sine', 0.07), 220); state.shakeTimer = 0.45;
  if (baseO.st === 'none') { baseO.st = 'carried'; showToast('HAI LIBERATO LA BASE O.R.! Portala da Dave'); } else showToast('Il fungo si sgretola: la base non c\'e piu');
}
function aquaPodTick(dt) {
  const pod = aqua.pod; if (!pod || !pod.alive) return;
  if (pod.shake > 0) { pod.shake -= dt; pod.model.position.x = (Math.random() - 0.5) * 0.14 * (pod.shake / 0.2); if (pod.shake <= 0) pod.model.position.x = 0; }
}
