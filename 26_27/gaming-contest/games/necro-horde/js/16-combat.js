'use strict';
/* === 16-combat.js - Mischia, dash, interazioni === */
/* ==========================================================================
   9. MELEE COMBAT (INCLUDES ARROW DEFLECTION), DASH & INTERACT
   ========================================================================== */
function triggerDash() {
  if (state.dashActiveTimer > 0) return;
  if (baseCarried()) { showToast('Con la base O.R. in braccio non puoi scattare'); return; }
  let usedVoid = false;
  if (!state.godInfDash && state.dashCharges < 1) { if (voidDashAvailable()) usedVoid = true; else return; }

  if (!state.godInfDash) { if (usedVoid) state.voidDash -= 1; else state.dashCharges -= 1; }

  const forward = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
  const right = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
  const move = new THREE.Vector3();
  if (keys[KB.forward]) move.add(forward);
  if (keys[KB.back]) move.sub(forward);
  if (keys[KB.right]) move.add(right);
  if (keys[KB.left]) move.sub(right);
  if (move.lengthSq() === 0) move.copy(forward);
  move.normalize();

  state.dashDir.copy(move);
  state.dashActiveTimer = 0.16;
  sfx.dash();
}

function releaseSwordAttack() {
  if (state.inLake && !aqua.active) { state.isCharging = false; state.chargeTime = 0; showToast('Non puoi attaccare nell\'acqua!'); return; }
  if (inventory[currentSlotIndex].id === 'lantern_slot' && !lanternLit) { state.isCharging = false; state.chargeTime = 0; startRelight(); return; }
  if (inventory[currentSlotIndex].id === 'bow_slot') {
    const c = state.chargeTime; state.isCharging = false; state.chargeTime = 0; fireBow(c); return;
  }
  let wasHeavy = state.chargeTime >= 0.7;
  state.isCharging = false;
  state.chargeTime = 0;
  if (state.swingCooldown > 0) return;
  if (wasHeavy) { if (state.dashCharges >= 1.5) state.dashCharges -= 1.5; else { wasHeavy = false; showToast('Servono 1,5 scatti di stamina per il colpo pesante'); } }

  // Auto-switch to Sword slot if holding Lantern
  if (inventory[currentSlotIndex].id === 'lantern_slot') {
    equipSlot(0, false);
  }

  const activeSlot = inventory[currentSlotIndex];
  const activeVar = activeSlot.variants[activeSlot.variantIndex];
  hitFreeze = activeVar.freeze || 0;

  state.swingTimer = 0.22;
  state.swingCooldown = (wasHeavy ? 0.34 : 0.22) / activeVar.speedMult;
  slashArc.material.opacity = wasHeavy ? 0.95 : 0.65;
  slashArc.material.color.setHex(activeVar.color);
  sfx.swing(wasHeavy);

  const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(state.pitch, state.yaw, 0, 'YXZ'));

  const baseReach = 5.4 + activeVar.reachBonus;
  const reach = wasHeavy ? baseReach + 1.1 : baseReach;
  const baseDmg = Math.round(state.swordDamage * activeVar.dmgMult) + (activeVar.id === 'shadow_sword' ? 30 * state.shadowLvl : 0);   // ???: +30 a colpo per livello
  const dmg = wasHeavy ? Math.round(baseDmg * 2) : baseDmg;

  // Deflect incoming enemy arrows in front of you!
  for (let a = enemyArrows.length - 1; a >= 0; a--) {
    const arr = enemyArrows[a];
    const toArr = arr.mesh.position.clone().sub(state.pos);
    const dist = toArr.length();
    if (dist <= reach && forward.dot(toArr.normalize()) > 0.2) {
      scene.remove(arr.mesh);
      enemyArrows.splice(a, 1);
      sfx.deflectArrow();
      triggerHitmarker();
      showToast('Freccia deviata!');
    }
  }

  breakProps(dmg, reach, forward);
  if (activeSlot.id === 'pick_slot') tryDig(activeVar);
  boulderSwing(activeSlot.id, activeVar, wasHeavy, forward);
  let hitAny = false;
  for (let i = skeletons.length - 1; i >= 0; i--) {
    const sk = skeletons[i];
    const skPos = sk.group.position.clone().add(new THREE.Vector3(0, 1.2, 0));
    const toSk = skPos.sub(state.pos);
    const dist = toSk.length();
    if (dist <= reach) {
      toSk.normalize();
      if (forward.dot(toSk) > 0.22 || dist < 2.4) {
        meleeLight = !wasHeavy;
        damageSkeleton(i, dmg, forward, (wasHeavy ? 2.4 : 1.65) * (activeVar.kb || 1));
        meleeLight = false;
        if (activeVar.fire && sk.hp > 0 && !(sk.armored && !wasHeavy)) igniteSk(sk, 5, 5);
        hitAny = true;
      }
    }
  }

  for (const tb of [...tombs]) { const dx = tb.x - state.pos.x, dz = tb.z - state.pos.z, dd = Math.hypot(dx, dz); if (dd <= reach + 1.0 && (dd < 2.6 || (forward.x * dx + forward.z * dz) / dd > 0.22)) { damageTomb(tb, dmg); hitAny = true; } }
  if (bossOnMelee(dmg, reach, forward)) hitAny = true;
  if (labOnMelee(dmg, reach, forward, activeSlot.id, activeVar, wasHeavy)) hitAny = true;
  if (shadowOnMelee(dmg, reach, forward, activeSlot.id, activeVar, wasHeavy)) hitAny = true;
  if (aquaOnMelee(dmg, reach, forward, activeSlot.id, activeVar, wasHeavy)) hitAny = true;
  if (hitAny) {
    triggerHitmarker();
    state.hitStopTimer = wasHeavy ? 0.04 : 0.02;
    state.shakeTimer = wasHeavy ? 0.14 : 0.07;
  }
}

