'use strict';
/* === 29-base.js - LA BASE O.R., OTOTO e il godmenu organizzato ===
   - La base O.R. (per ora solo dal godmenu): la porti a Dave, lui la "studia"; dopo >= 50 s fuori dalla cabina, alla
     rientrata compare il gattino Ototo (per Dave "Mittens"), che e' l'addetto alla base.
   - Ototo non accetta le tue risorse: vuole "materiali" (pacchi) che compri da Dave (scheda MATERIALI nel negozio),
     uno per livello (20). Puoi scegliere fino a che livello migliorare in un colpo solo (una sola animazione).
   - La base riparata sta accanto alla cabina e spara un'onda d'urto (danno, respinge, interrompe gli attacchi).
   - Godmenu: due colonne + ELIMINA BOSS (uccide in un colpo ogni boss attivo). */

const BASE_POS = new THREE.Vector3(7.2, 0, -20.6);                          // accanto alla cabina di Dave
const BASE_DAVE = new THREE.Vector3(CABIN_X, 1.5, CABIN_Z - 2.2);
const OTOTO_DAY = new THREE.Vector3(CABIN_X - 3.4, 0.3, CABIN_Z + 1.2);      // di giorno: in piedi vicino al bancone
const OTOTO_BED = new THREE.Vector3(CABIN_X - 4.2, 0.3, CABIN_Z - 3.2);      // di notte: dorme (a destra di Dave)
// livello: [danno, ricarica (s), portata (m), ossa, lastre]  (il livello 0 e' solo il valore di riferimento: la base parte dal 1)
const BASE_L = [[30, 95, 20, 0, 0], [50, 95, 20, 40, 0], [50, 95, 23, 40, 0], [70, 95, 23, 60, 0], [70, 95, 26, 60, 0], [70, 80, 26, 90, 0], [100, 80, 26, 90, 0], [100, 80, 29, 120, 0], [100, 68, 29, 120, 0], [130, 68, 32, 160, 0],
  [155, 64.70, 33.6, 200, 0], [179, 61.39, 35.3, 250, 5], [204, 58.09, 36.9, 300, 5], [228, 54.79, 38.5, 350, 8], [253, 51.48, 40.2, 400, 8], [277, 48.18, 41.8, 450, 10], [302, 44.88, 43.5, 520, 12], [326, 41.58, 45.1, 600, 15], [351, 38.27, 46.7, 680, 18], [375, 34.97, 48.4, 760, 22], [400, 31.67, 50.0, 900, 30]];
const OTOTO_ITEMS = ['cibo per gatti', 'mattoni', 'carbone', 'piume', 'ingranaggi', 'ossa di bestia', 'oro', 'meteoriti'];

// st: 'none' | 'carried' | 'research' | 'broken' | 'working'
const baseO = { st: 'none', level: 0, packs: 0, outT: 0, wasIn: false, met: false, introDone: false, g: null, cannon: null, ears: null, fungus: null, ring: null, aura: null,
  cd: 0, fire: null, anim: null, shownPacks: -1, shownWheel: -1, boxes: null, ototo: null, ototoBody: null, tail: null, target: 1, killPending: 0, spikes: [],
  ev: null, evCd: 0, prevIn: false, col: null, wheels: null, wtarget: 1,
  wheel: { installed: false, inst: false, level: 0, packs: 0, follow: false, stall: 0, hold: 0 } };
// ruote: livello -> [velocita' m/s, stabilita' (0-1), frecce per il pacco]
const WHEEL_L = [[1.8, 0.05, 0], [2.5, 0.15, 10], [3.5, 0.25, 15], [4.5, 0.35, 20], [6.0, 0.45, 30], [7.5, 0.55, 40], [9.0, 0.65, 55], [10.5, 0.75, 70], [12.0, 0.85, 90], [13.5, 0.92, 115], [15.0, 1.0, 150]];

