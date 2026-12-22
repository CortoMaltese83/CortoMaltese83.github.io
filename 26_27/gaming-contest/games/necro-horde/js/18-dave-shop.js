'use strict';
let daveSwordsGone = false;   // dopo aver visto ??? in mano, Dave non vende piu' spade
/* === 18-dave-shop.js - Negozio e dialoghi di Dave === */
/* ==========================================================================
   11. DAVE'S MENU: BUY HEAVY SWORD & CHEMICAL LANTERNS + DECODE LANTERN NAMES
   ========================================================================== */
const daveDialogueEl = document.getElementById('dave-dialogue');
const daveMainChoiceEl = document.getElementById('dave-main-choice');
const daveBuyMenuEl = document.getElementById('dave-buy-menu');
const daveTalkMenuEl = document.getElementById('dave-talk-menu');
const btnDaveHeavySwordEl = document.getElementById('btn-dave-buy-heavysword');
const btnDaveDmgEl = document.getElementById('btn-dave-dmg');
const btnTalkBaguetteEl = document.getElementById('btn-talk-baguette');
const daveLanternShopListEl = document.getElementById('dave-lantern-shop-list');

function renderBowShop() {
  const el = document.getElementById('dave-bow-shop-list'); el.innerHTML = '';
  const bow = inventory.find(x => x.id === 'bow_slot'); const bv = bow && bow.variants[0];
  const list = [
    { t: 'ARCO DI OSSA', c: 30, ar: 20, own: !!bow, ok: true, buy() { addWeaponSlot({ id: 'bow_slot', variantIndex: 0, variants: [{ id: 'bone_bow', name: 'Arco di ossa', doubleShot: false, tripleShot: false, fastDraw: false }] }); equipSlot(inventory.findIndex(x => x.id === 'bow_slot'), false); } },
    { t: '10 FRECCE ARDENTI', c: 20, own: false, ok: true, buy() { arrowCount += 10; } },
    { t: 'DOPPIO ARCO (2 frecce per colpo)', c: 80, ar: 30, own: !!(bv && bv.doubleShot), ok: !!bow, buy() { bv.doubleShot = true; } },
    { t: 'ARCO TRIPLO (3 frecce per colpo)', c: 40, ar: 50, own: !!(bv && bv.tripleShot), ok: !!(bv && bv.doubleShot), need: 'SERVE IL DOPPIO ARCO', buy() { bv.tripleShot = true; } },
    { t: 'RICARICA RAPIDA', c: 40, own: !!(bv && bv.fastDraw), ok: !!bow, buy() { bv.fastDraw = true; } }
  ];
  list.forEach(it => {
    const b = document.createElement('button'); b.className = 'retro-btn small'; b.dataset.cat = it.cat || 'armi';
    b.textContent = it.own ? `✓ ${it.t} (ACQUISTATO)` : `COMPRA ${it.t} (${it.c} OSSA${it.ar ? ' + ' + it.ar + ' FRECCE' : ''})${it.ok ? '' : ' - ' + (it.need || 'SERVE L\'ARCO')}`;
    b.disabled = it.own || !it.ok;
    b.addEventListener('click', () => {
      if (state.bones < it.c) { daveDialogueEl.textContent = `"Ti servono ${it.c} ossa!"`; return; }
      if (arrowCount < (it.ar || 0)) { daveDialogueEl.textContent = `"Ti servono ${it.ar} frecce!"`; return; }
      state.bones -= it.c; arrowCount -= (it.ar || 0); it.buy(); sfx.buy();
      daveDialogueEl.textContent = '"Affare fatto. Tieni premuto il tasto sinistro per caricare l\'arco."';
      renderDaveShopButtons(); updateHUD();
    });
    el.appendChild(b);
  });
  applyShopCat();
}

