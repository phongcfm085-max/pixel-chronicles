(() => {
  'use strict';
  const PC = window.PC;

  function getActiveCharKey() {
    if (PC.state.activeChar === 'gojo') return 'gojo';
    if (PC.state.activeChar === 'sukuna') return 'sukuna';
    return 'hero';
  }
  function getActiveCharObj() { return PC.state[getActiveCharKey()]; }
  function getActiveAttackKey() {
    const k = getActiveCharKey();
    if (k === 'gojo') return 'gojoAttack';
    if (k === 'sukuna') return 'sukunaAttack';
    return 'heroAttack';
  }
  function getActiveHurtKey() {
    const k = getActiveCharKey();
    if (k === 'gojo') return 'gojoHurt';
    if (k === 'sukuna') return 'sukunaHurt';
    return 'heroHurt';
  }
  function getActiveFallbackSvg() {
    const k = getActiveCharKey();
    if (k === 'gojo') return PC.GOJO_SVG;
    if (k === 'sukuna') return PC.SUKUNA_SVG || PC.HERO_SVG;
    return PC.HERO_SVG;
  }

  function getGearBonus(charKey) {
    const bonus = { hp: 0, atk: 0, def: 0, crit: 0, spd: 0 };
    const eq = (PC.state.equipment && PC.state.equipment[charKey]) || {};
    ['weapon', 'armor', 'accessory'].forEach((slot) => {
      const item = eq[slot] ? PC.GEAR_CATALOG[eq[slot]] : null;
      if (!item) return;
      bonus.hp += item.hp || 0; bonus.atk += item.atk || 0; bonus.def += item.def || 0; bonus.crit += item.crit || 0; bonus.spd += item.spd || 0;
    });
    return bonus;
  }

  function getEffectiveStats(charKey) {
    const c = PC.state[charKey]; const b = getGearBonus(charKey);
    return { maxHp: c.maxHp + b.hp, hp: Math.min(c.maxHp + b.hp, c.hp), maxMp: c.maxMp, mp: c.mp, atk: c.atk + b.atk, def: c.def + b.def, crit: Math.min(80, c.crit + b.crit), spd: Math.max(1, c.spd + b.spd) };
  }

  function buildEnemy(wave) {
    const tpl = PC.ENEMIES[0]; const scale = 1 + (wave - 1) * 0.2;
    return { name: tpl.name, lv: wave + tpl.lvOffset, maxHp: Math.round(tpl.hp * scale), hp: Math.round(tpl.hp * scale), maxMp: Math.round(tpl.mp * scale), mp: Math.round(tpl.mp * scale), atk: Math.round(tpl.atk * scale), def: Math.round(tpl.def * scale), crit: Math.min(45, tpl.crit + wave), spd: Math.round(tpl.spd + wave), expReward: Math.round(tpl.exp * scale), goldReward: Math.round(tpl.gold * scale), defaultSvg: tpl.svg };
  }

  function calcDmg(atk, def, critPct, mult = 1) {
    const base = Math.max(4, (atk * mult - def * 0.5) * (0.9 + Math.random() * 0.2));
    const isCrit = Math.random() * 100 < critPct;
    return { dmg: Math.round(isCrit ? base * 1.7 : base), isCrit };
  }

  function spawnEnemy(wave, autoSave = true) {
    const s = PC.state;
    s.enemy = buildEnemy(wave); s.heroDefending = false; s.heroDefendFactor = 0.5; s.enemyStunned = false; s.turn = 'player';
    PC.vfx.applyAllAssets(); PC.ui.updateUI();
    if (wave > 1) PC.ui.addLog(`👹 Quái vật mới: ${s.enemy.name} Lv.${s.enemy.lv}!`, 'text-purple-300');
    if (autoSave) PC.saveGameState();
  }

  function resetProgressOnly() {
    const keepChar = PC.state.activeChar; PC.state = PC.getDefaultState(); PC.state.activeChar = keepChar;
    const logBox = document.getElementById('battle-log'); if (logBox) logBox.innerHTML = '';
    const goModal = document.getElementById('gameover-modal'); if (goModal) goModal.classList.add('hidden');
    spawnEnemy(1, true); PC.ui.addLog('🔄 Đã bắt đầu lại từ Wave 1.', 'text-[#fbbf24]');
  }

  function heroAction(type) {
    const s = PC.state;
    if (s.turn !== 'player' || !s.enemy) return;
    s.turn = 'busy'; s.heroDefending = false; s.heroDefendFactor = 0.5; PC.ui.updateUI();
    const ck = getActiveCharKey(); const h = getActiveCharObj(); const eff = getEffectiveStats(ck); const e = s.enemy;
    const enemyIdleSrc = PC.getAssetSource('enemyIdle', e.defaultSvg);

    const dealDmg = (mult, critBonus, defMult, vfxFn, delay, label, color) => {
      PC.vfx.tempSwapSprite('hero-img', getActiveAttackKey(), getActiveFallbackSvg(), delay + 260);
      PC.vfx.lunge('hero-stage', 'lunge-hero');
      setTimeout(() => {
        try {
          const res = calcDmg(eff.atk, e.def * defMult, eff.crit + critBonus, mult);
          e.hp = Math.max(0, e.hp - res.dmg);
          PC.vfx.tempSwapSprite('enemy-img', 'enemyHurt', enemyIdleSrc, 360);
          PC.vfx.flashHit('enemy-sprite-wrap'); vfxFn(); PC.vfx.spawnSparks('enemy-sprite-wrap', color);
          if (res.isCrit || mult >= 1.8) { PC.sfx.crit(); PC.vfx.shakeArena(); } else PC.sfx.attack();
          PC.vfx.floatText('enemy-sprite-wrap', `${label}-${res.dmg}`, color, '14px');
          PC.ui.addLog(`${label} gây ${res.dmg} sát thương lên ${e.name}!`, 'text-[#fbbf24]');
        } finally { PC.ui.updateUI(); afterHero(); }
      }, delay);
    };

    if (type === 'attack') dealDmg(1, 0, 1, () => PC.vfx.playAttackVfx('enemy-sprite-wrap'), 210, '⚔️', '#ffffff');
    else if (type === 'fire') { h.mp = Math.max(0, h.mp - 15); dealDmg(1.8, 10, 1, () => PC.vfx.playFireVfx('enemy-sprite-wrap'), 220, '🔥', '#fb923c'); }
    else if (type === 'gojo_blue') { h.mp = Math.max(0, h.mp - 15); dealDmg(1.8, 8, 1, () => PC.vfx.playFramesOrImageOverlay('enemy-sprite-wrap', 'gojoBlueVfx', '#38bdf8', 620), 220, '🔵', '#38bdf8'); }
    else if (type === 'gojo_red') { h.mp = Math.max(0, h.mp - 22); dealDmg(2.3, 14, 1, () => PC.vfx.playFramesOrImageOverlay('enemy-sprite-wrap', 'gojoRedVfx', '#ef4444', 620), 220, '🔴', '#f87171'); }
    else if (type === 'gojo_purple') { h.mp = Math.max(0, h.mp - 35); dealDmg(3.2, 25, 0.2, () => PC.vfx.playFramesOrImageOverlay('enemy-sprite-wrap', 'gojoPurpleVfx', '#a855f7', 650), 260, '🟣', '#d8b4fe'); }
    else if (type === 'gojo_domain') {
      h.mp = Math.max(0, h.mp - 45); PC.vfx.playDomainVfx(); PC.sfx.domain();
      setTimeout(() => {
        try {
          const res = calcDmg(eff.atk, 0, eff.crit + 30, 2.0);
          e.hp = Math.max(0, e.hp - res.dmg); s.enemyStunned = true;
          PC.vfx.flashHit('enemy-sprite-wrap'); PC.vfx.spawnSparks('enemy-sprite-wrap', '#67e8f9'); PC.vfx.shakeArena();
          PC.vfx.floatText('enemy-sprite-wrap', `CHOÁNG! -${res.dmg}`, '#67e8f9', '14px');
          PC.ui.addLog(`🌌 VÔ LƯỢNG KHÔNG XỨ! ${e.name} bị choáng & nhận ${res.dmg}!`, 'text-cyan-300');
        } finally { PC.ui.updateUI(); afterHero(); }
      }, 420);
    }
    else if (type === 'sukuna_cleave') { h.mp = Math.max(0, h.mp - 15); dealDmg(1.9, 10, 1, () => PC.vfx.playFramesOrImageOverlay('enemy-sprite-wrap', 'sukunaCleaveVfx', '#f97316', 600), 220, '🩸', '#f97316'); }
    else if (type === 'sukuna_dismantle') { h.mp = Math.max(0, h.mp - 20); dealDmg(2.2, 14, 1, () => PC.vfx.playFramesOrImageOverlay('enemy-sprite-wrap', 'sukunaDismantleVfx', '#f43f5e', 620), 220, '✂️', '#fb7185'); }
    else if (type === 'sukuna_fuga') { h.mp = Math.max(0, h.mp - 30); dealDmg(2.8, 20, 0.5, () => PC.vfx.playFramesOrImageOverlay('enemy-sprite-wrap', 'sukunaFugaVfx', '#fb923c', 650), 260, '🏹', '#fdba74'); }
    else if (type === 'sukuna_domain') {
      h.mp = Math.max(0, h.mp - 50); PC.vfx.playDomainVfx(); PC.sfx.domain();
      setTimeout(() => {
        try {
          const res = calcDmg(eff.atk, 0, eff.crit + 35, 2.4);
          e.hp = Math.max(0, e.hp - res.dmg); s.enemyStunned = true;
          PC.vfx.flashHit('enemy-sprite-wrap'); PC.vfx.spawnSparks('enemy-sprite-wrap', '#ef4444'); PC.vfx.shakeArena();
          PC.vfx.floatText('enemy-sprite-wrap', `CHOÁNG! -${res.dmg}`, '#ef4444', '14px');
          PC.ui.addLog(`⛩️ ÁC MA ĐIỆN TỪ! ${e.name} bị choáng & nhận ${res.dmg}!`, 'text-rose-300');
        } finally { PC.ui.updateUI(); afterHero(); }
      }, 420);
    }
    else if (type === 'heal' || type === 'gojo_heal' || type === 'sukuna_heal') {
      const isGojoHeal = type === 'gojo_heal';
      const isSukunaHeal = type === 'sukuna_heal';
      h.mp = Math.max(0, h.mp - (isGojoHeal || isSukunaHeal ? 15 : 12));
      const amt = Math.round(eff.maxHp * (isGojoHeal ? 0.55 : isSukunaHeal ? 0.5 : 0.45)); h.hp = Math.min(eff.maxHp, h.hp + amt);
      PC.sfx.heal(); PC.vfx.playHealVfx('hero-sprite-wrap', isGojoHeal ? 'gojoHealVfx' : isSukunaHeal ? 'sukunaHealVfx' : 'healVfx');
      PC.vfx.floatText('hero-sprite-wrap', `+${amt} HP`, '#4ade80', '13px');
      PC.ui.updateUI(); PC.saveGameState(); setTimeout(enemyTurn, 580);
    }
    else if (type === 'defend' || type === 'gojo_infinity' || type === 'sukuna_guard') {
      const isInf = type === 'gojo_infinity';
      const isSukunaGuard = type === 'sukuna_guard';
      s.heroDefending = true; s.heroDefendFactor = isInf ? 0.25 : isSukunaGuard ? 0.3 : 0.5;
      const mpGain = isSukunaGuard ? 12 : 10;
      h.mp = Math.min(h.maxMp, h.mp + mpGain); PC.sfx.defend();
      PC.vfx.floatText('hero-sprite-wrap', `+${mpGain} MP`, '#22d3ee', '12px');
      PC.ui.updateUI(); PC.saveGameState(); setTimeout(enemyTurn, 580);
    }
    else if (type === 'potion') {
      s.potions = Math.max(0, s.potions - 1);
      const amt = Math.round(eff.maxHp * 0.6); h.hp = Math.min(eff.maxHp, h.hp + amt);
      PC.sfx.heal(); PC.vfx.playHealVfx('hero-sprite-wrap', 'healVfx');
      PC.vfx.floatText('hero-sprite-wrap', `+${amt} HP`, '#c084fc', '13px');
      PC.ui.updateUI(); PC.saveGameState(); setTimeout(enemyTurn, 580);
    }
  }

  function afterHero() {
    const s = PC.state;
    if (!s.enemy) { s.turn = 'player'; PC.ui.updateUI(); return; }
    if (s.enemy.hp <= 0) {
      const h = getActiveCharObj(); const e = s.enemy;
      s.gold += e.goldReward; h.exp += e.expReward; PC.sfx.victory();
      PC.ui.addLog(`🎉 Hạ gục ${e.name}! +${e.expReward} EXP, +${e.goldReward} Vàng.`, 'text-[#fbbf24]');
      while (h.exp >= h.expNext) { h.exp -= h.expNext; h.lv++; h.expNext = Math.round(h.expNext * 1.35); h.maxHp += 25; h.hp = h.maxHp; h.maxMp += 10; h.mp = h.maxMp; h.atk += 5; h.def += 2; }
      s.wave++; PC.ui.updateUI(); PC.saveGameState(); setTimeout(() => spawnEnemy(s.wave, true), 900);
    } else if (s.enemyStunned) {
      s.enemyStunned = false; s.turn = 'player';
      PC.ui.addLog(`💫 ${s.enemy.name} mất lượt vì choáng!`, 'text-cyan-300');
      PC.ui.updateUI(); PC.saveGameState();
    } else { PC.saveGameState(); setTimeout(enemyTurn, 580); }
  }

  function enemyTurn() {
    const s = PC.state;
    if (s.turn === 'gameover' || !s.enemy) return;
    s.turn = 'enemy'; PC.ui.updateUI();
    const ck = getActiveCharKey(); const h = getActiveCharObj(); const eff = getEffectiveStats(ck); const e = s.enemy;
    PC.vfx.tempSwapSprite('enemy-img', 'enemyAttack', e.defaultSvg, 480); PC.vfx.lunge('enemy-stage', 'lunge-enemy');
    setTimeout(() => {
      try {
        const res = calcDmg(e.atk, eff.def, e.crit, 1);
        const factor = s.heroDefending ? s.heroDefendFactor : 1;
        const dmg = s.heroDefending ? Math.max(1, Math.round(res.dmg * factor)) : res.dmg;
        h.hp = Math.max(0, h.hp - dmg);
        PC.vfx.tempSwapSprite('hero-img', getActiveHurtKey(), getActiveFallbackSvg(), 360);
        if (s.heroDefending) PC.vfx.flashDefendAura();
        PC.vfx.flashHit('hero-sprite-wrap'); PC.vfx.playAttackVfx('hero-sprite-wrap');
        if (res.isCrit) { PC.sfx.crit(); PC.vfx.shakeArena(); } else PC.sfx.hit();
        PC.vfx.floatText('hero-sprite-wrap', `-${dmg}`, '#fb7185', '14px');
        PC.ui.addLog(`👹 ${e.name} đánh trúng gây ${dmg} sát thương.`, 'text-rose-300');
        if (h.hp <= 0) { s.turn = 'gameover'; PC.ui.setText('go-wave', s.wave); PC.ui.setText('go-lv', h.lv); PC.ui.setText('go-gold', s.gold); document.getElementById('gameover-modal').classList.remove('hidden'); }
        else s.turn = 'player';
      } finally { PC.ui.updateUI(); PC.saveGameState(); }
    }, 220);
  }

  function buyPotion() {
    const s = PC.state;
    if (s.gold < 30 || (PC.currentView === 'battle' && s.turn !== 'player')) return;
    s.gold -= 30; s.potions++; PC.sfx.heal(); PC.ui.updateUI(); PC.ui.renderInventoryView(); PC.saveGameState();
  }

  function exportSaveFile() {
    const s = PC.state;
    const blob = new Blob([JSON.stringify({ app: 'PIXEL_CHRONICLES', version: 5, pixelatedMode: PC.isPixelated, gameState: { wave: s.wave, gold: s.gold, potions: s.potions, activeChar: s.activeChar, hero: s.hero, gojo: s.gojo, sukuna: s.sukuna, equipment: s.equipment, enemy: s.enemy }, assets: PC.assets, frameSets: PC.frameSets })], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'pixel_chronicles_save.json';
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  function importSaveFile(file) {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const p = JSON.parse(ev.target.result);
        if (p.pixelatedMode !== undefined) { PC.isPixelated = Boolean(p.pixelatedMode); document.getElementById('toggle-pixelated').checked = PC.isPixelated; }
        if (p.assets) { for (const k of PC.ALL_ASSET_KEYS) { PC.assets[k] = p.assets[k] || null; if (PC.assets[k]) await PC.idbPut(PC.STORE_ASSETS, k, PC.assets[k]); } }
        if (p.frameSets) { for (const k of PC.ALL_ASSET_KEYS) { if (p.frameSets[k]) { PC.frameSets[k] = p.frameSets[k]; await PC.idbPut(PC.STORE_ASSETS, k + '__frames', PC.frameSets[k]); } } }
        if (p.gameState) {
          const def = PC.getDefaultState(); const gs = p.gameState;
          PC.state = { ...def, ...gs, hero: { ...def.hero, ...(gs.hero || {}) }, gojo: { ...def.gojo, ...(gs.gojo || {}) }, sukuna: { ...def.sukuna, ...(gs.sukuna || {}) }, equipment: { ...def.equipment, ...(gs.equipment || {}) }, enemy: gs.enemy || buildEnemy(gs.wave || 1), turn: 'player', heroDefending: false };
          document.getElementById('gameover-modal').classList.add('hidden');
        }
        PC.vfx.applyAllAssets(); PC.ui.updateUI(); PC.ui.renderInventoryView(); PC.ui.renderRosterAndIndex(); PC.ui.renderGeneralSlots(); PC.ui.renderGojoSlots(); if (PC.ui.renderSukunaSlots) PC.ui.renderSukunaSlots(); await PC.saveGameState();
      } catch (err) { PC.setSaveBadge('Lỗi file Save!', 'warn'); }
    };
    reader.readAsText(file);
  }

  async function bootstrap() {
    let loaded = 0, restored = false;
    const db = await PC.openDB();
    if (db) {
      for (const k of PC.ALL_ASSET_KEYS) {
        const v = await PC.idbGet(PC.STORE_ASSETS, k);
        const fs = await PC.idbGet(PC.STORE_ASSETS, k + '__frames');
        if (fs && Array.isArray(fs.frames) && fs.frames.length) { PC.frameSets[k] = fs; PC.assets[k] = fs.frames[0]; loaded++; }
        else if (v) { PC.assets[k] = v; PC.frameSets[k] = { frames: [v], fps: 8 }; loaded++; }
      }
      const saved = await PC.idbGet(PC.STORE_STATE, 'gameState');
      if (saved && saved.hero) {
        const def = PC.getDefaultState();
        PC.state = { ...def, ...saved, hero: { ...def.hero, ...(saved.hero || {}) }, gojo: { ...def.gojo, ...(saved.gojo || {}) }, sukuna: { ...def.sukuna, ...(saved.sukuna || {}) }, equipment: { ...def.equipment, ...(saved.equipment || {}) }, enemy: saved.enemy || buildEnemy(saved.wave || 1), turn: 'player', heroDefending: false };
        if (saved.pixelatedMode !== undefined) { PC.isPixelated = Boolean(saved.pixelatedMode); document.getElementById('toggle-pixelated').checked = PC.isPixelated; }
        restored = true;
      }
      PC.setSaveBadge('Đã lưu ✓', 'ok');
    }
    if (!restored) {
      try { const raw = localStorage.getItem(PC.LS_BACKUP_KEY); if (raw) { const b = JSON.parse(raw); const def = PC.getDefaultState(); PC.state = { ...def, ...b, hero: { ...def.hero, ...(b.hero || {}) }, gojo: { ...def.gojo, ...(b.gojo || {}) }, sukuna: { ...def.sukuna, ...(b.sukuna || {}) }, equipment: { ...def.equipment, ...(b.equipment || {}) }, turn: 'player', heroDefending: false }; restored = true; PC.setSaveBadge('Đã lưu ✓', 'ok'); } } catch (e) {}
    }
    if (!PC.storageAvailable && !restored) PC.setSaveBadge('Bộ nhớ tạm', 'warn');
    if (!PC.state.enemy) PC.state.enemy = buildEnemy(PC.state.wave);
    PC.vfx.applyAllAssets(); PC.ui.updateUI(); PC.ui.renderInventoryView(); PC.ui.renderRosterAndIndex(); PC.ui.bindInspectButtons(); PC.ui.switchView('lobby');
    PC.ui.addLog(restored || loaded ? `✓ Đã khôi phục (Wave ${PC.state.wave}, ${loaded}/${PC.ALL_ASSET_KEYS.length} slot ảnh/frame).` : '⚔️ Sẵn sàng chiến đấu!', 'text-emerald-300');
  }

  Object.assign(PC.core = {}, { getActiveCharKey, getActiveCharObj, getEffectiveStats, buildEnemy, spawnEnemy, resetProgressOnly, heroAction, buyPotion, exportSaveFile, importSaveFile, bootstrap });
})();