/* ------------------------------------------------------------------ modelli */
const bsRust = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x7a5a48 })), bsGray = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x5a5a64 })), bsDark = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x0a0a10 }));
const bsMetal = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x9a9aa6 })), bsWhite = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xf0f0f4 }));
const bsPink = new THREE.MeshBasicMaterial({ color: 0xff3be0 }), bsPinkW = new THREE.MeshBasicMaterial({ color: 0xffe6fb }), bsGreen = new THREE.MeshBasicMaterial({ color: 0x39ff6a });
function bsBox(p, w, h, d, x, y, z, m) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; }
(function buildBaseModel() {
  const g = baseO.g = new THREE.Group(); g.position.copy(BASE_POS); g.visible = false; scene.add(g);
  bsBox(g, 1.9, 1.3, 1.9, 0, 0.65, 0, bsRust);                              // corpo
  bsBox(g, 2.1, 0.18, 2.1, 0, 1.38, 0, bsGray);                             // tetto
  bsBox(g, 0.7, 0.95, 0.06, 0, 0.5, 0.97, bsDark);                          // porta ad arco (scura)
  bsBox(g, 0.55, 0.3, 0.06, 0, 1.0, 0.97, bsDark);
  bsBox(g, 0.9, 0.28, 0.05, 0, 1.2, 1.0, bsMetal);                          // targa
  bsBox(g, 0.5, 0.5, 0.5, 0, 1.75, 0.35, bsGray);                           // supporto cannone
  const cannon = baseO.cannon = new THREE.Group(); cannon.position.set(0, 1.78, 0.55); g.add(cannon);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 1.3, 10), bsMetal); tube.rotation.x = Math.PI / 2; tube.position.z = 0.55; cannon.add(tube);
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 10), bsDark); mouth.rotation.x = Math.PI / 2; mouth.position.z = 1.22; cannon.add(mouth);
  const ring = baseO.ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 12), new THREE.MeshBasicMaterial({ color: 0xff3be0 })); ring.position.z = 0.9; cannon.add(ring); ring.visible = false;
  bsBox(g, 0.12, 1.5, 0.12, -0.6, 2.3, -0.4, bsGray);                       // antenna
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.28, 10), bsMetal); dish.rotation.x = -2.2; dish.position.set(-0.6, 3.1, -0.2); g.add(dish);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), bsPink); bulb.position.set(-0.6, 3.35, -0.05); g.add(bulb);
  const ears = baseO.ears = new THREE.Group(); [-0.65, 0.65].forEach(x => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 4), bsWhite); c.position.set(x, 1.8, -0.5); ears.add(c); }); ears.visible = false; g.add(ears);
  const fun = baseO.fungus = new THREE.Group(); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.1 + Math.random() * 0.14, 6, 5), bsGreen); s.position.set((Math.random() - 0.5) * 1.9, 0.15 + Math.random() * 1.7, (Math.random() - 0.5) * 1.9); fun.add(s); } g.add(fun);
  const aura = baseO.aura = new THREE.Mesh(new THREE.SphereGeometry(2.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3be0, transparent: true, opacity: 0.12, side: THREE.DoubleSide })); aura.position.y = 1.4; aura.visible = false; g.add(aura);
  const wh = baseO.wheels = new THREE.Group(); wh.visible = false; g.add(wh);
  [-1.15, 1.15].forEach(x => { bsBox(wh, 0.55, 0.34, 2.5, x, 0.17, 0, bsDark); [-0.8, 0, 0.8].forEach(z => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 10), bsGray); w.rotation.z = Math.PI / 2; w.position.set(x, 0.3, z); wh.add(w); }); });
  addBoxCollider(BASE_POS.x, BASE_POS.z, 2.0, 2.0); baseO.col = colliders[colliders.length - 1];
})();
(function buildOtoto() {
  const g = baseO.ototo = new THREE.Group(); g.visible = false; scene.add(g);
  const body = baseO.ototoBody = new THREE.Group(); g.add(body);
  bsBox(body, 0.78, 0.72, 0.5, 0, 0.62, 0, bsWhite);                          // corpo
  bsBox(body, 0.7, 0.4, 0.06, 0, 0.5, 0.27, applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x4a6a9a })));   // salopette
  bsBox(body, 0.78, 0.6, 0.6, 0, 1.2, 0, bsWhite);                            // testa
  [-0.24, 0.24].forEach(x => { const e = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), bsWhite); e.position.set(x, 1.65, 0); body.add(e); });
  [-0.17, 0.17].forEach(x => { const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 8), bsGray); gl.rotation.x = Math.PI / 2; gl.position.set(x, 1.45, 0.3); body.add(gl); const ey = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), bsDark); ey.position.set(x, 1.18, 0.31); body.add(ey); });
  bsBox(body, 0.12, 0.06, 0.04, 0, 1.06, 0.31, applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xe0a0a8 })));
  const tail = baseO.tail = bsBox(body, 0.12, 0.12, 0.6, 0.0, 0.5, -0.5, bsWhite);
  bsBox(body, 0.16, 0.5, 0.16, 0.5, 0.55, 0.15, bsWhite); bsBox(body, 0.1, 0.5, 0.1, 0.62, 0.7, 0.35, bsMetal);   // braccio con la chiave inglese
  g.scale.setScalar(0.78);      // alto come la scrivania di Dave, largo come una lapide
})();