function renderSellShop() {
  const menu = document.getElementById('dave-buy-menu');
  let el = document.getElementById('dave-sell-shop-list');
  if (!el) { el = document.createElement('div'); el.id = 'dave-sell-shop-list'; menu.insertBefore(el, document.getElementById('btn-dave-back-1')); }
  el.innerHTML = '';
  [['FRECCIA', 2, () => arrowCount, n => { arrowCount -= n; }], ['LASTRA DI METALLO', 5, () => plateCount, n => { plateCount -= n; }]].forEach(([name, val, get, take]) => {
    [1, 0].forEach(one => {
      const have = get(), n = one ? 1 : have, b = document.createElement('button'); b.className = 'retro-btn small';
      b.textContent = one ? `VENDI 1 ${name} (+${val} OSSA)` : `VENDI TUTTE LE ${name === 'FRECCIA' ? 'FRECCE' : 'LASTRE'} (${have}) (+${have * val} OSSA)`;
      b.disabled = have < 1;
      b.addEventListener('click', () => {
        take(n); state.bones += n * val; sfx.buy();
        daveDialogueEl.textContent = `"Affare fatto: +${n * val} ossa."`; renderDaveShopButtons(); updateHUD();
      });
      el.appendChild(b);
    });
  });
  armorSellLanternRow(el);
  applyShopCat();
}
function shopRow(el, o) {
  const afford = state.bones >= (o.c.b || 0) && plateCount >= (o.c.p || 0) && arrowCount >= (o.c.a || 0);
  const price = [o.c.b ? o.c.b + ' OSSA' : '', o.c.p ? o.c.p + ' LASTRE' : '', o.c.a ? o.c.a + ' FRECCE' : ''].filter(Boolean).join(' + ') || 'GRATIS';
  const r = document.createElement('div'); r.style.cssText = 'border:2px solid #3a3a55;background:#14121c;padding:8px;margin:6px 0;display:flex;gap:10px;align-items:center;justify-content:space-between;text-align:left;';
  const info = document.createElement('div');
  info.innerHTML = `<div style="color:#66f0ff;font-weight:bold">${o.title}${o.have ? ` <span style="color:#9fff9f">(${o.have})</span>` : ''}</div><div style="font-size:12px;color:#bbb;margin-top:3px">${o.desc}</div><div style="font-size:12px;margin-top:3px;color:${o.off || afford ? '#ffd15c' : '#ff6a6a'}">${o.off ? '' : price}</div>`;
  const b = document.createElement('button'); b.className = 'retro-btn small'; b.textContent = o.btn || (o.off ? (o.offText || 'OK') : 'COMPRA'); b.disabled = !!o.off;
  b.addEventListener('click', () => {
    if (!afford) { daveDialogueEl.textContent = `"Non hai abbastanza: servono ${price}."`; return; }
    state.bones -= o.c.b || 0; plateCount -= o.c.p || 0; arrowCount -= o.c.a || 0; o.buy(); sfx.buy();
    daveDialogueEl.textContent = '"Affare fatto!"'; renderDaveShopButtons(); updateHUD();
  });
  r.append(info, b); el.appendChild(r);
}
function renderUpgradeShop() {
  const menu = document.getElementById('dave-buy-menu');
  let el = document.getElementById('dave-upgrade-shop-list');
  if (!el) { el = document.createElement('div'); el.id = 'dave-upgrade-shop-list'; menu.insertBefore(el, document.getElementById('btn-dave-back-1')); }
  el.innerHTML = '';
  const tot = turretCount + turrets.length;
  [
    { title: 'SCANNER DIGITALE', desc: 'Trasforma la bussola in un radar. RMB cambia modalita (mappa / nemici), LMB lo avvicina.', c: { p: 5 }, off: scannerOwned, offText: 'ACQUISTATO', buy() { scannerOwned = true; inventory.find(x => x.id === 'compass_slot').variants[0].name = 'Scanner digitale'; } },
    { title: 'TRAPPOLA PER OSSA [Z]', desc: 'La piazzi a terra. Intrappola fino a 3 nemici per 5 s e fa 35 danni. I bloccati subiscono +50% dai tuoi colpi.', c: { b: 90 }, have: trapCount ? 'hai ' + trapCount : '', buy() { trapCount++; } },
    { title: 'BOMBA A FIAMME [G]', desc: 'Esplode subito se tocca un nemico, oppure dopo 2 s a terra (o se un nemico la tocca). 30 danni + fuoco 10/s per 5 s. Non ferisce te.', c: { b: 50, a: 30 }, have: bombCount ? 'hai ' + bombCount : '', buy() { bombCount++; } },
    { title: 'TORRETTA [' + kn('turret') + ']', desc: '30 colpi da 14 in circa 10 s, poi 3 s di pausa. Raggio 25 m. Premi ' + kn('turret') + ' vicino per raccoglierla. Massimo 5.', c: { b: 150, p: 30 }, have: `hai ${tot}/5`, off: tot >= 5, offText: 'MAX 5', buy() { turretCount++; } },
    { title: 'DRONE [V]', desc: 'V cambia modalita. Rosso: 3 bombe da 30 ogni 3 s. Blu: respinge 8 nemici (15 danni) ogni 3 s. Verde: +10 HP ogni 2 s.', c: { b: 200, p: 150, a: 70 }, off: droneOwned, offText: 'ACQUISTATO', buy() { droneOwned = true; } },
    { title: 'DOPPIO SALTO', desc: 'Un salto extra in aria che ti restituisce un po di stamina. Passivo.', c: { b: 30, p: 80 }, off: doubleJumpOwned, offText: 'ACQUISTATO', buy() { doubleJumpOwned = true; } },
    { title: 'COLPO PESANTE', desc: 'Gia incluso: tieni premuto LMB 0,7 s. Costa 1,5 scatti di stamina, fa danno doppio e rompe le corazze.', c: {}, off: true, offText: 'INCLUSO', buy() {} }
  ].forEach(o => shopRow(el, o));
  applyShopCat();
}
const PICKS = [
  { id: 'pick_base', name: 'Piccone d\'ossa', c: 20, speed: 1.0 },
  { id: 'pick_coal', name: 'Piccone di carbone fossile', c: 40, speed: 1.15 },
  { id: 'pick_cu', name: 'Piccone di rame puro', c: 60, speed: 1.3 },
  { id: 'pick_cube', name: 'Piccone di rame-berillio', c: 80, speed: 1.5 },
  { id: 'pick_crystal', name: 'Piccone di cristallo puro (immobilizza)', c: 120, speed: 1.0, freeze: 2.0 }
];
function renderPickShop() {
  const menu = document.getElementById('dave-buy-menu');
  let el = document.getElementById('dave-pick-shop-list');
  if (!el) { el = document.createElement('div'); el.id = 'dave-pick-shop-list'; menu.insertBefore(el, document.getElementById('btn-dave-back-1')); }
  el.innerHTML = '';
  const slot = inventory.find(x => x.id === 'pick_slot');
  PICKS.forEach(pk => {
    const own = slot && slot.variants.some(v => v.id === pk.id);
    const b = document.createElement('button'); b.className = 'retro-btn small';
    b.textContent = own ? `✓ ${pk.name.toUpperCase()} (ACQUISTATO)` : `COMPRA ${pk.name.toUpperCase()} (${pk.c} OSSA)`;
    b.disabled = !!own;
    b.addEventListener('click', () => {
      if (state.bones < pk.c) { daveDialogueEl.textContent = `"Ti servono ${pk.c} ossa!"`; return; }
      state.bones -= pk.c;
      const v = { id: pk.id, name: pk.name, dmgMult: 0.15, reachBonus: 0, speedMult: pk.speed, color: 0xb9c4cc, freeze: pk.freeze || 0 };
      let sl = inventory.find(x => x.id === 'pick_slot');
      if (!sl) { sl = { id: 'pick_slot', variantIndex: 0, variants: [v] }; addWeaponSlot(sl); } else { sl.variants.push(v); sl.variantIndex = sl.variants.length - 1; }
      equipSlot(inventory.indexOf(sl), false); sfx.buy();
      daveDialogueEl.textContent = '"Serve per minare. Contro gli scheletri è debole: usalo per scappare!"';
      renderDaveShopButtons(); updateHUD();
    });
    el.appendChild(b);
  });
  applyShopCat();
}

