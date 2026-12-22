'use strict';
/* === 19-loop-hud.js - Collisioni, HUD e loop principale === */
/* ==========================================================================
   12. SOLID WALL COLLISIONS (FOR BOTH PLAYER AND ALL SKELETONS!), HUD & LOOP
   ========================================================================== */
function obstacleTopAt(p, r, feetY, base = 0) {
  let top = base;
  for (const b of colliders) {
    if (b.h === undefined || b.h > feetY + 0.3) continue;
    const cx = Math.max(b.minX, Math.min(p.x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
    if ((p.x - cx) ** 2 + (p.z - cz) ** 2 < r * r * 0.8 && b.h > top) top = b.h;
  }
  return top;
}

function resolveCircleWorldCollisions(posVec, radius = 0.55, feetY = 0) {
  if (!state.mine && !(boss.active && boss.inArena) && !shadow.void) {
    posVec.x = Math.max(-ARENA_HALF + 1.2, Math.min(ARENA_HALF - 1.2, posVec.x));
    posVec.z = Math.max(-ARENA_HALF + 1.2, Math.min(ARENA_HALF - 1.2, posVec.z));
  }

  for (const box of colliders) {
    if (box.h !== undefined && feetY > box.h - 0.05) continue;
    if (box.so && posVec === state.pos) continue;
    const closestX = Math.max(box.minX, Math.min(posVec.x, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(posVec.z, box.maxZ));
    const dx = posVec.x - closestX;
    const dz = posVec.z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = radius - dist;
      posVec.x += (dx / dist) * overlap;
      posVec.z += (dz / dist) * overlap;
    }
  }
}

function pointHitsWall(posVec) {
  if (!state.mine && !(boss.active && boss.inArena) && !shadow.void && (Math.abs(posVec.x) > ARENA_HALF - 0.6 || Math.abs(posVec.z) > ARENA_HALF - 0.6)) return true;
  if (posVec.y <= 0.08) return true;
  for (const box of colliders) {
    if (posVec.x >= box.minX && posVec.x <= box.maxX &&
        posVec.z >= box.minZ && posVec.z <= box.maxZ &&
        posVec.y <= 3.8) {
      return true;
    }
  }
  return false;
}

function updateHUD() {
  document.getElementById('hp-text').textContent = `${Math.ceil(state.hp)} / ${state.maxHp}`;
  document.getElementById('hp-fill').style.width = `${Math.max(0, (state.hp / state.maxHp) * 100)}%`;
  document.getElementById('bones-count').textContent = state.bones + (plateCount ? ` | LASTRE: ${plateCount}` : '');
  document.getElementById('wave-text').textContent = `ONDATA ${state.waveNumber}`;
  document.getElementById('enemies-text').textContent = `SCHELETRI: ${skeletons.length + state.waveToSpawn}`;

  const phaseEl = document.getElementById('phase-text');
  if (state.isNight) {
    phaseEl.textContent = `NOTTE ${state.waveNumber}`;
    phaseEl.className = 'hud-pill phase-night';
  } else {
    phaseEl.textContent = `GIORNO ${state.dayNumber}`;
    phaseEl.className = 'hud-pill phase-day';
  }

  document.getElementById('dash-text').textContent = `${Math.floor(state.dashCharges)} / ${state.maxDashCharges}`;
  for (let i = 0; i < 3; i++) {
    const fill = document.getElementById(`dash-fill-${i}`);
    if (i < Math.floor(state.dashCharges)) fill.style.width = '100%';
    else if (i === Math.floor(state.dashCharges)) fill.style.width = `${(state.dashCharges % 1) * 100}%`;
    else fill.style.width = '0%';
  }

  const activeSlot = inventory[currentSlotIndex];
  const activeVar = activeSlot.variants[activeSlot.variantIndex];
  document.getElementById('weapon-name').textContent = getActiveItemDisplayName().toUpperCase();

  if (activeSlot.variants.length > 1) {
    document.getElementById('weapon-variant-tag').textContent =
      `VARIANTE ${activeSlot.variantIndex + 1}/${activeSlot.variants.length} (PREMI [${currentSlotIndex + 1}] PER CAMBIARE)`;
  } else if (activeSlot.id === 'baguette_slot') {
    document.getElementById('weapon-variant-tag').textContent = 'PREMI [' + kn('eat') + '] PER MANGIARE (+40 HP)';
  } else {
    document.getElementById('weapon-variant-tag').textContent = 'EQUIPAGGIATO';
  }

  if (activeSlot.id === 'sword_slot' || activeSlot.id === 'baguette_slot') {
    const dmg = Math.round(state.swordDamage * activeVar.dmgMult);
    document.getElementById('weapon-stats').textContent = `DANNO: ${dmg} | PORTATA: ESTESA`;
  } else {
    document.getElementById('weapon-stats').textContent = `RAGGIO LUCE: ${Math.round(activeVar.rangeMult * 100)}%`;
  }
  renderInventorySlotsHUD();
}

let prevTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;

  if (!state.started) {
    const t = now * 0.00035;
    camera.position.set(Math.sin(t) * 24, 9.5, Math.cos(t) * 24 - 4);
    camera.lookAt(0, 2.2, -14);
    weaponGroup.visible = false;
    renderer.setRenderTarget(renderTarget);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    return;
  }

  weaponGroup.visible = true;
  if (EPI.active) updateEpilogue(rawDt);

  if (boss.active && (boss.mode === 'grab' || boss.mode === 'cutscene' || boss.mode === 'ending')) updateBossCine(rawDt);
  if (state.paused || state.gameOver) {
    renderer.setRenderTarget(renderTarget);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    return;
  }

  if (state.hitStopTimer > 0) {
    state.hitStopTimer -= rawDt;
    renderer.setRenderTarget(renderTarget);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    return;
  }

  const dt = rawDt;

  if (daveJaw && daveHead) {
    daveJaw.position.y = -0.32 + Math.sin(now * 0.008) * 0.02;
    daveHead.rotation.y = Math.sin(now * 0.0018) * 0.14;
  }

  // Day/Night & Wave Spawning (includes guaranteed Skeleton Archers!)
  if (!state.isNight) {
    state.dayClock = (state.dayClock || 0) + dt;
  } else {
    if (state.waveToSpawn > 0 && !boss.active && !shadow.active) {
      state.spawnInterval -= dt;
      if (state.spawnInterval <= 0) {
        // Guarantee at least 2 archers in every wave (3rd and 6th spawn)
        let forceType = (state.spawnedThisWave === 2 || state.spawnedThisWave === 5) ? 'archer' : null;
        if (state.newKind && [1, 3, 4].includes(state.spawnedThisWave)) forceType = state.newKind;
        spawnSkeleton(state.waveNumber, forceType);
        state.spawnedThisWave++;
        state.waveToSpawn--;
        state.spawnInterval = Math.max(0.45, 1.35 - state.waveNumber * 0.08);
      }
    } else if (skeletons.length === 0 && tombs.length === 0 && pendingBlasts.length === 0 && !boss.active && !shadow.active) {
      if (state.waveNumber >= WAVE_LIMIT) { if (!state.gameOver) triggerVictory(); }
      else { state.waveNumber++; setPhase(false); }
    }
  }

  // Left arm & Lantern raising
  const lanternItem = lanternSlot();
  const lVar = lanternItem.variants[lanternItem.variantIndex];
  const wantLanternUp = state.isNight || state.mine || isLanternActive();
  const targetRaise = wantLanternUp ? (isLanternActive() ? 1.25 : 1.0) : 0.0;
  leftArmRaiseProgress = THREE.MathUtils.lerp(leftArmRaiseProgress, targetRaise, Math.min(1, dt * 4.5));

  const horizSpeed = Math.hypot(state.vel.x, state.vel.z);
  const bob = state.onGround ? Math.sin(now * 0.014) * Math.min(0.04, horizSpeed * 0.0025) : 0;

  leftArmPivot.position.x = -0.42;      // base: il pugno dell'armatura (26-armor.js) la modifica ogni frame, quindi va riazzerata qui
  leftArmPivot.rotation.y = 0.12;
  leftArmPivot.position.y = THREE.MathUtils.lerp(-0.58, -0.32, Math.min(1.25, leftArmRaiseProgress)) + bob * 0.8;
  leftArmPivot.position.z = THREE.MathUtils.lerp(-0.44, -0.54, Math.min(1.25, leftArmRaiseProgress));
  leftArmPivot.rotation.x = THREE.MathUtils.lerp(-0.45, 0.08, Math.min(1.25, leftArmRaiseProgress));
  handLanternGroup.rotation.z = Math.sin(now * 0.006) * 0.08;
  handLanternGroup.rotation.x = Math.cos(now * 0.005) * 0.06;

  const flicker = 1.0 + Math.sin(now * 0.025) * 0.08;
  playerLanternLight.distance = 32 * lVar.rangeMult;
  playerLanternLight.intensity = (leftArmRaiseProgress > 0.05 && lanternLit ? leftArmRaiseProgress * 28 : 0) * flicker;
  if (leftArmRaiseProgress > 0.05 && lanternLit) {
    hlCoreMat.color.setHex(lVar.lightColor);
  } else {
    hlCoreMat.color.setHex(0x332211);
  }

  updateArmor(dt);
  updateCabinDoor(dt);

  // 4 Path Lampposts
  for (const lamp of streetLamps) {
    if (state.isNight) {
      const lampFlicker = 1.0 + Math.sin(now * 0.018 + lamp.phaseOffset) * 0.12;
      lamp.light.intensity = 3.4 * lampFlicker;
      lamp.bulbMat.color.setHex(0xffbb44);
    } else {
      lamp.light.intensity = 0;
      lamp.bulbMat.color.setHex(0x4a3e35);
    }
  }

  // Dash recharge
  if (state.dashCharges < state.maxDashCharges) {
    state.dashCharges = Math.min(state.maxDashCharges, state.dashCharges + dt * 0.72);
  }

  // Player Movement
  const forward = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
  const right = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
  const wishDir = new THREE.Vector3();
  if (keys[KB.forward]) wishDir.add(forward);
  if (keys[KB.back]) wishDir.sub(forward);
  if (keys[KB.right]) wishDir.add(right);
  if (keys[KB.left]) wishDir.sub(right);
  if (wishDir.lengthSq() > 0) wishDir.normalize();

  const vignetteEl = document.getElementById('fx-vignette');

  if (aqua.active) { aquaMove(dt, wishDir); }
  else if (state.dashActiveTimer > 0) {
    state.dashActiveTimer -= dt;
    state.vel.x = state.dashDir.x * 38;
    state.vel.z = state.dashDir.z * 38;
    state.vel.y = 0;
    camera.fov = THREE.MathUtils.lerp(camera.fov, 96, 0.35);
    vignetteEl.style.boxShadow = 'inset 0 0 90px rgba(56, 232, 255, 0.45)';
  } else {
    camera.fov = THREE.MathUtils.lerp(camera.fov, 82, 0.18);
    vignetteEl.style.boxShadow = state.hp < 30
      ? 'inset 0 0 85px rgba(220, 20, 20, 0.55)'
      : 'inset 0 0 60px rgba(0, 0, 0, 0.65)';

    const maxSpeed = 16.5 * (state.inLake ? 0.55 : 1) * (state.slowT > 0 ? 0.5 : 1) * (baseCarried() ? 0.65 : 1);
    if (state.onGround) {
      const targetVx = wishDir.x * maxSpeed;
      const targetVz = wishDir.z * maxSpeed;
      state.vel.x = THREE.MathUtils.lerp(state.vel.x, targetVx, Math.min(1, dt * 16));
      state.vel.z = THREE.MathUtils.lerp(state.vel.z, targetVz, Math.min(1, dt * 16));
    } else {
      state.vel.x += wishDir.x * 32 * dt;
      state.vel.z += wishDir.z * 32 * dt;
      const horiz = Math.hypot(state.vel.x, state.vel.z);
      if (horiz > 26) {
        state.vel.x = (state.vel.x / horiz) * 26;
        state.vel.z = (state.vel.z / horiz) * 26;
      }
    }

    if (state.godNoclip) { state.vel.x = wishDir.x * 26; state.vel.z = wishDir.z * 26; }
    state.vel.y -= 28 * dt;
  }
  if (state.godNoclip) state.vel.y = (keys[KB.jump] ? 14 : 0) - (keys['KeyC'] ? 14 : 0);

  const nSteps = Math.min(14, Math.max(1, Math.ceil(state.vel.length() * dt / 0.22)));
  for (let si = 0; si < nSteps; si++) {
  state.pos.addScaledVector(state.vel, dt / nSteps);

  if (!state.godNoclip) {
  const floorY = 1.75 + obstacleTopAt(state.pos, 0.55, state.pos.y - 1.75, state.mine ? mineFloorAt(state.pos.x, state.pos.z) : 0) - (state.swim && !state.mine ? 0.75 : 0);
  state.onGround = false;
  if (state.pos.y <= floorY && state.vel.y <= 0.01) {
    state.pos.y = floorY;
    state.vel.y = 0;
    state.onGround = !state.swim;
  }

  resolveCircleWorldCollisions(state.pos, 0.55, state.pos.y - 1.75);
  } else state.onGround = false;
  }
  updateFullbright(); updateScanner(dt); updateEvents(dt); updateAbilities(dt);
  updateLakeAndMatch(dt);
  updateMine(dt);
  updateBoulders(dt);
  updateLab(dt);
  updateShadow(dt);
  updateAbyss(dt);
  updateBase(dt);

  const strafeInput = (keys[KB.right] ? 1 : 0) - (keys[KB.left] ? 1 : 0);
  const targetRoll = -strafeInput * 0.042;
  camera.position.copy(state.pos);
  if (state.shakeTimer > 0) {
    state.shakeTimer -= dt;
    camera.position.x += (Math.random() - 0.5) * 0.22;
    camera.position.y += (Math.random() - 0.5) * 0.22;
  }
  camera.rotation.order = 'YXZ';
  camera.rotation.y = state.yaw;
  camera.rotation.x = state.pitch;
  camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, targetRoll, 0.2);
  camera.updateProjectionMatrix();

  swordPivot.position.y = -0.26 + bob;

  const chargeRing = document.getElementById('charge-ring');
  if (state.isCharging) {
    state.chargeTime += dt;
    const ratio = Math.min(1, state.chargeTime / 0.7);
    swordPivot.rotation.x = THREE.MathUtils.lerp(swordPivot.rotation.x, -0.55 * ratio, 0.25);
    swordPivot.rotation.z = THREE.MathUtils.lerp(swordPivot.rotation.z, -0.35 * ratio, 0.25);
    chargeRing.style.borderColor = ratio >= 1 ? '#ffd15c' : '#38e8ff';
    chargeRing.style.transform = `translate(-50%, -50%) scale(${1.3 - ratio * 0.45})`;
  } else {
    chargeRing.style.borderColor = 'transparent';
    if (state.swingTimer > 0) {
      state.swingTimer -= dt;
      const p = 1 - (state.swingTimer / 0.22);
      const sp = Math.sin(p * Math.PI);
      swordPivot.rotation.x = 0.15 - sp * 1.9;
      swordPivot.rotation.y = 0.1;
      swordPivot.rotation.z = 0.12 - sp * 0.15;
      swordPivot.position.x = 0.36 - sp * 0.2;
      swordPivot.position.z = -0.62 - sp * 0.3;
    } else {
      swordPivot.position.x = THREE.MathUtils.lerp(swordPivot.position.x, 0.36, 0.25);
      swordPivot.position.z = THREE.MathUtils.lerp(swordPivot.position.z, -0.62, 0.25);
      swordPivot.rotation.x = THREE.MathUtils.lerp(swordPivot.rotation.x, 0.15, 0.2);
      swordPivot.rotation.y = THREE.MathUtils.lerp(swordPivot.rotation.y, 0.1, 0.2);
      swordPivot.rotation.z = THREE.MathUtils.lerp(swordPivot.rotation.z, 0.12, 0.2);
    }
  }

  updateRightArm();
  if (state.swingCooldown > 0) state.swingCooldown -= dt;
  if (slashArc.material.opacity > 0) {
    slashArc.material.opacity = Math.max(0, slashArc.material.opacity - dt * 4.5);
  }

  // Skeleton AI (Melee Warriors & Skeleton Archers) WITH SOLID WALL COLLISIONS
  for (let i = skeletons.length - 1; i >= 0; i--) {
    const sk = skeletons[i];
    if (sk.emergeTimer > 0) {
      sk.emergeTimer -= dt;
      sk.group.position.y = Math.min(0, sk.group.position.y + dt * 3.0);
      continue;
    }

    if (sk.frozenT > 0) { sk.frozenT -= dt; continue; }
    if (state.mine && Math.hypot(sk.group.position.x - state.pos.x, sk.group.position.z - state.pos.z) > 34) continue;
    const skFloor = obstacleTopAt(sk.group.position, 0.7, sk.group.position.y);
    if (sk.group.position.y > skFloor || sk.velY !== 0) {
      sk.velY -= 24 * dt;
      sk.group.position.y += sk.velY * dt;
      if (sk.group.position.y <= skFloor) {
        sk.group.position.y = skFloor;
        sk.velY = 0;
      }
    }

    const toPlayer = new THREE.Vector3(state.pos.x - sk.group.position.x, 0, state.pos.z - sk.group.position.z);
    const dist = toPlayer.length();
    if (dist > 0.01) {
      toPlayer.normalize();
      if (state.pos.y > 3 && sk.group.position.y < 0.6 && !sk.isArcher) {
        const wx = STAIR_BOT.x - sk.group.position.x, wz = STAIR_BOT.z - sk.group.position.z;
        if (Math.hypot(wx, wz) > 1.6) toPlayer.set(wx, 0, wz).normalize();
      }
      sk.group.lookAt(state.pos.x, sk.group.position.y, state.pos.z);

      if (sk.isArcher) {
        // Archer AI: keeps medium range (11m - 17m), aims & fires arrows
        const perp = new THREE.Vector3(-toPlayer.z * sk.strafeDir, 0, toPlayer.x * sk.strafeDir);
        let moving = false;

        if (sk.aimTimer > 0) {
          // Drawing bow: slow down & telegraph shot
          sk.aimTimer -= dt;
          if (sk.bowGlowMat) sk.bowGlowMat.opacity = 0.95;
          if (sk.aimTimer <= 0) {
            if (sk.bowGlowMat) sk.bowGlowMat.opacity = 0.0;
            const origin = sk.group.position.clone().add(new THREE.Vector3(0, 1.5, 0));
            const target = state.pos.clone().add(new THREE.Vector3(0, -0.25, 0));
            const aimDir = target.sub(origin).normalize();
            spawnEnemyArrow(origin, aimDir, sk.damage);
            sfx.bowShoot();
            sk.attackCooldown = Math.max(1.4, 2.5 - state.waveNumber * 0.08);
          }
        } else {
          if (sk.bowGlowMat) sk.bowGlowMat.opacity = 0.0;
          if (dist > 17.0) {
            sk.group.position.addScaledVector(toPlayer, sk.speed * dt);
            moving = true;
          } else if (dist < 8.5) {
            sk.group.position.addScaledVector(toPlayer, -sk.speed * 0.85 * dt);
            moving = true;
          } else {
            sk.group.position.addScaledVector(perp, sk.speed * 0.55 * dt);
            moving = true;
          }

          if (sk.attackCooldown > 0) sk.attackCooldown -= dt;
          if (dist <= 22.0 && sk.attackCooldown <= 0) {
            sk.aimTimer = 0.65;
          }
        }

        if (moving) {
          sk.animPhase += dt * 11;
          sk.legL.rotation.x = Math.sin(sk.animPhase) * 0.55;
          sk.legR.rotation.x = -Math.sin(sk.animPhase) * 0.55;
        } else {
          sk.legL.rotation.x = 0;
          sk.legR.rotation.x = 0;
        }
      } else if (sk.kind === 'whisper') {
        whisperAI(sk, dt, dist, toPlayer);
      } else if (sk.kind === 'demolisher') {
        demolisherAI(sk, dt, dist, toPlayer);
      } else {
        // Melee Warrior Skeleton AI
        if (sk.kind === 'builder' && Math.random() < dt * 7) spawnChips(sk.group.position.clone().setY(0.2), chipRock, 1, 1.5);
        if (sk.kind === 'legs') {
          sk.leapCd = (sk.leapCd === undefined ? 1.5 : sk.leapCd) - dt;
          sk.upper.position.y = THREE.MathUtils.lerp(sk.upper.position.y, (sk.leapCd < 0.35 && sk.leapCd > 0 && dist > 3 && dist < 11) ? 0.45 : 0.8, 0.4);
          if (sk.leapT > 0) { sk.leapT -= dt; sk.group.position.addScaledVector(toPlayer, 24 * dt); }
          else if (sk.leapCd <= 0 && dist > 3 && dist < 11 && sk.velY === 0 && sk.group.position.y <= skFloor + 0.01) { sk.leapT = 0.4; sk.velY = 8.5; sk.leapCd = 2.6 + Math.random(); }
        }
        if (dist > ((sk.reach || 2.0) - 0.25)) {
          sk.group.position.addScaledVector(toPlayer, sk.speed * dt * (sk.kind === 'arms' ? 0.3 + 1.1 * Math.max(0, Math.sin(sk.animPhase)) : 1));
        }
        if (sk.kind === 'arms') mutantArmsPose(sk, dt);
        else {
          sk.animPhase += dt * 13;
          sk.legL.rotation.x = Math.sin(sk.animPhase) * 0.65;
          sk.legR.rotation.x = -Math.sin(sk.animPhase) * 0.65;
        }
        sk.jaw.position.y = 1.9 + Math.abs(Math.sin(sk.animPhase * 0.8)) * 0.06;

        if (sk.attackCooldown > 0) sk.attackCooldown -= dt;
        baseSkeletonAttack(sk, dist);
        let strike = true;
        if (sk.kind === 'arms') {
          if (dist <= sk.reach + 0.4 && sk.attackCooldown <= 0) { sk.windT = (sk.windT === undefined ? 0.5 : sk.windT) - dt; strike = sk.windT <= 0; } else sk.windT = undefined;
        }
        if (strike && dist <= (sk.reach || 2.0) && Math.abs(state.pos.y - 1.75 - sk.group.position.y) < 2.0 && sk.attackCooldown <= 0 && state.dashActiveTimer <= 0) {
          sk.windT = undefined; sk.attackCooldown = sk.atkCd || 1.1;
          if (!state.godInvincible && !armorParryHit('skeleton', sk)) {
            state.hp = Math.max(0, state.hp - sk.damage * (state.pos.y > 3 ? 1.7 : 1));
            sfx.hurt();
            state.shakeTimer = 0.16;
            if (state.hp <= 0) {
              triggerGameOver();
              return;
            }
          }
        }
      }

      // Enforce solid wall collisions so skeletons NEVER walk through walls!
      { const t = obstacleTopAt(sk.group.position, 0.7, sk.group.position.y); if (t > sk.group.position.y) { sk.group.position.y = t; sk.velY = 0; } }
      resolveCircleWorldCollisions(sk.group.position, 0.52, sk.group.position.y);
    }
  }

  // Enemy Arrows update
  hitFreeze = 0;
  updatePlayerArrows(dt);
  for (let i = enemyArrows.length - 1; i >= 0; i--) {
    const arr = enemyArrows[i];
    arr.life -= dt;
    arr.vel.y -= 4.2 * dt;
    arr.mesh.position.addScaledVector(arr.vel, dt);
    arr.mesh.lookAt(arr.mesh.position.clone().add(arr.vel));

    if (arr.life <= 0 || pointHitsWall(arr.mesh.position)) {
      scene.remove(arr.mesh);
      enemyArrows.splice(i, 1);
      continue;
    }

    if (baseArrowHit(arr)) { scene.remove(arr.mesh); enemyArrows.splice(i, 1); continue; }
    const playerTorso = state.pos.clone().add(new THREE.Vector3(0, -0.35, 0));
    if (arr.mesh.position.distanceTo(playerTorso) < 0.72) {
      scene.remove(arr.mesh);
      enemyArrows.splice(i, 1);
      if (state.dashActiveTimer <= 0 && !state.godInvincible && !armorParryHit('arrow', arr)) {
        state.hp = Math.max(0, state.hp - arr.damage);
        if (!(state.burnT > 0)) showToast('Le fiamme ti bruciano!');
        state.burnT = 10;
        sfx.hurt();
        state.shakeTimer = 0.14;
        if (state.hp <= 0) {
          triggerGameOver();
          return;
        }
      }
    }
  }

  updateArrowLights();

  // Bone debris & pickups
  for (let i = boneDebris.length - 1; i >= 0; i--) {
    const b = boneDebris[i];
    b.life -= dt;
    b.vel.y -= 24 * dt;
    b.mesh.position.addScaledVector(b.vel, dt);
    b.mesh.rotation.x += b.rotVel.x * dt;
    b.mesh.rotation.y += b.rotVel.y * dt;
    if (b.mesh.position.y < 0.12) {
      b.mesh.position.y = 0.12;
      b.vel.y *= -0.45;
      b.vel.x *= 0.7;
      b.vel.z *= 0.7;
    }
    if (b.life <= 0) {
      scene.remove(b.mesh);
      boneDebris.splice(i, 1);
    }
  }

  for (let i = bonePickups.length - 1; i >= 0; i--) {
    const p = bonePickups[i];
    p.life -= dt;
    if (p.life <= 0) { scene.remove(p.mesh); bonePickups.splice(i, 1); continue; }
    p.mesh.visible = p.life > 6 || Math.floor(p.life * 6) % 2 === 0;
    p.time += dt * 3;
    p.mesh.rotation.y += dt * 3;
    p.mesh.position.y = 0.65 + Math.sin(p.time) * 0.15;
    if (p.mesh.position.distanceTo(new THREE.Vector3(state.pos.x, 0.7, state.pos.z)) < 2.2) {
      state.bones += 5;
      sfx.pickup();
      scene.remove(p.mesh);
      bonePickups.splice(i, 1);
    }
  }

  // Context Interaction Prompts
  const doorDist = state.pos.distanceTo(new THREE.Vector3(CABIN_X, 1.5, CABIN_Z + 4.25));
  const daveDist = state.pos.distanceTo(new THREE.Vector3(CABIN_X, 1.5, CABIN_Z - 2.2));
  const bagDist = (!baguetteCollected && worldBaguetteMesh)
    ? state.pos.distanceTo(worldBaguetteMesh.position)
    : 999;
  const graveFrontDist = state.pos.distanceTo(new THREE.Vector3(SECRET_GRAVE_POS.x, 1.2, SECRET_GRAVE_POS.z + 0.6));

  if (bagDist < 2.8) {
    interactPromptEl.textContent = '[' + kn('interact') + '] RACCOGLI BAGUETTE';
    interactPromptEl.style.display = 'block';
  } else if (graveFrontDist < 3.0) {
    interactPromptEl.textContent = '[' + kn('interact') + '] LEGGI LAPIDE';
    interactPromptEl.style.display = 'block';
  } else if (daveDist < 4.2) {
    interactPromptEl.textContent = '[' + kn('interact') + '] PARLA O COMPRA DA DAVE';
    interactPromptEl.style.display = 'block';
  } else if (!cabinDoorBroken && doorDist < 3.6) {
    interactPromptEl.textContent = cabinDoorOpen ? '[' + kn('interact') + '] CHIUDI PORTA' : '[' + kn('interact') + '] APRI PORTA';
    interactPromptEl.style.display = 'block';
  } else {
    const lp = labPromptText() || shadowPromptText() || aquaPromptText() || basePromptText();
    if (lp) { interactPromptEl.textContent = '[' + kn('interact') + '] ' + lp; interactPromptEl.style.display = 'block'; }
    else interactPromptEl.style.display = 'none';
  }

  updateHUD();

  renderer.setRenderTarget(renderTarget);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
}