/* ------------------------------------------------------------------ interfaccia: pill "base in braccio", pannello di Ototo, nuvola */
(function buildBaseUI() {
  const pill = document.createElement('div'); pill.id = 'base-carry';
  pill.style.cssText = 'position:fixed;top:64px;right:16px;z-index:45;display:none;background:#14121c;border:2px solid #ff3be0;color:#ffd6fa;padding:6px 10px;font-size:14px;';
  pill.textContent = 'STAI PORTANDO LA BASE O.R. (portala da Dave: [E])'; document.body.appendChild(pill);
  const p = document.createElement('div'); p.id = 'ototo-panel'; p.className = 'overlay-screen'; p.style.cssText = 'display:none;z-index:60;';
  p.innerHTML = '<div class="panel-box" style="max-width:560px;border-color:#ff3be0;"><div class="game-title" style="font-size:20px;color:#ff9bf0;">OTOTO</div><div id="ototo-say" style="margin:10px 0;font-size:18px;color:#fff;min-height:84px;"></div><div id="ototo-info" style="font-size:14px;color:#b8b0c8;margin-bottom:10px;"></div><div id="ototo-btns" style="display:flex;flex-direction:column;gap:6px;"></div></div>';
  document.body.appendChild(p);
  const c = document.createElement('div'); c.id = 'base-cloud'; c.style.cssText = 'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:55;display:none;pointer-events:none;font-size:46px;color:#fff;text-shadow:3px 3px 0 #000;font-weight:bold;'; document.body.appendChild(c);
})();
function baseSay(t) { document.getElementById('ototo-say').textContent = t; }
function otoBtn(label, fn, dis) { const b = document.createElement('button'); b.className = 'retro-btn small'; b.textContent = label; b.disabled = !!dis; b.addEventListener('click', fn); document.getElementById('ototo-btns').appendChild(b); return b; }
function otoReqText(from, to) {          // le richieste buffe di Ototo (a parole: cibo per gatti, mattoni...; in gioco e' sempre "Materiali")
  const tot = {}; for (let n = from; n <= to; n++) { const k = [OTOTO_ITEMS[n % 8], OTOTO_ITEMS[(n * 3 + 1) % 8], n > 10 ? 'meteoriti' : OTOTO_ITEMS[(n + 4) % 8]]; k.forEach((it, i) => { tot[it] = (tot[it] || 0) + ((n * (i + 2)) % 4) + 1; }); }
  return Object.entries(tot).map(([it, q]) => q + ' ' + it).join(', ');
}
function openOtoto() {
  state.paused = true; unlockPointer(); document.getElementById('ototo-panel').style.display = 'flex'; renderOtoto();
}
function closeOtoto() { document.getElementById('ototo-panel').style.display = 'none'; if (!state.daveMenuOpen) { state.paused = false; lockPointer(); } }
function renderOtotoBase() {
  const bx = document.getElementById('ototo-btns'); bx.innerHTML = ''; const info = document.getElementById('ototo-info'), lv = baseO.level, max = Math.min(20, lv + baseO.packs);
  if (!baseO.introDone) {
    baseO.introLine = baseO.introLine || 0;
    const L = [['DAVE', '"Ah, quello e Mittens. Il gatto... credo. Fa solo miao."'], ['OTOTO', '"Mi chiamo Ototo. Questa base e mia, e tu l\'hai portata qui tutta rotta. Mi servono cibo per gatti e materiali seri."'], ['DAVE', '"Ti ha appena detto "miao", vero? Io ho sentito solo "miao"."']];
    if (baseO.introLine < L.length) { baseSay(L[baseO.introLine][0] + ': ' + L[baseO.introLine][1]); info.textContent = ''; otoBtn('CONTINUA', () => { baseO.introLine++; renderOtoto(); }); }
    else { baseO.introDone = true; renderOtotoBase(); }
    return;
  }
  const target = Math.max(lv + 1, Math.min(baseO.target, max));
  info.innerHTML = `Livello base: <b>${lv}</b> / 20 &nbsp; • &nbsp; Materiali che hai: <b>${baseO.packs}</b><br>` + (lv >= 1 ? `Ora: danno ${BASE_L[lv][0]}, ricarica ${BASE_L[lv][1].toFixed(1)} s, portata ${BASE_L[lv][2]} m` : 'Base rotta: non funziona.');
  if (lv >= 20) { baseSay('OTOTO: "Piu di cosi non si puo. Ora lasciami dormire."'); return; }
  if (baseO.packs < 1) {
    baseSay(lv === 0 ? 'OTOTO: "Non e che mi servano ossa, frecce o lastre... Mi servono ' + otoReqText(1, 1) + '. Roba seria!" (Da Dave puoi comprare dei "materiali".)' : 'OTOTO: "Per il prossimo livello mi servono ' + otoReqText(lv + 1, lv + 1) + '. Non accetto altro!"');
    return;
  }
  baseSay('OTOTO: "Per arrivare al livello ' + target + ' mi servono ' + otoReqText(lv + 1, target) + '. Li hai? ...ah, il pacco. Va bene."');
  info.innerHTML += `<br>Dopo: danno ${BASE_L[target][0]}, ricarica ${BASE_L[target][1].toFixed(1)} s, portata ${BASE_L[target][2]} m`;
  otoBtn('−', () => { baseO.target = Math.max(lv + 1, target - 1); renderOtoto(); }, target <= lv + 1);
  otoBtn((lv === 0 ? 'RIPARA E MIGLIORA FINO AL LIVELLO ' : 'MIGLIORA FINO AL LIVELLO ') + target + '  (usa ' + (target - lv) + ' materiali)', () => { baseStartUpgrade(target); });
  otoBtn('+', () => { baseO.target = Math.min(max, target + 1); renderOtoto(); }, target >= max);
}
function renderOtoto() {
  renderOtotoBase();
  if (baseO.introDone && baseO.level >= 10) renderOtoWheels();
  if (baseO.introDone || !document.getElementById('ototo-btns').children.length) otoBtn('CHIUDI', closeOtoto);
}
function renderOtoWheels() {         // sezione RUOTE (dal livello 10 della base)
  const W = baseO.wheel, info = document.getElementById('ototo-info'), h = document.createElement('div'); h.style.cssText = 'color:#ffd15c;margin-top:8px;font-size:13px;border-top:2px solid #3a3a55;padding-top:6px;'; h.textContent = 'RUOTE'; document.getElementById('ototo-btns').appendChild(h);
  if (!W.installed) {
    info.innerHTML += '<br>Ruote: non montate.';
    otoBtn(W.inst ? 'MONTA LE RUOTE (hai il pacco di installazione)' : 'MONTA LE RUOTE (serve il pacco di installazione da Dave)', () => baseStartUpgrade(0, 'install'), !W.inst); return;
  }
  const S = WHEEL_L[W.level], max = Math.min(10, W.level + W.packs), tgt = Math.max(W.level + 1, Math.min(baseO.wtarget, max));
  info.innerHTML += `<br>Ruote liv. <b>${W.level}</b>/10: velocita ${S[0]} m/s, stabilita ${Math.round(S[1] * 100)}% • pacchi ruote: ${W.packs}`;
  otoBtn('MODALITA: ' + (W.follow ? 'MI SEGUE (clicca per parcheggiarla)' : 'PARCHEGGIATA (clicca per farla seguire)'), () => { W.follow = !W.follow; if (!W.follow) baseOPark(); renderOtoto(); });
  if (W.level >= 10) return;
  if (W.packs < 1) { info.innerHTML += '<br>Per migliorare le ruote servono i pacchi piccoli da Dave (si pagano in frecce).'; return; }
  otoBtn('−', () => { baseO.wtarget = Math.max(W.level + 1, tgt - 1); renderOtoto(); }, tgt <= W.level + 1);
  otoBtn('MIGLIORA LE RUOTE FINO AL LIVELLO ' + tgt + '  (usa ' + (tgt - W.level) + ' pacchi)  → ' + WHEEL_L[tgt][0] + ' m/s, ' + Math.round(WHEEL_L[tgt][1] * 100) + '%', () => baseStartUpgrade(tgt, 'wheel'));
  otoBtn('+', () => { baseO.wtarget = Math.min(max, tgt + 1); renderOtoto(); }, tgt >= max);
}
function baseOPark() {               // la base torna al suo posto accanto alla cabina
  const W = baseO.wheel; W.follow = false; baseO.g.position.set(BASE_POS.x, baseO.g.position.y, BASE_POS.z); baseO.g.rotation.set(0, 0, 0); W.hold = 0; W.armed = false;
}