let shopCat = 'armi';
function applyShopCat() {
  const m = document.getElementById('dave-buy-menu');
  m.querySelectorAll('.shop-section-label').forEach(e => { e.style.display = 'none'; });
  const tag = (el, c) => { if (el) el.dataset.cat = c; };
  tag(btnDaveHeavySwordEl, 'armi'); tag(btnDaveDmgEl, 'cure');
  tag(document.getElementById('btn-dave-heal'), 'cure'); tag(document.getElementById('btn-dave-maxhp'), 'cure');
  tag(daveLanternShopListEl, 'lanterne'); tag(document.getElementById('dave-pick-shop-list'), 'picconi'); tag(document.getElementById('dave-sword-shop-list'), 'armi'); tag(document.getElementById('dave-upgrade-shop-list'), 'upgrade'); tag(document.getElementById('dave-sell-shop-list'), 'vendi'); tag(document.getElementById('dave-mat-shop-list'), 'materiali');
  m.querySelectorAll('[data-cat]').forEach(e => { e.style.display = e.dataset.cat === shopCat ? '' : 'none'; });
  m.querySelectorAll('.shop-tab').forEach(t => { const on = t.dataset.t === shopCat; t.style.opacity = on ? '1' : '0.6'; t.style.background = on ? '#66f0ff' : ''; t.style.color = on ? '#000' : ''; });
  const hd = document.getElementById('shop-header'); if (hd) hd.textContent = `OSSA: ${state.bones}    LASTRE: ${plateCount}    FRECCE: ${arrowCount}`;
  const ti = document.getElementById('shop-title');
  if (ti) ti.textContent = { armi: 'ARMI - spade, arco, frecce e potenziamenti', picconi: 'PICCONI - per scavare nella miniera', lanterne: 'LANTERNE - luci colorate', upgrade: 'UPGRADE - abilita e strumenti', cure: 'CURE E POTENZIAMENTI', vendi: 'VENDI - scambia frecce e lastre con ossa', materiali: 'MATERIALI - pacchi per Ototo (uno per livello della base)' }[shopCat] || '';
}
(function buildShopTabs() {
  const menu = document.getElementById('dave-buy-menu');
  const bar = document.createElement('div'); bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;';
  [['armi', 'ARMI'], ['picconi', 'PICCONI'], ['lanterne', 'LANTERNE'], ['upgrade', 'UPGRADE'], ['cure', 'CURE'], ['vendi', 'VENDI'], ['materiali', 'MATERIALI']].forEach(([k, n]) => {
    const t = document.createElement('button'); t.className = 'retro-btn small shop-tab'; t.dataset.t = k; t.textContent = n;
    t.addEventListener('click', () => { shopCat = k; applyShopCat(); sfx.switchWeapon(); });
    bar.appendChild(t);
  });
  const hd = document.createElement('div'); hd.id = 'shop-header';
  hd.style.cssText = 'padding:8px;border:2px solid #66f0ff;background:#0d0c14;color:#ffd15c;font-size:13px;margin-bottom:8px;font-weight:bold;';
  const ti = document.createElement('div'); ti.id = 'shop-title'; ti.style.cssText = 'color:#66f0ff;font-size:13px;margin:4px 0 10px;';
  menu.insertBefore(ti, menu.firstChild); menu.insertBefore(bar, menu.firstChild); menu.insertBefore(hd, menu.firstChild);
})();

