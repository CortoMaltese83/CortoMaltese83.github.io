'use strict';
/* === 17-daynight.js - Ciclo giorno/notte === */
/* ==========================================================================
   10. DAY / NIGHT CYCLE
   ========================================================================== */
function setPhase(toNight) {
  state.isNight = toNight;
  if (toNight) {
    state.phaseTimer = 999;
    state.waveToSpawn = Math.round((4 + state.waveNumber * 3) * (aggroPending ? AGGRO_MULT : 1));
    state.spawnedThisWave = 0;
    state.newKind = newEnemyForWave(state.waveNumber);
    if (state.newKind) state.waveToSpawn = Math.max(6, Math.round(state.waveToSpawn * 0.3));
    state.spawnInterval = 0.6;
    scene.background.setHex(0x131726);
    scene.fog.color.setHex(0x131726);
    scene.fog.density = 0.019;
    ambientLight.color.setHex(0x4a5b82);
    ambientLight.intensity = 0.52;
    sunLight.intensity = 0.0;
    moonLight.intensity = 0.65;
    applyWeaponVisuals();
    showToast('I NONMORTI SI RISVEGLIANO!');
    aggroPending = false;
    if (state.waveNumber >= WAVE_LIMIT && !boss.active) { state.waveToSpawn = 0; startBossIntro(); }
    destroyCampEvent();
  } else {
    state.dayNumber = state.waveNumber;
    state.phaseTimer = 60; state.dayClock = 0;
    scene.background.setHex(0x526b8c);
    scene.fog.color.setHex(0x526b8c);
    scene.fog.density = 0.015;
    ambientLight.color.setHex(0x8899bb);
    ambientLight.intensity = 0.78;
    sunLight.color.setHex(0xffe6b3);
    sunLight.intensity = 1.35;
    moonLight.intensity = 0.0;
    hlCoreMat.color.setHex(0x332211);
    showToast(`GIORNO ${state.dayNumber} – VISITA LA CABINA DI DAVE`);
    if (state.newKind) { unlockTip(state.newKind); state.pendingTip = state.newKind; state.newKind = null; }
    maybeSpawnMorningEvent();
    rollAggroWave();
    cabinDoorRepair();
  }
}

function toggleGodmodePanel() {
  state.godMenuOpen = !state.godMenuOpen;
  state.paused = state.godMenuOpen;
  godPanelEl.style.display = state.godMenuOpen ? 'flex' : 'none';
  if (state.godMenuOpen) unlockPointer();
  else lockPointer();
}