/* ------------------------------------------------------------------ miglioramento con animazione a nuvola */
function baseStartUpgrade(target, kind) {
  const W = baseO.wheel; let n;
  if (kind === 'wheel') { n = target - W.level; if (n < 1 || n > W.packs) return; W.packs -= n; }
  else if (kind === 'install') { if (!W.inst) return; W.inst = false; n = 1; target = 0; }
  else { n = target - baseO.level; if (n < 1 || n > baseO.packs) return; baseO.packs -= n; }
  closeOtoto(); baseOPark(); baseO.g.visible = true; baseO.cd = Math.max(baseO.cd, 4);
  baseO.anim = { t: 0, kind: kind || 'base', dur: Math.min(6.5, 2.5 + (n - 1) * 0.4), to: target, hits: Math.min(10, 3 + Math.floor(n / 2)), hit: 0 };
  document.getElementById('base-cloud').style.display = 'block'; sfx.playNoise(0.6, 300, 0.25);
}
function baseAnimTick(dt) {
  const a = baseO.anim; if (!a) return; a.t += dt; const g = baseO.g, c = document.getElementById('base-cloud');
  const hitAt = a.dur * (0.15 + 0.75 * (a.hit / a.hits));
  if (a.hit < a.hits && a.t >= hitAt) { a.hit++; sfx.playNoise(0.12, 900, 0.2); sfx.playTone(300, 120, 0.12, 'square', 0.1); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.1); c.textContent = ['BONK!', 'CLANG!', '*PUFF*', 'TOC!', 'CLONK!'][a.hit % 5]; }
  g.scale.setScalar(1 + 0.05 * Math.sin(a.t * 40)); g.rotation.z = 0.03 * Math.sin(a.t * 25);
  if (a.t >= a.dur) {
    c.style.display = 'none'; g.scale.setScalar(1); g.rotation.z = 0;
    const W = baseO.wheel; let msg;
    if (a.kind === 'install') { W.installed = true; W.level = 0; W.follow = false; msg = 'Ruote montate! Ora puoi farla seguire (menu di Ototo).'; }
    else if (a.kind === 'wheel') { W.level = a.to; msg = 'Ruote al livello ' + W.level + ' (velocita ' + WHEEL_L[W.level][0] + ' m/s)'; }
    else { const first = baseO.level === 0; baseO.level = a.to; baseO.st = 'working'; msg = first ? 'La base O.R. e riparata (livello ' + baseO.level + ')' : 'La base O.R. e al livello ' + baseO.level; }
    baseO.anim = null; baseApplyLook(); sfx.buy(); showToast(msg);
    openOtoto();
  }
}
function baseApplyLook() {          // l'aspetto cambia con i livelli
  const L = baseO.level, g = baseO.g; g.visible = true; baseO.fungus.visible = L === 0; baseO.ears.visible = L >= 1;      // orecchie da gatto: solo dopo la prima riparazione
  baseO.cannon.scale.z = 1 + L * 0.02; baseO.ring.visible = L >= 10; baseO.aura.visible = L >= 20;
  const wi = baseO.wheel.installed; baseO.wheels.visible = wi;
  g.position.y = wi ? 0.34 : 0; if (baseO.col) { const i = colliders.indexOf(baseO.col); if (wi && i >= 0) colliders.splice(i, 1); else if (!wi && i < 0) colliders.push(baseO.col); }
}

/* ------------------------------------------------------------------ cannone: laser rosa e onda d'urto */
function baseTarget(R) {
  let best = null, bs = -1; const pos = baseO.g.position;
  const consider = (obj, x, z, near) => {
    const d = Math.hypot(x - pos.x, z - pos.z); if (d > R || d < 3) return;
    if (!baseLOS(pos.x, pos.z, x, z)) return;                      // non spara attraverso i muri
    const s = near + (R - d) * 0.01; if (s > bs) { bs = s; best = obj; }
  };
  for (const sk of skeletons) {
    if (sk.hp <= 0) continue; const p = sk.group.position; let n = 0;
    for (const o of skeletons) if (o !== sk && o.hp > 0 && Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z) < 6) n++;
    consider(sk, p.x, p.z, n);
  }
  if (aqua.active) for (const e of aqua.enemies) if (e.alive) consider({ hp: 1, aq: e, group: { position: new THREE.Vector3(e.x, 0, e.z) } }, e.x, e.z, 0);   // nell'Abisso: anche i nemici che nuotano
  return best;
}
function baseFireStart(dir) {
  const S = BASE_L[baseO.level], RR = Math.max(2.5, Math.min(S[2], baseWallDist(baseO.g.position.x, baseO.g.position.z, dir.x, dir.z, S[2]) - 1.2)), laser = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, RR), bsPink);
  const ox = baseO.g.position.x, oz = baseO.g.position.z, a = Math.atan2(dir.x, dir.z); laser.rotation.y = a; laser.position.set(ox + dir.x * RR / 2, 0.08, oz + dir.z * RR / 2); scene.add(laser);
  baseO.fire = { t: 0, dir, laser, R: RR, dmg: S[0], k: 0, hit: new Set(), ox, oz }; baseO.cannon.rotation.y = a - baseO.g.rotation.y; sfx.playTone(900, 400, 0.6, 'sawtooth', 0.07);
}
function baseSpike(x, z, h) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.28 + Math.random() * 0.25, h * (0.55 + Math.random() * 0.6), 5), i % 2 ? bsPink : bsPinkW); c.position.set((Math.random() - 0.5) * 1.6, 0, (Math.random() - 0.5) * 1.6); g.add(c); }
  g.scale.set(1, 0.05, 1); scene.add(g); baseO.spikes.push({ g, t: 0 });
}
function baseFireTick(dt) {
  const f = baseO.fire; if (!f) return; f.t += dt;
  if (f.t < 0.6) { f.laser.material.opacity = 1; return; }
  const dist = 2.5 + f.k * 3, T = 0.6 + f.k * 0.06;
  while (dist <= f.R && f.t >= T) {
    const x = f.ox + f.dir.x * dist, z = f.oz + f.dir.z * dist; baseSpike(x, z, 3.6);
    for (const sk of [...skeletons]) {
      if (sk.hp <= 0 || f.hit.has(sk)) continue; const p = sk.group.position; if (Math.hypot(p.x - x, p.z - z) > 3.3 || !baseLOS(x, z, p.x, p.z)) continue;
      f.hit.add(sk); const idx = skeletons.indexOf(sk); if (idx < 0) continue;
      sk.frozenT = 1.0; sk.atkCd = Math.max(sk.atkCd || 0, 1.5);           // interrompe gli attacchi
      meleeLight = false; damageSkeleton(idx, f.dmg, new THREE.Vector3(f.dir.x, 0, f.dir.z), 6);   // danneggia e respinge
    }
    baseHitAqua(f, x, z);
    f.k++; if (f.k % 3 === 0) { sfx.slam(); state.shakeTimer = Math.max(state.shakeTimer || 0, 0.08); } break;
  }
  if (dist > f.R && f.t > T + 0.4) { scene.remove(f.laser); baseO.fire = null; baseO.cd = BASE_L[baseO.level][1]; }
}
function baseSpikeTick(dt) {
  for (let i = baseO.spikes.length - 1; i >= 0; i--) {
    const s = baseO.spikes[i]; s.t += dt;
    s.g.scale.y = s.t < 0.15 ? 0.05 + s.t / 0.15 * 0.95 : Math.max(0.01, 1 - (s.t - 0.5) / 0.45);
    if (s.t > 0.95) { scene.remove(s.g); baseO.spikes.splice(i, 1); }
  }
}