function renderDaveShopButtons() {
  renderBowShop();
  renderPickShop();
  renderSwordShop();
  renderUpgradeShop();
  renderSellShop();
  renderMaterialsShop();
  const hasHeavySword = inventory[0].variants.some(v => v.id === 'heavy_sword');
  if (daveSwordsGone) {
    btnDaveHeavySwordEl.textContent = 'DAVE NON VENDE PIU SPADE';
    btnDaveHeavySwordEl.disabled = true;
  } else if (hasHeavySword) {
    btnDaveHeavySwordEl.textContent = '✓ SPADA PESANTE ACQUISTATA';
    btnDaveHeavySwordEl.disabled = true;
  } else {
    btnDaveHeavySwordEl.textContent = 'COMPRA SPADA PESANTE (45 OSSA)';
    btnDaveHeavySwordEl.disabled = false;
  }

  btnDaveDmgEl.textContent = sharpenLabel(); btnDaveDmgEl.disabled = sharpenMaxed();

  daveLanternShopListEl.innerHTML = '';
  if (!inventory.some(x => x.id === 'lantern_slot')) { const n = document.createElement('div'); n.textContent = 'Non ti servono: il fungo del tuo braccio ti fa gia luce.'; n.style.cssText = 'color:#7c7291;font-size:18px;margin:6px 0;'; daveLanternShopListEl.appendChild(n); }
  else LANTERN_SHOP_CATALOG.forEach((item) => {
    const owned = lanternSlot().variants.some(v => v.id === item.id);
    const displayName = lanternNamesDecoded ? item.simpleName : item.chemName;
    const btn = document.createElement('button');
    btn.className = 'retro-btn small';
    if (owned) {
      btn.textContent = `✓ ${displayName.toUpperCase()} (ACQUISTATA)`;
      btn.disabled = true;
    } else {
      btn.textContent = `COMPRA ${displayName.toUpperCase()} (${item.cost} OSSA)`;
      btn.addEventListener('click', () => {
        if (state.bones >= item.cost) {
          state.bones -= item.cost;
          lanternSlot().variants.push({
            id: item.id,
            chemName: item.chemName,
            simpleName: item.simpleName,
            lightColor: item.lightColor,
            rangeMult: item.rangeMult
          });
          lanternSlot().variantIndex = lanternSlot().variants.length - 1;
          equipSlot(inventory.indexOf(lanternSlot()), false);
          sfx.buy();
          const finalName = lanternNamesDecoded ? item.simpleName : item.chemName;
          daveDialogueEl.textContent = `"Ecco a te la ${finalName}! Premi [2] quando vuoi per alternare tra le tue lanterne."`;
          renderDaveShopButtons();
          updateHUD();
        } else {
          daveDialogueEl.textContent = `"Ti servono ${item.cost} ossa per questa lanterna!"`;
        }
      });
    }
    daveLanternShopListEl.appendChild(btn);
  });
}

