'use strict';
/* === 15-state-input.js - Stato di gioco e input === */
/* ==========================================================================
   8. GAME STATE & INPUTS
   ========================================================================== */
const state = {
  started: false,
  gameOver: false,
  paused: false,
  godUnlocked: false,
  godMenuOpen: false,
  daveMenuOpen: false,
  graveModalOpen: false,
  godInvincible: false,
  godInfDash: false,

  hp: 100,
  maxHp: 100,
  bones: 0,
  kills: 0,
  swordDamage: 35, swordLvl: 0, shadowLvl: 0,

  pos: new THREE.Vector3(0, 1.75, 16),
  vel: new THREE.Vector3(0, 0, 0),
  yaw: 0,
  pitch: 0,
  onGround: true,

  dashCharges: 3,
  maxDashCharges: 3,
  dashActiveTimer: 0,
  dashDir: new THREE.Vector3(),

  isCharging: false,
  chargeTime: 0,
  swingTimer: 0,
  swingCooldown: 0,
  hitStopTimer: 0,
  shakeTimer: 0,

  isNight: false,
  dayNumber: 1,
  waveNumber: 1,
  phaseTimer: 60,
  waveToSpawn: 0,
  spawnedThisWave: 0,
  spawnInterval: 0
};

const keys = {};
/* --- Tasti personalizzabili (si cambiano da Impostazioni > Tasti) --- */
const KB_DEFAULT = { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', dash: 'ShiftLeft', attack: 'KeyF', interact: 'KeyE', next: 'KeyQ', eat: 'KeyR', trap: 'KeyZ', bomb: 'KeyG', turret: 'KeyX', drone: 'KeyV', blackhole: 'KeyB', godmenu: 'KeyT', pound: 'ControlLeft' };
const KB = Object.assign({}, KB_DEFAULT);
try { const sv = JSON.parse(localStorage.getItem('necro_keys') || 'null'); if (sv) for (const a in KB_DEFAULT) if (typeof sv[a] === 'string' && sv[a]) KB[a] = sv[a]; } catch (e) {}
function keyName(c) {
  if (c === 'Space') return 'SPAZIO';
  if (c === 'ShiftLeft' || c === 'ShiftRight') return 'SHIFT';
  if (c === 'ControlLeft' || c === 'ControlRight') return 'CTRL';
  if (c === 'AltLeft' || c === 'AltRight') return 'ALT';
  if (c.startsWith('Key')) return c.slice(3);
  if (c.startsWith('Digit')) return c.slice(5);
  if (c.startsWith('Numpad')) return 'NUM' + c.slice(6).toUpperCase();
  const m = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backquote: '`', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', CapsLock: 'BLOC MAIUSC', Tab: 'TAB' };
  return m[c] || c.toUpperCase();
}
function kn(action) { return keyName(KB[action]); }
let sensMul = 1, showFps = false;
try { const s = parseFloat(localStorage.getItem('necro_sens')); if (s >= 0.2 && s <= 3.5) sensMul = s; showFps = localStorage.getItem('necro_fps') === '1'; } catch (e) {}
let secretBuffer = '';

const hudEl = document.getElementById('hud');
const mainMenuEl = document.getElementById('main-menu');
const controlsMenuEl = document.getElementById('controls-menu');
const gameoverMenuEl = document.getElementById('gameover-menu');
const godPanelEl = document.getElementById('godmode-panel');
const davePanelEl = document.getElementById('dave-panel');
const graveModalEl = document.getElementById('grave-modal');
const toastEl = document.getElementById('toast');
const interactPromptEl = document.getElementById('interact-prompt');
const plBannerEl = document.getElementById('pointer-lock-banner');

let toastTimeout = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.style.opacity = '1';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toastEl.style.opacity = '0'; }, 2400);
}