function triggerHitmarker() {
  const hm = document.getElementById('hitmarker');
  hm.classList.add('active');
  setTimeout(() => hm.classList.remove('active'), 110);
}

const playerArrows = [];
function fireBow(charge) {
  if (aqua.active) { showToast("Le frecce non funzionano sott'acqua"); return; }
  const bv = inventory[currentSlotIndex].variants[0];
  const ratio = Math.max(0.3, Math.min(1, charge / (bv.fastDraw ? 0.55 : 1.0)));
  if (arrowCount <= 0) { showToast('Niente frecce! Comprane da Dave o raccoglile dagli arcieri'); return; }
  const shots = bv.tripleShot ? [-0.07, 0, 0.07] : bv.doubleShot ? [-0.05, 0.05] : [0];
  if (arrowCount < shots.length) { showToast(`Servono ${shots.length} frecce per sparare!`); return; }
  arrowCount -= shots.length;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  shots.forEach(off => {
    const d = dir.clone().add(new THREE.Vector3(Math.cos(state.yaw) * off, 0, -Math.sin(state.yaw) * off)).normalize();
    const mesh = buildFireArrow();
    mesh.position.copy(state.pos).addScaledVector(d, 0.8); mesh.position.y -= 0.15;
    mesh.lookAt(mesh.position.clone().add(d));
    scene.add(mesh);
    playerArrows.push({ mesh, vel: d.multiplyScalar(40 + 20 * ratio), dmg: Math.round(15 + 45 * ratio), life: 3 });
  });
  sfx.swing(false);
  updateHUD();
}

function updatePlayerArrows(dt) {
  for (let i = playerArrows.length - 1; i >= 0; i--) {
    const a = playerArrows[i];
    a.vel.y -= 7 * dt;
    a.mesh.position.addScaledVector(a.vel, dt);
    a.mesh.lookAt(a.mesh.position.clone().add(a.vel));
    a.life -= dt;
    const wallHit = pointHitsWall(a.mesh.position); let done = a.life <= 0;
    if (!done) {
      for (let k = 0; k < skeletons.length; k++) {
        const sp = skeletons[k].group.position;
        if (Math.hypot(a.mesh.position.x - sp.x, a.mesh.position.z - sp.z) < 0.8 && a.mesh.position.y > sp.y && a.mesh.position.y < sp.y + 2.2) {
          const kd = a.vel.clone().setY(0).normalize();
          damageSkeleton(k, a.dmg, kd, 0.6); triggerHitmarker(); done = true; break;
        }
      }
      if (!done) for (const tb of tombs) { if (Math.hypot(a.mesh.position.x - tb.x, a.mesh.position.z - tb.z) < 1.0 && a.mesh.position.y < 3) { damageTomb(tb, a.dmg); triggerHitmarker(); done = true; break; } }
      if (!done && labArrowHit(a)) { triggerHitmarker(); done = true; }
      if (!done && shadowArrowHit(a)) { triggerHitmarker(); done = true; }
      if (!done && boss.active && boss.casters.length && bossHitCasters(a.mesh.position.x, a.mesh.position.z, a.mesh.position.y, 1.7, a.dmg)) { triggerHitmarker(); done = true; }
      if (!done && boss.active && boss.mode === 'fight' && boss.g) { const bp = boss.g.position; if (Math.hypot(a.mesh.position.x - bp.x, a.mesh.position.z - bp.z) < 1.9 && a.mesh.position.y < 4) { damageBoss(a.dmg); triggerHitmarker(); done = true; } }
    }
    if (wallHit) done = true;
    if (done) { scene.remove(a.mesh); playerArrows.splice(i, 1); }
  }
}

