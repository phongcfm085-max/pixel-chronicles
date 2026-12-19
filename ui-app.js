(() => {
  'use strict';
  const PC = window.PC;

  function setText(id, v) { const el = document.getElementById(id); if (el) el.textContent = v; }
  function setWidth(id, p) { const el = document.getElementById(id); if (el) el.style.width = `${Math.max(0, Math.min(100, p))}%`; }
  function addLog(msg, cls = 'text-slate-200') {
    const box = document.getElementById('battle-log');
    if (box) { const line = document.createElement('div'); line.className = cls; line.textContent = msg; box.appendChild(line); box.scrollTop = box.scrollHeight; }
    const latest = document.getElementById('latest-log');
    if (latest) { latest.textContent = msg; latest.className = `bg-[#090e1a] border border-[#25314f] rounded px-2.5 py-1.5 text-[16px] truncate ${cls}`; }
  }

  function renderLobbyCards() {
    const e = PC.state.enemy || PC.core.buildEnemy(PC.state.wave);
    setText('lobby-hero-lv', PC.state.hero.lv); setText('lobby-gojo-lv', PC.state.gojo.lv); setText('lobby-goblin-lv', e.lv);
  }

  function renderInventoryView() {
    setText('inv-gold', PC.state.gold); setText('inv-potions', PC.state.potions);
    const list = document.getElementById('inv-gear-list'); if (!list) return;
    const ck = PC.core.getActiveCharKey(); const eq = PC.state.equipment[ck] || {};
    list.innerHTML = Object.keys(PC.GEAR_CATALOG).map((id) => {
      const item = PC.GEAR_CATALOG[id]; const equipped = eq[item.slot] === id;
      const statsText = [item.atk ? `+${item.atk} ATK` : '', item.def ? `+${item.def} DEF` : '', item.crit ? `+${item.crit}% CRIT` : '', item.spd ? `${item.spd > 0 ? '+' : ''}${item.spd} SPD` : '', item.hp ? `+${item.hp} HP` : ''].filter(Boolean).join(' • ');
      return `<div class="bg-[#0e1526] border-2 ${equipped ? 'border-emerald-400' : 'border-[#2b3a5c]'} rounded p-2.5 flex items-center justify-between gap-2"><div class="flex items-center gap-2.5 min-w-0"><div class="text-2xl leading-none">${item.icon}</div><div class="min-w-0"><div class="font-pixel text-[7.5px] text-white truncate">${item.name}</div><div class="text-[14px] text-emerald-300 leading-tight">${statsText}</div></div></div><button type="button" data-equip-id="${id}" class="equip-gear-btn pixel-btn ${equipped ? 'bg-emerald-700 text-emerald-100' : 'bg-[#0e7490] text-white'} text-[7px] px-2.5 py-1.5 rounded shrink-0">${equipped ? 'ĐANG MẶC' : 'GẮN'}</button></div>`;
    }).join('');
    list.querySelectorAll('.equip-gear-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = PC.GEAR_CATALOG[btn.dataset.equipId]; if (!item) return;
        const curEq = PC.state.equipment[ck]; curEq[item.slot] = curEq[item.slot] === item.id ? null : item.id;
        updateUI(); renderInventoryView(); PC.saveGameState();
      });
    });
  }

  function renderCharCardHtml(charKey, badgeText) {
    const isEnemy = charKey === 'goblin'; const e = PC.state.enemy || PC.core.buildEnemy(PC.state.wave);
    const eff = isEnemy ? e : PC.core.getEffectiveStats(charKey); const lv = isEnemy ? e.lv : PC.state[charKey].lv;
    const name = charKey === 'hero' ? 'HIỆP SĨ (HERO)' : charKey === 'gojo' ? 'GOJO SATORU' : 'GOBLIN';
    const borderCls = charKey === 'hero' ? 'border-[#22d3ee]/70' : charKey === 'gojo' ? 'border-[#818cf8]/80' : 'border-[#fb7185]/70';
    const nameCls = charKey === 'hero' ? 'text-[#67e8f9]' : charKey === 'gojo' ? 'text-indigo-300' : 'text-[#fda4af]';
    const eqNames = isEnemy ? 'Dao Rỉ Sét • Khố Da' : ['weapon', 'armor', 'accessory'].map((s) => PC.state.equipment[charKey][s] ? PC.GEAR_CATALOG[PC.state.equipment[charKey][s]].name : 'Trống').join(' • ');
    return `<div class="bg-[#0e1526] border-2 ${borderCls} rounded p-2.5 flex items-center gap-3"><button type="button" data-inspect="${charKey}" class="inspect-char-btn w-16 h-16 shrink-0 rounded bg-[#070b14] border border-slate-600 flex items-center justify-center overflow-hidden p-0.5 cursor-pointer"><img src="${PC.vfx.getAvatarSrc(charKey)}" alt="${name}" class="char-preview-img ${PC.isPixelated ? 'pixelated' : 'smooth-img'} w-full h-full object-contain" /></button><div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-2"><span class="font-pixel text-[8.5px] ${nameCls} truncate">${name}</span><span class="text-[13px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">${badgeText}</span></div><div class="text-[15px] text-slate-200 mt-0.5">Lv.${lv} • ATK <b>${eff.atk}</b> • DEF <b>${eff.def}</b> • CRIT <b>${eff.crit}%</b> • SPD <b>${eff.spd}</b></div><div class="text-[14px] text-slate-400 truncate">Trang bị: ${eqNames}</div></div></div>`;
  }

  function renderRosterAndIndex() {
    const roster = document.getElementById('roster-list'); const index = document.getElementById('index-list');
    if (roster) roster.innerHTML = renderCharCardHtml('hero', 'Sở hữu') + renderCharCardHtml('gojo', 'Sở hữu');
    if (index) index.innerHTML = renderCharCardHtml('hero', 'Hero') + renderCharCardHtml('gojo', 'Gojo') + renderCharCardHtml('goblin', 'Goblin');
    bindInspectButtons();
  }

  function openCharModal(charKey) {
    const modal = document.getElementById('char-modal'); const title = document.getElementById('char-modal-title'); const body = document.getElementById('char-modal-body');
    if (!modal || !title || !body) return;
    const isEnemy = charKey === 'goblin'; const e = PC.state.enemy || PC.core.buildEnemy(PC.state.wave);
    const eff = isEnemy ? e : PC.core.getEffectiveStats(charKey); const lv = isEnemy ? e.lv : PC.state[charKey].lv;
    const labelName = charKey === 'hero' ? '🛡️ HIỆP SĨ (HERO)' : charKey === 'gojo' ? '👁️ GOJO SATORU' : '👹 GOBLIN';
    title.textContent = labelName;
    const slotLabels = { weapon: 'Vũ Khí', armor: 'Giáp', accessory: 'Phụ Kiện' };
    let equipHtml = isEnemy ? `<div class="bg-[#180d16] border-2 border-[#5c2c44] rounded p-2.5 text-[15px] text-slate-200">Phần thưởng: +${e.expReward} EXP • +${e.goldReward} Vàng</div>` : `<div class="bg-[#0d1424] border-2 border-[#2d3d61] rounded p-2.5 flex flex-col gap-2"><div class="font-pixel text-[8px] text-[#fbbf24]">TRANG BỊ ĐANG MẶC</div><div class="grid grid-cols-3 gap-1.5">${['weapon', 'armor', 'accessory'].map((slot) => { const item = PC.state.equipment[charKey][slot] ? PC.GEAR_CATALOG[PC.state.equipment[charKey][slot]] : null; return `<div class="bg-[#080d18] border border-[#3a4d77] rounded p-1.5 text-center flex flex-col items-center gap-1"><div class="text-[12px] text-slate-400 leading-none">${slotLabels[slot]}</div><div class="text-lg leading-none">${item ? item.icon : '—'}</div><div class="text-[13px] text-cyan-200 leading-tight truncate w-full">${item ? item.name : 'Trống'}</div>${item ? `<button type="button" data-unequip="${slot}" class="unequip-btn pixel-btn bg-slate-700 text-rose-200 text-[6px] px-1.5 py-0.5 rounded mt-0.5">Tháo</button>` : ''}</div>`; }).join('')}</div></div>`;
    body.innerHTML = `<div class="flex items-center gap-3 bg-[#0c1322] border-2 border-[#2d3c61] rounded p-2.5"><div class="w-20 h-20 shrink-0 rounded bg-[#070b14] border-2 border-sky-400 flex items-center justify-center overflow-hidden p-1"><img src="${PC.vfx.getAvatarSrc(charKey)}" alt="${labelName}" class="char-preview-img ${PC.isPixelated ? 'pixelated' : 'smooth-img'} w-full h-full object-contain" /></div><div class="min-w-0 flex-1"><div class="font-pixel text-[9px] text-sky-300">${labelName}</div><div class="text-[17px] text-amber-300">Cấp độ: Lv.${lv}</div><div class="text-[15px] text-slate-300">HP: <b>${eff.hp} / ${eff.maxHp}</b> • MP: <b>${eff.mp} / ${eff.maxMp}</b></div></div></div><div class="grid grid-cols-4 gap-1.5 text-center"><div class="bg-[#0e1424] border border-[#2f3e61] rounded py-1.5"><div class="text-[12px] text-slate-400">ATK</div><div class="font-pixel text-[9px] text-[#fbbf24]">${eff.atk}</div></div><div class="bg-[#0e1424] border border-[#2f3e61] rounded py-1.5"><div class="text-[12px] text-slate-400">DEF</div><div class="font-pixel text-[9px] text-[#38bdf8]">${eff.def}</div></div><div class="bg-[#0e1424] border border-[#2f3e61] rounded py-1.5"><div class="text-[12px] text-slate-400">CRIT%</div><div class="font-pixel text-[9px] text-[#fb923c]">${eff.crit}%</div></div><div class="bg-[#0e1424] border border-[#2f3e61] rounded py-1.5"><div class="text-[12px] text-slate-400">SPD</div><div class="font-pixel text-[9px] text-[#4ade80]">${eff.spd}</div></div></div>${equipHtml}`;
    body.querySelectorAll('.unequip-btn').forEach((btn) => { btn.addEventListener('click', () => { PC.state.equipment[charKey][btn.dataset.unequip] = null; updateUI(); PC.saveGameState(); openCharModal(charKey); }); });
    modal.classList.remove('hidden');
  }

  function bindInspectButtons() {
    document.querySelectorAll('.inspect-char-btn').forEach((btn) => { btn.onclick = () => openCharModal(btn.dataset.inspect); });
    document.querySelectorAll('.inspect-active-btn').forEach((btn) => { btn.onclick = () => openCharModal(PC.core.getActiveCharKey()); });
  }

  function readFilesAsDataUrls(fileList) {
    const files = Array.from(fileList || []).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    return Promise.all(files.map((file) => new Promise((resolve) => {
      const r = new FileReader(); r.onload = (ev) => resolve(ev.target.result); r.readAsDataURL(file);
    })));
  }

  function renderSlotList(containerId, slotDefs, rerenderFn) {
    const container = document.getElementById(containerId); if (!container) return;
    container.innerHTML = slotDefs.map((slot) => {
      const fs = PC.frameSets[slot.key] || { frames: [], fps: 8 };
      const frameCount = fs.frames.length;
      const preview = frameCount ? fs.frames[0] : (PC.assets[slot.key] || (slot.key.startsWith('gojo') ? PC.GOJO_SVG : ''));
      const statusTxt = frameCount > 1 ? `${frameCount} frame • ${fs.fps} FPS ✓` : (frameCount === 1 || PC.assets[slot.key]) ? 'Đã nạp ảnh/GIF ✓' : slot.hint;
      return `<div class="bg-[#0d1424] border-2 border-[#2d3d61] rounded p-2 flex flex-col gap-1.5"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2.5 min-w-0"><div class="w-12 h-12 shrink-0 rounded bg-[#070b14] border border-sky-500/50 flex items-center justify-center overflow-hidden">${preview ? `<img src="${preview}" alt="${slot.label}" class="slot-thumb ${PC.isPixelated ? 'pixelated' : 'smooth-img'} w-full h-full object-contain" />` : `<span class="text-xs text-slate-500">Trống</span>`}</div><div class="min-w-0"><div class="font-pixel text-[7px] text-sky-200 truncate">${slot.label}</div><div class="text-[13px] ${(frameCount || PC.assets[slot.key]) ? 'text-emerald-300' : 'text-slate-400'}">${statusTxt}</div></div></div><div class="flex items-center gap-1 shrink-0"><label class="pixel-btn bg-[#0284c7] text-white text-[6.5px] px-2 py-1.5 rounded cursor-pointer">+ FRAME<input type="file" accept="image/*" multiple data-slot-key="${slot.key}" class="multi-slot-input hidden" /></label>${(frameCount || PC.assets[slot.key]) ? `<button type="button" data-clear-slot="${slot.key}" class="slot-clear-btn pixel-btn bg-rose-800 text-rose-100 text-[6.5px] px-1.5 py-1.5 rounded">XÓA</button>` : ''}</div></div><div class="flex items-center justify-between gap-2 text-[13px] text-slate-300"><div class="flex items-center gap-1.5 overflow-x-auto custom-scroll py-0.5">${fs.frames.map((src, i) => `<img src="${src}" alt="f${i + 1}" class="slot-thumb ${PC.isPixelated ? 'pixelated' : 'smooth-img'} w-7 h-7 rounded bg-[#070b14] border border-slate-600 object-contain shrink-0" />`).join('')}</div><label class="flex items-center gap-1 shrink-0"><span>FPS</span><input type="number" min="1" max="30" value="${fs.fps || 8}" data-fps-key="${slot.key}" class="slot-fps-input w-12 bg-[#070b14] border border-slate-600 rounded px-1 py-0.5 text-center text-amber-300" /></label></div></div>`;
    }).join('');
    container.querySelectorAll('.multi-slot-input').forEach((inp) => {
      inp.addEventListener('change', async (e) => {
        const key = inp.dataset.slotKey; if (!key || !e.target.files || !e.target.files.length) return;
        const urls = await readFilesAsDataUrls(e.target.files);
        PC.frameSets[key] = { frames: urls, fps: (PC.frameSets[key] && PC.frameSets[key].fps) || 8 };
        PC.assets[key] = urls[0] || null;
        await PC.idbPut(PC.STORE_ASSETS, key, PC.assets[key]);
        await PC.idbPut(PC.STORE_ASSETS, key + '__frames', PC.frameSets[key]);
        PC.vfx.applyAllAssets(); rerenderFn(); renderRosterAndIndex(); renderLobbyCards();
        PC.setSaveBadge('Đã lưu ✓', 'ok'); addLog(`🖼️ Đã nạp ${urls.length} frame cho ${key}.`, 'text-cyan-300'); e.target.value = '';
      });
    });
    container.querySelectorAll('.slot-fps-input').forEach((inp) => {
      inp.addEventListener('change', async (e) => {
        const key = inp.dataset.fpsKey; const fps = Math.max(1, Math.min(30, parseInt(e.target.value, 10) || 8));
        PC.frameSets[key] = { frames: (PC.frameSets[key] && PC.frameSets[key].frames) || [], fps };
        await PC.idbPut(PC.STORE_ASSETS, key + '__frames', PC.frameSets[key]); PC.vfx.applyAllAssets();
      });
    });
    container.querySelectorAll('.slot-clear-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.clearSlot; PC.assets[key] = null; PC.frameSets[key] = { frames: [], fps: 8 };
        await PC.idbPut(PC.STORE_ASSETS, key, null); await PC.idbPut(PC.STORE_ASSETS, key + '__frames', null);
        PC.vfx.applyAllAssets(); rerenderFn(); renderRosterAndIndex(); renderLobbyCards();
      });
    });
  }

  function renderGeneralSlots() { renderSlotList('media-slot-list', PC.GENERAL_SLOTS, renderGeneralSlots); }
  function renderGojoSlots() { renderSlotList('gojo-slot-list', PC.GOJO_SLOTS, renderGojoSlots); }

  function switchView(viewName) {
    PC.currentView = viewName;
    ['lobby', 'inventory', 'roster', 'index', 'battle'].forEach((k) => { const el = document.getElementById('view-' + k); if (el) el.classList.toggle('hidden', k !== viewName); });
    const backBtn = document.getElementById('btn-back-lobby'); if (backBtn) backBtn.classList.toggle('hidden', viewName === 'lobby');
    const labels = { lobby: 'Sảnh Tối • RPG Đánh Theo Lượt', inventory: 'Túi Đồ • Trang Bị & Vật Phẩm', roster: 'Nhân Vật Sở Hữu • Chỉ Số & Đồ', index: 'Index • Hiệp Sĩ, Gojo & Goblin', battle: 'Chiến Đấu Theo Lượt • Dark Retro' };
    setText('header-subtitle', labels[viewName] || labels.lobby);
    renderLobbyCards(); renderInventoryView(); renderRosterAndIndex(); PC.vfx.applyAllAssets();
  }

  function updateUI() {
    const s = PC.state; const ck = PC.core.getActiveCharKey(); const h = PC.core.getActiveCharObj(); const eff = PC.core.getEffectiveStats(ck); const e = s.enemy; if (!e) return;
    h.hp = Math.min(eff.maxHp, h.hp);
    const isGojo = ck === 'gojo';
    document.getElementById('controls-hero').classList.toggle('hidden', isGojo);
    document.getElementById('controls-gojo').classList.toggle('hidden', !isGojo);
    document.getElementById('controls-gojo').classList.toggle('grid', isGojo);
    document.getElementById('select-char-hero').className = `pixel-btn ${!isGojo ? 'bg-[#0284c7] text-white' : 'bg-[#1e293b] text-slate-300'} py-1.5 px-2 rounded text-[7px] flex items-center justify-center gap-1.5`;
    document.getElementById('select-char-gojo').className = `pixel-btn ${isGojo ? 'bg-[#4f46e5] text-white' : 'bg-[#1e293b] text-sky-200'} py-1.5 px-2 rounded text-[7px] flex items-center justify-center gap-1.5`;
    setText('stage-hero-name', isGojo ? 'GOJO SATORU' : 'HIỆP SĨ HERO'); setText('hero-card-name', isGojo ? 'GOJO SATORU' : 'HIỆP SĨ (HERO)');
    setText('ui-wave', s.wave); setText('ui-gold', s.gold); setText('ui-potions', s.potions);
    setText('hero-lv', h.lv); setText('stage-hero-lv', h.lv);
    setText('hero-hp-text', `${h.hp} / ${eff.maxHp}`); setWidth('hero-hp-bar', (h.hp / eff.maxHp) * 100);
    setText('hero-mp-text', `${h.mp} / ${eff.maxMp}`); setWidth('hero-mp-bar', (h.mp / eff.maxMp) * 100);
    setText('hero-exp-text', `${h.exp} / ${h.expNext}`); setWidth('hero-exp-bar', (h.exp / h.expNext) * 100);
    setText('hero-atk', eff.atk); setText('hero-def', eff.def); setText('hero-crit', `${eff.crit}%`); setText('hero-spd', eff.spd);
    setText('enemy-name', e.name); setText('stage-enemy-name', e.name); setText('enemy-lv', e.lv); setText('stage-enemy-lv', e.lv);
    setText('enemy-hp-text', `${e.hp} / ${e.maxHp}`); setWidth('enemy-hp-bar', (e.hp / e.maxHp) * 100);
    setText('enemy-mp-text', `${e.mp} / ${e.maxMp}`); setWidth('enemy-mp-bar', (e.mp / e.maxMp) * 100);
    setText('enemy-atk', e.atk); setText('enemy-def', e.def); setText('enemy-crit', `${e.crit}%`); setText('enemy-spd', e.spd);
    const shieldBadge = document.getElementById('hero-shield-badge');
    if (shieldBadge) { shieldBadge.classList.toggle('hidden', !s.heroDefending); shieldBadge.textContent = isGojo ? '♾️ VÔ HẠN -75%' : '🛡️ -50% DMG'; }
    PC.vfx.updateDefendAura();
    const turnTxt = document.getElementById('ui-turn-text'); const turnDot = document.getElementById('turn-dot');
    if (turnTxt && turnDot) {
      turnTxt.textContent = s.turn === 'player' ? (s.enemyStunned ? 'LƯỢT BẠN (ĐỊCH CHOÁNG)' : 'LƯỢT CỦA BẠN') : s.turn === 'enemy' ? 'LƯỢT QUÁI VẬT' : s.turn === 'gameover' ? 'KẾT THÚC' : 'ĐANG HÀNH ĐỘNG';
      turnDot.className = `w-2.5 h-2.5 rounded-full ${s.turn === 'player' ? 'bg-emerald-400 animate-pulse' : s.turn === 'enemy' ? 'bg-rose-500 animate-pulse' : 'bg-amber-400'}`;
    }
    const canAct = s.turn === 'player';
    const setDis = (id, d) => { const el = document.getElementById(id); if (el) el.disabled = d; };
    setDis('btn-attack', !canAct); setDis('btn-fire', !canAct || h.mp < 15); setDis('btn-heal', !canAct || h.mp < 12); setDis('btn-defend', !canAct);
    setDis('btn-gojo-attack', !canAct); setDis('btn-gojo-blue', !canAct || h.mp < 15); setDis('btn-gojo-red', !canAct || h.mp < 22);
    setDis('btn-gojo-purple', !canAct || h.mp < 35); setDis('btn-gojo-domain', !canAct || h.mp < 45);
    setDis('btn-gojo-heal', !canAct || h.mp < 15); setDis('btn-gojo-infinity', !canAct);
    setDis('btn-potion', !canAct || s.potions <= 0); setDis('btn-buy-potion', !canAct || s.gold < 30);
    const invBuy = document.getElementById('inv-buy-potion'); if (invBuy) invBuy.disabled = s.gold < 30;
    renderLobbyCards();
  }

  Object.assign(PC.ui = {}, { setText, setWidth, addLog, renderLobbyCards, renderInventoryView, renderRosterAndIndex, bindInspectButtons, renderGeneralSlots, renderGojoSlots, switchView, updateUI });

  function bindClick(id, fn) { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); }
  bindClick('nav-battle', () => switchView('battle')); bindClick('nav-inventory', () => switchView('inventory')); bindClick('nav-roster', () => switchView('roster')); bindClick('nav-index', () => switchView('index')); bindClick('btn-back-lobby', () => switchView('lobby'));
  bindClick('select-char-hero', () => { PC.state.activeChar = 'hero'; PC.state.heroDefending = false; PC.vfx.applyAllAssets(); updateUI(); PC.saveGameState(); });
  bindClick('select-char-gojo', () => { PC.state.activeChar = 'gojo'; PC.state.heroDefending = false; PC.vfx.applyAllAssets(); updateUI(); PC.saveGameState(); });
  bindClick('btn-close-char-modal', () => document.getElementById('char-modal').classList.add('hidden'));
  bindClick('btn-open-media', () => { renderGeneralSlots(); document.getElementById('media-modal').classList.remove('hidden'); });
  bindClick('btn-close-media', () => document.getElementById('media-modal').classList.add('hidden'));
  bindClick('btn-open-gojo-media', () => { renderGojoSlots(); document.getElementById('gojo-media-modal').classList.remove('hidden'); });
  bindClick('btn-close-gojo-media', () => document.getElementById('gojo-media-modal').classList.add('hidden'));
  bindClick('btn-open-backup', () => document.getElementById('backup-modal').classList.remove('hidden'));
  bindClick('btn-close-backup', () => document.getElementById('backup-modal').classList.add('hidden'));
  document.getElementById('toggle-pixelated').addEventListener('change', (e) => { PC.isPixelated = e.target.checked; PC.vfx.applyPixelMode(); PC.saveGameState(); });
  bindClick('btn-export-save', () => PC.core.exportSaveFile());
  document.getElementById('input-import-save').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) PC.core.importSaveFile(f); e.target.value = ''; });
  bindClick('btn-reset-save', () => document.getElementById('reset-modal').classList.remove('hidden'));
  bindClick('btn-cancel-reset', () => document.getElementById('reset-modal').classList.add('hidden'));
  bindClick('btn-confirm-reset-progress', () => { document.getElementById('reset-modal').classList.add('hidden'); PC.core.resetProgressOnly(); });
  bindClick('btn-confirm-reset-all', async () => { document.getElementById('reset-modal').classList.add('hidden'); PC.ALL_ASSET_KEYS.forEach((k) => { PC.assets[k] = null; PC.frameSets[k] = { frames: [], fps: 8 }; }); await PC.idbClear(PC.STORE_ASSETS); PC.core.resetProgressOnly(); });
  bindClick('btn-attack', () => PC.core.heroAction('attack')); bindClick('btn-fire', () => PC.core.heroAction('fire')); bindClick('btn-heal', () => PC.core.heroAction('heal')); bindClick('btn-defend', () => PC.core.heroAction('defend'));
  bindClick('btn-gojo-attack', () => PC.core.heroAction('attack')); bindClick('btn-gojo-blue', () => PC.core.heroAction('gojo_blue')); bindClick('btn-gojo-red', () => PC.core.heroAction('gojo_red')); bindClick('btn-gojo-purple', () => PC.core.heroAction('gojo_purple')); bindClick('btn-gojo-domain', () => PC.core.heroAction('gojo_domain')); bindClick('btn-gojo-heal', () => PC.core.heroAction('gojo_heal')); bindClick('btn-gojo-infinity', () => PC.core.heroAction('gojo_infinity'));
  bindClick('btn-potion', () => PC.core.heroAction('potion')); bindClick('btn-buy-potion', () => PC.core.buyPotion()); bindClick('inv-buy-potion', () => PC.core.buyPotion()); bindClick('btn-go-restart', () => PC.core.resetProgressOnly());
  bindClick('btn-mute', (e) => { PC.muted = !PC.muted; e.currentTarget.textContent = PC.muted ? '🔇' : '🔊'; });

  PC.core.bootstrap();
})();