/* ------------------------------------------------------------------ consegna a Dave, cabina, Ototo, scatole sul bancone */
function baseInCabin(p) { return Math.abs(p.x - CABIN_X) < 5.0 && p.z > CABIN_Z - 4.3 && p.z < CABIN_Z + 4.0; }
function baseNearDave() { return state.pos.distanceTo(BASE_DAVE) < 4.2; }
function baseNearOtoto() { const o = baseO.ototo.position; return baseO.met && !state.isNight && baseO.ototo.visible && Math.hypot(state.pos.x - o.x, state.pos.z - o.z) < 3.0 && Math.abs(state.pos.y - 1.75 - Math.max(0, o.y - 0.3)) < 2.6; }
function baseInteract() {
  if (baseO.st === 'carried' && baseNearDave()) {
    baseO.st = 'research'; baseO.outT = 0; baseO.wasIn = baseInCabin(state.pos); document.getElementById('base-carry').style.display = 'none';
    showToast('Dave: "Uhm... interessante. Lasciamela, la studio. Torna tra un po\'."'); sfx.buy(); return true;
  }
  if (baseO.ev && baseO.ev.type === 'sleep' && baseO.met && Math.hypot(state.pos.x - baseO.ototo.position.x, state.pos.z - baseO.ototo.position.z) < 3.0) { showToast('Ototo dorme sul libro di Dave... zzz'); return true; }
  if (baseNearOtoto()) { baseO.introLine = baseO.introDone ? 99 : (baseO.introLine || 0); openOtoto(); return true; }
  if (baseO.met && state.isNight && Math.hypot(state.pos.x - OTOTO_BED.x, state.pos.z - OTOTO_BED.z) < 3.0) { showToast('Ototo dorme... zzz'); return true; }
  return false;
}
function basePromptText() {
  if (state.mine || aqua.active || shadow.active) return null;
  if (baseO.st === 'carried' && baseNearDave()) return 'DAI LA BASE A DAVE';
  if (baseNearOtoto()) return 'PARLA CON OTOTO';
  return null;
}
function baseCarried() { return baseO.st === 'carried'; }
function baseBuildBoxes() {         // scatole sul bancone: a destra del giocatore = alla sinistra di Dave; max 2 colonne da 10
  if (!baseO.boxes) { baseO.boxes = new THREE.Group(); scene.add(baseO.boxes); }
  while (baseO.boxes.children.length) baseO.boxes.remove(baseO.boxes.children[0]);
  const n = Math.min(20, baseO.packs), mat = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x8a6a3a })), tape = new THREE.MeshBasicMaterial({ color: 0xc8b070 });
  for (let i = 0; i < n; i++) {
    const col = i < 10 ? 0 : 1, row = i % 10, b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.16), mat), t = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.05), tape);
    b.position.set(CABIN_X + 1.1 + col * 0.45 + Math.sin(i * 2.3) * 0.015, 1.425 + 0.075 + row * 0.15, CABIN_Z - 1.6); t.position.copy(b.position); t.position.y += 0.08; baseO.boxes.add(b, t);
  }
  const W = baseO.wheel, nw = W.packs + (W.inst && !W.installed ? 1 : 0), small = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xb08a50 }));
  for (let i = 0; i < nw; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), small); b.position.set(CABIN_X + 0.45 + i * 0.09, 1.425 + 0.03, CABIN_Z - 1.15); baseO.boxes.add(b); }
  baseO.shownPacks = baseO.packs; baseO.shownWheel = nw;
}

/* ------------------------------------------------------------------ negozio di Dave: scheda MATERIALI */
function renderMaterialsShop() {
  const menu = document.getElementById('dave-buy-menu'); let el = document.getElementById('dave-mat-shop-list');
  if (!el) { el = document.createElement('div'); el.id = 'dave-mat-shop-list'; menu.insertBefore(el, document.getElementById('btn-dave-back-1')); }
  el.innerHTML = '';
  const tab = menu.querySelector('.shop-tab[data-t="materiali"]'); if (tab) tab.style.display = baseO.met ? '' : 'none';
  if (!baseO.met) { applyShopCat(); return; }
  const have = baseO.level + baseO.packs, nxt = have + 1;
  const price = (a, b) => { let o = 0, p = 0; for (let n = a; n <= b; n++) { o += BASE_L[n][3]; p += BASE_L[n][4]; } return { b: o, p }; };
  const seen = new Set();
  if (nxt > 20) { const d = document.createElement('div'); d.textContent = 'Hai gia tutti i materiali per arrivare al livello 20.'; d.style.cssText = 'color:#7c7291;font-size:16px;margin:8px 0;'; el.appendChild(d); }
  else  [[1, 'UN PACCO DI MATERIALI (per il livello ' + nxt + ')'], [3, 'TRE PACCHI'], [5, 'CINQUE PACCHI'], [20, 'TUTTI I PACCHI']].forEach(([k, name0]) => {
    const to = Math.min(20, nxt + k - 1), cnt = to - nxt + 1; if (seen.has(cnt) || (k > 1 && cnt < 2)) return; seen.add(cnt);
    const name = k === 1 ? name0 : name0 + ' (fino al livello ' + to + ')';
    shopRow(el, { title: name, desc: '"Materiali" generici: li porti a Ototo (non so cosa se ne faccia).', c: price(nxt, to), have: '', buy() { baseO.packs += cnt; baseBuildBoxes(); } });
  });
  {                                   // RUOTE: installazione in lastre (20-40 secondo il livello), poi pacchi piccoli in frecce
    const W = baseO.wheel, lab = document.createElement('div'); lab.textContent = 'RUOTE'; lab.style.cssText = 'color:#ffd15c;margin:10px 0 2px;font-size:14px;'; el.appendChild(lab);
    if (baseO.level < 10) { const d = document.createElement('div'); d.textContent = 'Sbloccate quando la base (da Ototo) arriva al livello 10. Ora: livello ' + baseO.level + '.'; d.style.cssText = 'color:#7c7291;font-size:15px;margin:6px 0;'; el.appendChild(d); }
    else if (!W.installed) shopRow(el, { title: 'RUOTE: PACCO DI INSTALLAZIONE', desc: 'Costo in lastre in base al livello della base (20 al liv. 10, 40 al liv. 20). Poi le porti a Ototo. ("Servono per il nitro: chiedimelo.")', c: { p: 20 + 2 * (baseO.level - 10) }, off: W.inst, offText: 'COMPRATO', buy() { W.inst = true; baseBuildBoxes(); } });
    else if (W.level + W.packs < 10) {
      const wn = W.level + W.packs + 1; let all = 0; for (let n = wn; n <= 10; n++) all += WHEEL_L[n][2];
      shopRow(el, { title: 'PACCO RUOTE (per il livello ' + wn + ')', desc: 'Pacco piccolo: ci vogliono frecce (il fuoco delle frecce fa da propulsore).', c: { a: WHEEL_L[wn][2] }, buy() { W.packs++; baseBuildBoxes(); } });
      if (10 - wn >= 1) shopRow(el, { title: 'TUTTI I PACCHI RUOTE (fino al livello 10)', desc: '', c: { a: all }, buy() { W.packs += 10 - W.level - W.packs; baseBuildBoxes(); } });
    } else { const d = document.createElement('div'); d.textContent = 'Hai gia i pacchi per portare le ruote al livello 10.'; d.style.cssText = 'color:#7c7291;font-size:15px;margin:6px 0;'; el.appendChild(d); }
  }
  applyShopCat();
}