function damageSkeleton(index, dmg, knockDir, knockStrength = 1.65) {
  const sk = skeletons[index];
  if (!sk) return;
  if (sk.vuln > 0 && !dotMode) dmg *= 1.5;
  if (sk.armored && meleeLight) { sfx.deflectArrow(); sk.flashTimer = 0.1; if (!armorHint) { armorHint = true; showToast('Armatura! Serve un colpo pesante (tieni premuto LMB)'); } return; }
  if (sk.armored) { const swd = inventory.find(x => x.id === 'sword_slot'), ref = Math.max(1, Math.round(state.swordDamage * 2 * (swd ? swd.variants[swd.variantIndex].dmgMult : 1))); sk.hp -= sk.maxHp * Math.min(1.2, dmg / ref) / 2.6; }   // la corazza regge sempre 3 colpi pesanti
  else sk.hp -= dmg;
  if (sk.hp <= 0 && sk.armored) { breakArmor(sk); return; }
  if (hitFreeze > 0) sk.frozenT = hitFreeze;
  sk.flashTimer = 0.12;
  sk.group.position.addScaledVector(knockDir, knockStrength);
  resolveCircleWorldCollisions(sk.group.position, 0.52);
  if (!dotMode) { sk.attackCooldown = Math.max(sk.attackCooldown, 0.45); sk.velY = 4.2; }

  if (sk.hp <= 0) {
    sfx.hitBone(true);
    spawnBoneExplosion(sk.group.position);
    spawnBonePickup(sk.group.position);
    if (Math.random() < 0.45) spawnBonePickup(sk.group.position.clone().add(new THREE.Vector3(0.4, 0, 0.4)));
    scene.remove(sk.group);
    skeletons.splice(index, 1);
    state.kills++;
    if (sk.isArcher) { arrowCount += 2; showToast('+2 frecce ardenti'); updateHUD(); }
    if (sk.kind === 'whisper') spawnInfectCloud(sk.group.position);
    if (sk.kind === 'demolisher') queueBlast(sk.group.position);
    if (sk.kind === 'builder') builderDeath(sk);
  } else if (!dotMode) {
    sfx.hitBone(false);
  }
}

function openGraveModal() {
  state.graveModalOpen = true;
  state.paused = true;
  graveModalEl.style.display = 'flex';
  unlockPointer();
  sfx.pickup();
}

function closeGraveModal() {
  state.graveModalOpen = false;
  state.paused = false;
  graveModalEl.style.display = 'none';
  lockPointer();
}

document.getElementById('btn-grave-close').addEventListener('click', closeGraveModal);

function handleInteract() {
  if (state.mine) { if (aquaInteract()) return; mineInteract(); return; }
  if (shadowInteract()) return;
  if (baseInteract()) return;
  if (eventInteract()) return;
  if (!towerChestOpen && state.pos.y > 3 && Math.hypot(state.pos.x - TOWER_CHEST.x, state.pos.z - TOWER_CHEST.z) < 2.6) {
    towerChestOpen = true; plateCount += 5; sfx.buy(); showToast('Baule della torre: +5 lastre di metallo'); updateHUD(); return;
  }
  // 1. Pick up the mysterious Baguette (named simply "Baguette")
  if (!baguetteCollected && worldBaguetteMesh) {
    if (state.pos.distanceTo(worldBaguetteMesh.position) < 2.8) {
      baguetteCollected = true;
      worldBaguetteMesh.visible = false;
      skinSwordNames();
      equipSlot(0, false);
      sfx.buy();
      showToast('Hai raccolto la Baguette! Ora tutte le tue spade sono baguette. [' + kn('eat') + '] per mangiarla (ogni 40s)');
      return;
    }
  }

  // 2. Read the hidden gravestone inscription with [E]
  const graveFrontPos = new THREE.Vector3(SECRET_GRAVE_POS.x, 1.2, SECRET_GRAVE_POS.z + 0.6);
  if (state.pos.distanceTo(graveFrontPos) < 3.0) {
    openGraveModal();
    return;
  }

  // 2b. Letto nella torre
  if (state.pos.y > 3 && Math.hypot(state.pos.x - BED.x, state.pos.z - BED.z) < 2.6) {
    if (state.isNight) showToast('Non puoi dormire di notte!');
    else { state.hp = Math.min(state.maxHp, state.hp + 30); setPhase(true); showToast('Hai dormito: +30 HP. Cala la notte...'); }
    return;
  }

  // 2c. Miniera
  if (Math.hypot(state.pos.x, state.pos.z + 40.5) < 2.0) { enterMine(); return; }

  // 3. Cabin Door
  if (!cabinDoorBroken) {
    const doorPos = new THREE.Vector3(CABIN_X, 1.5, CABIN_Z + 4.25);
    if (state.pos.distanceTo(doorPos) < 3.6) {
      cabinDoorOpen = !cabinDoorOpen;
      cabinDoorPivot.rotation.y = cabinDoorOpen ? -Math.PI * 0.52 : 0;
      const idx = colliders.indexOf(cabinDoorCollider);
      if (cabinDoorOpen && idx !== -1) {
        colliders.splice(idx, 1);
      } else if (!cabinDoorOpen && idx === -1) {
        colliders.push(cabinDoorCollider);
      }
      sfx.jump();
      return;
    }
  }

  // 4. Talk / Buy with Dave
  const davePos = new THREE.Vector3(CABIN_X, 1.5, CABIN_Z - 2.2);
  if (state.pos.distanceTo(davePos) < 4.2) {
    openDavePanel();
  }
}
