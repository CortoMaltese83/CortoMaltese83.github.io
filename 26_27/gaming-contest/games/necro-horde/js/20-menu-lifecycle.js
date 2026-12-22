'use strict';
/* === 20-menu-lifecycle.js - Menu, godmenu, impostazioni, rotellina === */
/* ==========================================================================
   13. MENU & LIFECYCLE HANDLERS
   ========================================================================== */
function startGame() {
  bossCleanup();
  sfx.init();
  state.unlockedTips = []; state.pendingTip = null; state.newKind = null; renderControlsTips();
  state.started = true;
  state.gameOver = false;
  state.paused = false;
  state.godMenuOpen = false;
  state.daveMenuOpen = false;
  state.graveModalOpen = false;
  state.hp = 100;
  state.maxHp = 100;
  state.bones = 0;
  state.kills = 0;
  state.swordDamage = 35; state.swordLvl = 0; state.shadowLvl = 0;
  state.waveNumber = 1;
  state.dayNumber = 1;
  state.dashCharges = 3;
  state.pos.set(0, 1.75, 16);
  state.vel.set(0, 0, 0);
  state.yaw = 0;
  state.pitch = 0;
  leftArmRaiseProgress = 0;

  aggroP = 5; aggroPending = false; aggroWarned = false; state.burnT = 0; clearAbilities();
  clearDents(); clearEvent(); platePickups.splice(0).forEach(m => scene.remove(m)); scanZoom = false; scanMode = 0; state.mine = false; mineChests.forEach(c => { c.opened = false; c.mesh.material.color.setHex(0x8a5a2b); });
  resetBoulders(); labReset(); armorReset(); cabinDoorRepair(); shadowReset(); aquaReset(); baseReset();
  baguetteCollected = false;
  baguetteEaten = false;
  if (worldBaguetteMesh) worldBaguetteMesh.visible = true;
  resetInventoryToStart();
  equipSlot(0, false);

  skeletons.forEach(s => scene.remove(s.group));
  skeletons.length = 0; clearTombs();
  enemyArrows.forEach(a => scene.remove(a.mesh));
  enemyArrows.length = 0;
  bonePickups.forEach(b => scene.remove(b.mesh));
  bonePickups.length = 0;

  setPhase(false);
  mainMenuEl.style.display = 'none';
  gameoverMenuEl.style.display = 'none';
  hudEl.style.display = 'block';
  if (state.godUnlocked) document.getElementById('godmode-badge').style.display = 'block';
  lockPointer();
}

function triggerVictory() { startEpilogue(false); }
function showVictoryScreen() {   // vecchia schermata di vittoria (non piu usata di default)
  state.gameOver = true;
  unlockPointer();
  hudEl.style.display = 'none';
  gameoverMenuEl.style.display = 'flex';
  document.getElementById('gameover-title').textContent = 'HAI SOPRAVVISSUTO!';
  document.getElementById('gameover-stats').textContent = `Hai superato l'ondata ${WAVE_LIMIT} • Scheletri abbattuti: ${state.kills} • Ossa: ${state.bones}`;
}
function triggerGameOver() {
  if (labFightActive()) { labPlayerDied(); return; }
  if (shadowFightActive()) { shadowPlayerDied(); return; }
  if (boss.active && boss.mode === 'fight') { bossPlayerDied(); return; }
  document.getElementById('gameover-title').textContent = 'SEI CADUTO';
  state.gameOver = true;
  unlockPointer();
  hudEl.style.display = 'none';
  gameoverMenuEl.style.display = 'flex';
  document.getElementById('gameover-stats').textContent =
    `Ondata raggiunta: ${state.waveNumber} • Scheletri abbattuti: ${state.kills} • Ossa: ${state.bones}`;
}

document.getElementById('btn-play').addEventListener('click', startGame);
document.getElementById('btn-restart').addEventListener('click', startGame);
document.getElementById('btn-gomenu').addEventListener('click', () => {
  state.started = false;
  state.gameOver = false;
  gameoverMenuEl.style.display = 'none';
  mainMenuEl.style.display = 'flex';
});
document.getElementById('btn-controls').addEventListener('click', () => {
  mainMenuEl.style.display = 'none';
  controlsMenuEl.style.display = 'flex';
});
document.getElementById('btn-controls-back').addEventListener('click', () => {
  controlsMenuEl.style.display = 'none';
  mainMenuEl.style.display = 'flex';
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderTarget.dispose();
  renderTarget = createRenderTarget();
  postMaterial.uniforms.tDiffuse.value = renderTarget.texture;
  postMaterial.uniforms.uResolution.value.set(renderTarget.width, renderTarget.height);
});

requestAnimationFrame(animate);

let _lastWheel = 0;
document.addEventListener('wheel', e => {
  if (!state.started || state.paused || state.gameOver || state.daveMenuOpen || (camMode === 'lock' && document.pointerLockElement !== canvas)) return;
  e.preventDefault();
  const now = performance.now(); if (now - _lastWheel < 70) return; _lastWheel = now;
  const n = inventory.length; if (n < 2) return;
  equipSlot((currentSlotIndex + (e.deltaY > 0 ? 1 : -1) + n) % n, false);
}, { passive: false });
document.getElementById('god-tip-btn').addEventListener('click', () => { const tk = document.getElementById('god-tip-what').value; unlockTip(tk); state.pendingTip = tk; showToast('Dave ha un consiglio: vai a parlargli'); });
let _tipIdx = 0;
document.getElementById('btn-talk-tips').addEventListener('click', () => {
  const t = state.unlockedTips || [];
  daveDialogueEl.textContent = t.length ? DAVE_TIPS[t[_tipIdx++ % t.length]] : '"Per ora non ho niente da dirti sui nemici. Torna quando avrai incontrato qualcosa di strano."';
  sfx.switchWeapon();
});
document.getElementById('god-kill-boss').addEventListener('click', () => bossGodKill());
const settingsMenuEl = document.getElementById('settings-menu');
function refreshCamButtons() { document.querySelectorAll('.cam-opt').forEach(b => { const on = b.dataset.cam === camMode; b.style.color = on ? '#7dff9a' : ''; b.style.borderColor = on ? '#7dff9a' : ''; b.textContent = (on ? '✔ ' : '') + b.dataset.label; }); }
document.getElementById('btn-settings').addEventListener('click', () => { refreshCamButtons(); mainMenuEl.style.display = 'none'; settingsMenuEl.style.display = 'flex'; });
document.getElementById('btn-settings-back').addEventListener('click', () => { settingsMenuEl.style.display = 'none'; mainMenuEl.style.display = 'flex'; });
document.querySelectorAll('.cam-opt').forEach(b => b.addEventListener('click', () => {
  camMode = b.dataset.cam; try { localStorage.setItem('necro_cam', camMode); } catch (e) {}
  if (camMode !== 'lock') { unlockPointer(); plBannerEl.style.display = 'none'; }
  refreshCamButtons();
}));
