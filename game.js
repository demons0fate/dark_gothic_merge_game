class CryptMergeGame {
  constructor() {
    this.board = Array(GAME_DATA.gridSize).fill(null);
    this.selectedIdx = null;
    this.dragFromIdx = null;

    this.energy = GAME_DATA.maxEnergy;
    this.energyAcc = 0;

    this.heroHp = GAME_DATA.hero.maxHp;
    this.torch = 75;

    this.enemyIdx = 0;
    this.enemyHp = 0;
    this.enemyTimer = 0;
    this.isPaused = false;
    this.lastFrame = performance.now();

    this.cacheDom();
    this.initVisuals();
    this.bindEvents();
    this.loadEnemy(0);
    this.seedInitialBoard();
    this.renderAll();

    requestAnimationFrame((t) => this.loop(t));
  }

  cacheDom() {
    this.stageEl = document.getElementById('stage-screen');
    this.stageTitle = document.getElementById('stage-title');
    this.torchFill = document.getElementById('torch-bar-fill');
    this.torchVal = document.getElementById('torch-val');

    this.heroSlot = document.getElementById('hero-slot');
    this.heroSprite = document.getElementById('hero-sprite');
    this.heroHpFill = document.getElementById('hero-hp-fill');
    this.heroHpText = document.getElementById('hero-hp-text');

    this.enemySlot = document.getElementById('enemy-slot');
    this.enemySprite = document.getElementById('enemy-sprite');
    this.enemyHpFill = document.getElementById('enemy-hp-fill');
    this.enemyHpText = document.getElementById('enemy-hp-text');
    this.enemyTimerFill = document.getElementById('enemy-timer-fill');
    this.enemyTimerText = document.getElementById('enemy-timer-text');
    this.enemyIntentDmg = document.getElementById('enemy-intent-dmg');

    this.slashFx = document.getElementById('slash-fx');
    this.fxLayer = document.getElementById('fx-layer');

    this.energyText = document.getElementById('energy-text');
    this.energyTimer = document.getElementById('energy-timer');
    this.genBar = document.getElementById('generators-bar');
    this.selectedInfo = document.getElementById('selected-info');
    this.useBtn = document.getElementById('use-btn');
    this.gridEl = document.getElementById('merge-grid');

    this.modal = document.getElementById('overlay-modal');
    this.modalTitle = document.getElementById('modal-title');
    this.modalDesc = document.getElementById('modal-desc');
    this.modalBtn = document.getElementById('modal-btn');
  }

  initVisuals() {
    GAME_ART.applyBackground(this.stageEl, 'bg_catacombs');
    GAME_ART.mount(this.heroSprite, GAME_DATA.hero.idleKey, GAME_DATA.hero.name);

    // Кнопки генераторов
    this.genBar.innerHTML = '';
    GAME_DATA.generators.forEach((gen) => {
      const btn = document.createElement('button');
      btn.className = 'gen-btn';
      btn.innerHTML = `<span class="gen-icon"></span><span>${gen.name}</span>`;
      GAME_ART.mount(btn.querySelector('.gen-icon'), gen.key, gen.name);
      btn.addEventListener('click', () => this.spawnFromGenerator(gen));
      this.genBar.appendChild(btn);
    });

    // Ячейки сетки
    this.gridEl.innerHTML = '';
    for (let i = 0; i < GAME_DATA.gridSize; i++) {
      const cell = document.createElement('div');
      cell.className = 'grid-cell';
      cell.dataset.index = i;
      this.gridEl.appendChild(cell);
    }
  }

  bindEvents() {
    this.useBtn.addEventListener('click', () => {
      if (this.selectedIdx !== null) this.consumeItem(this.selectedIdx);
    });

    // Единое управление: тапы + перетаскивание пальцем/мышью
    this.gridEl.addEventListener('pointerdown', (e) => {
      const cell = e.target.closest('.grid-cell');
      if (!cell || this.isPaused) return;
      const idx = Number(cell.dataset.index);
      if (this.board[idx]) this.dragFromIdx = idx;
    });

    window.addEventListener('pointerup', (e) => {
      if (this.dragFromIdx === null) return;
      const from = this.dragFromIdx;
      this.dragFromIdx = null;

      const targetEl = document.elementFromPoint(e.clientX, e.clientY);
      const cell = targetEl ? targetEl.closest('.grid-cell') : null;
      if (!cell) return;

      const to = Number(cell.dataset.index);
      if (from === to) {
        this.handleCellTap(to);
      } else {
        this.moveOrMerge(from, to);
      }
    });
  }

  loadEnemy(idx) {
    this.enemyIdx = idx % GAME_DATA.enemies.length;
    const cfg = this.currentEnemyCfg();
    this.enemyHp = cfg.maxHp;
    this.enemyTimer = cfg.interval;
    this.stageTitle.textContent = `${cfg.depth} • ${cfg.name}`;
    this.enemyIntentDmg.textContent = `⚔️ ${cfg.damage}`;
    GAME_ART.mount(this.enemySprite, cfg.idleKey, cfg.name);
  }

  currentEnemyCfg() {
    return GAME_DATA.enemies[this.enemyIdx];
  }

  seedInitialBoard() {
    this.board[0] = { type: 'sword', tier: 1 };
    this.board[1] = { type: 'sword', tier: 1 };
    this.board[2] = { type: 'potion', tier: 1 };
    this.board[5] = { type: 'torch', tier: 1 };
  }

  spawnFromGenerator(gen) {
    if (this.isPaused || this.energy < gen.cost) return;
    const emptyCells = this.board
      .map((item, idx) => (item === null ? idx : -1))
      .filter((idx) => idx !== -1);

    if (emptyCells.length === 0) {
      this.selectedInfo.textContent = 'Нет места! Объедини или примени предметы';
      return;
    }

    const slot = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    this.energy -= gen.cost;
    this.board[slot] = { type: gen.spawns, tier: 1 };
    this.selectedIdx = slot;
    this.renderBoard();
    this.renderHud();
  }

  handleCellTap(idx) {
    const clicked = this.board[idx];

    if (this.selectedIdx === null) {
      if (clicked) this.selectedIdx = idx;
    } else if (this.selectedIdx === idx) {
      // Повторный тап по выбранному предмету — применить сразу
      this.consumeItem(idx);
      return;
    } else {
      this.moveOrMerge(this.selectedIdx, idx);
      return;
    }

    this.renderBoard();
    this.renderActionBar();
  }

  moveOrMerge(from, to) {
    const a = this.board[from];
    const b = this.board[to];
    if (!a) return;

    if (!b) {
      this.board[to] = a;
      this.board[from] = null;
      this.selectedIdx = to;
    } else if (a.type === b.type && a.tier === b.tier && a.tier < 5) {
      this.board[to] = { type: a.type, tier: a.tier + 1 };
      this.board[from] = null;
      this.selectedIdx = to;
    } else {
      // Меняем местами
      this.board[to] = a;
      this.board[from] = b;
      this.selectedIdx = to;
    }

    this.renderBoard();
    this.renderActionBar();
  }

  consumeItem(idx) {
    const item = this.board[idx];
    if (!item || this.isPaused) return;

    const info = GAME_DATA.items[item.type].tiers[item.tier - 1];
    this.board[idx] = null;
    this.selectedIdx = null;

    if (item.type === 'sword') {
      const crit = Math.random() * 100 < this.torch * 0.45;
      const dmg = crit ? Math.round(info.value * 1.5) : info.value;
      this.triggerHeroAttack(dmg, crit);
    } else if (item.type === 'potion') {
      this.heroHp = Math.min(GAME_DATA.hero.maxHp, this.heroHp + info.value);
      this.spawnFloatText(`+${info.value}`, '22%', '#51cf66');
    } else if (item.type === 'torch') {
      this.torch = Math.min(100, this.torch + info.value);
      this.spawnFloatText(`🔥 +${info.value}%`, '22%', '#fcc419');
    }

    this.renderBoard();
    this.renderActionBar();
    this.renderHud();
  }

  triggerHeroAttack(dmg, isCrit) {
    this.heroSlot.classList.add('lunging');
    this.heroSprite.classList.remove('breathing');
    GAME_ART.mount(this.heroSprite, GAME_DATA.hero.atkKey, 'Удар');

    this.slashFx.classList.remove('active');
    void this.slashFx.offsetWidth;
    this.slashFx.classList.add('active');

    this.enemySprite.classList.add('hit-flash');
    this.shakeStage();

    this.enemyHp = Math.max(0, this.enemyHp - dmg);
    this.spawnFloatText(isCrit ? `-${dmg}!` : `-${dmg}`, '72%', isCrit ? '#ffd43b' : '#ff6b6b');

    setTimeout(() => {
      this.heroSlot.classList.remove('lunging');
      this.enemySprite.classList.remove('hit-flash');
      GAME_ART.mount(this.heroSprite, GAME_DATA.hero.idleKey, GAME_DATA.hero.name);
      this.heroSprite.classList.add('breathing');
    }, 350);

    if (this.enemyHp <= 0) {
      this.isPaused = true;
      setTimeout(() => this.openModal(true), 420);
    }
  }

  triggerEnemyAttack() {
    const cfg = this.currentEnemyCfg();
    const darkPenalty = this.torch < 30 ? 1.25 : 1;
    const dmg = Math.round(cfg.damage * darkPenalty);

    this.enemySlot.classList.remove('telegraph');
    this.enemySlot.classList.add('lunging');
    this.enemySprite.classList.remove('breathing');
    GAME_ART.mount(this.enemySprite, cfg.atkKey, cfg.name);

    this.heroSprite.classList.add('hit-flash');
    this.shakeStage();

    this.heroHp = Math.max(0, this.heroHp - dmg);
    this.torch = Math.max(0, this.torch - 6);
    this.spawnFloatText(`-${dmg}`, '24%', '#ff6b6b');

    setTimeout(() => {
      this.enemySlot.classList.remove('lunging');
      this.heroSprite.classList.remove('hit-flash');
      GAME_ART.mount(this.enemySprite, cfg.idleKey, cfg.name);
      this.enemySprite.classList.add('breathing');
    }, 350);

    if (this.heroHp <= 0) {
      this.isPaused = true;
      setTimeout(() => this.openModal(false), 420);
    }
  }

  shakeStage() {
    this.stageEl.classList.remove('shake');
    void this.stageEl.offsetWidth;
    this.stageEl.classList.add('shake');
  }

  spawnFloatText(text, leftPos, color) {
    const el = document.createElement('div');
    el.className = 'float-num';
    el.textContent = text;
    el.style.left = leftPos;
    el.style.top = '45%';
    el.style.color = color;
    this.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 860);
  }

  openModal(victory) {
    this.modal.classList.remove('hidden');
    if (victory) {
      this.modalTitle.textContent = 'Тварь повержена';
      this.modalDesc.textContent = 'Крестоносец переводит дух и спускается ниже.';
      this.modalBtn.textContent = 'Следующий зал';
      this.modalBtn.onclick = () => {
        this.modal.classList.add('hidden');
        this.isPaused = false;
        this.loadEnemy(this.enemyIdx + 1);
        this.renderHud();
      };
    } else {
      this.modalTitle.textContent = 'Тьма поглотила героя';
      this.modalDesc.textContent = 'Клинок сломан, но склеп ждёт новую попытку.';
      this.modalBtn.textContent = 'Начать заново';
      this.modalBtn.onclick = () => {
        this.modal.classList.add('hidden');
        this.heroHp = GAME_DATA.hero.maxHp;
        this.torch = 75;
        this.energy = GAME_DATA.maxEnergy;
        this.isPaused = false;
        this.loadEnemy(0);
        this.renderAll();
      };
    }
  }

  loop(now) {
    const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    if (!this.isPaused) {
      // Восстановление энергии
      if (this.energy < GAME_DATA.maxEnergy) {
        this.energyAcc += dt;
        if (this.energyAcc >= GAME_DATA.energyRegenSec) {
          this.energyAcc = 0;
          this.energy++;
        }
      } else {
        this.energyAcc = 0;
      }

      // Честный таймер атаки врага
      const cfg = this.currentEnemyCfg();
      this.enemyTimer -= dt;
      if (this.enemyTimer <= 0.65 && this.enemyTimer > 0) {
        this.enemySlot.classList.add('telegraph');
      }
      if (this.enemyTimer <= 0) {
        this.enemyTimer = cfg.interval;
        this.triggerEnemyAttack();
      }

      this.renderHud();
    }

    requestAnimationFrame((t) => this.loop(t));
  }

  renderBoard() {
    const cells = this.gridEl.children;
    for (let i = 0; i < GAME_DATA.gridSize; i++) {
      const cell = cells[i];
      const item = this.board[i];
      cell.classList.toggle('selected', i === this.selectedIdx);
      cell.innerHTML = '';

      if (item) {
        const info = GAME_DATA.items[item.type].tiers[item.tier - 1];
        const wrap = document.createElement('div');
        wrap.className = 'item-wrap';
        GAME_ART.mount(wrap, info.key, info.name);
        cell.appendChild(wrap);

        const pip = document.createElement('span');
        pip.className = 'tier-pip';
        pip.textContent = 'I'.repeat(item.tier).replace('IIII', 'IV').replace('IVI', 'V');
        cell.appendChild(pip);
      }
    }
  }

  renderActionBar() {
    if (this.selectedIdx === null || !this.board[this.selectedIdx]) {
      this.selectedInfo.textContent = 'Выбери предмет: повторный тап применит его';
      this.useBtn.disabled = true;
      this.useBtn.textContent = 'Применить';
      return;
    }

    const item = this.board[this.selectedIdx];
    const chain = GAME_DATA.items[item.type];
    const info = chain.tiers[item.tier - 1];
    const suffix = item.type === 'sword' ? `урон ${info.value}` : item.type === 'potion' ? `+${info.value} ОЗ` : `+${info.value}% света`;

    this.selectedInfo.textContent = `${info.name} (${suffix})`;
    this.useBtn.disabled = false;
    this.useBtn.textContent = chain.actionText;
  }

  renderHud() {
    const cfg = this.currentEnemyCfg();
    this.heroHpFill.style.width = `${(this.heroHp / GAME_DATA.hero.maxHp) * 100}%`;
    this.heroHpText.textContent = `${this.heroHp} / ${GAME_DATA.hero.maxHp}`;

    this.enemyHpFill.style.width = `${(this.enemyHp / cfg.maxHp) * 100}%`;
    this.enemyHpText.textContent = `${this.enemyHp} / ${cfg.maxHp}`;

    const pct = Math.max(0, (this.enemyTimer / cfg.interval) * 100);
    this.enemyTimerFill.style.width = `${pct}%`;
    this.enemyTimerText.textContent = `${Math.max(0, this.enemyTimer).toFixed(1)}с`;

    this.torchFill.style.width = `${this.torch}%`;
    this.torchVal.textContent = `${this.torch}%`;

    this.energyText.textContent = `${this.energy}/${GAME_DATA.maxEnergy}`;
    this.energyTimer.textContent =
      this.energy < GAME_DATA.maxEnergy
        ? `+1 через ${Math.ceil(GAME_DATA.energyRegenSec - this.energyAcc)}с`
        : 'Максимум';
  }

  renderAll() {
    this.renderBoard();
    this.renderActionBar();
    this.renderHud();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.game = new CryptMergeGame();
});