function resetDaveMenuView() {
  daveMainChoiceEl.style.display = 'block';
  daveBuyMenuEl.style.display = 'none';
  daveTalkMenuEl.style.display = 'none';
  btnTalkBaguetteEl.style.display = (baguetteCollected && !baguetteEaten) ? 'block' : 'none';
  renderDaveShopButtons();
}

function openDavePanel() {
  const holdShadow = (() => { const c = inventory[currentSlotIndex]; return !!c && c.id === 'sword_slot' && c.variants[c.variantIndex].id === 'shadow_sword'; })();
  const daveReacts = holdShadow && !daveSwordsGone; if (daveReacts) daveSwordsGone = true;
  state.daveMenuOpen = true;
  state.paused = true;
  davePanelEl.style.display = 'flex';
  resetDaveMenuView();
  if (daveReacts) {
    daveDialogueEl.textContent = '"...Cos\'e\' quella cosa che tieni in mano? Non so nemmeno cosa sia. Basta: da me non troverai piu altre spade."';
  } else if (baguetteCollected && !baguetteEaten) {
    daveDialogueEl.textContent = '"Un momento... quella che tieni in mano è una BAGUETTE?! Ma dove l\'hai trovata in un cimitero abbandonato?!"';
  } else {
    const tipTxt = DAVE_TIPS[state.pendingTip]; if (tipTxt) state.pendingTip = null;
    daveDialogueEl.textContent = tipTxt || '"Ehilà, cavaliere! Vuoi comprare armi e lanterne o preferisci fare due chiacchiere?"';
  }
  unlockPointer();
  sfx.buy();
}

