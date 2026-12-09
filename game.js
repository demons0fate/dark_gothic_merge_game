/**
 * СКЛЕП СЛИЯНИЯ — Игровая логика и рендеринг (game.js)
 */
(function () {
  'use strict';

  const {
    STORAGE_KEY,
    BOARD_CELLS,
    GEN_SLOTS,
    TUTORIAL_STEPS,
    CLASSES,
    COMMON_CHAINS,
    RELICS,
    BIOMES,
    UPGRADE_DEFS
  } = window.CRYPT_DATA;

  const {
    preloadCustomAssets,
    getBiomeBgUrl,
    getHeroSVG,
    getEnemySVG,
    getCurioSVG,
    getArchwaySVG,
    getLockSVG,
    getWebSVG,
    getShadowSVG,
    getRelicSVG,
    getGeneratorSVG,
    getItemSVG
  } = window.CRYPT_ART;

  const sfx = window.CRYPT_SFX;

  // --- SAFE DOM HELPER ---
  function $(id) { return document.getElementById(id); }

  // --- PERSISTENCE & SAFE MIGRATION ---
  const defaultMeta = () => ({
    gold: 0,
    bestFloor: 1,
    campaignCleared: false,
    tutorialDone: false,
    lastClass: 'crusader',
    up: { sharp: 0, vigor: 0, vitality: 0, smith: 0, guide: 0 }
  });

  function sanitizeClassId(id) {
    if (id === 'occultist') return 'necromancer';
    return CLASSES[id] ? id : 'crusader';
  }

  let meta = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultMeta();
      const p = JSON.parse(raw);
      return {
        gold: Number(p.gold) || 0,
        bestFloor: Math.max(1, Number(p.bestFloor) || 1),
        campaignCleared: !!p.campaignCleared,
        tutorialDone: !!p.tutorialDone,
        lastClass: sanitizeClassId(p.lastClass),
        up: { ...defaultMeta().up, ...(p.up || {}) }
      };
    } catch (e) {
      return defaultMeta();
    }
  })();

  function saveMeta() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(meta)); } catch (e) {}
  }

  // --- REWARDED AD SDK STUB ---
  let adPlaying = false;
  function showRewardedAd(label, onReward) {
    if (adPlaying) return;
    const modal = $('modal-ad');
    const fill = $('ad-bar-fill');
    const lbl = $('ad-label');
    if (!modal || !fill || !lbl) {
      if (typeof onReward === 'function') onReward();
      return;
    }
    adPlaying = true;
    lbl.textContent = label;
    fill.style.transition = 'none';
    fill.style.width = '0%';
    modal.classList.add('open');
    void fill.offsetWidth;
    fill.style.transition = 'width 1.45s linear';
    fill.style.width = '100%';
    setTimeout(() => {
      adPlaying = false;
      modal.classList.remove('open');
      if (typeof onReward === 'function') onReward();
    }, 1500);
  }

  // --- GAME STATE ---
  let state = {
    inRun: false,
    cls: meta.lastClass,
    floor: 1,
    step: 0,
    track: 0,
    mapNodes: [],
    visited: {},
    roomState: 'battle',
    heroHp: 52,
    heroMaxHp: 52,
    armor: 0,
    stress: 0,
    torch: 100,
    energy: 25,
    maxEnergy: 25,
    critGuaranteed: false,
    resolveBuff: null,
    relics: [],
    enemy: null,
    curio: null,
    board: new Array(BOARD_CELLS).fill(null),
    shadowed: new Array(BOARD_CELLS).fill(false),
    selectedIdx: null,
    busy: false,
    heroPose: 'idle',
    enemyPose: 'idle',
    revivedThisRun: false,
    lastBossGold: 0,
    bossAdDoubled: false
  };

  let tutorial = { active: false, step: 0 };
  let runToken = 0;

  function pickRand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function hasRelic(id) { return state.relics.includes(id); }
  function getMaxLvl(chain) { return chain === 'attack' || chain === 'heal' || chain === 'light' ? 5 : 3; }
  function getDmgMult() { return (1 + meta.up.sharp * 0.15) * (hasRelic('whetstone') ? 1.2 : 1.0); }
  function getMaxHp() { return CLASSES[sanitizeClassId(state.cls)].hp + meta.up.vitality * 8; }
  function getMaxEnergy() { return 25 + meta.up.vigor * 4; }
  function getGoldMult() { return (state.torch < 35 ? 1.3 : 1.0) * (hasRelic('greed') ? 1.3 : 1.0); }

  function setTorch(val) {
    const minT = hasRelic('monk') ? 35 : 0;
    const prev = state.torch;
    state.torch = Math.max(minT, Math.min(100, Math.round(val)));
    if (state.torch >= 35 && prev < 35) {
      clearAllShadows(true);
    }
  }

  function triggerTorchFlare() {
    const fx = $('torch-flare-fx');
    if (!fx) return;
    fx.classList.remove('active');
    void fx.offsetWidth;
    fx.classList.add('active');
  }

  function applyShadows(count) {
    const candidates = [];
    for (let i = 0; i < BOARD_CELLS; i++) {
      if (!GEN_SLOTS[i] && !state.shadowed[i]) candidates.push(i);
    }
    if (candidates.length === 0) return;
    candidates.sort((a, b) => (state.board[b] ? 1 : 0) - (state.board[a] ? 1 : 0) + (Math.random() - 0.5));
    let added = 0;
    for (let k = 0; k < Math.min(count, candidates.length); k++) {
      const idx = candidates[k];
      state.shadowed[idx] = true;
      if (state.selectedIdx === idx) state.selectedIdx = null;
      added++;
    }
    if (added > 0) {
      sfx.eldritch();
      spawnFloat(`ТЕНИ: ${added}`, '50%', '22%', '#b06bff', false);
      sayComic('hero', '«Тьма ползёт по доске! Нужен огонь!»');
    }
  }

  function clearAllShadows(showMsg = false) {
    let cleared = 0;
    for (let i = 0; i < BOARD_CELLS; i++) {
      if (state.shadowed[i]) {
        state.shadowed[i] = false;
        spawnSparks(i, '#ff9d2e');
        cleared++;
      }
    }
    if (cleared > 0 && showMsg) {
      spawnFloat('ТЬМА РАССЕЯНА!', '50%', '24%', '#ffc252', false);
    }
  }

  function dropBonusLoot(lvl) {
    const empties = [];
    for (let i = 0; i < BOARD_CELLS; i++) {
      if (!GEN_SLOTS[i] && !state.board[i] && !state.shadowed[i]) empties.push(i);
    }
    if (empties.length === 0) return;
    const idx = pickRand(empties);
    const chain = pickRand(['attack', 'attack', 'heal', 'light']);
    state.board[idx] = { chain, lvl, pop: true };
    spawnSparks(idx, '#d9a44a');
    const info = getItemInfo(chain, lvl);
    spawnFloat(`+${info.name} (Ур.${lvl})`, '50%', '36%', '#d9a44a', false);
    setTimeout(() => { if (state.board[idx]) state.board[idx].pop = false; }, 340);
  }

  function generateDungeonMap() {
    const curios = ['chest', 'altar', 'trap', 'merchant', 'campfire'];
    const nodes = [];
    for (let col = 0; col < 8; col++) {
      if (col === 0) nodes.push([{ type: 'battle' }]);
      else if (col === 7) nodes.push([{ type: 'boss' }]);
      else {
        const t0 = Math.random() < 0.54 ? 'battle' : pickRand(curios);
        let t1 = Math.random() < 0.54 ? 'battle' : pickRand(curios);
        if (t0 === t1 && t0 !== 'battle') t1 = 'battle';
        nodes.push([{ type: t0 }, { type: t1 }]);
      }
    }
    state.mapNodes = nodes;
    state.visited = { '0_0': true };
  }

  function resetCombatFx() {
    state.heroPose = 'idle';
    state.enemyPose = 'idle';
    const heroSpr = $('hero-sprite');
    const rightSpr = $('right-sprite');
    const stage = $('corridor-stage');
    const flash = $('damage-flash');
    const fade = $('stage-fade');
    const bg = $('parallax-bg');
    const appEl = $('app');
    if (heroSpr) heroSpr.classList.remove('lunge-right', 'hit-red', 'walking', 'face-left');
    if (rightSpr) rightSpr.classList.remove('lunge-left', 'hit-white', 'flinch-light');
    if (stage) stage.classList.remove('zoom-hit');
    if (flash) flash.classList.remove('on');
    if (fade) fade.classList.remove('on');
    if (bg) bg.classList.remove('walk-left', 'walk-right');
    if (appEl) appEl.classList.remove('shake-screen');
  }

  function openCampHub() {
    runToken += 1;
    state.inRun = false;
    state.busy = false;
    resetCombatFx();
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
    renderCampHub();
    const hub = $('modal-camp-hub');
    if (hub) hub.classList.add('open');
  }

  function startRun(clsId) {
    runToken += 1;
    resetCombatFx();
    state.inRun = true;
    state.cls = sanitizeClassId(clsId);
    meta.lastClass = state.cls;
    saveMeta();

    state.floor = 1;
    state.step = 0;
    state.track = 0;
    state.heroMaxHp = getMaxHp();
    state.heroHp = state.heroMaxHp;
    state.armor = 0;
    state.stress = 0;
    state.torch = 100;
    state.maxEnergy = getMaxEnergy();
    state.energy = state.maxEnergy;
    state.critGuaranteed = false;
    state.resolveBuff = null;
    state.relics = [];
    state.selectedIdx = null;
    state.busy = false;
    state.revivedThisRun = false;
    state.board = new Array(BOARD_CELLS).fill(null);
    state.shadowed = new Array(BOARD_CELLS).fill(false);

    if (meta.up.guide > 0) {
      const rId = pickRand(Object.keys(RELICS));
      state.relics.push(rId);
    }

    state.board[11] = { chain: 'attack', lvl: 1 };
    state.board[12] = { chain: 'attack', lvl: 1 };
    state.board[13] = { chain: 'heal', lvl: 1 };
    state.board[16] = { chain: 'light', lvl: 1 };

    generateDungeonMap();
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));

    enterRoom(0, 0);
    sayComic('hero', pickRand(CLASSES[state.cls].lines.start));

    if (!meta.tutorialDone) {
      tutorial.active = true;
      tutorial.step = 0;
      renderAll();
    }
  }

  function createEnemy(floor, isBoss) {
    const scale = 1 + (floor - 1) * 0.52 + state.step * 0.08;
    const cdBonus = hasRelic('hourglass') ? 1 : 0;
    const bIdx = ((floor - 1) % 3) + 1;

    if (isBoss) {
      if (bIdx === 2) {
        return {
          type: 'boss_plague', name: 'Доктор Мора',
          hp: Math.round(115 * scale), maxHp: Math.round(115 * scale),
          dmg: Math.round(14 * scale), poison: 0, cd: 7 + cdBonus, maxCd: 7 + cdBonus,
          gold: Math.round(58 * scale), special: 'web',
          taunt: '«Мои сети и чума заберут тебя!»'
        };
      }
      if (bIdx === 3) {
        return {
          type: 'boss_lich', name: 'Архилич Бездны',
          hp: Math.round(128 * scale), maxHp: Math.round(128 * scale),
          dmg: Math.round(16 * scale), poison: 0, cd: 7 + cdBonus, maxCd: 7 + cdBonus,
          gold: Math.round(70 * scale), special: 'torch',
          taunt: '«Погаси свой жалкий огонёк!»'
        };
      }
      return {
        type: 'boss_knight', name: 'Рыцарь Праха',
        hp: Math.round(105 * scale), maxHp: Math.round(105 * scale),
        dmg: Math.round(14 * scale), poison: 0, cd: 7 + cdBonus, maxCd: 7 + cdBonus,
        gold: Math.round(52 * scale), special: null,
        taunt: '«Преклони колени перед прахом!»'
      };
    }

    let pool;
    if (bIdx === 2) {
      pool = [
        { type: 'rat', name: 'Чумная Крыса', hp: 31, dmg: 8, maxCd: 5, gold: 15, taunt: '«Пи-и-ск!»' },
        { type: 'spider', name: 'Ткач Сводов', hp: 36, dmg: 9, maxCd: 5, gold: 17, special: 'web', taunt: '«Шшш… в паутину!»' },
        { type: 'alchemist', name: 'Безумный Алхимик', hp: 40, dmg: 10, maxCd: 6, gold: 19, taunt: '«Попробуй мой отвар!»' },
        { type: 'warden', name: 'Страж Чумы', hp: 48, dmg: 12, maxCd: 6, gold: 22, taunt: '«Никто не выйдет!»' }
      ];
    } else if (bIdx === 3) {
      pool = [
        { type: 'shade', name: 'Тень Бездны', hp: 35, dmg: 10, maxCd: 5, gold: 18, special: 'torch', taunt: '«Свет умрёт…»' },
        { type: 'fanatic', name: 'Фанатик', hp: 40, dmg: 11, maxCd: 5, gold: 20, taunt: '«Во имя Архилича!»' },
        { type: 'acolyte', name: 'Костяной Адепт', hp: 44, dmg: 11, maxCd: 6, gold: 21, taunt: '«Прах к праху!»' },
        { type: 'executioner', name: 'Палач Бездны', hp: 52, dmg: 13, maxCd: 6, gold: 24, taunt: '«Голову на плаху!»' }
      ];
    } else {
      pool = [
        { type: 'cultist', name: 'Культист', hp: 30, dmg: 8, maxCd: 5, gold: 14, taunt: '«Прими дар бездны!»' },
        { type: 'ghoul', name: 'Упырь', hp: 33, dmg: 9, maxCd: 5, gold: 16, taunt: '«Ррр-гхх!»' },
        { type: 'spearman', name: 'Скелет-страж', hp: 38, dmg: 9, maxCd: 6, gold: 15, taunt: '«Кости жаждут крови…»' },
        { type: 'executioner', name: 'Костяной Палач', hp: 46, dmg: 12, maxCd: 6, gold: 20, taunt: '«Голову на плаху!»' }
      ];
    }
    const e = pickRand(pool);
    return {
      ...e,
      hp: Math.round(e.hp * scale), maxHp: Math.round(e.hp * scale),
      dmg: Math.round(e.dmg * scale), poison: 0,
      cd: e.maxCd + cdBonus, maxCd: e.maxCd + cdBonus,
      gold: Math.round(e.gold * scale)
    };
  }

  function createCurio(type) {
    if (type === 'chest') return { type, name: 'Окованный Саркофаг', reqChain: 'attack', reqLvl: 2 };
    if (type === 'altar') return { type, name: 'Кровавый Алтарь', reqChain: 'light', reqLvl: 2 };
    if (type === 'trap') return { type, name: 'Шипастая Ловушка', reqChain: 'attack', reqLvl: 1 };
    if (type === 'campfire') return { type, name: 'Потухший Костёр', reqChain: 'light', reqLvl: 1 };
    const reqChain = pickRand(['attack', 'heal', 'light']);
    const reqLvl = Math.random() < 0.55 ? 2 : 3;
    const reqName = getItemInfo(reqChain, reqLvl).name;
    return {
      type: 'merchant', name: 'Чумной Старьёвщик',
      reqChain, reqLvl, reqName,
      rewardGold: reqLvl === 2 ? 35 : 65
    };
  }

  function spawnWebbedCells(count) {
    const empties = [];
    for (let i = 0; i < BOARD_CELLS; i++) {
      if (!GEN_SLOTS[i] && !state.board[i] && !state.shadowed[i]) empties.push(i);
    }
    for (let k = 0; k < count && empties.length > 0; k++) {
      const rIdx = Math.floor(Math.random() * empties.length);
      const cell = empties.splice(rIdx, 1)[0];
      const chain = pickRand(['attack', 'heal', 'light']);
      state.board[cell] = { chain, lvl: 2, webbed: true };
    }
  }

  function enterRoom(stepIdx, trackIdx) {
    state.step = stepIdx;
    state.track = trackIdx;
    state.visited[`${stepIdx}_${trackIdx}`] = true;
    state.selectedIdx = null;

    if (state.floor > meta.bestFloor) {
      meta.bestFloor = state.floor;
      saveMeta();
    }

    const colArr = state.mapNodes[stepIdx] || [{ type: 'battle' }];
    const node = colArr[trackIdx] || colArr[0];
    const roomType = node.type;

    const heroSlot = $('hero-slot');
    const heroSpr = $('hero-sprite');
    if (heroSlot) heroSlot.classList.remove('walk-to-left', 'walk-to-right');
    if (heroSpr) heroSpr.classList.remove('face-left', 'walking');

    if (roomType === 'battle' || roomType === 'boss') {
      state.roomState = 'battle';
      state.curio = null;
      state.enemy = createEnemy(state.floor, roomType === 'boss');
      if (hasRelic('amulet')) state.armor += 4;
      if (state.floor >= 2 && stepIdx > 0) spawnWebbedCells(state.floor >= 3 ? 2 : 1);
      if (state.torch < 35) applyShadows(state.torch === 0 ? 3 : 2);
      if (roomType === 'boss') {
        sfx.horn();
        setTimeout(() => sayComic('right', state.enemy ? state.enemy.taunt : '', 'dark-bubble'), 350);
      } else if (Math.random() < 0.45) {
        setTimeout(() => sayComic('right', state.enemy ? state.enemy.taunt : '', 'dark-bubble'), 380);
      }
    } else {
      state.roomState = 'curio';
      state.enemy = null;
      state.curio = createCurio(roomType);
      if (roomType === 'campfire') clearAllShadows(true);
      if (roomType === 'merchant') setTimeout(() => sayComic('right', '«Есть товар на обмен?»'), 350);
    }

    const rightSpr = $('right-sprite');
    if (rightSpr) {
      rightSpr.classList.remove('slide-in');
      void rightSpr.offsetWidth;
      rightSpr.classList.add('slide-in');
    }
    renderAll();
  }

  function markRoomCleared() {
    state.roomState = 'cleared';
    state.enemy = null;
    state.curio = null;
    state.selectedIdx = null;
    renderAll();
  }

  function chooseArchway(side) {
    if (state.busy || state.roomState !== 'cleared') return;
    const myToken = runToken;
    state.busy = true;
    state.roomState = 'walking';

    const heroSlot = $('hero-slot');
    const heroSpr = $('hero-sprite');
    const bg = $('parallax-bg');
    const fade = $('stage-fade');

    if (heroSpr) heroSpr.classList.add('walking');
    if (side === 'left') {
      if (heroSpr) heroSpr.classList.add('face-left');
      if (heroSlot) heroSlot.classList.add('walk-to-left');
      if (bg) bg.classList.add('walk-left');
    } else {
      if (heroSlot) heroSlot.classList.add('walk-to-right');
      if (bg) bg.classList.add('walk-right');
    }

    sfx.step();
    setTimeout(() => sfx.step(), 220);
    setTimeout(() => { if (myToken === runToken && fade) fade.classList.add('on'); }, 320);

    setTimeout(() => {
      if (myToken !== runToken) return;
      if (bg) bg.classList.remove('walk-left', 'walk-right');
      state.busy = false;

      const eGain = 6 + (hasRelic('vial') ? 4 : 0);
      state.energy = Math.min(state.maxEnergy, state.energy + eGain);
      setTorch(state.torch - 8);
      if (state.torch <= 30 && Math.random() < 0.65) {
        setTimeout(() => sayComic('hero', pickRand(CLASSES[state.cls].lines.lowTorch)), 420);
      }

      if (state.step >= 7) {
        state.floor += 1;
        generateDungeonMap();
        enterRoom(0, 0);
        setTimeout(() => sayComic('hero', `«Этаж ${state.floor}. Глубже во тьму…»`), 400);
      } else {
        const nextStep = state.step + 1;
        const nextTrack = nextStep === 7 ? 0 : (side === 'left' ? 0 : 1);
        enterRoom(nextStep, nextTrack);
      }

      setTimeout(() => { if (fade) fade.classList.remove('on'); }, 100);
    }, 560);
  }

  function tickEnemyCountdown(ticks = 1) {
    if (state.roomState !== 'battle' || !state.enemy || state.enemy.hp <= 0) return;
    state.enemy.cd = Math.max(0, state.enemy.cd - ticks);
    renderScene();
    if (state.enemy.cd <= 0) enemyTurn();
  }

  function sayComic(side, text, styleClass = '') {
    if (!text) return;
    const slot = $(side === 'hero' ? 'hero-slot' : 'right-slot');
    if (!slot) return;
    slot.querySelectorAll('.comic-bubble').forEach(b => b.remove());
    const b = document.createElement('div');
    b.className = 'comic-bubble ' + styleClass;
    b.textContent = text;
    slot.appendChild(b);
    setTimeout(() => b.remove(), 2450);
  }

  // --- TUTORIAL LOGIC ---
  function advanceTutorial(nextStep) {
    if (!tutorial.active) return;
    tutorial.step = nextStep;
    renderAll();
  }

  function finishTutorial() {
    tutorial.active = false;
    meta.tutorialDone = true;
    saveMeta();
    renderAll();
  }

  function findFirstMergePair() {
    for (let i = 0; i < BOARD_CELLS; i++) {
      if (GEN_SLOTS[i] || !state.board[i] || state.board[i].webbed || state.shadowed[i]) continue;
      for (let j = i + 1; j < BOARD_CELLS; j++) {
        if (GEN_SLOTS[j] || !state.board[j] || state.board[j].webbed || state.shadowed[j]) continue;
        if (state.board[i].chain === state.board[j].chain && state.board[i].lvl === state.board[j].lvl && state.board[i].lvl < getMaxLvl(state.board[i].chain)) {
          return [i, j];
        }
      }
    }
    return [];
  }

  function renderTutorial() {
    const banner = $('tut-banner');
    const rightSlot = $('right-slot');
    const cdBox = $('enemy-countdown');
    if (!banner) return;

    if (rightSlot) rightSlot.classList.remove('tut-highlight');
    if (cdBox) cdBox.classList.remove('tut-highlight');

    if (!tutorial.active || !state.inRun) {
      banner.classList.remove('show');
      return;
    }
    const s = TUTORIAL_STEPS[tutorial.step];
    if (!s) {
      finishTutorial();
      return;
    }
    $('tut-step-badge').textContent = `${tutorial.step + 1}/4`;
    $('tut-text').textContent = s.text;
    $('tut-ok').style.display = tutorial.step === 3 ? 'inline-block' : 'none';
    banner.classList.add('show');

    if (tutorial.step === 1 && rightSlot && state.roomState === 'battle') rightSlot.classList.add('tut-highlight');
    if (tutorial.step === 3 && cdBox && state.roomState === 'battle') cdBox.classList.add('tut-highlight');
  }

  // --- MERGE & GENERATOR LOGIC ---
  function getItemInfo(chain, lvl) {
    if (chain === 'attack') {
      const items = CLASSES[sanitizeClassId(state.cls)].items;
      return items[Math.max(0, Math.min(items.length - 1, lvl - 1))];
    }
    const arr = COMMON_CHAINS[chain] || COMMON_CHAINS.heal;
    return arr[Math.max(0, Math.min(arr.length - 1, lvl - 1))];
  }

  function spawnFromGenerator(chain, tileIdx) {
    if (state.busy) return;

    if (state.roomState === 'cleared') {
      sfx.locked();
      const tile = document.querySelector(`.tile[data-idx="${tileIdx}"]`);
      if (tile) {
        tile.classList.remove('shake-lock');
        void tile.offsetWidth;
        tile.classList.add('shake-lock');
      }
      sayComic('hero', pickRand(CLASSES[state.cls].lines.locked));
      return;
    }

    if (state.energy < 1) {
      sayComic('hero', '«Нет сил! Переведи дух.»');
      renderHUD();
      return;
    }

    const empties = [];
    for (let i = 0; i < BOARD_CELLS; i++) {
      if (!GEN_SLOTS[i] && !state.board[i] && !state.shadowed[i]) empties.push(i);
    }
    if (empties.length === 0) {
      sayComic('hero', '«Нет свободных клеток! Соедини предметы или разгони тьму.»');
      return;
    }

    state.energy -= 1;
    if (state.roomState === 'curio') {
      setTorch(state.torch - 3);
    }

    // 18% Side-drop chance (Shield / Holy Salt / Ancient Coin)
    let spawnChain = chain;
    if (Math.random() < 0.18) {
      if (chain === 'attack') spawnChain = 'shield';
      else if (chain === 'heal') spawnChain = 'salt';
      else if (chain === 'light') spawnChain = 'coin';
    }

    const lvl2Chance = meta.up.smith * 0.08;
    const spawnLvl = Math.random() < lvl2Chance ? 2 : 1;

    const idx = pickRand(empties);
    state.board[idx] = { chain: spawnChain, lvl: spawnLvl, pop: true };
    state.selectedIdx = idx;
    sfx.spawn();
    renderAll();
    setTimeout(() => { if (state.board[idx]) state.board[idx].pop = false; }, 340);

    if (tutorial.active && tutorial.step === 2) advanceTutorial(3);
    tickEnemyCountdown(1);
  }

  function mergeOrMove(fromIdx, toIdx) {
    if (fromIdx === toIdx || GEN_SLOTS[toIdx] || state.shadowed[fromIdx] || state.shadowed[toIdx]) {
      renderBoard();
      return;
    }
    const src = state.board[fromIdx];
    const dst = state.board[toIdx];
    if (!src || src.webbed) {
      renderBoard();
      return;
    }

    // Dragging any Light item onto a Webbed tile burns away the web (0 ticks!)
    if (src.chain === 'light' && dst && dst.webbed) {
      state.board[fromIdx] = null;
      dst.webbed = false;
      dst.pop = true;
      state.selectedIdx = toIdx;
      sfx.torch();
      triggerTorchFlare();
      spawnSparks(toIdx, '#ff9d2e');
      spawnFloat('ПАУТИНА СОЖЖЕНА!', '50%', '30%', '#ff9d2e', false);
      renderAll();
      setTimeout(() => { if (state.board[toIdx]) state.board[toIdx].pop = false; }, 340);
      return;
    }

    if (dst && dst.chain === src.chain && dst.lvl === src.lvl && src.lvl < getMaxLvl(src.chain)) {
      const newLvl = src.lvl + 1;
      state.board[toIdx] = { chain: src.chain, lvl: newLvl, pop: true, webbed: false };
      state.board[fromIdx] = null;
      state.selectedIdx = toIdx;
      sfx.merge(newLvl);
      spawnSparks(toIdx);

      if (hasRelic('fang') && newLvl >= 3) {
        state.heroHp = Math.min(state.heroMaxHp, state.heroHp + 3);
        spawnFloat('+3 HP', '24%', '40%', '#4cc462', false);
      }

      if (src.chain === 'attack') {
        if (state.cls === 'crusader' && newLvl >= 3) {
          const gain = newLvl === 3 ? 3 : newLvl === 4 ? 5 : 8;
          state.armor += gain;
          spawnFloat(`+${gain} БРОНЯ`, '26%', '26%', '#7e96b5', false);
          sayComic('hero', pickRand(CLASSES.crusader.lines.passive));
        } else if (state.cls === 'plague' && state.roomState === 'battle' && state.enemy && state.enemy.hp > 0) {
          if (state.enemy.poison > 0) {
            const pDmg = state.enemy.poison;
            state.enemy.hp = Math.max(0, state.enemy.hp - pDmg);
            sfx.poison();
            spawnFloat(`ЯД -${pDmg}`, '74%', '26%', '#4cc462', false);
          } else {
            state.enemy.hp = Math.max(0, state.enemy.hp - 2);
            state.enemy.poison += 1;
            sfx.poison();
            spawnFloat('-2 · ЯД+1', '74%', '26%', '#4cc462', false);
          }
          sayComic('hero', pickRand(CLASSES.plague.lines.passive));
          if (state.enemy.hp <= 0) {
            handleEnemyDeath();
            renderAll();
            setTimeout(() => { if (state.board[toIdx]) state.board[toIdx].pop = false; }, 340);
            if (tutorial.active && tutorial.step === 0) advanceTutorial(1);
            return;
          }
        }
      }

      if (newLvl >= 4 && Math.random() < 0.7) {
        sayComic('hero', pickRand(CLASSES[state.cls].lines.mergeHigh));
      }

      renderAll();
      setTimeout(() => { if (state.board[toIdx]) state.board[toIdx].pop = false; }, 340);

      if (tutorial.active && tutorial.step === 0) advanceTutorial(1);
      // Merging does NOT tick the enemy countdown!
    } else if (!dst || !dst.webbed) {
      state.board[toIdx] = src;
      state.board[fromIdx] = dst;
      state.selectedIdx = toIdx;
      renderBoard();
    } else {
      renderBoard();
    }
  }

  function applyItem(idx, targetSide = 'auto') {
    if (state.busy || state.shadowed[idx]) {
      renderBoard();
      return;
    }
    const item = state.board[idx];
    if (!item || item.webbed) {
      renderBoard();
      return;
    }

    if (targetSide === 'right' && state.roomState === 'curio' && state.curio) {
      if (handleCurioDrop(idx, item)) return;
      sfx.locked();
      sayComic('hero', '«Этот предмет сюда не подходит.»');
      renderBoard();
      return;
    }

    if (item.chain === 'attack') {
      if (targetSide === 'hero') {
        renderBoard();
        return;
      }
      if (state.roomState === 'curio' && state.curio) {
        if (handleCurioDrop(idx, item)) return;
      }
      if (state.roomState !== 'battle' || !state.enemy) {
        sayComic('hero', '«Здесь не в кого бить.»');
        renderBoard();
        return;
      }
      state.board[idx] = null;
      state.selectedIdx = null;
      if (tutorial.active && tutorial.step === 1) advanceTutorial(2);
      performAttack(item);
    } else if (item.chain === 'heal') {
      const info = getItemInfo('heal', item.lvl);
      state.board[idx] = null;
      state.selectedIdx = null;
      state.heroHp = Math.min(state.heroMaxHp, state.heroHp + info.hp);
      state.stress = Math.max(0, state.stress - info.stress);
      sfx.heal();
      spawnFloat(`+${info.hp} HP`, '26%', '34%', '#4cc462', false);
      renderAll();
      tickEnemyCountdown(1);
    } else if (item.chain === 'light') {
      const info = getItemInfo('light', item.lvl);
      state.board[idx] = null;
      state.selectedIdx = null;
      triggerTorchFlare();

      if (state.cls === 'necromancer') {
        state.energy = Math.min(state.maxEnergy, state.energy + 6);
        state.critGuaranteed = true;
        clearAllShadows(true);
        sfx.eldritch();
        spawnFloat('+6 ЭНЕРГ · КРИТ ×2!', '26%', '30%', '#9459ff', false);
        sayComic('hero', pickRand(CLASSES.necromancer.lines.passive), 'eldritch-bubble');
      } else {
        setTorch(state.torch + info.light);
        state.stress = Math.max(0, state.stress - info.stress);
        clearAllShadows(true);
        sfx.torch();

        if (state.roomState === 'battle' && state.enemy && state.enemy.hp > 0) {
          const push = item.lvl >= 3 ? 2 : 1;
          state.enemy.cd = Math.min(state.enemy.maxCd + 2, state.enemy.cd + push);
          const rightSpr = $('right-sprite');
          if (rightSpr) {
            rightSpr.classList.add('flinch-light');
            setTimeout(() => rightSpr.classList.remove('flinch-light'), 260);
          }
          spawnFloat(`+${push} ТИК · +${info.light}% СВЕТ`, '46%', '30%', '#ff9d2e', false);
        } else {
          spawnFloat(`+${info.light}% СВЕТ`, '26%', '34%', '#e88b2e', false);
        }
      }
      renderAll();
      // Light items do NOT tick the enemy countdown!
    } else if (item.chain === 'shield') {
      const info = getItemInfo('shield', item.lvl);
      state.board[idx] = null;
      state.selectedIdx = null;
      state.armor += info.armor;
      sfx.merge(3);
      if (state.roomState === 'battle' && state.enemy && state.enemy.hp > 0) {
        state.enemy.cd = Math.min(state.enemy.maxCd + 2, state.enemy.cd + info.push);
        spawnFloat(`+${info.armor} БР · +${info.push} ТИК`, '26%', '30%', '#7e96b5', false);
      } else {
        spawnFloat(`+${info.armor} БРОНЯ`, '26%', '30%', '#7e96b5', false);
      }
      renderAll();
      // Shield pushes enemy back and does NOT tick enemy countdown!
    } else if (item.chain === 'salt') {
      const info = getItemInfo('salt', item.lvl);
      state.board[idx] = null;
      state.selectedIdx = null;
      state.stress = Math.max(0, state.stress - info.stress);
      sfx.heal();
      spawnFloat(`-${info.stress} СТРЕСС`, '26%', '30%', '#a3d5ff', false);
      if (state.roomState === 'battle' && state.enemy && state.enemy.hp > 0) {
        const d = Math.round(info.dmg * getDmgMult());
        state.enemy.hp = Math.max(0, state.enemy.hp - d);
        spawnFloat(`-${d}`, '72%', '34%', '#a3d5ff', false);
        if (state.enemy.hp <= 0) {
          handleEnemyDeath();
          renderAll();
          return;
        }
      }
      renderAll();
      tickEnemyCountdown(1);
    } else if (item.chain === 'coin') {
      const info = getItemInfo('coin', item.lvl);
      state.board[idx] = null;
      state.selectedIdx = null;
      const g = Math.round(info.gold * getGoldMult());
      meta.gold += g; saveMeta();
      sfx.coin();
      spawnFloat(`+${g} ЗОЛ.`, '50%', '34%', '#d9a44a', true);
      renderAll();
      // Collecting coin does NOT tick enemy countdown!
    }
  }

  function handleCurioDrop(idx, item) {
    const c = state.curio;
    if (!c) return false;
    const gMult = getGoldMult();

    if (c.type === 'chest' && item.chain === 'attack' && item.lvl >= 2) {
      state.board[idx] = null; state.selectedIdx = null;
      const gold = Math.round((18 + item.lvl * 12 + state.floor * 7) * gMult);
      meta.gold += gold; saveMeta();
      sfx.coin();
      spawnFloat(`+${gold} ЗОЛ.`, '72%', '34%', '#d9a44a', true);
      dropBonusLoot(2);
      sayComic('hero', '«Замок поддался! Неплохая добыча.»');
      markRoomCleared();
      return true;
    }
    if (c.type === 'altar' && item.chain === 'light' && item.lvl >= 2) {
      state.board[idx] = null; state.selectedIdx = null;
      const gold = Math.round(24 * gMult);
      meta.gold += gold; saveMeta();
      state.stress = Math.max(0, state.stress - 35);
      setTorch(100);
      clearAllShadows(true);
      triggerTorchFlare();
      sfx.torch();
      spawnFloat(`-35 СТРЕСС · +${gold}`, '26%', '30%', '#e88b2e', false);
      sayComic('hero', '«Огонь очистил этот алтарь.»');
      markRoomCleared();
      return true;
    }
    if (c.type === 'trap' && (item.chain === 'attack' || item.chain === 'light')) {
      state.board[idx] = null; state.selectedIdx = null;
      const gold = Math.round((18 + state.floor * 5) * gMult);
      meta.gold += gold; saveMeta();
      state.stress = Math.max(0, state.stress - 10);
      sfx.coin();
      spawnFloat(`ОБЕЗВРЕЖЕНО +${gold}`, '72%', '34%', '#4cc462', false);
      sayComic('hero', '«Пружина сломана. Путь чист.»');
      markRoomCleared();
      return true;
    }
    if (c.type === 'merchant' && item.chain === c.reqChain && item.lvl >= c.reqLvl) {
      state.board[idx] = null; state.selectedIdx = null;
      const bonus = item.lvl > c.reqLvl ? 20 : 0;
      const gold = Math.round((c.rewardGold + bonus) * gMult);
      meta.gold += gold; saveMeta();
      state.energy = state.maxEnergy;
      sfx.coin();
      spawnFloat(`+${gold} ЗОЛ · ЭНЕРГ`, '72%', '34%', '#d9a44a', true);
      sayComic('right', '«Отличная сделка, путник! Забирай мешок.»');
      markRoomCleared();
      return true;
    }
    if (c.type === 'campfire' && item.chain === 'light') {
      state.board[idx] = null; state.selectedIdx = null;
      const healAmt = Math.round(state.heroMaxHp * 0.45);
      state.heroHp = Math.min(state.heroMaxHp, state.heroHp + healAmt);
      state.stress = Math.max(0, state.stress - 35);
      state.energy = Math.min(state.maxEnergy, state.energy + 12);
      setTorch(state.torch + 35);
      clearAllShadows(true);
      triggerTorchFlare();
      sfx.torch();
      spawnFloat(`+${healAmt} HP · +12 ЭНЕРГ`, '26%', '30%', '#e88b2e', false);
      sayComic('hero', pickRand(CLASSES[state.cls].lines.camp));
      markRoomCleared();
      return true;
    }
    return false;
  }

  // --- COMBAT EXECUTION ---
  function performAttack(item) {
    const myToken = runToken;
    state.busy = true;
    const info = getItemInfo('attack', item.lvl);
    let dmg = info.dmg * getDmgMult();
    let critChance = 0.08 + (state.torch > 65 ? 0.15 : 0) + (hasRelic('heart') ? 0.15 : 0);

    if (state.resolveBuff && state.resolveBuff.type === 'virtue') {
      dmg *= 1.55;
      state.resolveBuff.charges -= 1;
      if (state.resolveBuff.charges <= 0) state.resolveBuff = null;
    } else if (state.resolveBuff && state.resolveBuff.type === 'panic') {
      dmg *= 0.8;
      state.resolveBuff.charges -= 1;
      if (state.resolveBuff.charges <= 0) state.resolveBuff = null;
    }

    const isCrit = state.critGuaranteed || Math.random() < critChance;
    if (isCrit) {
      dmg *= state.cls === 'necromancer' && state.critGuaranteed ? 2.0 : 1.65;
      state.critGuaranteed = false;
    }
    dmg = Math.round(dmg);

    const heroSpr = $('hero-sprite');
    const rightSpr = $('right-sprite');
    const stage = $('corridor-stage');
    const slash = $('slash-fx');

    state.heroPose = 'atk';
    if (heroSpr) {
      heroSpr.innerHTML = getHeroSVG(state.cls, 'atk');
      heroSpr.classList.add('lunge-right');
    }
    if (stage) stage.classList.add('zoom-hit');
    if (state.cls === 'plague') sfx.poison();
    else if (state.cls === 'necromancer') sfx.eldritch();
    else sfx.slash(isCrit);

    setTimeout(() => {
      if (myToken !== runToken) return;
      if (slash) {
        slash.classList.remove('active');
        void slash.offsetWidth;
        slash.classList.add('active');
      }
      if (rightSpr) rightSpr.classList.add('hit-white');
      const appEl = $('app');
      if (appEl) appEl.classList.add('shake-screen');

      if (state.enemy) {
        state.enemy.hp = Math.max(0, state.enemy.hp - dmg);
        if (state.cls === 'plague' && info.poison) {
          state.enemy.poison += info.poison;
        }
      }
      if (state.cls === 'necromancer' && dmg > 0) {
        const vamp = Math.max(1, Math.round(dmg * 0.25));
        state.heroHp = Math.min(state.heroMaxHp, state.heroHp + vamp);
        spawnFloat(`+${vamp} HP`, '26%', '26%', '#9459ff', false);
      }
      spawnFloat(isCrit ? `КРИТ -${dmg}` : `-${dmg}`, '72%', '34%', isCrit ? '#d9a44a' : '#e33e3e', isCrit);
      if (isCrit) sayComic('hero', pickRand(CLASSES[state.cls].lines.crit));
      renderScene();
    }, 90);

    setTimeout(() => {
      if (myToken !== runToken) return;
      state.heroPose = 'idle';
      if (heroSpr) heroSpr.classList.remove('lunge-right');
      if (rightSpr) rightSpr.classList.remove('hit-white');
      if (stage) stage.classList.remove('zoom-hit');
      const appEl = $('app');
      if (appEl) appEl.classList.remove('shake-screen');
      state.busy = false;

      if (state.enemy && state.enemy.hp <= 0) {
        handleEnemyDeath();
        renderAll();
        return;
      }
      tickEnemyCountdown(1);
      renderAll();
    }, 330);
  }

  function enemyTurn() {
    const e = state.enemy;
    if (!e || e.hp <= 0) return;

    if (e.poison > 0) {
      const pDmg = e.poison;
      e.hp = Math.max(0, e.hp - pDmg);
      const decay = Math.max(2, Math.round(e.poison * 0.35));
      e.poison = Math.max(0, e.poison - decay);
      sfx.poison();
      spawnFloat(`ЯД -${pDmg}`, '72%', '22%', '#4cc462', false);
      if (e.hp <= 0) {
        handleEnemyDeath();
        renderAll();
        return;
      }
    }

    const myToken = runToken;
    state.busy = true;
    e.cd = e.maxCd;

    const lowLight = state.torch < 35;
    const highLight = state.torch > 65;
    const dmgMult = lowLight ? 1.28 : 1.0;
    const stressMult = highLight ? 0.75 : lowLight ? 1.45 : 1.0;

    let rawDmg = Math.round(e.dmg * dmgMult);
    const blocked = Math.min(state.armor, rawDmg);
    state.armor -= blocked;
    const finalDmg = rawDmg - blocked;
    const stressGain = Math.round((e.type.startsWith('boss') ? 16 : 10) * stressMult);

    const rightSpr = $('right-sprite');
    const heroSpr = $('hero-sprite');
    const flash = $('damage-flash');

    state.enemyPose = 'atk';
    if (rightSpr) {
      rightSpr.innerHTML = getEnemySVG(e.type, 'atk');
      rightSpr.classList.add('lunge-left');
    }
    sfx.hit();

    setTimeout(() => {
      if (myToken !== runToken) return;
      if (heroSpr) heroSpr.classList.add('hit-red');
      if (flash) flash.classList.add('on');
      const appEl = $('app');
      if (appEl) appEl.classList.add('shake-screen');

      state.heroHp = Math.max(0, state.heroHp - finalDmg);
      state.stress = Math.min(100, state.stress + stressGain);
      if (blocked > 0) spawnFloat(`БЛОК ${blocked}`, '26%', '20%', '#7e96b5', false);
      if (finalDmg > 0) spawnFloat(`-${finalDmg}`, '26%', '34%', '#e33e3e', lowLight);

      if (e.special === 'web') spawnWebbedCells(1);
      if (e.special === 'torch') setTorch(state.torch - 12);
      if (state.torch < 35) applyShadows(state.torch === 0 ? 3 : 2);
      renderAll();
    }, 90);

    setTimeout(() => {
      if (myToken !== runToken) return;
      state.enemyPose = 'idle';
      if (rightSpr) {
        rightSpr.classList.remove('lunge-left');
        if (state.enemy) rightSpr.innerHTML = getEnemySVG(state.enemy.type, 'idle');
      }
      if (heroSpr) heroSpr.classList.remove('hit-red');
      if (flash) flash.classList.remove('on');
      const appEl = $('app');
      if (appEl) appEl.classList.remove('shake-screen');
      state.busy = false;

      if (state.heroHp <= 0) openEndModal();
      else if (state.stress >= 100) triggerResolveTest();
      else if (state.stress >= 70) {
        sfx.heartbeat();
        if (Math.random() < 0.5) sayComic('hero', pickRand(CLASSES[state.cls].lines.highStress));
      }
    }, 340);
  }

  function handleEnemyDeath() {
    const e = state.enemy;
    if (!e) return;
    const reward = Math.round(e.gold * getGoldMult());
    meta.gold += reward; saveMeta();
    state.energy = Math.min(state.maxEnergy, state.energy + 4);
    sfx.coin();
    spawnFloat(`+${reward} ЗОЛ.`, '72%', '34%', '#d9a44a', true);

    if (e.type.startsWith('boss')) {
      state.lastBossGold = reward;
      state.bossAdDoubled = false;
      dropBonusLoot(3);
      sayComic('hero', '«Босс пал! Впереди новый путь!»');
      markRoomCleared();

      const myToken = runToken;
      if (state.floor === 3 && !meta.campaignCleared) {
        meta.campaignCleared = true;
        meta.gold += 80;
        saveMeta();
        setTimeout(() => {
          if (myToken !== runToken) return;
          const vm = $('modal-victory');
          if (vm) vm.classList.add('open');
        }, 380);
      } else {
        setTimeout(() => {
          if (myToken !== runToken) return;
          openBossTrophyModal();
        }, 360);
      }
    } else {
      markRoomCleared();
    }
  }

  function openBossTrophyModal() {
    const modal = $('modal-trophy');
    const cards = $('trophy-cards');
    const sub = $('trophy-sub');
    const adBtn = $('btn-ad-double-boss');
    if (!modal || !cards) return;

    cards.innerHTML = '';
    const avail = Object.keys(RELICS).filter(id => !state.relics.includes(id));

    if (state.relics.length >= 3 || avail.length === 0) {
      if (sub) sub.textContent = 'Все 3 слота реликвий заполнены! Забери трофейное золото:';
      const btn = document.createElement('button');
      btn.className = 'btn-primary';
      btn.textContent = 'Забрать +45 золота';
      btn.addEventListener('click', () => {
        meta.gold += 45; saveMeta();
        sfx.coin();
        modal.classList.remove('open');
        renderAll();
      });
      cards.appendChild(btn);
    } else {
      if (sub) sub.textContent = 'Выбери 1 из 3 реликвий на весь спуск:';
      const shuffled = avail.sort(() => Math.random() - 0.5).slice(0, 3);
      shuffled.forEach(id => {
        const r = RELICS[id];
        const card = document.createElement('button');
        card.className = 'trophy-card';
        card.innerHTML = `<div class="trophy-ico">${getRelicSVG(id)}</div>
          <div class="class-info"><h3>${r.name}</h3><p>${r.desc}</p></div>`;
        card.addEventListener('click', () => {
          state.relics.push(id);
          if (id === 'monk' && state.torch < 35) setTorch(35);
          sfx.merge(4);
          modal.classList.remove('open');
          renderAll();
        });
        cards.appendChild(card);
      });
    }

    if (adBtn) {
      adBtn.disabled = state.bossAdDoubled;
      adBtn.textContent = state.bossAdDoubled
        ? 'Золото за босса удвоено ✓'
        : `Удвоить золото (+${state.lastBossGold} зол. · Реклама)`;
    }
    modal.classList.add('open');
  }

  function triggerResolveTest() {
    sfx.horn();
    const virtue = Math.random() < 0.30;
    const t = $('resolve-title');
    const d = $('resolve-desc');
    if (virtue) {
      state.stress = 30;
      state.resolveBuff = { type: 'virtue', charges: 2 };
      if (t) { t.textContent = 'ЖЕЛЕЗНАЯ ВОЛЯ!'; t.style.color = 'var(--gold)'; }
      if (d) d.textContent = 'Рассудок выстоял! Стресс снижен до 30%, а следующие 2 удара наносят +55% урона.';
    } else {
      state.stress = 65;
      state.resolveBuff = { type: 'panic', charges: 2 };
      if (t) { t.textContent = 'ПАНИКА!'; t.style.color = 'var(--crimson-bright)'; }
      if (d) d.textContent = 'Ужас сковал разум. Стресс снижен до 65%, но следующие 2 удара слабее на 20%.';
    }
    const rm = $('modal-resolve');
    if (rm) rm.classList.add('open');
    renderAll();
  }

  function openEndModal() {
    sfx.horn();
    const desc = $('end-desc');
    if (desc) desc.textContent = `Ты дошёл до Этажа ${state.floor}, Комнаты ${state.step + 1}. Всё золото (${meta.gold}) и улучшения Лагеря сохранены.`;
    const revBtn = $('btn-end-revive');
    if (revBtn) {
      revBtn.style.display = state.revivedThisRun ? 'none' : 'block';
    }
    const em = $('modal-end');
    if (em) em.classList.add('open');
  }

  // --- FX ---
  function spawnFloat(text, left, top, color, isCrit) {
    const stage = $('corridor-stage');
    if (!stage) return;
    const el = document.createElement('div');
    el.className = 'float-num' + (isCrit ? ' crit' : '');
    el.textContent = text;
    el.style.left = left;
    el.style.top = top;
    el.style.color = color;
    stage.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function spawnSparks(idx, color = '#d9a44a') {
    const tile = document.querySelector(`.tile[data-idx="${idx}"]`);
    if (!tile) return;
    const r = tile.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 10; i++) {
      const sp = document.createElement('div');
      sp.className = 'spark';
      sp.style.background = color;
      const ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
      const dist = 20 + Math.random() * 24;
      sp.style.left = `${cx}px`; sp.style.top = `${cy}px`;
      sp.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      sp.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 430);
    }
  }

  // --- RENDERING ---
  function renderTorchVisuals() {
    const t = state.torch;
    const vig = $('torch-vignette');
    const aura = $('hero-torch-aura');
    const holder = $('hero-torch-holder');
    const flame = $('hero-torch-flame');
    const heroSpr = $('hero-sprite');

    if (vig) {
      vig.classList.toggle('torch-low', t < 35 && t > 0);
      vig.classList.toggle('torch-dead', t === 0);
      vig.style.opacity = (0.26 + (1 - t / 100) * 0.74).toFixed(2);
    }

    if (aura) {
      const scale = t === 0 ? 0.1 : (0.38 + (t / 100) * 0.78);
      aura.style.opacity = t === 0 ? '0' : (0.12 + (t / 100) * 0.85).toFixed(2);
      aura.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(2)})`;
    }

    if (holder) {
      holder.classList.toggle('torch-dead', t === 0);
      holder.style.filter = t > 65
        ? 'drop-shadow(0 0 11px rgba(255, 180, 60, 0.9))'
        : t >= 35
        ? 'drop-shadow(0 0 6px rgba(232, 139, 46, 0.55))'
        : 'drop-shadow(0 0 2px rgba(180, 80, 30, 0.3))';
    }

    if (flame) {
      const fScale = t === 0 ? 0.01 : (0.35 + (t / 100) * 0.72);
      flame.style.opacity = t === 0 ? '0' : (0.35 + (t / 100) * 0.65).toFixed(2);
      flame.style.transform = `scale(${fScale.toFixed(2)})`;
    }

    if (heroSpr) {
      heroSpr.classList.toggle('hero-dim', t < 35 && t > 0);
      heroSpr.classList.toggle('hero-dark', t === 0);
    }
  }

  function renderHUD() {
    const fl = $('hud-floor');
    if (fl) fl.textContent = `ЭТ. ${state.floor} · ${state.step + 1}/8`;
    const g = $('hud-gold');
    if (g) g.textContent = meta.gold;
    const en = $('hud-energy');
    if (en) en.textContent = `${state.energy}/${state.maxEnergy}`;
    const tr = $('hud-torch');
    if (tr) tr.textContent = `${state.torch}%`;

    const tPill = $('hud-torch-pill');
    if (tPill) {
      tPill.classList.toggle('low-light', state.torch < 35);
      tPill.classList.toggle('high-light', state.torch > 65);
    }
    renderTorchVisuals();

    const bBar = $('breather-bar');
    if (bBar) bBar.classList.toggle('show', state.energy === 0 && state.roomState === 'battle');
  }

  function renderRelicStrip() {
    const bIdx = (state.floor - 1) % 3;
    const biome = BIOMES[bIdx];
    const badge = $('biome-badge');
    if (badge) badge.textContent = state.floor > 3 ? `Бездна · ${biome.name}` : biome.name;

    const stage = $('corridor-stage');
    if (stage) {
      stage.classList.remove('biome-1', 'biome-2', 'biome-3');
      stage.classList.add(biome.css);
      const customBg = getBiomeBgUrl(bIdx + 1);
      if (customBg) {
        stage.classList.add('has-custom-bg');
        stage.style.backgroundImage = `url('${customBg}')`;
      } else {
        stage.classList.remove('has-custom-bg');
        stage.style.backgroundImage = '';
      }
    }

    const wrap = $('relic-slots');
    if (!wrap) return;
    wrap.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const rId = state.relics[i];
      const slot = document.createElement('div');
      slot.className = 'relic-slot' + (rId ? ' filled' : '');
      if (rId && RELICS[rId]) {
        slot.innerHTML = getRelicSVG(rId);
        slot.addEventListener('click', (e) => {
          e.stopPropagation();
          showRelicPopover(RELICS[rId].name, RELICS[rId].desc);
        });
      } else {
        slot.addEventListener('click', (e) => {
          e.stopPropagation();
          showRelicPopover('Пустой слот', 'Победи босса этажа, чтобы получить реликвию.');
        });
      }
      wrap.appendChild(slot);
    }
  }

  let popTimer = null;
  function showRelicPopover(title, desc) {
    const pop = $('relic-popover');
    if (!pop) return;
    $('relic-pop-title').textContent = title;
    $('relic-pop-desc').textContent = desc;
    pop.classList.add('show');
    clearTimeout(popTimer);
    popTimer = setTimeout(() => pop.classList.remove('show'), 2800);
  }

  function renderMinimap() {
    const wrap = $('minimap-wrap');
    if (!wrap) return;
    const xs = [18, 66, 114, 162, 210, 258, 306, 354];
    const yMid = 13, yTop = 5, yBot = 21;

    let lines = '';
    for (let c = 0; c < 7; c++) {
      const x1 = xs[c], x2 = xs[c + 1];
      if (c === 0) {
        lines += `<line x1="${x1}" y1="${yMid}" x2="${x2}" y2="${yTop}" stroke="#352f45" stroke-width="1.5"/>`;
        lines += `<line x1="${x1}" y1="${yMid}" x2="${x2}" y2="${yBot}" stroke="#352f45" stroke-width="1.5"/>`;
      } else if (c === 6) {
        lines += `<line x1="${x1}" y1="${yTop}" x2="${x2}" y2="${yMid}" stroke="#592024" stroke-width="1.5"/>`;
        lines += `<line x1="${x1}" y1="${yBot}" x2="${x2}" y2="${yMid}" stroke="#592024" stroke-width="1.5"/>`;
      } else {
        lines += `<line x1="${x1}" y1="${yTop}" x2="${x2}" y2="${yTop}" stroke="#352f45" stroke-width="1.4"/>`;
        lines += `<line x1="${x1}" y1="${yBot}" x2="${x2}" y2="${yBot}" stroke="#352f45" stroke-width="1.4"/>`;
        lines += `<line x1="${x1}" y1="${yTop}" x2="${x2}" y2="${yBot}" stroke="#272233" stroke-width="1" stroke-dasharray="2 2"/>`;
        lines += `<line x1="${x1}" y1="${yBot}" x2="${x2}" y2="${yTop}" stroke="#272233" stroke-width="1" stroke-dasharray="2 2"/>`;
      }
    }

    let nodesSvg = '';
    for (let c = 0; c < 8; c++) {
      const colNodes = state.mapNodes[c] || [{ type: 'battle' }];
      colNodes.forEach((_, t) => {
        const cx = xs[c];
        const cy = colNodes.length === 1 ? yMid : (t === 0 ? yTop : yBot);
        const isCur = c === state.step && t === state.track;
        const isVis = !!state.visited[`${c}_${t}`];
        const isReach = state.roomState === 'cleared' && c === state.step + 1;
        const isBoss = c === 7;

        const fill = isCur ? '#3b2914' : isVis ? '#1e1a28' : isBoss ? '#2e1013' : '#121018';
        const stroke = isCur ? '#d9a44a' : isReach ? '#d9a44a' : isBoss ? '#e33e3e' : isVis ? '#5c5270' : '#352f45';
        const r = isCur || isBoss ? 5.5 : 4.5;

        nodesSvg += `<g class="${isReach ? 'map-reachable' : ''}">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isCur ? 2 : 1.4}"/>
          ${isBoss
            ? `<circle cx="${cx - 1.5}" cy="${cy - 0.5}" r="1.1" fill="#e33e3e"/><circle cx="${cx + 1.5}" cy="${cy - 0.5}" r="1.1" fill="#e33e3e"/>`
            : isCur
            ? `<circle cx="${cx}" cy="${cy}" r="2" fill="#d9a44a"/>`
            : isVis
            ? `<path d="M${cx - 2} ${cy} L${cx - 0.5} ${cy + 1.6} L${cx + 2.2} ${cy - 1.8}" fill="none" stroke="#8f83a3" stroke-width="1.3"/>`
            : `<text x="${cx}" y="${cy + 2.6}" text-anchor="middle" fill="${isReach ? '#e2d5bf' : '#655c78'}" font-size="7.5" font-weight="800">?</text>`}
        </g>`;
      });
    }

    wrap.innerHTML = `<svg viewBox="0 0 372 26">${lines}${nodesSvg}</svg>`;
  }

  function renderScene() {
    const clsObj = CLASSES[sanitizeClassId(state.cls)];
    $('hero-sprite').innerHTML = getHeroSVG(state.cls, state.heroPose);
    $('hero-name').textContent = clsObj.name;
    $('hero-hp-bar').style.width = `${(state.heroHp / state.heroMaxHp) * 100}%`;
    $('hero-hp-txt').textContent = `${state.heroHp}/${state.heroMaxHp}`;
    $('hero-stress-bar').style.width = `${state.stress}%`;
    $('hero-stress-txt').textContent = `Стресс: ${state.stress}%`;
    $('hero-armor-tag').textContent = state.armor > 0 ? `БР:${state.armor}` : '';
    $('hero-crit-tag').textContent = state.critGuaranteed ? 'КРИТ!' : '';

    const entities = $('scene-entities');
    const rightSlot = $('right-slot');
    const rightSpr = $('right-sprite');
    const rightBars = $('right-bars');
    const cdBox = $('enemy-countdown');
    const evCard = $('event-card');
    const archLayer = $('archways-layer');

    const isBossDoor = state.roomState === 'cleared' && state.step >= 6;
    entities.classList.toggle('cleared-center', state.roomState === 'cleared' && !isBossDoor);
    entities.classList.toggle('boss-left', isBossDoor);

    if (state.roomState === 'battle' && state.enemy) {
      archLayer.classList.remove('active', 'boss-right');
      evCard.classList.remove('show');
      rightSlot.style.display = 'flex';
      rightBars.style.display = 'flex';
      $('enemy-hp-wrap').style.display = 'block';
      rightSpr.innerHTML = getEnemySVG(state.enemy.type, state.enemyPose);
      rightSpr.classList.toggle('telegraph-lean', state.enemy.cd === 1);

      $('right-name').textContent = state.enemy.name;
      $('enemy-poison-tag').textContent = state.enemy.poison > 0 ? `ЯД:${state.enemy.poison}` : '';
      $('enemy-dmg-tag').textContent = `${state.enemy.dmg} ур.`;
      $('enemy-hp-bar').style.width = `${(state.enemy.hp / state.enemy.maxHp) * 100}%`;
      $('enemy-hp-txt').textContent = `${state.enemy.hp}/${state.enemy.maxHp}`;

      cdBox.classList.add('show');
      cdBox.classList.toggle('urgent', state.enemy.cd <= 1);
      $('cd-label').textContent = state.enemy.cd <= 1 ? 'ЗАМАХ!' : `Удар через ${state.enemy.cd}`;
      const pipsEl = $('cd-pips');
      pipsEl.innerHTML = '';
      const totalPips = Math.max(state.enemy.maxCd, state.enemy.cd);
      for (let i = 0; i < totalPips; i++) {
        const p = document.createElement('div');
        p.className = 'cd-pip' + (i < state.enemy.cd ? ' on' : '');
        pipsEl.appendChild(p);
      }
    } else if (state.roomState === 'curio' && state.curio) {
      archLayer.classList.remove('active', 'boss-right');
      cdBox.classList.remove('show');
      rightSlot.style.display = 'flex';
      rightBars.style.display = 'flex';
      $('enemy-hp-wrap').style.display = 'none';
      rightSpr.classList.remove('telegraph-lean');
      rightSpr.innerHTML = getCurioSVG(state.curio.type);
      $('right-name').textContent = state.curio.name;
      $('enemy-poison-tag').textContent = '';
      $('enemy-dmg-tag').textContent = '';

      renderEventCard(state.curio);
    } else if (state.roomState === 'cleared') {
      rightSlot.style.display = 'none';
      cdBox.classList.remove('show');
      evCard.classList.remove('show');
      renderArchways(isBossDoor);
    }
  }

  function renderEventCard(c) {
    const card = $('event-card');
    if (!card) return;
    card.innerHTML = '';
    card.classList.add('show');

    const rewardTxt = c.type === 'merchant' ? `+${Math.round(c.rewardGold * getGoldMult())} зол.`
      : c.type === 'chest' ? 'Взломать'
      : c.type === 'altar' ? 'Очистить'
      : c.type === 'trap' ? 'Обезвредить'
      : 'Привал';

    const reqRow = document.createElement('div');
    reqRow.className = 'event-req-row';
    reqRow.innerHTML = `
      <div class="req-icon-box">
        ${getItemSVG(c.reqChain, c.reqLvl, state.cls)}
        <span class="req-lvl">${c.reqLvl}${c.reqLvl < 5 ? '+' : ''}</span>
      </div>
      <span style="color:var(--gold);">→ ${rewardTxt}</span>
    `;
    card.appendChild(reqRow);

    const acts = document.createElement('div');
    acts.className = 'event-actions';

    if (c.type === 'chest') {
      const bRisk = document.createElement('button');
      bRisk.className = 'ev-btn risk';
      bRisk.textContent = 'Руками';
      bRisk.addEventListener('click', () => {
        if (Math.random() < 0.55) {
          const g = Math.round((18 + state.floor * 5) * getGoldMult());
          meta.gold += g; saveMeta();
          sfx.coin();
          spawnFloat(`+${g} ЗОЛ.`, '72%', '34%', '#d9a44a', false);
          dropBonusLoot(2);
          sayComic('hero', '«Повезло, без ловушки!»');
        } else {
          state.heroHp = Math.max(1, state.heroHp - 8);
          state.stress = Math.min(100, state.stress + 12);
          sfx.hit();
          spawnFloat('-8 HP · ЛОВУШКА', '26%', '34%', '#e33e3e', false);
          sayComic('hero', '«Проклятье, игла с ядом!»');
        }
        markRoomCleared();
      });
      acts.appendChild(bRisk);
    } else if (c.type === 'trap') {
      const bRisk = document.createElement('button');
      bRisk.className = 'ev-btn risk';
      bRisk.textContent = 'Проскочить';
      bRisk.addEventListener('click', () => {
        if (Math.random() < 0.5) sayComic('hero', '«Ловко проскочил!»');
        else {
          state.heroHp = Math.max(1, state.heroHp - 8);
          state.stress = Math.min(100, state.stress + 10);
          sfx.hit();
          spawnFloat('-8 HP', '26%', '34%', '#e33e3e', false);
          sayComic('hero', '«Задел шип…»');
        }
        markRoomCleared();
      });
      acts.appendChild(bRisk);
    }

    const bSkip = document.createElement('button');
    bSkip.className = 'ev-btn';
    bSkip.textContent = 'Пройти мимо';
    bSkip.addEventListener('click', () => markRoomCleared());
    acts.appendChild(bSkip);

    card.appendChild(acts);
  }

  function renderArchways(isBossDoor) {
    const layer = $('archways-layer');
    if (!layer) return;
    layer.innerHTML = '';
    layer.classList.add('active');
    layer.classList.toggle('boss-right', isBossDoor);

    if (isBossDoor) {
      const isAfterBoss = state.step >= 7;
      const btn = document.createElement('button');
      btn.className = 'archway-btn boss-gate';
      btn.innerHTML = `${getArchwaySVG('boss', true)}
        <span class="arch-label">${isAfterBoss ? `ЭТАЖ ${state.floor + 1} →` : 'ВРАТА БОССА'}</span>`;
      btn.addEventListener('click', () => chooseArchway('right'));
      layer.appendChild(btn);
      return;
    }

    ['left', 'right'].forEach(side => {
      const btn = document.createElement('button');
      btn.className = 'archway-btn';
      const label = side === 'left' ? '← ВЛЕВО' : 'ВПРАВО →';
      btn.innerHTML = `${getArchwaySVG(side, false)}<span class="arch-label">${label}</span>`;
      btn.addEventListener('click', () => chooseArchway(side));
      layer.appendChild(btn);
    });
  }

  function renderBoard() {
    const el = $('merge-board');
    if (!el) return;
    el.innerHTML = '';
    const sel = state.selectedIdx !== null ? state.board[state.selectedIdx] : null;
    const gensLocked = state.roomState === 'cleared';
    const tutMergePair = (tutorial.active && tutorial.step === 0) ? findFirstMergePair() : [];

    for (let i = 0; i < BOARD_CELLS; i++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.idx = i;

      if (GEN_SLOTS[i]) {
        const chain = GEN_SLOTS[i];
        tile.classList.add('gen-tile');
        if (gensLocked) tile.classList.add('gen-locked');
        if (tutorial.active && tutorial.step === 2 && i === 20) tile.classList.add('tut-highlight');
        tile.innerHTML = `<div class="item-node">${getGeneratorSVG(chain, state.cls)}</div>
          ${gensLocked
            ? `<div class="lock-overlay">${getLockSVG()}</div>`
            : `<span class="gen-cost">1<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z" fill="#e88b2e"/></svg></span>`}`;
      } else {
        const item = state.board[i];
        const isShadowed = !!state.shadowed[i];
        if (isShadowed) {
          tile.classList.add('shadowed');
          tile.innerHTML = `<div class="shadow-overlay">${getShadowSVG()}</div>`;
        } else {
          if (i === state.selectedIdx) tile.classList.add('selected');
          if (sel && item && !item.webbed && i !== state.selectedIdx && item.chain === sel.chain && item.lvl === sel.lvl && item.lvl < getMaxLvl(item.chain)) {
            tile.classList.add('partner-pulse');
          }
          if (item && item.webbed) tile.classList.add('webbed');
          if (tutorial.active && tutorial.step === 0 && tutMergePair.includes(i)) {
            tile.classList.add('tut-highlight');
          }
          if (item) {
            const node = document.createElement('div');
            node.className = 'item-node' + (item.pop ? ' pop-merge' : '');
            const maxL = getMaxLvl(item.chain);
            node.innerHTML = `${getItemSVG(item.chain, item.lvl, state.cls)}<span class="item-lvl ${item.lvl === maxL ? 'max' : ''}">${item.lvl}</span>`;
            tile.appendChild(node);
            if (item.webbed) {
              const w = document.createElement('div');
              w.className = 'web-overlay';
              w.innerHTML = getWebSVG();
              tile.appendChild(w);
            }
          }
        }
      }
      el.appendChild(tile);
    }
  }

  function renderCampHub() {
    const cg = $('camp-gold');
    if (cg) cg.textContent = meta.gold;
    const cs = $('camp-status');
    if (cs) cs.textContent = meta.campaignCleared ? 'Склеп покорён · Бездна открыта' : 'Кампания: 3 этажа';
    const cr = $('camp-record');
    if (cr) cr.textContent = `Рекорд: Эт. ${meta.bestFloor}`;

    const cc = $('class-cards');
    if (cc) {
      cc.innerHTML = '';
      Object.values(CLASSES).forEach(c => {
        const card = document.createElement('button');
        card.className = 'class-card' + (state.cls === c.id ? ' active' : '');
        card.innerHTML = `<div class="class-icon">${getHeroSVG(c.id)}</div>
          <div class="class-info">
            <h3>${c.name} <span style="font-size:10.5px; color:var(--parchment-dim);">(${c.subtitle})</span></h3>
            <p>${c.desc}</p>
            <p class="class-passive">${c.passive}</p>
          </div>`;
        card.addEventListener('click', () => {
          sfx.init();
          state.cls = c.id;
          meta.lastClass = c.id;
          saveMeta();
          renderCampHub();
        });
        cc.appendChild(card);
      });
    }

    const list = $('camp-upgrades-list');
    if (list) {
      list.innerHTML = '';
      UPGRADE_DEFS.forEach(def => {
        const lvl = meta.up[def.key] || 0;
        const isMax = lvl >= def.max;
        const cost = Math.round(def.base * Math.pow(def.mult, lvl));
        const row = document.createElement('div');
        row.className = 'upgrade-row';
        row.innerHTML = `<div>
            <div class="up-name">${def.name} (${lvl}/${def.max})</div>
            <div class="up-desc">${def.desc}</div>
          </div>
          <button class="btn-primary" ${isMax || meta.gold < cost ? 'disabled' : ''}>${isMax ? 'МАКС' : `${cost} зол.`}</button>`;
        row.querySelector('button').addEventListener('click', () => {
          if (isMax || meta.gold < cost) return;
          meta.gold -= cost;
          meta.up[def.key] = lvl + 1;
          saveMeta();
          sfx.merge(4);
          renderCampHub();
        });
        list.appendChild(row);
      });
    }
  }

  function renderPauseModal() {
    const ps = $('btn-pause-sound');
    if (ps) ps.textContent = sfx.muted ? 'Выкл' : 'Вкл';
    const rList = $('pause-relics-list');
    if (rList) {
      rList.innerHTML = '';
      if (state.relics.length === 0) {
        rList.textContent = 'Пока нет реликвий — победи босса этажа.';
      } else {
        state.relics.forEach(id => {
          const r = RELICS[id];
          if (!r) return;
          const div = document.createElement('div');
          div.style.cssText = 'padding:6px 8px; background:rgba(6,5,10,0.65); border:1px solid #383147; border-radius:5px;';
          div.innerHTML = `<b style="color:var(--gold); font-family:var(--font-serif);">${r.name}</b> — ${r.desc}`;
          rList.appendChild(div);
        });
      }
    }
    const ra = $('btn-retreat-ask');
    const rc = $('retreat-confirm');
    if (ra) ra.style.display = 'block';
    if (rc) rc.style.display = 'none';
  }

  function renderAll() {
    renderHUD();
    renderMinimap();
    renderScene();
    renderRelicStrip();
    renderBoard();
    renderTutorial();
  }

  // --- POINTER DRAG & DROP + DOUBLE-TAP ---
  const boardEl = $('merge-board');
  const ghostEl = $('drag-ghost');
  const heroSlot = $('hero-slot');
  const rightSlot = $('right-slot');
  let drag = null;
  let lastTap = { idx: null, t: 0 };

  function isOver(x, y, el) {
    if (!el || el.style.display === 'none') return false;
    const r = el.getBoundingClientRect();
    return x >= r.left - 10 && x <= r.right + 10 && y >= r.top - 10 && y <= r.bottom + 10;
  }

  function clearDropHighlights() {
    if (heroSlot) heroSlot.classList.remove('drop-valid', 'drop-attack', 'drop-plague', 'drop-eldritch');
    if (rightSlot) rightSlot.classList.remove('drop-valid', 'drop-attack', 'drop-plague', 'drop-eldritch');
    document.querySelectorAll('.tile.merge-hover, .tile.move-hover, .tile.burn-hover').forEach(t => {
      t.classList.remove('merge-hover', 'move-hover', 'burn-hover');
    });
  }

  if (boardEl) {
    boardEl.addEventListener('pointerdown', (e) => {
      if (state.busy || !state.inRun) return;
      const tile = e.target.closest('.tile');
      if (!tile) return;
      const idx = Number(tile.dataset.idx);
      sfx.init();

      if (GEN_SLOTS[idx]) {
        spawnFromGenerator(GEN_SLOTS[idx], idx);
        return;
      }

      if (state.shadowed[idx]) {
        sfx.locked();
        tile.classList.remove('shake-lock');
        void tile.offsetWidth;
        tile.classList.add('shake-lock');
        sayComic('hero', '«Во тьме ничего не разглядеть — нужен огонь!»');
        return;
      }

      const item = state.board[idx];
      if (!item) {
        state.selectedIdx = null;
        renderBoard();
        return;
      }
      if (item.webbed) {
        sfx.locked();
        tile.classList.remove('shake-lock');
        void tile.offsetWidth;
        tile.classList.add('shake-lock');
        sayComic('hero', '«В паутине! Соедини с таким же или сожги факелом.»');
        return;
      }

      e.preventDefault();
      try { boardEl.setPointerCapture(e.pointerId); } catch (err) {}

      const now = Date.now();
      if (lastTap.idx === idx && now - lastTap.t < 320) {
        lastTap = { idx: null, t: 0 };
        applyItem(idx, 'auto');
        return;
      }
      lastTap = { idx, t: now };

      state.selectedIdx = idx;
      renderBoard();
      drag = { fromIdx: idx, item, sx: e.clientX, sy: e.clientY, active: false };
    });

    boardEl.addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (!drag.active && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) {
        drag.active = true;
        if (ghostEl) {
          ghostEl.innerHTML = getItemSVG(drag.item.chain, drag.item.lvl, state.cls);
          ghostEl.style.display = 'block';
        }
        const origin = boardEl.querySelector(`.tile[data-idx="${drag.fromIdx}"] .item-node`);
        if (origin) origin.style.opacity = '0.25';
      }
      if (!drag.active) return;

      if (ghostEl) {
        ghostEl.style.left = `${e.clientX}px`;
        ghostEl.style.top = `${e.clientY}px`;
      }
      clearDropHighlights();

      const selfChains = ['heal', 'light', 'shield', 'salt', 'coin'];
      if (isOver(e.clientX, e.clientY, heroSlot) && selfChains.includes(drag.item.chain)) {
        heroSlot.classList.add(drag.item.chain === 'heal' ? 'drop-plague' : (state.cls === 'necromancer' && drag.item.chain === 'light' ? 'drop-eldritch' : 'drop-valid'));
        const ht = $('hero-tooltip');
        if (ht) {
          ht.textContent = drag.item.chain === 'heal' ? 'ЛЕЧЕНИЕ'
            : drag.item.chain === 'shield' ? 'ЩИТ'
            : drag.item.chain === 'salt' ? 'СВЯТАЯ СОЛЬ'
            : drag.item.chain === 'coin' ? 'ЗАБРАТЬ ЗОЛОТО'
            : (state.cls === 'necromancer' ? 'ЖЕРТВА СВЕТА' : 'ЗАЖЕЧЬ СВЕТ');
        }
      } else if (isOver(e.clientX, e.clientY, rightSlot) && (state.roomState === 'battle' || state.roomState === 'curio')) {
        const clsName = drag.item.chain === 'attack'
          ? (state.cls === 'plague' ? 'drop-plague' : state.cls === 'necromancer' ? 'drop-eldritch' : 'drop-attack')
          : 'drop-valid';
        rightSlot.classList.add(clsName);
        const rt = $('right-tooltip');
        if (rt) {
          rt.textContent = state.roomState === 'battle' && drag.item.chain === 'attack'
            ? `АТАКА: ~${Math.round(getItemInfo('attack', drag.item.lvl).dmg * getDmgMult())}`
            : 'ПРИМЕНИТЬ';
        }
      } else {
        const under = document.elementFromPoint(e.clientX, e.clientY);
        const t = under && under.closest('.tile');
        if (t) {
          const toIdx = Number(t.dataset.idx);
          if (toIdx !== drag.fromIdx && !GEN_SLOTS[toIdx] && !state.shadowed[toIdx]) {
            const dst = state.board[toIdx];
            if (drag.item.chain === 'light' && dst && dst.webbed) {
              t.classList.add('burn-hover');
            } else {
              const canMerge = dst && dst.chain === drag.item.chain && dst.lvl === drag.item.lvl && dst.lvl < getMaxLvl(dst.chain);
              if (canMerge) t.classList.add('merge-hover');
              else if (!dst || !dst.webbed) t.classList.add('move-hover');
            }
          }
        }
      }
    });

    boardEl.addEventListener('pointerup', (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (ghostEl) ghostEl.style.display = 'none';
      clearDropHighlights();
      if (!d.active) return;

      if (isOver(e.clientX, e.clientY, heroSlot)) { applyItem(d.fromIdx, 'hero'); return; }
      if (isOver(e.clientX, e.clientY, rightSlot)) { applyItem(d.fromIdx, 'right'); return; }
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const t = under && under.closest('.tile');
      if (t && !GEN_SLOTS[Number(t.dataset.idx)]) mergeOrMove(d.fromIdx, Number(t.dataset.idx));
      else renderBoard();
    });

    boardEl.addEventListener('pointercancel', () => {
      if (!drag) return;
      drag = null;
      if (ghostEl) ghostEl.style.display = 'none';
      clearDropHighlights();
      renderBoard();
    });
  }

  // --- BUTTON EVENTS ---
  document.addEventListener('click', () => {
    const pop = $('relic-popover');
    if (pop) pop.classList.remove('show');
  });

  $('btn-start-descent').addEventListener('click', () => {
    sfx.init();
    startRun(state.cls);
  });

  $('btn-pause').addEventListener('click', () => {
    if (!state.inRun) return;
    renderPauseModal();
    $('modal-pause').classList.add('open');
  });
  $('btn-close-pause').addEventListener('click', () => $('modal-pause').classList.remove('open'));
  $('btn-pause-sound').addEventListener('click', () => {
    sfx.muted = !sfx.muted;
    renderPauseModal();
  });
  $('btn-replay-tut').addEventListener('click', () => {
    $('modal-pause').classList.remove('open');
    tutorial.active = true;
    tutorial.step = 0;
    renderAll();
  });
  $('btn-retreat-ask').addEventListener('click', () => {
    $('btn-retreat-ask').style.display = 'none';
    $('retreat-confirm').style.display = 'flex';
  });
  $('btn-retreat-cancel').addEventListener('click', () => {
    $('btn-retreat-ask').style.display = 'block';
    $('retreat-confirm').style.display = 'none';
  });
  $('btn-retreat-yes').addEventListener('click', () => openCampHub());

  $('btn-breather').addEventListener('click', () => {
    if (state.busy || state.roomState !== 'battle') return;
    state.energy = Math.min(state.maxEnergy, state.energy + 8);
    state.stress = Math.min(100, state.stress + 6);
    sfx.heal();
    sayComic('hero', '«Фух… держись!»');
    renderAll();
    tickEnemyCountdown(2);
  });

  $('btn-ad-energy').addEventListener('click', () => {
    if (state.busy || state.roomState !== 'battle') return;
    showRewardedAd('Прилив сил (+15 энергии)', () => {
      state.energy = Math.min(state.maxEnergy, state.energy + 15);
      sfx.heal();
      spawnFloat('+15 ЭНЕРГ!', '50%', '30%', '#9459ff', true);
      renderAll();
    });
  });

  $('btn-ad-double-boss').addEventListener('click', () => {
    if (state.bossAdDoubled) return;
    showRewardedAd(`Удвоение награды (+${state.lastBossGold} зол.)`, () => {
      state.bossAdDoubled = true;
      meta.gold += state.lastBossGold;
      saveMeta();
      sfx.coin();
      const adBtn = $('btn-ad-double-boss');
      if (adBtn) {
        adBtn.disabled = true;
        adBtn.textContent = 'Золото за босса удвоено ✓';
      }
      renderHUD();
    });
  });

  $('btn-vic-endless').addEventListener('click', () => {
    $('modal-victory').classList.remove('open');
    openBossTrophyModal();
  });
  $('btn-vic-camp').addEventListener('click', () => openCampHub());

  $('btn-close-resolve').addEventListener('click', () => $('modal-resolve').classList.remove('open'));

  $('btn-end-revive').addEventListener('click', () => {
    if (state.revivedThisRun) return;
    showRewardedAd('Восстание из пепла…', () => {
      state.revivedThisRun = true;
      state.heroHp = Math.max(1, Math.round(state.heroMaxHp * 0.5));
      state.stress = Math.min(state.stress, 50);
      setTorch(100);
      clearAllShadows(true);
      if (state.enemy) state.enemy.cd = state.enemy.maxCd;
      $('modal-end').classList.remove('open');
      sfx.heal();
      sayComic('hero', '«Смерть подождёт!»');
      renderAll();
    });
  });

  $('btn-end-camp').addEventListener('click', () => openCampHub());

  $('tut-skip').addEventListener('click', finishTutorial);
  $('tut-ok').addEventListener('click', finishTutorial);

  function initDust() {
    const layer = $('dust-layer');
    if (!layer) return;
    for (let i = 0; i < 16; i++) {
      const m = document.createElement('div');
      m.className = 'dust-mote';
      m.style.left = `${Math.random() * 100}%`;
      m.style.top = `${25 + Math.random() * 70}%`;
      m.style.animationDuration = `${4 + Math.random() * 5}s`;
      m.style.animationDelay = `${-Math.random() * 5}s`;
      layer.appendChild(m);
    }
  }

  window.addEventListener('load', () => {
    try {
      initDust();
      generateDungeonMap();
      renderAll();
      openCampHub();
      preloadCustomAssets(() => {
        renderAll();
        if (!state.inRun) renderCampHub();
      });
    } catch (err) {
      console.error('Crypt Merge init error:', err);
    }
  });
})();