/* ------------------------------------------------------------------ ruote: la base ti segue come il drone */
function baseWheelTick(dt) {
  const W = baseO.wheel; if (!W.installed || baseO.st !== 'working' || baseO.anim) return; const g = baseO.g, S = WHEEL_L[W.level];
  if (W.hold > 0) W.hold -= dt;                       // sotto il 50% di stabilita' si ferma ~2 s prima di sparare
  if (!W.follow) { g.rotation.z *= 0.9; return; }       // segue ovunque: mondo, miniera, arene dei boss, Abisso
  const P = state.pos; let dx = P.x - g.position.x, dz = P.z - g.position.z, d = Math.hypot(dx, dz);
  if (d > 70) { g.position.x = P.x + Math.sin(state.yaw) * 8; g.position.z = P.z + Math.cos(state.yaw) * 8; resolveCircleWorldCollisions(g.position, 1.3); dx = P.x - g.position.x; dz = P.z - g.position.z; d = Math.hypot(dx, dz); }     // richiamo
  W.stall -= dt; if (W.stall > 0 || W.hold > 0) { g.rotation.z = Math.sin(performance.now() / 120) * 0.05 * (1 - S[1]); return; }
  if (Math.random() < dt * (1 - S[1]) * 0.25) { W.stall = 0.6 + Math.random() * 1.2; return; }                // a bassa stabilita' ogni tanto si incastra
  const keep = 5.5; let sp = S[0]; if (baseO.fire && S[1] < 1) sp *= S[1] < 0.5 ? 0 : 0.5;
  if (d > keep && sp > 0) { const st = Math.min(sp * dt, d - keep), nx = dx / d, nz = dz / d; g.position.x += nx * st; g.position.z += nz * st; resolveCircleWorldCollisions(g.position, 1.3); g.rotation.y += (Math.atan2(nx, nz) - g.rotation.y) * Math.min(1, dt * 3); }
  g.rotation.z = Math.sin(performance.now() / 150) * 0.07 * (1 - S[1]);
}

/* ------------------------------------------------------------------ eventi strani in cabina (solo di giorno) */
const BASE_EV_TYPES = ['dave', 'desk', 'fix', 'talk', 'sleep'];
function baseEventUpdate(dt, inC) {
  if (baseO.evCd > 0) baseO.evCd -= dt;
  if (inC && !baseO.prevIn && baseO.met && baseO.introDone && !state.isNight && !baseO.ev && baseO.evCd <= 0 && !baseO.anim && Math.random() < 0.35) {
    baseO.ev = { type: BASE_EV_TYPES[Math.floor(Math.random() * BASE_EV_TYPES.length)], t: 0, s: 0 }; baseO.evCd = 90;
  }
  baseO.prevIn = inC;
  const e = baseO.ev; if (!e) { if (daveGroup && daveGroup.position.y < 0.3) daveGroup.position.y = 0.3; return; }
  e.t += dt; const o = baseO.ototo, b = baseO.ototoBody, t = e.t, say = (i, tx) => { if (e.s < i) { e.s = i; showToast(tx); } };
  const hop = (k) => Math.abs(Math.sin(k * Math.PI)) * 0.5;
  if (state.isNight || (!inC && t > 2)) { baseEnd(); return; }
  if (e.type === 'dave') {                         // Dave si alza da sotto la scrivania, Ototo sbuca poco dopo
    daveGroup.position.y = t < 0.7 ? -1.9 : Math.min(0.3, -1.9 + (t - 0.7) / 0.25 * 2.2); if (t > 0.95) say(1, 'Dave: "Scusa! Stavo dando da mangiare a... niente!"');
    if (t < 4.5) o.visible = false; else { o.visible = true; const k = Math.min(1, (t - 4.5) / 1.6); o.position.set(CABIN_X - 3.1 + (OTOTO_DAY.x - (CABIN_X - 3.1)) * k, 0.3 + hop(k) * (k < 1 ? 1 : 0), CABIN_Z - 2.6 + (OTOTO_DAY.z - (CABIN_Z - 2.6)) * k); say(2, 'Ototo: "...miao."'); }
    if (t > 8) baseEnd();
  } else if (e.type === 'desk') {                  // Ototo sul bancone per sembrare alto
    say(1, 'Ototo e salito sul bancone. Non dire niente.'); const up = t < 7;
    o.position.set(CABIN_X - 1.2, up ? 1.425 : 0.3 + hop((t - 7) / 0.6) * (t < 7.6 ? 1 : 0), up ? CABIN_Z - 1.6 : OTOTO_DAY.z); b.scale.y = up ? 1.22 : 1; if (t > 7.6) baseEnd();
  } else if (e.type === 'fix') {                   // ripara qualcosa di inutile
    say(1, 'Dave: "Non toccare quella, era di mia nonna!"'); o.position.set(CABIN_X + 3.4, 0.3, CABIN_Z - 2.4); o.rotation.y = -Math.PI / 2; b.position.y = Math.abs(Math.sin(t * 12)) * 0.06; if (t > 10) { b.position.y = 0; baseEnd(); }
  } else if (e.type === 'talk') {                  // Dave capisce a malapena cosa dice
    say(1, 'Dave: "Si, si... anche io."'); if (t > 3.2) say(2, 'Dave (a te): "Non e che capisca davvero."'); b.position.y = Math.abs(Math.sin(t * 9)) * 0.05; if (t > 7) { b.position.y = 0; baseEnd(); }
  } else if (e.type === 'sleep') {                 // dorme sul libro di Dave
    say(1, 'Dave (sottovoce): "Shh. Non svegliarlo. Oggi il negozio e a bassa voce."'); o.position.set(CABIN_X - 1.4, 1.425 + 0.2, CABIN_Z - 1.6); b.rotation.z = Math.PI / 2; b.position.set(0.3, 0.1, 0); if (t > 25) { b.rotation.z = 0; b.position.set(0, 0, 0); baseEnd(); }
  }
}
function baseEnd() { const b = baseO.ototoBody; if (b) { b.scale.y = 1; b.rotation.z = 0; b.position.set(0, 0, 0); } if (daveGroup) daveGroup.position.y = 0.3; baseO.ev = null; }

