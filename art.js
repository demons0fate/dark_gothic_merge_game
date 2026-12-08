const GAME_ART = {
  // Заглушки (пока не положишь свои картинки в папку assets/)
  fallbacks: {
    crusader_idle: { icon: '🛡️', label: 'Крестоносец' },
    crusader_atk:  { icon: '⚔️', label: 'Удар!' },
    exec_idle:     { icon: '💀', label: 'Палач' },
    exec_atk:      { icon: '🪓', label: 'Казнь!' },
    sword_1: { icon: '🗡️' }, sword_2: { icon: '🗡️' }, sword_3: { icon: '⚔️' }, sword_4: { icon: '⚔️' }, sword_5: { icon: '🔥' },
    potion_1:{ icon: '🧪' }, potion_2:{ icon: '🧪' }, potion_3:{ icon: '⚗️' }, potion_4:{ icon: '🩸' }, potion_5:{ icon: '✨' },
    torch_1: { icon: '🕯️' }, torch_2: { icon: '🔦' }, torch_3: { icon: '🏮' }, torch_4: { icon: '🔥' }, torch_5: { icon: '☀️' },
    gen_anvil:   { icon: '⚒️' },
    gen_satchel: { icon: '🎒' },
    gen_brazier: { icon: '🔥' }
  },

  // Вставляет <img src="assets/<key>.webp"> (или .png), а если файла ещё нет — заглушку
  mount(container, key, altText = '') {
    if (!container) return;
    container.innerHTML = '';

    const img = document.createElement('img');
    img.alt = altText || key;
    img.src = `assets/${key}.webp`;

    img.onerror = () => {
      if (!img.dataset.triedPng) {
        img.dataset.triedPng = '1';
        img.src = `assets/${key}.png`;
      } else {
        const fb = this.fallbacks[key] || { icon: '❖' };
        container.innerHTML = `<div style="text-align:center;line-height:1.1">
          <div style="font-size:28px">${fb.icon}</div>
          ${fb.label ? `<div style="font-size:10px;color:#d4a857;margin-top:4px">${fb.label}</div>` : ''}
        </div>`;
      }
    };

    container.appendChild(img);
  },

  applyBackground(stageEl, key = 'bg_catacombs') {
    const probe = new Image();
    probe.onload = () => { stageEl.style.backgroundImage = `url('assets/${key}.webp')`; };
    probe.onerror = () => {
      const probePng = new Image();
      probePng.onload = () => { stageEl.style.backgroundImage = `url('assets/${key}.png')`; };
      probePng.src = `assets/${key}.png`;
    };
    probe.src = `assets/${key}.webp`;
  }
};