function closeDavePanel() {
  state.daveMenuOpen = false;
  state.paused = false;
  davePanelEl.style.display = 'none';
  lockPointer();
}

document.getElementById('btn-dave-mode-buy').addEventListener('click', () => {
  daveMainChoiceEl.style.display = 'none';
  daveBuyMenuEl.style.display = 'block';
  renderDaveShopButtons();
  shopCat = 'armi'; applyShopCat();
  daveDialogueEl.textContent = '"Scegli cosa ti serve: armi, frecce, picconi, lanterne o cure. Paga in ossa!"';
  sfx.switchWeapon();
});

document.getElementById('btn-dave-mode-talk').addEventListener('click', () => {
  daveMainChoiceEl.style.display = 'none';
  daveTalkMenuEl.style.display = 'block';
  daveDialogueEl.textContent = '"Chiedi pure, ho tutto il tempo dell\'eternità..."';
  sfx.switchWeapon();
});

document.getElementById('btn-dave-back-1').addEventListener('click', resetDaveMenuView);
document.getElementById('btn-dave-back-2').addEventListener('click', resetDaveMenuView);
document.getElementById('btn-dave-close-main').addEventListener('click', closeDavePanel);

btnDaveHeavySwordEl.addEventListener('click', () => {
  const alreadyOwned = inventory[0].variants.some(v => v.id === 'heavy_sword');
  if (alreadyOwned) return;
  if (state.bones >= 45) {
    state.bones -= 45;
    inventory[0].variants.push({
      id: 'heavy_sword',
      name: 'Spada pesante',
      dmgMult: 1.4,
      reachBonus: 0.65,
      speedMult: 0.85,
      color: 0xff4455
    });
    inventory[0].variantIndex = inventory[0].variants.length - 1;
    equipSlot(0, false);
    sfx.buy();
    daveDialogueEl.textContent = '"Affare fatto! Hai ora sia la Spada normale che la Spada pesante: premi [1] per alternarle quando vuoi!"';
    renderDaveShopButtons();
    updateHUD();
  } else {
    daveDialogueEl.textContent = '"Ti servono 45 ossa per la Spada pesante!"';
  }
});

document.getElementById('btn-dave-heal').addEventListener('click', () => {
  if (state.bones >= 15 && state.hp < state.maxHp) {
    state.bones -= 15;
    state.hp = Math.min(state.maxHp, state.hp + 50);
    daveDialogueEl.textContent = '"Ecco qua, rimesso a nuovo! Ora torna là fuori."';
    sfx.buy();
    updateHUD();
  } else {
    daveDialogueEl.textContent = '"Ossa insufficienti o sei già in perfetta forma, amico!"';
  }
});

document.getElementById('btn-dave-maxhp').addEventListener('click', () => {
  if (state.bones >= 30) {
    state.bones -= 30;
    state.maxHp += 25;
    state.hp += 25;
    daveDialogueEl.textContent = '"Ossa rinforzate! Adesso reggi molti più colpi."';
    sfx.buy();
    updateHUD();
  } else {
    daveDialogueEl.textContent = '"Servono 30 ossa per questo potenziamento."';
  }
});

btnDaveDmgEl.addEventListener('click', () => sharpenClick());

document.getElementById('btn-talk-plague').addEventListener('click', () => {
  daveDialogueEl.textContent = '"È colpa dell\'Osteogenesis Reanimativa... un morbo antico che calcifica l\'anima e rimette in piedi i morti."';
  sfx.pickup();
});

document.getElementById('btn-talk-cemetery').addEventListener('click', () => {
  daveDialogueEl.textContent = '"Fai attenzione di notte: oltre ai guerrieri ora escono anche gli Scheletri Arcieri! Tengono le distanze, ma puoi deviare le loro frecce con un fendente di spada."';
  sfx.pickup();
});