/* ------------------------------------------------------------------ aggiornamento per frame */
function updateBase(dt) {
  baseAnimTick(dt); baseFireTick(dt); baseSpikeTick(dt);
  const P = state.pos, night = state.isNight;
  // consegna: la base e' "in studio" finche' non resti fuori dalla cabina per 32 s
  const inC = baseInCabin(P);
  if (baseO.st === 'research') {
    if (!inC) baseO.outT += dt;
    if (baseO.outT >= 32) { baseO.st = 'broken'; baseO.met = true; baseO.g.visible = true; baseApplyLook(); }      // compare mentre sei fuori: quando rientri c'e' gia'
  }
  // Ototo: di giorno in piedi, di notte a dormire; la coda scodinzola
  if (baseO.met) {
    const o = baseO.ototo, sleep = night; o.visible = baseO.st !== 'carried' && !(night && baseO.st === 'working' && !baseO.wheel.installed);     // di notte, se la base e' posizionata (senza ruote) si nasconde dentro
    o.position.copy(sleep ? OTOTO_BED : OTOTO_DAY); o.rotation.y = sleep ? Math.PI / 2 : Math.atan2(P.x - OTOTO_DAY.x, P.z - OTOTO_DAY.z);
    baseO.ototoBody.rotation.z = sleep ? Math.PI / 2 : 0; baseO.ototoBody.position.set(sleep ? 0.3 : 0, sleep ? 0.45 : 0, 0); baseO.tail.rotation.y = Math.sin(performance.now() / 180) * 0.5;
    if (baseO.shownPacks !== baseO.packs || baseO.shownWheel !== baseO.wheel.packs + (baseO.wheel.inst && !baseO.wheel.installed ? 1 : 0)) baseBuildBoxes();
    baseEventUpdate(dt, inC);
  }
  if (baseO.stunT > 0) baseStunTick(dt); else { baseO.dmgAcc = Math.max(0, baseO.dmgAcc - 15 * dt); baseWheelTick(dt); }
  // il cannone spara da solo
  if (baseO.st === 'working' && !baseO.anim && !baseO.fire && !(baseO.stunT > 0)) {
    baseO.cd -= dt;
    const R = BASE_L[baseO.level][2];
    if (baseO.ring.visible) baseO.ring.material.color.setHex(baseO.cd <= 0 ? 0xffe6fb : 0xff3be0);
    if (baseO.cd <= 0) { const t = baseTarget(R); if (t) { const W = baseO.wheel; if (W.installed && W.follow && WHEEL_L[W.level][1] < 0.5 && W.hold <= 0 && !W.armed) { W.hold = 2.0; W.armed = true; } else if (W.hold <= 0) { W.armed = false; const p = t.group.position, gp = baseO.g.position, dx = p.x - gp.x, dz = p.z - gp.z, l = Math.hypot(dx, dz) || 1; baseFireStart({ x: dx / l, z: dz / l }); } } }
  }
  const pill = document.getElementById('base-carry'); if (pill) pill.style.display = baseO.st === 'carried' ? 'block' : 'none';
  // ELIMINA BOSS in attesa (es. la Mietitrice sta cambiando fase)
  if (baseO.killPending > 0) { baseO.killPending -= dt; if (godKillBossNow(true)) baseO.killPending = 0; }
}
function baseReset() {
  if (baseO.fire) { scene.remove(baseO.fire.laser); baseO.fire = null; } baseO.spikes.forEach(s => scene.remove(s.g)); baseO.spikes.length = 0;
  Object.assign(baseO, { st: 'none', level: 0, packs: 0, outT: 0, wasIn: false, met: false, introDone: false, introLine: 0, stunT: 0, dmgAcc: 0, cd: 0, anim: null, shownPacks: -1, target: 1, killPending: 0 });
  Object.assign(baseO.wheel, { installed: false, inst: false, level: 0, packs: 0, follow: false, stall: 0, hold: 0, armed: false }); baseEnd(); baseO.ev = null; baseO.evCd = 0; baseO.prevIn = false; baseO.wtarget = 1;
  baseO.g.visible = false; baseO.g.scale.setScalar(1); baseO.g.position.set(BASE_POS.x, 0, BASE_POS.z); baseO.g.rotation.set(0, 0, 0); baseO.wheels.visible = false; if (baseO.col && colliders.indexOf(baseO.col) < 0) colliders.push(baseO.col); baseO.ototo.visible = false; baseBuildBoxes();
  const ot = document.getElementById('ototo-panel'); if (ot) ot.style.display = 'none'; const c = document.getElementById('base-cloud'); if (c) c.style.display = 'none';
}

