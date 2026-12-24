/* =====================================================================
 * 60_ui — DOM screens, HUD, localisation, shop, ads bridge, boot
 * ===================================================================== */
const $ = (id) => document.getElementById(id);

const UI = (() => {
  const screens = ['menu', 'pause', 'settings', 'shop', 'clear', 'over'];
  let menuLevel = Math.min(save.lastLevel || 1, save.maxLevel);
  let shopTab = 'hat', previewItem = null;
  let toastT = 0;

  function show(id) {
    screens.forEach((s) => $(s).classList.toggle('hidden', s !== id));
    // banner only on menu-like screens, never over gameplay
    setBanner(id === 'menu' || id === 'shop' || id === 'settings' || id === 'clear' || id === 'over');
  }
  function hideAll() { screens.forEach((s) => $(s).classList.add('hidden')); setBanner(false); }
  function hud(on) {
    $('hud').classList.toggle('hidden', !on);
    if (on) requestAnimationFrame(() => { const r = $('hudMid').getBoundingClientRect(); G.hudY = r.bottom / SC + 18; });
  }

  function toast(msg) {
    const el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1600);
  }
  function popEl(el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }

  /* ---- localisation ---- */
  function applyLang() {
    document.documentElement.lang = save.lang;
    document.title = save.lang === 'tr' ? 'Kurye Güvercin' : 'Courier Pigeon';
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = T(el.dataset.t); });
    document.querySelectorAll('[data-lang] button').forEach((b) => b.classList.toggle('on', b.dataset.l === save.lang));
    $('logo1').textContent = T('title1'); $('logo2').textContent = T('title2');
    refreshToggles(); refreshMenu(); refreshAds(); updateHud();
    if (!$('shop').classList.contains('hidden')) renderShop();
  }
  function refreshAds() {
    const own = NoAds.owned();
    $('bNoAds').textContent = NoAds.label(); $('bNoAds').classList.toggle('hidden', own); $('sNoAds').textContent = own ? NoAds.short() : NoAds.label();
    document.querySelectorAll('[data-t="watchAd"]').forEach((e) => e.classList.toggle('hidden', own));
  }
  function refreshToggles() {
    document.querySelectorAll('[data-tog]').forEach((b) => {
      const on = b.dataset.tog === 'mute' ? !save.mute : save.vib;
      b.classList.toggle('on', on); b.textContent = T(on ? 'on' : 'off');
    });
    const ic = save.mute ? '🔇' : '🔊';
    $('bMute').textContent = ic; $('mMute').textContent = ic;
  }
  function setMute(m) { save.mute = m; persist(); Snd.setMute(m); refreshToggles(); }

  /* ---- menu ---- */
  function refreshMenu() {
    menuLevel = clamp(menuLevel, 1, save.maxLevel);
    $('lvNum').textContent = T('levelN', menuLevel) + ' ' + '★'.repeat(save.stars[menuLevel] || 0);
    $('lvName').textContent = levelLabel(menuLevel);
    $('lvPrev').disabled = menuLevel <= 1;
    $('lvNext').disabled = menuLevel >= save.maxLevel;
    $('mBest').textContent = save.best;
    $('mCoins').textContent = save.coins;
  }
  function toMenu() {
    G.letters = []; G.drag = null;
    setupScene(menuLevel, true);
    setMode('menu');
    hud(false); show('menu'); refreshMenu();
    requestAnimationFrame(() => { const lr = $('logo').getBoundingClientRect(), br = $('lvlPick').getBoundingClientRect(); G.menuPigY = (br.top - 10) / SC; G.menuPigOk = br.top - lr.bottom > 120; if (!G.menuPigOk) G.menuPigY = 0; });
    G.spawnT = 0.5;
  }
  function changeMenuLevel(d) {
    menuLevel = clamp(menuLevel + d, 1, save.maxLevel);
    Snd.click(); refreshMenu();
    setupScene(menuLevel, true); G.spawnT = 0.3;
  }

  /* ---- HUD ---- */
  let lastScore = -1;
  function updateHud(heartAnim) {
    if (lastScore !== G.score) { $('hScore').textContent = G.score; if (lastScore >= 0) popEl($('hScore')); lastScore = G.score; }
    let h = '';
    for (let i = 0; i < 3; i++) h += i < G.hearts ? '❤️' : '<span class="lost">❤️</span>';
    $('hearts').innerHTML = h;
    if (heartAnim) popEl($('hearts'));
    $('hLevelName').textContent = T('levelN', G.level);
    $('hDel').textContent = '✉ ' + G.delivered + '/' + G.P.quota;
    $('progress').firstElementChild.style.width = Math.min(100, G.delivered / G.P.quota * 100) + '%';
    const cb = $('comboBadge');
    cb.classList.toggle('hidden', G.mult <= 1);
    cb.textContent = 'x' + G.mult + ' ' + (save.lang === 'tr' ? 'KOMBO' : 'COMBO');
  }
  function bumpCombo() { const cb = $('comboBadge'); cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); }

  /* ---- pause ---- */
  function pause() {
    if (G.mode !== 'play' && G.mode !== 'intro') return;
    G.prevMode = G.mode; G.drag = null;
    setMode('paused'); show('pause');
    Snd.setWind(0, false);
  }
  function resume() {
    if (G.mode !== 'paused') return;
    hideAll(); G.mode = G.prevMode || 'play';
  }

  /* ---- results ---- */
  let rewardFor = null;
  function hasRewarded() { try { return !!(AND && AND.rewardedReady()); } catch (e) { return false; } }
  function showClear(stars, acc, newBest) {
    let s = '';
    for (let i = 0; i < 3; i++) s += `<span class="${i < stars ? '' : 'off'}" style="animation:bump .4s ${0.15 + i * 0.18}s both">⭐</span>`;
    $('cStars').innerHTML = s;
    $('cScore').textContent = G.score;
    $('cAcc').textContent = Math.round(acc * 100) + '%';
    $('cCoins').textContent = G.coinsLevel;
    $('cBest').classList.toggle('hidden', !newBest);
    $('cDouble').classList.toggle('hidden', !AND || G.coinsLevel <= 0); refreshAds();
    $('cDouble').disabled = false;
    hud(false); show('clear');
  }
  function showOver(newBest) {
    $('oReason').textContent = T('overReason');
    $('oScore').textContent = G.score;
    $('oCoins').textContent = G.coinsLevel;
    $('oBest').classList.toggle('hidden', !newBest);
    $('oCont').classList.toggle('hidden', !AND || G.continued); refreshAds();
    hud(false); show('over');
  }
  function watchAd(kind) {
    if (NoAds.owned()) { rewardFor = kind; window.__onReward(true); return; }   // bought once: rewards need no video
    if (!hasRewarded()) { toast(T('adFail')); return; }
    rewardFor = kind;
    AND.showRewarded();
  }
  window.__onReward = (ok) => {
    const kind = rewardFor; rewardFor = null;
    if (!ok) return;
    if (kind === 'double') {
      save.coins += G.coinsLevel; G.coinsLevel *= 2; persist();
      $('cCoins').textContent = G.coinsLevel; $('cDouble').disabled = true; $('cDouble').classList.add('hidden');
      Snd.coin(); popEl($('cCoins'));
    } else if (kind === 'continue') {
      hideAll(); hud(true); continueRun();
    }
  };
  function nextLevel() {
    const n = G.level + 1;
    hideAll();
    const go = () => startLevel(n, true);
    if (AND) { window.__onLevelEndDone = () => { window.__onLevelEndDone = null; go(); }; try { AND.levelEnd(G.level); } catch (e) { go(); } }
    else go();
  }

  /* ---- shop ---- */
  function itemList() {
    return shopTab === 'hat'
      ? Object.keys(HATS).map((k) => ({ id: 'hat_' + k, key: k, price: HATS[k] }))
      : Object.keys(SKINS).map((k) => ({ id: 'skin_' + k, key: k, price: SKINS[k].price }));
  }
  function drawPreview(canvas, skin, hat, zoom, offY) {
    const r = canvas.getBoundingClientRect();
    const w = r.width || 54, h = r.height || 54, d = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = w * d; canvas.height = h * d;
    const g = canvas.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    g.translate(w / 2 - 4 * zoom, h * 0.5 + offY * zoom); g.scale(zoom, zoom);
    drawPigeonLocal(g, { skin, hat, wing: 0, expr: 'normal', bob: 0 }, performance.now() / 1000);
  }
  function renderShop() {
    $('shCoins').textContent = save.coins;
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === shopTab));
    const list = $('shopList'); list.innerHTML = '';
    for (const it of itemList()) {
      const owned = save.owned.includes(it.id);
      const using = shopTab === 'hat' ? save.hat === it.key : save.skin === it.key;
      const row = document.createElement('div'); row.className = 'item';
      const c = document.createElement('canvas');
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = T(it.id);
      const b = document.createElement('button');
      if (using) { b.className = 'using'; b.textContent = T('equipped'); }
      else if (owned) { b.className = 'eq'; b.textContent = T('equip'); }
      else { b.innerHTML = '<i class="stamp"></i>' + it.price; if (save.coins < it.price) b.classList.add('poor'); }
      b.onclick = () => {
        popEl(b);
        if (owned) { equip(it); return; }
        if (save.coins < it.price) { toast(T('notEnough')); Snd.bonk(); return; }
        save.coins -= it.price; save.owned.push(it.id); Snd.coin(); toast(T('bought')); equip(it);
      };
      row.onclick = (e) => { if (e.target !== b) { previewItem = it; drawShopPreview(); Snd.click(); } };
      row.append(c, nm, b); list.appendChild(row);
      requestAnimationFrame(() => drawPreview(c, shopTab === 'skin' ? it.key : save.skin, shopTab === 'hat' ? it.key : save.hat, shopTab === 'hat' ? 2.3 : 1.05, shopTab === 'hat' ? 34 : 22));
    }
    drawShopPreview();
  }
  function drawShopPreview() {
    const it = previewItem;
    const skin = it && it.id.startsWith('skin_') ? it.key : save.skin;
    const hat = it && it.id.startsWith('hat_') ? it.key : save.hat;
    drawPreview($('shopPreview'), skin, hat, 2.4, 20);
  }
  function equip(it) {
    if (it.id.startsWith('hat_')) save.hat = it.key; else save.skin = it.key;
    persist(); previewItem = null; Snd.coo(); renderShop(); refreshMenu();
  }

  /* ---- wiring ---- */
  function bind() {
    const click = (id, fn) => $(id).addEventListener('click', (e) => { Snd.init(); Snd.click(); popEl(e.currentTarget); fn(e); });
    click('bPlay', () => { hideAll(); startLevel(menuLevel, false); });
    click('bShop', () => { previewItem = null; show('shop'); renderShop(); });
    click('shBack', () => { show('menu'); refreshMenu(); });
    click('bNoAds', () => NoAds.open());
    click('sNoAds', () => NoAds.open());
    click('mSet', () => { show('settings'); $('sPrivacy').classList.toggle('hidden', !(AND && AND.privacyRequired && AND.privacyRequired())); });
    click('sBack', () => show('menu'));
    click('sPrivacy', () => { if (AND) AND.showPrivacy(); });
    click('lvPrev', () => changeMenuLevel(-1));
    click('lvNext', () => changeMenuLevel(1));
    click('bPause', pause);
    click('pResume', resume);
    click('pRestart', () => { hideAll(); G.score = G.levelStartScore; startLevel(G.level, true); });
    click('pMenu', toMenu);
    click('cNext', nextLevel);
    click('cMenu', () => { menuLevel = Math.min(G.level + 1, save.maxLevel); toMenu(); });
    click('cDouble', () => watchAd('double'));
    click('oCont', () => watchAd('continue'));
    click('oRetry', () => { hideAll(); G.score = G.levelStartScore; startLevel(G.level, true); });
    click('oMenu', () => { menuLevel = G.level; toMenu(); });
    $('bMute').addEventListener('click', (e) => { Snd.init(); setMute(!save.mute); popEl(e.currentTarget); });
    $('mMute').addEventListener('click', (e) => { Snd.init(); setMute(!save.mute); popEl(e.currentTarget); });
    document.querySelectorAll('[data-lang] button').forEach((b) => b.addEventListener('click', () => { Snd.init(); Snd.click(); save.lang = b.dataset.l; persist(); applyLang(); popEl(b); }));
    document.querySelectorAll('[data-tog]').forEach((b) => b.addEventListener('click', () => {
      Snd.init(); popEl(b);
      if (b.dataset.tog === 'mute') setMute(!save.mute); else { save.vib = !save.vib; persist(); refreshToggles(); vibrate(30); }
      Snd.click();
    }));
    document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { Snd.click(); shopTab = b.dataset.tab; previewItem = null; renderShop(); }));
    // unlock audio on first touch anywhere
    window.addEventListener('pointerdown', () => Snd.init(), { once: true });
  }

  /* Android back button: returns true when handled */
  window.__back = () => {
    if (NoAds.isOpen) { NoAds.close(); return true; }
    if (G.mode === 'play' || G.mode === 'intro') { pause(); return true; }
    if (G.mode === 'paused') { resume(); return true; }
    if (!$('shop').classList.contains('hidden') || !$('settings').classList.contains('hidden')) { show('menu'); refreshMenu(); return true; }
    if (G.mode === 'clear' || G.mode === 'over') { toMenu(); return true; }
    return false;
  };
  window.__onPause = () => { pause(); Snd.suspend(); };
  window.__onResume = () => { Snd.resume(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) window.__onPause(); else window.__onResume(); });

  NoAds.setLang(() => save.lang);
  NoAds.onChange((own) => { refreshAds(); if (own) setBanner(false); });
  return { bind, applyLang, toMenu, hud, updateHud, bumpCombo, showClear, showOver, toast };
})();

/* keep everything in place when the view size changes */
function relayout() {
  if (!G.windows.length) return;
  computeLayout();
  for (const w of G.windows) { w.x = LAY.cols[w.c]; w.y = LAY.rows[Math.min(w.r, LAY.rows.length - 1)]; }
  for (const ln of G.lines) {
    const a = LAY.cols[ln.span], b = LAY.cols[ln.span + 1];
    ln.x0 = a + LAY.winW / 2 + 12; ln.x1 = b - LAY.winW / 2 - 12; ln.y = LAY.top + LAY.rowH * (Math.min(ln.k, LAY.rows.length - 2) + 1) + 2;
  }
  buildSky(G.level); buildFacade(G.level, G.windows);
  CLOUD = null;
  if (!$('hud').classList.contains('hidden')) UI.hud(true);
}
resizeHooks.push(relayout);

/* ---------------- boot ---------------- */
(async function boot() {
  await Img.load(ART);
  resize();
  Post.init(cv, { bloom: .22, thr: .8, sat: 1.08, vig: .22, grain: .014 });
  UI.bind();
  UI.applyLang();
  UI.toMenu();
  requestAnimationFrame(frame);
})();
