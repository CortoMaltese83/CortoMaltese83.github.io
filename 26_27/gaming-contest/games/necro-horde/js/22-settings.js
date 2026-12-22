'use strict';
/* === 22-settings.js - Impostazioni: sensibilita, contatore FPS, tasti personalizzabili === */
/* ==========================================================================
   IMPOSTAZIONI (si aprono dal menu principale)
   - Telecamera: sistema + sensibilita (sensMul)
   - Video: contatore FPS (showFps)
   - Tasti: tabella KB (definita in 15-state-input.js), salvata in localStorage
   ========================================================================== */
const KEY_ROWS = [
  ['forward', 'AVANTI'], ['back', 'INDIETRO'], ['left', 'SINISTRA'], ['right', 'DESTRA'],
  ['jump', 'SALTO'], ['dash', 'SCATTO'], ['attack', 'ATTACCO (OLTRE AL CLICK SX)'],
  ['interact', 'INTERAGISCI'], ['next', 'CAMBIA OGGETTO'], ['eat', 'MANGIA BAGUETTE'],
  ['trap', 'TRAPPOLA'], ['bomb', 'BOMBA A FIAMME'], ['turret', 'TORRETTA'], ['drone', 'DRONE'], ['blackhole', 'BUCO NERO (SPADA ???)'],
  ['pound', 'GROUND POUND (STIVALI)'], ['godmenu', 'MENU GODMODE']
];
let rebindAction = null;

/* ---- etichette dinamiche e pagina COMANDI ---- */
function applyKeyLabels() { document.querySelectorAll('[data-k]').forEach(el => { el.textContent = kn(el.dataset.k); }); }
function renderControlsHelp() {
  const t = a => `<span class="key-tag">${kn(a)}</span>`;
  document.getElementById('controls-grid').innerHTML =
    `<div>${t('forward')} ${t('left')} ${t('back')} ${t('right')} Movimento / ${t('jump')} Salto &amp; Bunny-Hop</div>` +
    `<div>${t('dash')} Scatto fulmineo (3 cariche + invulnerabilità)</div>` +
    `<div><span class="key-tag">CLICK SX</span> / ${t('attack')} Attacco ravvicinato (devia anche le frecce!)</div>` +
    `<div><span class="key-tag">TIENI CLICK SX</span> Colpo pesante ravvicinato</div>` +
    `<div>${t('next')} Cambia oggetto / <span class="key-tag">1..9</span> Slot (ripremi per cambiare variante acquistata!) / <span class="key-tag">ROTELLINA</span> Cambia oggetto veloce</div>` +
    `<div><span class="key-tag">TIENI CLICK SX</span> (con l'arco) Carica e scocca una freccia ardente</div>` +
    `<div>${t('trap')} Trappola / ${t('bomb')} Bomba / ${t('turret')} Torretta / ${t('drone')} Drone (dopo averli comprati)</div>` +
    `<div>${t('blackhole')} Buco nero della spada ??? (ricarica 35 s)</div>` +
    `<div>${t('attack')} Pugno/parry (col braccio di titanio O.R.) / ${t('pound')} Ground pound in salto (stivali; tieni premuto all'atterraggio per la shockwave)</div>` +
    `<div>${t('eat')} Mangia la spada-baguette impugnata (+40 HP, ogni 40 s; quella ammuffita toglie 20)</div>` +
    `<div>${t('interact')} Interagisci (Porta / Dave / Lapidi / Oggetti)</div>` +
    `<div>${t('godmenu')} Apri/Chiudi menu Godmode (se sbloccata)</div>`;
}
function refreshKeyLabels() { applyKeyLabels(); renderControlsHelp(); if (typeof renderControlsTips === 'function') { try { renderControlsTips(); } catch (e) {} } }