var camMode = 'lock', dragDist = 0;
try { const m = localStorage.getItem('necro_cam'); if (m === 'lock' || m === 'drag' || m === 'keys') camMode = m; } catch (e) {}
function lockPointer() {
  if (camMode !== 'lock') return;
  if (document.pointerLockElement !== canvas) {
    try {
      const p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }
}

function unlockPointer() {
  if (document.pointerLockElement) {
    try { document.exitPointerLock(); } catch (e) {}
  }
}

document.addEventListener('pointerlockchange', () => {
  if (state.started && !state.paused && !state.gameOver) {
    plBannerEl.style.display = (camMode !== 'lock' || document.pointerLockElement === canvas) ? 'none' : 'block';
  } else {
    plBannerEl.style.display = 'none';
  }
});

plBannerEl.addEventListener('click', () => lockPointer());

let isMouseDragging = false;
document.addEventListener('mousemove', (e) => {
  if (!state.started || state.paused || state.gameOver) return;
  if ((camMode === 'lock' && document.pointerLockElement === canvas) || isMouseDragging) {
    if (isMouseDragging) dragDist += Math.abs(e.movementX) + Math.abs(e.movementY);
    const sens = 0.0024 * sensMul;
    state.yaw -= e.movementX * sens;
    state.pitch -= e.movementY * sens;
    state.pitch = Math.max(-Math.PI * 0.47, Math.min(Math.PI * 0.47, state.pitch));
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (!state.started || state.paused || state.gameOver || EPI.active) return;
  if (camMode === 'drag') { if (e.button === 2) { isMouseDragging = true; dragDist = 0; } }
  else if (camMode === 'lock' && document.pointerLockElement !== canvas) {
    lockPointer();
    isMouseDragging = true;
  }
  const onScanner = inventory[currentSlotIndex].id === 'compass_slot';
  if (e.button === 2 && onScanner && camMode !== 'drag') { if (scannerOwned) { scanMode ^= 1; sfx.switchWeapon(); } else showToast('Serve l\'upgrade Scanner (5 lastre) da Dave'); return; }
  if (e.button === 0) {
    if (onScanner) { scanZoom = true; return; }
    state.isCharging = true;
    state.chargeTime = 0;
  }
});
window.addEventListener('contextmenu', (e) => { if (state.started) e.preventDefault(); });

window.addEventListener('mouseup', (e) => {
  if (e.button === 2 && camMode === 'drag' && isMouseDragging && dragDist < 5 && state.started && inventory[currentSlotIndex].id === 'compass_slot') { if (scannerOwned) { scanMode ^= 1; sfx.switchWeapon(); } else showToast('Serve l\'upgrade Scanner (5 lastre) da Dave'); }
  isMouseDragging = false;
  if (e.button === 0) scanZoom = false;
  if (e.button === 0 && state.isCharging) {
    releaseSwordAttack();
  }
});

window.addEventListener('keydown', (e) => {
  const code = e.code;
  keys[code] = true;

  if (!state.started && e.key && e.key.length === 1) {
    secretBuffer = (secretBuffer + e.key.toLowerCase()).slice(-12);
    if (secretBuffer.includes('godmode') && !state.godUnlocked) {
      state.godUnlocked = true;
      document.getElementById('menu-god-status').style.display = 'block';
      document.getElementById('godmode-badge').style.display = 'block';
      sfx.init();
      sfx.buy();
    }
  }

  if (!state.started || state.gameOver) return;
  if (EPI.active) { if (code === KB.interact || code === 'Enter') EPI.skip = true; return; }

  if (code === KB.godmenu && state.godUnlocked && !state.daveMenuOpen && !state.graveModalOpen) {
    toggleGodmodePanel();
    return;
  }

  if (state.daveMenuOpen && (code === 'Escape' || code === KB.interact)) {
    closeDavePanel();
    return;
  }

  if (state.graveModalOpen && (code === 'Escape' || code === KB.interact)) {
    closeGraveModal();
    return;
  }

  if (state.paused) return;

  // Inventory switching: Q cycles slots, 1..N selects slot or cycles owned items in that slot!
  if (code === KB.next) {
    equipSlot((currentSlotIndex + 1) % inventory.length, false);
    return;
  }
  if (code.startsWith('Digit')) {
    const num = parseInt(code.replace('Digit', ''), 10);
    if (num >= 1 && num <= inventory.length) {
      equipSlot(num - 1, true);
      return;
    }
  }

  // Mangia la spada-baguette con R: +40 HP (quella ammuffita -20), attesa condivisa di 40 secondi
  if (code === KB.eat && baguetteCollected) {
    const act = inventory[currentSlotIndex];
    if (act.id !== 'sword_slot') showToast('Impugna una spada (baguette) per mangiarla');
    else {
      const left = 40 - (performance.now() - lastBaguetteEat) / 1000, v = act.variants[act.variantIndex];
      if (left > 0) showToast(`Devi aspettare ${Math.ceil(left)}s prima di mangiare un\'altra baguette`);
      else if (v.id === 'bone_sword') { lastBaguetteEat = performance.now(); state.hp = Math.max(1, state.hp - 20); sfx.hurt(); showToast('Baguette ammuffita... ti sei sentito male! -20 HP'); updateHUD(); }
      else if (state.hp >= state.maxHp) showToast('Hai già la salute al massimo!');
      else { const heal = v.id === 'shadow_sword' ? 50 : 40; lastBaguetteEat = performance.now(); state.hp = Math.min(state.maxHp, state.hp + heal); sfx.eat(); showToast(v.id === 'shadow_sword' ? 'Hai mangiato ???... (+50 HP)' : 'Hai mangiato la baguette! (+40 HP)'); updateHUD(); }
    }
    return;
  }

  if (aqua.active && (code === KB.trap || code === KB.bomb || code === KB.turret || code === KB.drone)) { showToast('Sott\'acqua non funziona'); return; }
  if (code === KB.trap) { placeTrap(); return; }
  if (code === KB.bomb) { throwBomb(); return; }
  if (code === KB.turret) { turretKey(); return; }
  if (code === KB.drone) { cycleDrone(); return; }
  if (code === KB.blackhole) { voidHoleCast(); return; }

  // Jump / Bunny-Hop
  if (code === KB.jump) {
    if (aqua.active) { aquaStroke(); }
    else if (state.onGround) {
      state.vel.y = 11.2 * (armor.boots ? 1.13 : 1);
      state.onGround = false;
      const horizSpeed = Math.hypot(state.vel.x, state.vel.z);
      if (horizSpeed > 8) {
        state.vel.x *= 1.08;
        state.vel.z *= 1.08;
      }
      sfx.jump();
    } else if (doubleJumpOwned && !state.djUsed && !state.swim && !state.godNoclip) {
      state.djUsed = true; state.vel.y = 11.2 * (armor.boots ? 1.13 : 1); state.dashCharges = Math.min(3, state.dashCharges + 0.25); sfx.jump();
    }
  }

  // Directional Dash (Shift)
  if (code === KB.dash || (KB.dash === 'ShiftLeft' && code === 'ShiftRight')) {
    triggerDash();
  }

  // Keyboard Melee Attack (F)
  if (code === KB.attack && armor.arm) { armorPunch(); return; }
  if (isPoundKey(code)) { armorPoundKey(); return; }
  if (code === KB.attack && !state.isCharging) {
    state.isCharging = true;
    state.chargeTime = 0;
  }

  // Interact (E)
  if (code === KB.interact) {
    handleInteract();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === KB.attack && state.isCharging) {
    releaseSwordAttack();
  }
});
