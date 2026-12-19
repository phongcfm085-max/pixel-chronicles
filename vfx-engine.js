(() => {
  'use strict';
  const PC = window.PC;
  const frameTimers = {};
  const tempOverrides = {};

  function getActiveCharKey() { return PC.state.activeChar === 'gojo' ? 'gojo' : 'hero'; }
  function getAvatarSrc(key) {
    if (key === 'gojo') return PC.getAssetSource('gojoAvatar', PC.getAssetSource('gojoIdle', PC.GOJO_SVG));
    if (key === 'goblin') return PC.getAssetSource('enemyAvatar', PC.getAssetSource('enemyIdle', PC.GOBLIN_SVG));
    return PC.getAssetSource('heroAvatar', PC.getAssetSource('heroIdle', PC.HERO_SVG));
  }
  function getActiveIdleKey() { return PC.state.activeChar === 'gojo' ? 'gojoIdle' : 'heroIdle'; }
  function getActiveFallbackSvg() { return PC.state.activeChar === 'gojo' ? PC.GOJO_SVG : PC.HERO_SVG; }

  function startAnimatedSlot(imgId, key, fallbackSrc) {
    if (frameTimers[imgId]) { clearInterval(frameTimers[imgId]); delete frameTimers[imgId]; }
    const img = document.getElementById(imgId);
    if (!img) return;
    const ov = tempOverrides[imgId];
    if (ov && Date.now() < ov.expiresAt) {
      if (ov.frames.length > 1) {
        let idx = 0; img.src = ov.frames[0];
        frameTimers[imgId] = setInterval(() => { idx = (idx + 1) % ov.frames.length; img.src = ov.frames[idx]; }, Math.max(40, Math.round(1000 / (ov.fps || 10))));
      } else img.src = ov.frames[0] || fallbackSrc;
      return;
    }
    const fs = PC.frameSets[key];
    if (fs && Array.isArray(fs.frames) && fs.frames.length > 1) {
      let idx = 0; img.src = fs.frames[0];
      frameTimers[imgId] = setInterval(() => { idx = (idx + 1) % fs.frames.length; img.src = fs.frames[idx]; }, Math.max(50, Math.round(1000 / (fs.fps || 8))));
    } else img.src = PC.getAssetSource(key, fallbackSrc);
  }

  function tempSwapSprite(imgId, key, fallbackSrc, dur = 450) {
    const fs = PC.frameSets[key];
    const frames = (fs && fs.frames && fs.frames.length) ? fs.frames : (PC.assets[key] ? [PC.assets[key]] : []);
    if (!frames.length) return;
    tempOverrides[imgId] = { frames, fps: (fs && fs.fps) || 10, expiresAt: Date.now() + dur };
    startAnimatedSlot(imgId, key, fallbackSrc);
    setTimeout(() => {
      delete tempOverrides[imgId];
      if (imgId === 'hero-img') startAnimatedSlot('hero-img', getActiveIdleKey(), getActiveFallbackSvg());
      else if (imgId === 'enemy-img') startAnimatedSlot('enemy-img', 'enemyIdle', PC.state.enemy ? PC.state.enemy.defaultSvg : PC.GOBLIN_SVG);
    }, dur);
  }

  function applyPixelMode() {
    const imgs = [
      document.getElementById('hero-img'), document.getElementById('enemy-img'),
      document.getElementById('hero-card-icon'), document.getElementById('enemy-card-icon'),
      document.getElementById('lobby-hero-icon'), document.getElementById('lobby-gojo-icon'), document.getElementById('lobby-goblin-icon'),
      ...document.querySelectorAll('.char-preview-img'), ...document.querySelectorAll('.slot-thumb')
    ];
    imgs.forEach((img) => { if (!img) return; img.classList.toggle('pixelated', PC.isPixelated); img.classList.toggle('smooth-img', !PC.isPixelated); });
  }

  function applyAllAssets() {
    const arena = document.getElementById('battle-arena');
    if (arena) {
      const bg = PC.getAssetSource('arenaBg', null);
      if (bg) { arena.style.backgroundImage = `url("${bg}")`; arena.classList.add('has-custom-bg'); }
      else { arena.style.backgroundImage = ''; arena.classList.remove('has-custom-bg'); }
    }
    startAnimatedSlot('hero-img', getActiveIdleKey(), getActiveFallbackSvg());
    startAnimatedSlot('enemy-img', 'enemyIdle', PC.state.enemy ? PC.state.enemy.defaultSvg : PC.GOBLIN_SVG);
    const hIcon = document.getElementById('hero-card-icon'); const hEmoji = document.getElementById('hero-card-emoji');
    if (hIcon && hEmoji) { hIcon.src = getAvatarSrc(getActiveCharKey()); hIcon.classList.remove('hidden'); hEmoji.classList.add('hidden'); }
    const eIcon = document.getElementById('enemy-card-icon'); const eEmoji = document.getElementById('enemy-card-emoji');
    if (eIcon && eEmoji) { eIcon.src = getAvatarSrc('goblin'); eIcon.classList.remove('hidden'); eEmoji.classList.add('hidden'); }
    const lh = document.getElementById('lobby-hero-icon'); const lg = document.getElementById('lobby-gojo-icon'); const lb = document.getElementById('lobby-goblin-icon');
    if (lh) lh.src = getAvatarSrc('hero'); if (lg) lg.src = getAvatarSrc('gojo'); if (lb) lb.src = getAvatarSrc('goblin');
    applyPixelMode();
  }

  function shakeArena() { const el = document.getElementById('battle-arena'); if (!el) return; el.classList.remove('shake-arena'); void el.offsetWidth; el.classList.add('shake-arena'); }
  function flashHit(wrapId) { const el = document.getElementById(wrapId); if (!el) return; el.classList.remove('hit-flash'); void el.offsetWidth; el.classList.add('hit-flash'); }
  function lunge(stageId, cls) { const el = document.getElementById(stageId); if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function floatText(wrapId, txt, color = '#fff', size = '13px') { const wrap = document.getElementById(wrapId); if (!wrap) return; const div = document.createElement('div'); div.className = 'floating-dmg'; div.textContent = txt; div.style.color = color; div.style.fontSize = size; wrap.appendChild(div); setTimeout(() => div.remove(), 950); }
  function spawnSparks(wrapId, color) { const wrap = document.getElementById(wrapId); if (!wrap) return; for (let i = 0; i < 8; i++) { const p = document.createElement('div'); p.className = 'spark-particle'; p.style.background = color; p.style.left = '50%'; p.style.top = '48%'; const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4; const dist = 28 + Math.random() * 28; p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`); p.style.setProperty('--dy', `${Math.sin(angle) * dist}px`); wrap.appendChild(p); setTimeout(() => p.remove(), 460); } }

  function playFramesOrImageOverlay(wrapId, key, fallbackColor, dur = 620) {
    const wrap = document.getElementById(wrapId); if (!wrap) return;
    const fs = PC.frameSets[key];
    const frames = (fs && fs.frames && fs.frames.length) ? fs.frames : (PC.assets[key] ? [PC.assets[key]] : []);
    if (frames.length) {
      const img = document.createElement('img'); img.src = frames[0]; img.className = `vfx-overlay ${PC.isPixelated ? 'pixelated' : 'smooth-img'}`; wrap.appendChild(img);
      let timer = null;
      if (frames.length > 1) { let i = 0; timer = setInterval(() => { i = (i + 1) % frames.length; img.src = frames[i]; }, Math.max(45, Math.round(1000 / (fs.fps || 12)))); }
      setTimeout(() => { if (timer) clearInterval(timer); img.remove(); }, dur);
    } else {
      const orb = document.createElement('div'); orb.className = 'default-orb-vfx'; orb.style.background = `radial-gradient(circle, #ffffff 10%, ${fallbackColor} 60%, transparent 75%)`; orb.style.boxShadow = `0 0 24px ${fallbackColor}`; wrap.appendChild(orb); setTimeout(() => orb.remove(), 550);
    }
  }

  function playDomainVfx() {
    const arena = document.getElementById('battle-arena'); if (!arena) return;
    const src = PC.getAssetSource('gojoDomainVfx', null);
    const img = document.createElement(src ? 'img' : 'div'); img.className = `domain-overlay-img ${PC.isPixelated ? 'pixelated' : 'smooth-img'}`;
    if (src) img.src = src; else img.style.background = 'radial-gradient(circle, rgba(56,189,248,0.35), rgba(15,23,42,0.88))';
    arena.appendChild(img); setTimeout(() => img.remove(), 1100);
  }

  function playAttackVfx(wrapId) {
    if (PC.frameSets.attackVfx.frames.length || PC.assets.attackVfx) return playFramesOrImageOverlay(wrapId, 'attackVfx', '#38bdf8', 450);
    const wrap = document.getElementById(wrapId); if (!wrap) return; const s = document.createElement('div'); s.className = 'default-slash'; wrap.appendChild(s); setTimeout(() => s.remove(), 320);
  }
  function playFireVfx(wrapId) {
    if (PC.frameSets.fireSlashVfx.frames.length || PC.assets.fireSlashVfx) return playFramesOrImageOverlay(wrapId, 'fireSlashVfx', '#fb923c', 520);
    const wrap = document.getElementById(wrapId); if (!wrap) return; const s = document.createElement('div'); s.className = 'default-fire-slash'; wrap.appendChild(s); setTimeout(() => s.remove(), 400);
  }
  function playHealVfx(wrapId, customKey) {
    const key = customKey || 'healVfx';
    if ((PC.frameSets[key] && PC.frameSets[key].frames.length) || PC.assets[key]) return playFramesOrImageOverlay(wrapId, key, '#4ade80', 750);
    const wrap = document.getElementById(wrapId); if (!wrap) return;
    for (let i = 0; i < 6; i++) { const el = document.createElement('div'); el.className = 'default-heal-plus'; el.textContent = i % 2 === 0 ? '+' : '✦'; el.style.left = `${20 + Math.random() * 60}%`; el.style.top = `${35 + Math.random() * 35}%`; wrap.appendChild(el); setTimeout(() => el.remove(), 900); }
  }

  function updateDefendAura() {
    const wrap = document.getElementById('hero-sprite-wrap'); if (!wrap) return;
    const old = document.getElementById('hero-defend-aura'); if (old) old.remove();
    if (!PC.state.heroDefending) return;
    const key = PC.state.activeChar === 'gojo' && (PC.frameSets.gojoInfinityVfx.frames.length || PC.assets.gojoInfinityVfx) ? 'gojoInfinityVfx' : 'defenseVfx';
    const src = PC.getAssetSource(key, null);
    const aura = document.createElement(src ? 'img' : 'div'); aura.id = 'hero-defend-aura';
    if (src) { aura.src = src; aura.className = `defend-aura-img ${PC.isPixelated ? 'pixelated' : 'smooth-img'}`; } else aura.className = 'default-shield-ring';
    wrap.appendChild(aura);
  }

  function flashDefendAura() { const aura = document.getElementById('hero-defend-aura'); if (!aura) return; aura.classList.remove('shield-block-flash'); void aura.offsetWidth; aura.classList.add('shield-block-flash'); }

  Object.assign(PC.vfx = {}, {
    getAvatarSrc, startAnimatedSlot, tempSwapSprite, applyPixelMode, applyAllAssets,
    shakeArena, flashHit, lunge, floatText, spawnSparks, playFramesOrImageOverlay,
    playDomainVfx, playAttackVfx, playFireVfx, playHealVfx, updateDefendAura, flashDefendAura
  });
})();