/* ---- schede ---- */
function showSettingsTab(tab) {
  ['cam', 'video', 'keys'].forEach(n => { document.getElementById('set-pane-' + n).style.display = n === tab ? 'block' : 'none'; });
  document.querySelectorAll('.set-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  if (tab !== 'keys') cancelRebind();
}
document.querySelectorAll('.set-tab').forEach(b => b.addEventListener('click', () => showSettingsTab(b.dataset.tab)));
document.getElementById('btn-settings').addEventListener('click', () => { showSettingsTab('cam'); refreshSettingsUI(); });
document.getElementById('btn-settings-back').addEventListener('click', cancelRebind);

/* ---- sensibilita ---- */
const sensRangeEl = document.getElementById('sens-range'), sensValEl = document.getElementById('sens-val');
sensRangeEl.addEventListener('input', () => {
  sensMul = Math.max(0.2, Math.min(3.5, parseInt(sensRangeEl.value, 10) / 100));
  sensValEl.textContent = Math.round(sensMul * 100) + '%';
  try { localStorage.setItem('necro_sens', String(sensMul)); } catch (e) {}
});

/* ---- contatore FPS ---- */
const fpsEl = document.createElement('div'); fpsEl.id = 'fps-counter'; document.body.appendChild(fpsEl);
const btnFpsEl = document.getElementById('btn-fps');
function applyFpsUI() { fpsEl.style.display = showFps ? 'block' : 'none'; btnFpsEl.textContent = 'MOSTRA FPS: ' + (showFps ? 'SÌ' : 'NO'); btnFpsEl.style.color = showFps ? '#7dff9a' : ''; btnFpsEl.style.borderColor = showFps ? '#7dff9a' : ''; }
btnFpsEl.addEventListener('click', () => { showFps = !showFps; try { localStorage.setItem('necro_fps', showFps ? '1' : '0'); } catch (e) {} applyFpsUI(); });
let fpsFrames = 0, fpsLast = performance.now();
(function fpsLoop(now) {
  fpsFrames++;
  if (now - fpsLast >= 500) { if (showFps) fpsEl.textContent = 'FPS: ' + Math.round(fpsFrames * 1000 / (now - fpsLast)); fpsFrames = 0; fpsLast = now; }
  requestAnimationFrame(fpsLoop);
})(performance.now());

/* ---- tasti ---- */
const keysListEl = document.getElementById('keys-list'), keysMsgEl = document.getElementById('keys-msg');
const KEYS_MSG_DEFAULT = keysMsgEl.textContent;
function renderKeysList() {
  keysListEl.innerHTML = '';
  for (const [act, label] of KEY_ROWS) {
    const row = document.createElement('div'); row.className = 'key-row';
    const sp = document.createElement('span'); sp.textContent = label;
    const bt = document.createElement('button'); bt.className = 'retro-btn key-btn'; bt.dataset.act = act;
    bt.textContent = rebindAction === act ? 'PREMI UN TASTO...' : keyName(KB[act]);
    if (rebindAction === act) bt.classList.add('listening');
    bt.addEventListener('click', () => { rebindAction = rebindAction === act ? null : act; keysMsgEl.textContent = KEYS_MSG_DEFAULT; renderKeysList(); });
    row.append(sp, bt); keysListEl.appendChild(row);
  }
}
function cancelRebind() { if (rebindAction) { rebindAction = null; renderKeysList(); } }
function saveKeys() { try { localStorage.setItem('necro_keys', JSON.stringify(KB)); } catch (e) {} refreshKeyLabels(); }
function isReservedKey(c) { return /^(Digit|Arrow|F\d+$)/.test(c) || ['Escape', 'Enter', 'NumpadEnter', 'Tab', 'Backspace', 'MetaLeft', 'MetaRight', 'ContextMenu'].includes(c); }
function assignKey(act, c) {
  let other = null;
  for (const [a] of KEY_ROWS) if (a !== act && (KB[a] === c || (a === 'dash' && KB.dash === 'ShiftLeft' && c === 'ShiftRight'))) other = a;
  const old = KB[act];
  if (other) { KB[other] = old; keysMsgEl.textContent = 'Scambiato con: ' + KEY_ROWS.find(r => r[0] === other)[1]; }
  else keysMsgEl.textContent = KEYS_MSG_DEFAULT;
  KB[act] = c; rebindAction = null; saveKeys(); renderKeysList();
}
window.addEventListener('keydown', e => {
  if (!rebindAction) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.code === 'Escape') { cancelRebind(); return; }
  if (isReservedKey(e.code)) { keysMsgEl.textContent = 'Tasto riservato, scegline un altro.'; return; }
  assignKey(rebindAction, e.code);
}, true);
document.getElementById('btn-keys-reset').addEventListener('click', () => { Object.assign(KB, KB_DEFAULT); rebindAction = null; keysMsgEl.textContent = 'Tasti ripristinati.'; saveKeys(); renderKeysList(); });

function refreshSettingsUI() {
  sensRangeEl.value = Math.round(sensMul * 100); sensValEl.textContent = Math.round(sensMul * 100) + '%';
  applyFpsUI(); renderKeysList();
}
refreshSettingsUI(); refreshKeyLabels(); showSettingsTab('cam');