/* ------------------------------------------------------------------ godmenu: due colonne, ELIMINA BOSS, BASE O.R. */
function godKillBossNow(silent) {
  let any = false, waiting = false;
  if (boss.active && boss.g && boss.mode === 'fight' && boss.st !== 'dead') {
    if (boss.st === 'absorb') waiting = true; else { boss.phase = 2; boss.hp = 1; damageBoss(5); any = true; }
  }
  if (lab.mode === 'fight' && lab.g) { lab.phase = 2; lab.shield = 0; lab.hp = 1; labApplyDamage(5); any = true; }
  else if (lab.mode === 'rumble' || lab.mode === 'burst' || lab.mode === 'intro') waiting = true;
  if (shadow.mode === 'fight') { shadow.inv = 0; shadow.dashT = 0; shadow.phase = 3; shadow.hp = 1; shadowApplyDamage(5); any = true; }
  else if (shadow.mode === 'reform' || shadow.mode === 'intro') waiting = true;
  if (!any && waiting) { if (!silent) { baseO.killPending = 6; showToast('Un boss non e ancora colpibile: lo elimino appena possibile'); } return false; }
  if (!any && !silent) showToast('Nessun boss attivo');
  return any;
}
function baseGodGive() {
  if (baseO.st !== 'none') { showToast('Hai gia la base O.R. (' + baseO.st + ')'); return; }
  baseO.st = 'carried'; aquaPodSync(); showToast('Hai la BASE O.R. in braccio: portala da Dave'); if (state.godMenuOpen) toggleGodmodePanel();
}
function godSetupLayout() {
  const old = document.querySelector('#godmode-panel .god-grid'); if (!old) return;
  const by = id => document.getElementById(id), H = t => { const d = document.createElement('div'); d.className = 'god-h'; d.textContent = t; return d; };
  // il menu "dai" e le righe con select/input restano quelli esistenti (riusati)
  const giveRow = by('god-give-what').parentElement, spawnRow = by('god-spawn-what').parentElement, tipRow = by('god-tip-what').parentElement;
  const killBoss = document.createElement('button'); killBoss.className = 'retro-btn small danger'; killBoss.id = 'god-kill-any'; killBoss.textContent = 'ELIMINA BOSS (uccide ogni boss attivo)';
  killBoss.addEventListener('click', () => godKillBossNow(false));
  const baseBtn = document.createElement('button'); baseBtn.className = 'retro-btn small'; baseBtn.id = 'god-base-give'; baseBtn.textContent = 'BASE O.R.: dammela (da portare a Dave)'; baseBtn.addEventListener('click', baseGodGive);
  const legacy = document.createElement('div'); legacy.style.display = 'none'; ['god-kill-boss', 'god-lab-kill'].forEach(i => { const e = by(i); if (e) legacy.appendChild(e); });
  const left = document.createElement('div'); left.className = 'god-col'; const right = document.createElement('div'); right.className = 'god-col';
  const put = (col, ...els) => els.forEach(e => { if (e) { e.style.gridColumn = ''; col.appendChild(e); } });
  put(left, H('GIOCATORE'), by('god-invincible'), by('god-inf-dash'), by('god-noclip'), by('god-fullbright'), by('god-full-heal'), H('OGGETTI'), giveRow, H('BOSS'), killBoss, H('UTILITÀ'), by('god-kill-all'), tipRow);
  put(right, H('EVOCA'), spawnRow, by('god-lab-spawn'), by('god-shadow-spawn'), H('ARMI SPECIALI'), by('god-armor'), by('god-shadow-sword'), baseBtn, H('TELETRASPORTO'), by('god-lab-go'), by('god-shadow-go'), by('god-aby-go'), by('god-aby-enter'), H('TEMPO E FINALE'), by('god-next-wave'), by('god-skip-time'), by('god-epilogue'));
  const cols = document.createElement('div'); cols.className = 'god-cols'; cols.append(left, right, legacy);
  old.parentNode.replaceChild(cols, old);
  const st = document.createElement('style'); st.textContent = '#godmode-panel .panel-box{max-width:980px;max-height:92vh;overflow:auto}.god-cols{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:12px}.god-col{display:flex;flex-direction:column;gap:6px}.god-h{margin-top:8px;padding:3px 6px;font-size:13px;letter-spacing:1px;color:#ffd15c;border-bottom:2px solid #3a3a55}.god-col .retro-btn{width:100%}@media (max-width:760px){.god-cols{grid-template-columns:1fr}}';
  document.head.appendChild(st);
}
godSetupLayout();

/* ------------------------------------------------------------------ consigli aggiuntivi di Dave */
(function addDaveHints() {
  const menu = document.getElementById('dave-talk-menu'), back = document.getElementById('btn-dave-back-2'); if (!menu || !back) return;
  const add = (id, label, text, cond) => {
    const b = document.createElement('button'); b.className = 'retro-btn small'; b.id = id; b.textContent = label; b.style.cssText = 'color:#6fe0c8;border-color:#6fe0c8;'; b.dataset.cond = cond || '';
    b.addEventListener('click', () => { daveDialogueEl.textContent = typeof text === 'function' ? text() : text; }); menu.insertBefore(b, back); return b;
  };
  add('btn-talk-lakebridge', '"C\'e qualcosa di strano nel lago grande della miniera?"', '"Si diceva che in mezzo al lago ci fosse una vecchia passerella, mai finita. E che sotto i sassi, giu in fondo, qualcosa respirasse. Io non ci vado."');
  add('btn-talk-cat', '"Chi e quel gatto?"', () => baseO.met ? '"Mittens? Lo tengo qui da... non so, da quando e arrivato. Mi sembra che parli. Ma io sento solo miao. Tu che dici?"' : '"Quale gatto? Io non ho gatti. Credo."', 'cat');
  add('btn-talk-base', '"Cos\'e quella base?"', () => baseO.met ? '"Quella cosa con il cannone? Ototo dice che serve a difenderci. Io ci metterei le tende. Comunque quando e riparata spara onde che mandano via tutti: non l\'ho capita, ma funziona."' : '"Quale base? Hai qualcosa da farmi vedere?"', 'base');
  add('btn-talk-ototo', '"Cosa vuole Ototo?"', () => baseO.met ? '"Dice che gli servono mattoni, carbone, oro, piume, ingranaggi, ossa di bestia e meteoriti. Io ho solo dei pacchi generici. Glieli vendo, e lui li accetta. Non fare domande."' : '"Ototo? Mai sentito."', 'ototo');
  add('btn-talk-wheels', '"Come funzionano le ruote della base?"', '"Le ruote vanno a nitro: il fuoco che ricavo dalle frecce ardenti lo incanalo in un serbatoio e fa da propulsore. Per questo i pacchi delle ruote vogliono frecce e non ossa. Il gattino dice che e una cosa seria. Io non capisco, ma funziona."', 'wheels');
  const upd = () => { menu.querySelectorAll('button[data-cond]').forEach(b => { const c = b.dataset.cond; if (c) b.style.display = (c === 'wheels' ? (baseO.met && baseO.level >= 10) : baseO.met) ? 'block' : 'none'; }); };
  setInterval(upd, 400);
})();

window.addEventListener('keydown', e => { const p = document.getElementById('ototo-panel'); if (p && p.style.display !== 'none' && (e.code === 'Escape' || e.code === KB.interact)) { e.stopImmediatePropagation(); e.preventDefault(); closeOtoto(); } }, true);