document.getElementById('btn-talk-lanterns').addEventListener('click', () => {
  lanternNamesDecoded = true;
  renderDaveShopButtons();
  updateHUD();
  daveDialogueEl.textContent = '"Ahah, semplice chimica dei sali metallici! Il Rame brucia con fuoco blu, il Boro fa fuoco verde, lo Stronzio fuoco rosso e il Potassio fuoco viola. Te le ho rinominate così!"';
  sfx.buy();
});

btnTalkBaguetteEl.addEventListener('click', () => {
  daveDialogueEl.textContent = '"Non ne ho la minima idea! Nessuno porta pane fresco in questo cimitero maledetto da secoli... eppure sembra ancora fragrante e commestibile!"';
  sfx.pickup();
});

/* Godmode Buttons */
document.getElementById('god-skip-time').addEventListener('click', () => {
  if (!state.isNight) setPhase(true);
  else {
    skeletons.forEach(s => scene.remove(s.group));
    skeletons.length = 0; clearTombs();
    enemyArrows.forEach(a => scene.remove(a.mesh));
    enemyArrows.length = 0;
    state.waveToSpawn = 0;
    state.waveNumber++;
    setPhase(false);
  }
  updateHUD();
});
document.getElementById('god-invincible').addEventListener('click', (e) => {
  state.godInvincible = !state.godInvincible;
  e.target.textContent = `INVINCIBILITÀ: ${state.godInvincible ? 'ON' : 'OFF'}`;
});
document.getElementById('god-inf-dash').addEventListener('click', (e) => {
  state.godInfDash = !state.godInfDash;
  if (state.godInfDash) state.dashCharges = state.maxDashCharges;
  e.target.textContent = `SCATTI INFINITI: ${state.godInfDash ? 'ON' : 'OFF'}`;
});
document.getElementById('god-noclip').addEventListener('click', (e) => {
  state.godNoclip = !state.godNoclip; state.vel.y = 0;
  e.target.textContent = `NOCLIP: ${state.godNoclip ? 'ON (Spazio sale, C scende)' : 'OFF'}`;
});
document.getElementById('god-fullbright').addEventListener('click', (e) => {
  state.godFullbright = !state.godFullbright;
  e.target.textContent = `LUMINOSITÀ MASSIMA: ${state.godFullbright ? 'ON' : 'OFF'}`;
});
['god-give-qty', 'god-give-what', 'god-spawn-qty', 'god-spawn-what'].forEach(id => ['keydown', 'keyup'].forEach(ev => document.getElementById(id).addEventListener(ev, (e) => e.stopPropagation())));
document.getElementById('god-spawn-btn').addEventListener('click', () => godSpawn(document.getElementById('god-spawn-what').value, Number(document.getElementById('god-spawn-qty').value) || 1));
document.getElementById('god-give-btn').addEventListener('click', () => godGive(document.getElementById('god-give-what').value, Math.max(0, Math.floor(Number(document.getElementById('god-give-qty').value) || 0))));
document.getElementById('god-full-heal').addEventListener('click', () => {
  state.hp = state.maxHp;
  sfx.buy();
  updateHUD();
});
document.getElementById('god-next-wave').addEventListener('click', () => {
  state.waveNumber++;
  if (state.isNight) state.waveToSpawn += 5;
  showToast(`Ondata impostata a ${state.waveNumber}`);
  updateHUD();
});
document.getElementById('god-kill-all').addEventListener('click', () => {
  for (let i = skeletons.length - 1; i >= 0; i--) {
    spawnBoneExplosion(skeletons[i].group.position);
    spawnBonePickup(skeletons[i].group.position);
    scene.remove(skeletons[i].group);
  }
  skeletons.length = 0; clearTombs();
  enemyArrows.forEach(a => scene.remove(a.mesh));
  enemyArrows.length = 0;
  state.waveToSpawn = 0;
  sfx.slam();
  updateHUD();
});
document.getElementById('god-resume').addEventListener('click', () => toggleGodmodePanel());
