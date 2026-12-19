(() => {
  'use strict';

  const DB_NAME = 'PixelChroniclesDB';
  const DB_VERSION = 1;
  const STORE_ASSETS = 'assets';
  const STORE_STATE = 'state';
  const LS_BACKUP_KEY = 'pixel_chronicles_state_v3';

  const toDataUrl = (svg) => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  const HERO_SVG = toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><rect x="6" y="13" width="4" height="11" fill="#1e3a8a"/><rect x="5" y="17" width="3" height="8" fill="#1d4ed8"/><rect x="10" y="23" width="4" height="6" fill="#475569"/><rect x="16" y="23" width="4" height="6" fill="#475569"/><rect x="9" y="13" width="12" height="10" fill="#94a3b8"/><rect x="10" y="14" width="10" height="5" fill="#cbd5e1"/><rect x="10" y="5" width="11" height="8" fill="#94a3b8"/><rect x="12" y="2" width="4" height="2" fill="#38bdf8"/><rect x="12" y="8" width="8" height="3" fill="#0f172a"/><rect x="16" y="9" width="2" height="1" fill="#22d3ee"/><rect x="22" y="6" width="3" height="9" fill="#0ea5e9"/></svg>`);
  const GOJO_SVG = toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><rect x="10" y="23" width="5" height="6" fill="#0f172a"/><rect x="17" y="23" width="5" height="6" fill="#0f172a"/><rect x="9" y="13" width="14" height="10" fill="#1e293b"/><rect x="15" y="13" width="2" height="10" fill="#334155"/><rect x="10" y="4" width="12" height="9" fill="#f8fafc"/><rect x="11" y="3" width="10" height="3" fill="#e2e8f0"/><rect x="11" y="8" width="10" height="3" fill="#0f172a"/><rect x="12" y="9" width="3" height="1" fill="#38bdf8"/><rect x="17" y="9" width="3" height="1" fill="#38bdf8"/><rect x="23" y="11" width="4" height="4" fill="#38bdf8"/></svg>`);
  const GOBLIN_SVG = toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><rect x="5" y="10" width="4" height="11" fill="#94a3b8"/><rect x="12" y="24" width="4" height="5" fill="#15803d"/><rect x="18" y="24" width="4" height="5" fill="#15803d"/><rect x="11" y="14" width="12" height="8" fill="#22c55e"/><rect x="10" y="6" width="14" height="9" fill="#22c55e"/><rect x="12" y="9" width="3" height="3" fill="#0f172a"/><rect x="18" y="9" width="3" height="3" fill="#0f172a"/><rect x="13" y="10" width="2" height="2" fill="#ef4444"/></svg>`);

  const ENEMIES = [{ name: 'YÊU TINH XANH', lvOffset: 1, hp: 105, mp: 28, atk: 15, def: 5, crit: 10, spd: 9, exp: 60, gold: 30, svg: GOBLIN_SVG }];

  const GEAR_CATALOG = {
    blade_iron: { id: 'blade_iron', slot: 'weapon', name: 'Kiếm Sắt Hầm Ngục', icon: '⚔️', atk: 6, def: 0, crit: 3, spd: 0, hp: 0 },
    blade_flame: { id: 'blade_flame', slot: 'weapon', name: 'Kiếm Lửa Cổ Ngữ', icon: '🔥', atk: 12, def: 0, crit: 7, spd: 2, hp: 10 },
    armor_plate: { id: 'armor_plate', slot: 'armor', name: 'Giáp Lưới Bạc', icon: '🛡️', atk: 0, def: 5, crit: 0, spd: 0, hp: 20 },
    armor_dark: { id: 'armor_dark', slot: 'armor', name: 'Giáp Hắc Thiết', icon: '⛓️', atk: 2, def: 9, crit: 0, spd: -1, hp: 35 },
    ring_wind: { id: 'ring_wind', slot: 'accessory', name: 'Nhẫn Gió Đêm', icon: '💍', atk: 3, def: 2, crit: 6, spd: 4, hp: 0 }
  };

  const GENERAL_SLOTS = [
    { key: 'arenaBg', label: '🏞️ Nền đấu trường', hint: 'Ảnh nền' },
    { key: 'heroAvatar', label: '🛡️ Avatar Hiệp Sĩ', hint: 'Ảnh / Frame' },
    { key: 'heroIdle', label: '🛡️ Hero đứng yên (Idle)', hint: 'Nhiều frame' },
    { key: 'heroAttack', label: '⚔️ Hero đánh (Attack)', hint: 'Nhiều frame' },
    { key: 'heroHurt', label: '💥 Hero bị thương (Hurt)', hint: 'Nhiều frame' },
    { key: 'enemyAvatar', label: '👹 Avatar Goblin', hint: 'Ảnh / Frame' },
    { key: 'enemyIdle', label: '👹 Goblin đứng yên (Idle)', hint: 'Nhiều frame' },
    { key: 'enemyAttack', label: '🗡️ Goblin đánh (Attack)', hint: 'Nhiều frame' },
    { key: 'enemyHurt', label: '💢 Goblin bị thương', hint: 'Nhiều frame' },
    { key: 'attackVfx', label: '⚡ VFX Đánh thường', hint: 'Nhiều frame' },
    { key: 'fireSlashVfx', label: '🔥 VFX Chém lửa', hint: 'Nhiều frame' },
    { key: 'healVfx', label: '💚 VFX Hồi máu', hint: 'Nhiều frame' },
    { key: 'defenseVfx', label: '🛡️ VFX Phòng thủ', hint: 'Nhiều frame' }
  ];

  const GOJO_SLOTS = [
    { key: 'gojoAvatar', label: 'Chân dung / Avatar Gojo', hint: 'Ảnh hoặc GIF' },
    { key: 'gojoIdle', label: 'Đứng yên (Idle)', hint: 'Nhiều frame' },
    { key: 'gojoAttack', label: 'Đánh thường (Attack)', hint: 'Nhiều frame' },
    { key: 'gojoHurt', label: 'Bị thương (Hurt)', hint: 'Nhiều frame' },
    { key: 'gojoBlueVfx', label: '🔵 Thương (Blue) GIF/VFX', hint: 'Nhiều frame' },
    { key: 'gojoRedVfx', label: '🔴 Hách (Red) GIF/VFX', hint: 'Nhiều frame' },
    { key: 'gojoPurpleVfx', label: '🟣 Hư Thức: Tử GIF/VFX', hint: 'Nhiều frame' },
    { key: 'gojoDomainVfx', label: '🌌 Vô Lượng Không Xứ GIF', hint: 'Ảnh / GIF' },
    { key: 'gojoHealVfx', label: '✨ Đảo Ngược (Heal) GIF', hint: 'Nhiều frame' },
    { key: 'gojoInfinityVfx', label: '♾️ Vô Hạn (Infinity) GIF', hint: 'Nhiều frame' }
  ];

  const SLOT_KEYS = GENERAL_SLOTS.map((s) => s.key);
  const ALL_ASSET_KEYS = [...SLOT_KEYS, ...GOJO_SLOTS.map((s) => s.key)];

  const assets = {};
  const frameSets = {};
  ALL_ASSET_KEYS.forEach((k) => { assets[k] = null; frameSets[k] = { frames: [], fps: 8 }; });

  function getDefaultState() {
    return {
      wave: 1, gold: 25, potions: 3, activeChar: 'hero', turn: 'player',
      heroDefending: false, heroDefendFactor: 0.5, enemyStunned: false,
      hero: { lv: 1, exp: 0, expNext: 100, maxHp: 120, hp: 120, maxMp: 50, mp: 50, atk: 22, def: 8, crit: 15, spd: 12 },
      gojo: { lv: 1, exp: 0, expNext: 120, maxHp: 145, hp: 145, maxMp: 100, mp: 100, atk: 28, def: 10, crit: 22, spd: 18 },
      equipment: { hero: { weapon: 'blade_iron', armor: 'armor_plate', accessory: null }, gojo: { weapon: null, armor: null, accessory: 'ring_wind' } },
      enemy: null
    };
  }

  const PC = window.PC = {
    STORE_ASSETS, STORE_STATE, LS_BACKUP_KEY,
    HERO_SVG, GOJO_SVG, GOBLIN_SVG, ENEMIES, GEAR_CATALOG,
    GENERAL_SLOTS, GOJO_SLOTS, SLOT_KEYS, ALL_ASSET_KEYS,
    assets, frameSets,
    dbInstance: null, storageAvailable: false, isPixelated: true, currentView: 'lobby',
    audioCtx: null, muted: false, state: getDefaultState(), getDefaultState,

    setSaveBadge(text, tone = 'ok') {
      const badge = document.getElementById('save-status-badge');
      if (!badge) return;
      badge.textContent = text;
      badge.className = 'shrink-0 rounded px-2 py-0.5 text-[13px] leading-tight whitespace-nowrap border ';
      badge.className += tone === 'ok' ? 'bg-[#0c1a18] border-emerald-500/70 text-emerald-300' : 'bg-[#1f160c] border-amber-500/70 text-amber-300';
    },

    openDB() {
      return new Promise((resolve) => {
        try {
          if (!window.indexedDB) return resolve(null);
          const req = indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_ASSETS)) db.createObjectStore(STORE_ASSETS);
            if (!db.objectStoreNames.contains(STORE_STATE)) db.createObjectStore(STORE_STATE);
          };
          req.onsuccess = (e) => { PC.dbInstance = e.target.result; PC.storageAvailable = true; resolve(PC.dbInstance); };
          req.onerror = () => resolve(null);
        } catch (err) { resolve(null); }
      });
    },

    idbGet(storeName, key) {
      return new Promise((resolve) => {
        if (!PC.dbInstance) return resolve(null);
        try {
          const tx = PC.dbInstance.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).get(key);
          req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
          req.onerror = () => resolve(null);
        } catch (err) { resolve(null); }
      });
    },

    idbPut(storeName, key, val) {
      return new Promise((resolve) => {
        if (!PC.dbInstance) return resolve(false);
        try {
          const tx = PC.dbInstance.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).put(val, key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (err) { resolve(false); }
      });
    },

    idbClear(storeName) {
      return new Promise((resolve) => {
        if (!PC.dbInstance) return resolve(false);
        try {
          const tx = PC.dbInstance.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).clear();
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (err) { resolve(false); }
      });
    },

    beep(freq, dur = 0.08, type = 'square', vol = 0.06) {
      if (PC.muted) return;
      try {
        if (!PC.audioCtx) PC.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = PC.audioCtx.createOscillator();
        const gain = PC.audioCtx.createGain();
        osc.type = type; osc.frequency.setValueAtTime(freq, PC.audioCtx.currentTime);
        gain.gain.setValueAtTime(vol, PC.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, PC.audioCtx.currentTime + dur);
        osc.connect(gain); gain.connect(PC.audioCtx.destination);
        osc.start(); osc.stop(PC.audioCtx.currentTime + dur);
      } catch (e) {}
    },

    sfx: {
      attack: () => { PC.beep(180, 0.08, 'sawtooth', 0.07); setTimeout(() => PC.beep(95, 0.09, 'square', 0.05), 40); },
      domain: () => { PC.beep(140, 0.16, 'sine', 0.09); setTimeout(() => PC.beep(740, 0.2, 'sawtooth', 0.07), 110); },
      hit: () => PC.beep(130, 0.1, 'square', 0.07),
      crit: () => { PC.beep(560, 0.07, 'square', 0.08); setTimeout(() => PC.beep(880, 0.15, 'sawtooth', 0.08), 55); },
      heal: () => { PC.beep(440, 0.09, 'sine', 0.07); setTimeout(() => PC.beep(660, 0.14, 'sine', 0.07), 75); },
      defend: () => PC.beep(240, 0.14, 'triangle', 0.08),
      victory: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => PC.beep(f, 0.12, 'triangle', 0.07), i * 95))
    },

    getAssetSource(key, fallback) {
      const fs = frameSets[key];
      if (fs && Array.isArray(fs.frames) && fs.frames.length > 0) return fs.frames[0];
      return assets[key] || fallback;
    },

    saveBackupLS() {
      const s = PC.state;
      try {
        localStorage.setItem(LS_BACKUP_KEY, JSON.stringify({ wave: s.wave, gold: s.gold, potions: s.potions, activeChar: s.activeChar, hero: { ...s.hero }, gojo: { ...s.gojo }, equipment: s.equipment, pixelatedMode: PC.isPixelated }));
        return true;
      } catch (e) { return false; }
    },

    async saveGameState() {
      const s = PC.state;
      const lsOk = PC.saveBackupLS();
      const dbOk = await PC.idbPut(STORE_STATE, 'gameState', { wave: s.wave, gold: s.gold, potions: s.potions, activeChar: s.activeChar, hero: { ...s.hero }, gojo: { ...s.gojo }, equipment: s.equipment, enemy: s.enemy ? { ...s.enemy } : null, pixelatedMode: PC.isPixelated });
      PC.setSaveBadge((dbOk || lsOk) ? 'Đã lưu ✓' : 'Bộ nhớ tạm', (dbOk || lsOk) ? 'ok' : 'warn');
    }
  };
})();
