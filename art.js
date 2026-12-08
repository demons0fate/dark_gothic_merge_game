/**
 * СКЛЕП СЛИЯНИЯ — Графика и реестр спрайтов (art.js)
 * Содержит оригинальные SVG-спрайты и автоматическую подмену на PNG/WebP из папки assets/.
 */
(function (global) {
  'use strict';

  // --- CRISP GOTHIC SVG ARTWORK ---
  function getHeroSVG(cls) {
    if (cls === 'crusader') {
      return `<svg viewBox="0 0 120 135">
        <path d="M34 50 L14 124 L52 118 L70 124 L80 54 Z" fill="#541b1e" stroke="#050507" stroke-width="3.2"/>
        <path d="M40 48 L74 48 L78 106 L36 106 Z" fill="#2c2e38" stroke="#050507" stroke-width="3.2"/>
        <path d="M42 74 H72 M57 48 V106" stroke="#d9a44a" stroke-width="2.4"/>
        <path d="M38 42 C38 14, 76 14, 76 42 L72 50 L42 50 Z" fill="#414554" stroke="#050507" stroke-width="3.2"/>
        <rect x="48" y="30" width="18" height="4.5" fill="#050507"/>
        <path d="M57 22 V46" stroke="#050507" stroke-width="2.2"/>
        <path d="M22 62 L44 62 L42 104 L33 114 L24 104 Z" fill="#3a4354" stroke="#050507" stroke-width="3"/>
        <path d="M33 70 V102 M26 84 H40" stroke="#d9a44a" stroke-width="2.4"/>
        <path d="M84 92 L110 22 L115 32 L90 96 Z" fill="#b4bcc9" stroke="#050507" stroke-width="2.8"/>
        <path d="M76 88 L98 96" stroke="#d9a44a" stroke-width="4.5" stroke-linecap="round"/>
      </svg>`;
    }
    if (cls === 'plague') {
      return `<svg viewBox="0 0 120 135">
        <path d="M34 44 L80 44 L94 126 L22 126 Z" fill="#1e2924" stroke="#050507" stroke-width="3.2"/>
        <path d="M40 46 L56 126 M72 46 L66 126" stroke="#050507" stroke-width="2"/>
        <path d="M38 46 C38 14, 76 14, 76 46 Z" fill="#26332c" stroke="#050507" stroke-width="3.2"/>
        <path d="M54 26 L94 38 L58 46 Z" fill="#e2d5bf" stroke="#050507" stroke-width="2.8" stroke-linejoin="round"/>
        <circle cx="60" cy="31" r="4.5" fill="#050507"/><circle cx="60" cy="31" r="2" fill="#4cc462"/>
        <circle cx="92" cy="86" r="14" fill="#4cc462" stroke="#050507" stroke-width="2.8"/>
        <rect x="88" y="66" width="8" height="8" fill="#e2d5bf" stroke="#050507" stroke-width="2"/>
        <circle cx="88" cy="82" r="3" fill="#b8ffc5"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 120 135">
      <path d="M32 46 L82 46 L96 126 L20 126 Z" fill="#241736" stroke="#050507" stroke-width="3.2"/>
      <path d="M36 48 C36 12, 78 12, 78 48 Z" fill="#170f24" stroke="#050507" stroke-width="3.2"/>
      <ellipse cx="57" cy="34" rx="11" ry="12" fill="#050507"/>
      <circle cx="53" cy="33" r="2.2" fill="#9459ff"/><circle cx="61" cy="33" r="2.2" fill="#9459ff"/>
      <circle cx="94" cy="48" r="13" fill="none" stroke="#9459ff" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M84 74 C84 62, 104 62, 104 74 C104 82, 98 86, 98 90 H90 C90 86, 84 82, 84 74 Z" fill="#e2d5bf" stroke="#050507" stroke-width="2.6"/>
      <circle cx="90" cy="74" r="2.2" fill="#9459ff"/><circle cx="98" cy="74" r="2.2" fill="#9459ff"/>
    </svg>`;
  }

  function getEnemySVG(type) {
    if (type === 'spearman' || type === 'acolyte') {
      const eye = type === 'acolyte' ? '#9459ff' : '#e88b2e';
      return `<svg viewBox="0 0 120 135">
        <path d="M56 50 L96 122 L66 118 L48 124 Z" fill="#23212c" stroke="#050507" stroke-width="3"/>
        <path d="M48 50 H76 L72 96 H52 Z" fill="#16141c" stroke="#050507" stroke-width="3"/>
        <path d="M52 60 H72 M53 70 H71 M54 80 H70" stroke="#e2d5bf" stroke-width="3.2"/>
        <path d="M46 24 C46 10, 76 10, 76 26 C76 36, 70 44, 68 46 H54 C52 42, 46 36, 46 24 Z" fill="#e2d5bf" stroke="#050507" stroke-width="3"/>
        <circle cx="54" cy="28" r="4" fill="#050507"/><circle cx="67" cy="28" r="4" fill="#050507"/>
        <circle cx="54" cy="28" r="1.8" fill="${eye}"/><circle cx="67" cy="28" r="1.8" fill="${eye}"/>
        <path d="M44 90 L8 22" stroke="#634832" stroke-width="4"/>
        <path d="M8 22 L2 8 L18 16 Z" fill="#b4bcc9" stroke="#050507" stroke-width="2.4"/>
      </svg>`;
    }
    if (type === 'cultist' || type === 'alchemist' || type === 'fanatic') {
      const robe = type === 'alchemist' ? '#1d3025' : type === 'fanatic' ? '#331424' : '#291724';
      const glow = type === 'fanatic' ? '#9459ff' : '#4cc462';
      return `<svg viewBox="0 0 120 135">
        <path d="M40 42 L84 42 L98 126 L26 126 Z" fill="${robe}" stroke="#050507" stroke-width="3.2"/>
        <path d="M42 44 L62 8 L82 44 Z" fill="${robe}" stroke="#050507" stroke-width="3.2"/>
        <path d="M50 28 H74 L70 46 H54 Z" fill="#4f5463" stroke="#050507" stroke-width="2.4"/>
        <circle cx="57" cy="36" r="2" fill="${glow}"/><circle cx="67" cy="36" r="2" fill="${glow}"/>
        <path d="M40 82 L12 64 L20 56 L44 74 Z" fill="${glow}" stroke="#050507" stroke-width="2.6"/>
      </svg>`;
    }
    if (type === 'executioner' || type === 'warden') {
      return `<svg viewBox="0 0 125 135">
        <path d="M36 42 H90 L98 126 H28 Z" fill="#211d24" stroke="#050507" stroke-width="3.4"/>
        <path d="M46 14 H80 L84 44 H42 Z" fill="#e2d5bf" stroke="#050507" stroke-width="3"/>
        <rect x="50" y="26" width="26" height="5" fill="#050507"/>
        <circle cx="56" cy="28.5" r="2" fill="#e33e3e"/><circle cx="70" cy="28.5" r="2" fill="#e33e3e"/>
        <path d="M34 108 L16 24" stroke="#4f3524" stroke-width="5"/>
        <path d="M16 24 C2 28, 2 52, 22 58 L26 36 Z" fill="#7d8494" stroke="#050507" stroke-width="3"/>
      </svg>`;
    }
    if (type === 'ghoul' || type === 'rat' || type === 'spider' || type === 'shade') {
      const fill = type === 'rat' ? '#2c2624' : type === 'spider' ? '#1c241e' : type === 'shade' ? '#150d26' : '#1c1824';
      const eye = type === 'spider' ? '#4cc462' : type === 'shade' ? '#9459ff' : '#e33e3e';
      return `<svg viewBox="0 0 130 120">
        <path d="M22 70 C28 40, 62 34, 96 46 L116 62 L106 112 H88 L84 82 H48 L44 112 H26 Z" fill="${fill}" stroke="#050507" stroke-width="3.4"/>
        <path d="M22 70 L6 64 L16 50 L36 44" fill="${fill}" stroke="#050507" stroke-width="3"/>
        <circle cx="26" cy="54" r="3" fill="${eye}"/>
        <path d="M52 38 L60 22 L68 38 M72 40 L84 26 L86 44" fill="#e2d5bf" stroke="#050507" stroke-width="2.4"/>
      </svg>`;
    }
    if (type === 'boss_plague') {
      return `<svg viewBox="0 0 140 145">
        <path d="M28 42 H110 L126 138 H18 Z" fill="#182b20" stroke="#050507" stroke-width="3.5"/>
        <path d="M44 42 C44 10, 96 10, 96 42 Z" fill="#20382a" stroke="#050507" stroke-width="3.2"/>
        <path d="M56 26 L18 40 L60 46 Z" fill="#e2d5bf" stroke="#050507" stroke-width="2.8"/>
        <circle cx="58" cy="32" r="4" fill="#050507"/><circle cx="58" cy="32" r="2" fill="#4cc462"/>
        <circle cx="28" cy="96" r="18" fill="#4cc462" stroke="#050507" stroke-width="3"/>
        <circle cx="24" cy="90" r="4" fill="#c7ffd1"/>
      </svg>`;
    }
    if (type === 'boss_lich') {
      return `<svg viewBox="0 0 140 145">
        <path d="M30 44 H110 L126 138 H18 Z" fill="#211236" stroke="#050507" stroke-width="3.5"/>
        <path d="M48 24 L56 4 L64 20 L70 2 L76 20 L84 4 L92 24 Z" fill="#d9a44a" stroke="#050507" stroke-width="2.6"/>
        <path d="M48 24 H92 L84 52 H56 Z" fill="#e2d5bf" stroke="#050507" stroke-width="3"/>
        <circle cx="62" cy="36" r="4" fill="#050507"/><circle cx="78" cy="36" r="4" fill="#050507"/>
        <circle cx="62" cy="36" r="2" fill="#9459ff"/><circle cx="78" cy="36" r="2" fill="#9459ff"/>
        <circle cx="24" cy="64" r="16" fill="none" stroke="#9459ff" stroke-width="3" stroke-dasharray="5 3"/>
        <circle cx="24" cy="64" r="6" fill="#d47aff"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 140 145">
      <path d="M32 42 H108 L124 138 H22 Z" fill="#361215" stroke="#050507" stroke-width="3.5"/>
      <path d="M40 42 H98 L90 120 H48 Z" fill="#191821" stroke="#050507" stroke-width="3.5"/>
      <path d="M46 68 H92 M69 44 V118" stroke="#b82525" stroke-width="2.8"/>
      <path d="M48 32 L28 4 L54 20 M90 32 L110 4 L84 20" fill="#2e2b38" stroke="#050507" stroke-width="3.2"/>
      <path d="M48 20 H90 L84 46 H54 Z" fill="#24222e" stroke="#050507" stroke-width="3.2"/>
      <rect x="55" y="30" width="28" height="5" fill="#050507"/>
      <circle cx="62" cy="32.5" r="2.6" fill="#ff9d2e"/><circle cx="76" cy="32.5" r="2.6" fill="#ff9d2e"/>
      <path d="M38 112 L8 14 L26 8 L46 106 Z" fill="#525666" stroke="#050507" stroke-width="3.2"/>
    </svg>`;
  }

  function getCurioSVG(type) {
    if (type === 'chest') {
      return `<svg viewBox="0 0 110 100">
        <rect x="14" y="34" width="82" height="54" rx="4" fill="#3d2c20" stroke="#050507" stroke-width="3.4"/>
        <path d="M14 48 H96 M30 34 V88 M80 34 V88" stroke="#2c2a36" stroke-width="5"/>
        <rect x="46" y="42" width="18" height="16" rx="2" fill="#d9a44a" stroke="#050507" stroke-width="2.5"/>
        <circle cx="55" cy="50" r="3" fill="#050507"/>
      </svg>`;
    }
    if (type === 'altar') {
      return `<svg viewBox="0 0 110 110">
        <path d="M22 96 L30 46 H80 L88 96 Z" fill="#2a2633" stroke="#050507" stroke-width="3.4"/>
        <rect x="18" y="38" width="74" height="12" fill="#3a3547" stroke="#050507" stroke-width="3"/>
        <path d="M36 42 C42 64, 48 56, 52 76 C56 58, 66 66, 72 42 Z" fill="#b82525" stroke="#050507" stroke-width="2"/>
        <circle cx="55" cy="24" r="10" fill="none" stroke="#9459ff" stroke-width="2.5"/>
      </svg>`;
    }
    if (type === 'trap') {
      return `<svg viewBox="0 0 110 90">
        <rect x="12" y="64" width="86" height="16" rx="3" fill="#2b2836" stroke="#050507" stroke-width="3"/>
        <path d="M22 64 L30 28 L38 64 M46 64 L55 20 L64 64 M72 64 L80 28 L88 64" fill="#98a0b0" stroke="#050507" stroke-width="3" stroke-linejoin="round"/>
        <path d="M55 20 L58 34 L52 34 Z" fill="#b82525"/>
      </svg>`;
    }
    if (type === 'merchant') {
      return `<svg viewBox="0 0 110 125">
        <path d="M26 42 L82 42 L94 118 H18 Z" fill="#242926" stroke="#050507" stroke-width="3.2"/>
        <path d="M34 44 C34 14, 74 14, 74 44 Z" fill="#181c1a" stroke="#050507" stroke-width="3"/>
        <circle cx="48" cy="34" r="2.2" fill="#d9a44a"/><circle cx="60" cy="34" r="2.2" fill="#d9a44a"/>
        <rect x="78" y="64" width="16" height="22" rx="3" fill="#e88b2e" stroke="#050507" stroke-width="2.6"/>
        <path d="M86 52 V64" stroke="#e2d5bf" stroke-width="2.5"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 110 95">
      <path d="M22 76 L88 62 M22 62 L88 76" stroke="#4f3524" stroke-width="8" stroke-linecap="round"/>
      <circle cx="34" cy="78" r="7" fill="#3a3645" stroke="#050507" stroke-width="2.4"/>
      <circle cx="55" cy="82" r="8" fill="#3a3645" stroke="#050507" stroke-width="2.4"/>
      <circle cx="76" cy="78" r="7" fill="#3a3645" stroke="#050507" stroke-width="2.4"/>
      <path d="M55 24 C66 40, 70 52, 55 66 C40 52, 44 40, 55 24 Z" fill="#e88b2e" stroke="#050507" stroke-width="2.4" opacity="0.22"/>
    </svg>`;
  }

  function getArchwaySVG(side, isBoss) {
    if (isBoss) {
      return `<svg viewBox="0 0 110 130">
        <defs>
          <radialGradient id="ag_boss" cx="50%" cy="62%" r="52%">
            <stop offset="0%" stop-color="#b82525" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#040406" stop-opacity="0.98"/>
          </radialGradient>
        </defs>
        <path d="M8 124 V48 C8 12, 102 12, 102 48 V124 Z" fill="#231c24" stroke="#050507" stroke-width="3.6"/>
        <path d="M20 124 V50 C20 26, 90 26, 90 50 V124 Z" fill="url(#ag_boss)" stroke="#050507" stroke-width="3"/>
        <path d="M26 44 H84 M24 68 H86 M24 92 H86 M55 28 V124" stroke="#362a33" stroke-width="3"/>
        <path d="M55 48 C46 48, 43 58, 48 66 H62 C67 58, 64 48, 55 48 Z" fill="#b82525" stroke="#050507" stroke-width="2"/>
        <circle cx="51" cy="57" r="2" fill="#050507"/><circle cx="59" cy="57" r="2" fill="#050507"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 100 120">
      <defs>
        <radialGradient id="ag_${side}" cx="50%" cy="65%" r="55%">
          <stop offset="0%" stop-color="#1a1724" stop-opacity="0.55"/>
          <stop offset="100%" stop-color="#040406" stop-opacity="0.99"/>
        </radialGradient>
      </defs>
      <path d="M8 114 V46 C8 14, 92 14, 92 46 V114 Z" fill="#221e2c" stroke="#050507" stroke-width="3.5"/>
      <path d="M20 114 V48 C20 26, 80 26, 80 48 V114 Z" fill="url(#ag_${side})" stroke="#050507" stroke-width="3"/>
      <path d="M12 62 H20 M80 54 H88 M12 88 H20 M80 84 H88" stroke="#050507" stroke-width="2"/>
      ${side === 'left'
        ? `<path d="M28 34 V48 M42 29 V46 M58 29 V46 M72 34 V48 M24 41 H76" stroke="#363145" stroke-width="2.2" opacity="0.75"/>`
        : `<path d="M24 38 L34 44 M76 36 L66 44 M22 72 L30 76" stroke="#363145" stroke-width="2.2" opacity="0.65"/>`}
    </svg>`;
  }

  function getLockSVG() {
    return `<svg viewBox="0 0 24 24">
      <path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#94887a" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="5" y="11" width="14" height="10" rx="2" fill="#24202e" stroke="#050507" stroke-width="2"/>
      <circle cx="12" cy="16" r="1.6" fill="#d9a44a"/>
    </svg>`;
  }

  function getWebSVG() {
    return `<svg viewBox="0 0 48 48">
      <path d="M2 2 L46 46 M46 2 L2 46 M24 2 V46 M2 24 H46" stroke="#b8b0c9" stroke-width="1.2" opacity="0.65"/>
      <circle cx="24" cy="24" r="9" fill="none" stroke="#d5cee3" stroke-width="1.2" opacity="0.65"/>
      <circle cx="24" cy="24" r="17" fill="none" stroke="#b8b0c9" stroke-width="1.1" opacity="0.55"/>
    </svg>`;
  }

  function getShadowSVG() {
    return `<svg viewBox="0 0 48 48">
      <defs>
        <radialGradient id="shMist" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#1b102b" stop-opacity="0.96"/>
          <stop offset="100%" stop-color="#050408" stop-opacity="0.98"/>
        </radialGradient>
      </defs>
      <path d="M6 34 C4 20, 12 8, 24 8 C36 8, 44 18, 42 32 C40 42, 30 44, 24 42 C16 44, 8 42, 6 34 Z" fill="url(#shMist)" stroke="#4c2c73" stroke-width="1.5"/>
      <path d="M10 14 Q24 22 38 14 M8 32 Q24 24 40 32" fill="none" stroke="#6d3fa6" stroke-width="1.2" opacity="0.55"/>
      <ellipse cx="18" cy="23" rx="3" ry="1.8" fill="#c78bff"/>
      <ellipse cx="30" cy="23" rx="3" ry="1.8" fill="#c78bff"/>
      <circle cx="18" cy="23" r="0.9" fill="#050408"/>
      <circle cx="30" cy="23" r="0.9" fill="#050408"/>
    </svg>`;
  }

  function getRelicSVG(id) {
    if (id === 'fang') return `<svg viewBox="0 0 24 24"><path d="M7 4 C14 4, 18 11, 16 20 C12 16, 8 11, 7 4 Z" fill="#e2d5bf" stroke="#050507" stroke-width="1.8"/><path d="M13 14 L16 20" stroke="#e33e3e" stroke-width="2"/></svg>`;
    if (id === 'monk') return `<svg viewBox="0 0 24 24"><rect x="9" y="12" width="6" height="9" fill="#e2d5bf" stroke="#050507" stroke-width="1.6"/><path d="M12 3 C15 7, 15 10, 12 12 C9 10, 9 7, 12 3 Z" fill="#e88b2e" stroke="#050507" stroke-width="1.4"/></svg>`;
    if (id === 'hourglass') return `<svg viewBox="0 0 24 24"><path d="M6 3 H18 L12 12 L18 21 H6 L12 12 Z" fill="#d9a44a" stroke="#050507" stroke-width="1.8"/></svg>`;
    if (id === 'whetstone') return `<svg viewBox="0 0 24 24"><path d="M4 16 L16 4 L20 8 L8 20 Z" fill="#8f98ab" stroke="#050507" stroke-width="1.8"/></svg>`;
    if (id === 'greed') return `<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7" fill="none" stroke="#d9a44a" stroke-width="3"/><polygon points="12,3 15,7 9,7" fill="#e33e3e"/></svg>`;
    if (id === 'amulet') return `<svg viewBox="0 0 24 24"><path d="M5 4 H19 V12 C19 17, 12 21, 12 21 C12 21, 5 17, 5 12 Z" fill="#7e96b5" stroke="#050507" stroke-width="1.8"/></svg>`;
    if (id === 'vial') return `<svg viewBox="0 0 24 24"><path d="M13 2 L5 13 H12 L10 22 L19 10 H12 Z" fill="#4cc462" stroke="#050507" stroke-width="1.6"/></svg>`;
    return `<svg viewBox="0 0 24 24"><path d="M12 20 C6 15, 3 11, 3 7.5 A4.5 4.5 0 0 1 12 6 A4.5 4.5 0 0 1 21 7.5 C21 11, 18 15, 12 20 Z" fill="#e33e3e" stroke="#050507" stroke-width="1.8"/></svg>`;
  }

  function getGeneratorSVG(chain, cls) {
    if (chain === 'attack') {
      if (cls === 'plague') return `<svg viewBox="0 0 40 40"><rect x="7" y="10" width="26" height="22" rx="4" fill="#233b2b" stroke="#050507" stroke-width="2.4"/><circle cx="20" cy="21" r="7" fill="#4cc462" stroke="#050507" stroke-width="2"/><path d="M16 10 V5 H24 V10" fill="none" stroke="#e2d5bf" stroke-width="2.2"/></svg>`;
      if (cls === 'necromancer') return `<svg viewBox="0 0 40 40"><rect x="8" y="6" width="24" height="28" rx="3" fill="#2d1945" stroke="#050507" stroke-width="2.4"/><circle cx="20" cy="20" r="6" fill="none" stroke="#9459ff" stroke-width="2.2"/><circle cx="20" cy="20" r="2.2" fill="#e4d4ff"/></svg>`;
      return `<svg viewBox="0 0 40 40"><path d="M5 15 H35 L31 22 H24 V28 H28 V33 H12 V28 H16 V22 H9 Z" fill="#4a4e5e" stroke="#050507" stroke-width="2.4" stroke-linejoin="round"/><path d="M8 15 H32 V18 H8 Z" fill="#7c8399"/></svg>`;
    }
    if (chain === 'heal') {
      return `<svg viewBox="0 0 40 40">
        <rect x="7" y="12" width="26" height="21" rx="4" fill="#593a2b" stroke="#050507" stroke-width="2.4"/>
        <path d="M14 12 V8 A6 6 0 0 1 26 8 V12" fill="none" stroke="#e2d5bf" stroke-width="2.4"/>
        <rect x="17.5" y="17" width="5" height="11" rx="1" fill="#4cc462"/>
        <rect x="14.5" y="20" width="11" height="5" rx="1" fill="#4cc462"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 40 40"><path d="M8 20 H32 L28 32 H12 Z" fill="#3a3747" stroke="#050507" stroke-width="2.4"/><path d="M20 5 C25 10, 27 14, 20 20 C13 14, 15 10, 20 5 Z" fill="#e88b2e" stroke="#050507" stroke-width="2"/></svg>`;
  }

  function getItemSVG(chain, lvl, cls) {
    if (chain === 'attack') {
      if (cls === 'plague') {
        const cols = ['#4cc462', '#70e052', '#38a852', '#a2f048', '#d4ff6b'];
        const c = cols[Math.min(4, lvl - 1)];
        return `<svg viewBox="0 0 48 48">
          <rect x="20" y="6" width="8" height="7" fill="#e2d5bf" stroke="#050507" stroke-width="2.2"/>
          <circle cx="24" cy="27" r="${10 + lvl * 1.1}" fill="${c}" stroke="#050507" stroke-width="2.6"/>
          <circle cx="20" cy="23" r="3" fill="#ffffff" opacity="0.65"/>
          ${lvl >= 4 ? `<circle cx="24" cy="27" r="17" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="4 3"/>` : ''}
        </svg>`;
      }
      if (cls === 'necromancer') {
        const cols = ['#7b48db', '#9459ff', '#b06bff', '#d47aff', '#ff6bd6'];
        const c = cols[Math.min(4, lvl - 1)];
        return `<svg viewBox="0 0 48 48">
          <path d="M24 6 L38 24 L24 42 L10 24 Z" fill="${c}" stroke="#050507" stroke-width="2.6"/>
          <circle cx="24" cy="24" r="${4 + lvl * 0.9}" fill="#050507"/>
          <circle cx="24" cy="24" r="2.5" fill="#ffffff"/>
          ${lvl >= 4 ? `<circle cx="24" cy="24" r="18" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="5 3"/>` : ''}
        </svg>`;
      }
      const fills = ['#7a6d65', '#b4bcc9', '#99a3b5', '#d9a44a', '#e33e3e'];
      const f = fills[Math.min(4, lvl - 1)];
      return `<svg viewBox="0 0 48 48">
        <path d="M11 37 L36 8 L41 13 L16 42 Z" fill="${f}" stroke="#050507" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M8 31 L19 42" stroke="#d9a44a" stroke-width="4.5" stroke-linecap="round"/>
        ${lvl >= 3 ? `<path d="M20 27 L34 12" stroke="#ffffff" stroke-width="2" opacity="0.7"/>` : ''}
      </svg>`;
    }
    if (chain === 'heal') {
      const fills = ['#e2d5bf', '#4cc462', '#b82525', '#e33e3e', '#d9a44a'];
      const f = fills[Math.min(4, lvl - 1)];
      return `<svg viewBox="0 0 48 48">
        <rect x="20" y="6" width="8" height="6" fill="#825a3c" stroke="#050507" stroke-width="2"/>
        <circle cx="24" cy="27" r="${10 + lvl}" fill="${f}" stroke="#050507" stroke-width="2.6"/>
        <path d="M24 21 V33 M18 27 H30" stroke="${lvl === 1 ? '#b82525' : '#ffffff'}" stroke-width="3"/>
      </svg>`;
    }
    if (chain === 'shield') {
      const fills = ['#6b819e', '#8aa3c4', '#d9a44a'];
      const f = fills[Math.min(2, lvl - 1)];
      return `<svg viewBox="0 0 48 48">
        <path d="M10 10 H38 V24 C38 34, 24 41, 24 41 C24 41, 10 34, 10 24 Z" fill="${f}" stroke="#050507" stroke-width="2.8"/>
        <path d="M24 14 V34 M16 22 H32" stroke="#050507" stroke-width="2.2" opacity="0.7"/>
      </svg>`;
    }
    if (chain === 'salt') {
      const fills = ['#d5e0eb', '#a3d5ff', '#fff0a6'];
      const f = fills[Math.min(2, lvl - 1)];
      return `<svg viewBox="0 0 48 48">
        <polygon points="24,6 38,24 24,42 10,24" fill="${f}" stroke="#050507" stroke-width="2.6"/>
        <path d="M24 14 V34 M16 24 H32" stroke="#ffffff" stroke-width="2.4"/>
      </svg>`;
    }
    if (chain === 'coin') {
      const fills = ['#c99238', '#e6b252', '#ffe07d'];
      const f = fills[Math.min(2, lvl - 1)];
      return `<svg viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="${12 + lvl * 1.6}" fill="${f}" stroke="#050507" stroke-width="2.8"/>
        <circle cx="24" cy="24" r="${6 + lvl}" fill="none" stroke="#7a5210" stroke-width="2"/>
      </svg>`;
    }
    const glows = ['#c97724', '#e88b2e', '#f5a63d', '#ffc252', '#fff0a6'];
    const g = glows[Math.min(4, lvl - 1)];
    return `<svg viewBox="0 0 48 48">
      <path d="M22 24 H26 L25 42 H23 Z" fill="#593a24" stroke="#050507" stroke-width="2"/>
      <path d="M24 5 C${29 + lvl} 12, ${31 + lvl} 18, 24 25 C${17 - lvl} 18, ${19 - lvl} 12, 24 5 Z" fill="${g}" stroke="#050507" stroke-width="2.4"/>
      <circle cx="24" cy="17" r="${2.5 + lvl * 0.5}" fill="#fff8d6"/>
    </svg>`;
  }

  // --- ПОДДЕРЖКА КАСТОМНОЙ ГРАФИКИ ИЗ ПАПКИ assets/ ---
  // Если положишь в папку assets/ файлы .webp или .png с нужными именами
  // (см. assets/README.txt), игра автоматически подменит ими SVG.
  const loadedSprites = Object.create(null);

  // Список ключей, которые автоматически проверяются при старте (один раз, без мерцания)
  const PROBE_KEYS = [
    // Фоны биомов (bg_catacombs — псевдоним для 1-го биома)
    'bg_catacombs', 'bg_biome_1', 'bg_biome_2', 'bg_biome_3',
    // Герои: стойка (idle) и кадр удара (atk)
    'crusader_idle', 'crusader_atk',
    'plague_idle', 'plague_atk',
    'necromancer_idle', 'necromancer_atk',
    // Враги: стойка и удар
    'spearman_idle', 'spearman_atk',
    'cultist_idle', 'cultist_atk',
    'ghoul_idle', 'ghoul_atk',
    'executioner_idle', 'executioner_atk',
    'rat_idle', 'rat_atk',
    'spider_idle', 'spider_atk',
    'alchemist_idle', 'alchemist_atk',
    'warden_idle', 'warden_atk',
    'shade_idle', 'shade_atk',
    'fanatic_idle', 'fanatic_atk',
    'acolyte_idle', 'acolyte_atk',
    'boss_knight_idle', 'boss_knight_atk',
    'boss_plague_idle', 'boss_plague_atk',
    'boss_lich_idle', 'boss_lich_atk',
    // Предметы: мечи (Крестоносец), колбы (Доктор), магия (Некромант)
    'sword_1', 'sword_2', 'sword_3', 'sword_4', 'sword_5',
    'plague_1', 'plague_2', 'plague_3', 'plague_4', 'plague_5',
    'necro_1', 'necro_2', 'necro_3', 'necro_4', 'necro_5',
    // Зелья и факелы (поддерживаются оба варианта имён)
    'potion_1', 'potion_2', 'potion_3', 'potion_4', 'potion_5',
    'heal_1', 'heal_2', 'heal_3', 'heal_4', 'heal_5',
    'torch_1', 'torch_2', 'torch_3', 'torch_4', 'torch_5',
    'light_1', 'light_2', 'light_3', 'light_4', 'light_5',
    // Побочные предметы
    'shield_1', 'shield_2', 'shield_3',
    'salt_1', 'salt_2', 'salt_3',
    'coin_1', 'coin_2', 'coin_3',
    // Генераторы
    'gen_anvil', 'gen_crusader', 'gen_plague', 'gen_necromancer',
    'gen_satchel', 'gen_heal', 'gen_brazier', 'gen_light'
  ];

  function probeSingleKey(key, onFound) {
    const imgWebp = new Image();
    imgWebp.onload = () => {
      loadedSprites[key] = `assets/${key}.webp`;
      if (onFound) onFound(key);
    };
    imgWebp.onerror = () => {
      const imgPng = new Image();
      imgPng.onload = () => {
        loadedSprites[key] = `assets/${key}.png`;
        if (onFound) onFound(key);
      };
      imgPng.src = `assets/${key}.png`;
    };
    imgWebp.src = `assets/${key}.webp`;
  }

  function preloadCustomAssets(onAnyLoaded) {
    let timer = null;
    const notify = () => {
      if (!onAnyLoaded) return;
      clearTimeout(timer);
      timer = setTimeout(onAnyLoaded, 60);
    };
    PROBE_KEYS.forEach((k) => probeSingleKey(k, notify));
  }

  function getSpriteUrl(...keys) {
    for (let i = 0; i < keys.length; i++) {
      if (keys[i] && loadedSprites[keys[i]]) return loadedSprites[keys[i]];
    }
    return null;
  }

  function imgTag(url, alt = '') {
    return `<img src="${url}" alt="${alt}" draggable="false" />`;
  }

  function getHeroArt(cls, pose = 'idle') {
    const url = pose === 'atk'
      ? getSpriteUrl(`${cls}_atk`, `${cls}_idle`)
      : getSpriteUrl(`${cls}_idle`);
    return url ? imgTag(url, cls) : getHeroSVG(cls);
  }

  function getEnemyArt(type, pose = 'idle') {
    const url = pose === 'atk'
      ? getSpriteUrl(`${type}_atk`, `${type}_idle`)
      : getSpriteUrl(`${type}_idle`);
    return url ? imgTag(url, type) : getEnemySVG(type);
  }

  function getGeneratorArt(chain, cls) {
    let url = null;
    if (chain === 'attack') {
      url = cls === 'crusader'
        ? getSpriteUrl('gen_crusader', 'gen_anvil')
        : getSpriteUrl(`gen_${cls}`);
    } else if (chain === 'heal') {
      url = getSpriteUrl('gen_heal', 'gen_satchel');
    } else if (chain === 'light') {
      url = getSpriteUrl('gen_light', 'gen_brazier');
    }
    return url ? imgTag(url, chain) : getGeneratorSVG(chain, cls);
  }

  function getItemArt(chain, lvl, cls) {
    let url = null;
    if (chain === 'attack') {
      const prefix = cls === 'plague' ? 'plague' : cls === 'necromancer' ? 'necro' : 'sword';
      url = getSpriteUrl(`${prefix}_${lvl}`);
    } else if (chain === 'heal') {
      url = getSpriteUrl(`potion_${lvl}`, `heal_${lvl}`);
    } else if (chain === 'light') {
      url = getSpriteUrl(`torch_${lvl}`, `light_${lvl}`);
    } else {
      url = getSpriteUrl(`${chain}_${lvl}`);
    }
    return url ? imgTag(url, `${chain}_${lvl}`) : getItemSVG(chain, lvl, cls);
  }

  function getBiomeBgUrl(biomeNum) {
    if (biomeNum === 1) return getSpriteUrl('bg_biome_1', 'bg_catacombs');
    return getSpriteUrl(`bg_biome_${biomeNum}`);
  }

  global.CRYPT_ART = {
    preloadCustomAssets,
    getSpriteUrl,
    getBiomeBgUrl,
    getHeroSVG: getHeroArt,
    getEnemySVG: getEnemyArt,
    getCurioSVG,
    getArchwaySVG,
    getLockSVG,
    getWebSVG,
    getShadowSVG,
    getRelicSVG,
    getGeneratorSVG: getGeneratorArt,
    getItemSVG: getItemArt
  };

})(window);
