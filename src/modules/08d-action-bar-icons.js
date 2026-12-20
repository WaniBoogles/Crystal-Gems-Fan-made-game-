// StevenUniverseGame — Action Bar, Move-Type Chips & Skill Icon SVGs
Object.assign(StevenUniverseGame.prototype, {
  // Paint the gem-type of each hotbar move (J / K / L) with its matchup colour.
  syncMoveTypeChips() {
    const paint = (owner, ids) => {
      ['j', 'k', 'l'].forEach((slot, idx) => {
        const el = document.getElementById(ids[idx]);
        if (!el) return;
        const typeEl = el.querySelector('.action-type');
        if (!owner) {
          if (typeEl) { typeEl.textContent = ['ATTACK', 'SPECIAL', 'SKILL'][idx]; typeEl.style.color = ''; }
          return;
        }
        const type = owner.getMoveType(slot);
        const meta = getTypeMeta(type);
        if (typeEl) {
          typeEl.textContent = `${meta.icon} ${meta.label}`;
          typeEl.style.color = meta.color;
        }
        const stab = owner.getStabMultiplier(slot) > 1 ? ' (STAB +20%)' : '';
        el.title = `${meta.label} move${stab}`;
      });
    };
    paint(this.player, ['slotJ', 'slotK', 'slotL']);
    paint(this.playerMode === '2p' ? this.player2 : null, ['slotP2_J', 'slotP2_K', 'slotP2_L']);
  },

  getSkillThemeColor(charId) {
    const palette = {
      steven: '#ff5995',
      garnet: '#ef4444',
      amethyst: '#a855f7',
      pearl: '#38bdf8',
      bismuth: '#f97316',
      peridot: '#22c55e',
      lapis: '#0ea5e9',
      rose: '#f43f5e',
      connie: '#ec4899',
      jasper: '#f59e0b',
      stevonnie: '#ec4899',
      smoky: '#a855f7',
      rainbow2: '#38bdf8',
      sunstone: '#f97316',
      sugilite: '#9333ea',
      sardonyx: '#fb7185',
      opal: '#818cf8',
      malachite: '#14b8a6',
      rainbowClassic: '#f43f5e'
    };
    return palette[charId] || '#f472b6';
  },

  getSkillIconSvg(charId, slot) {
    if (slot === 'q' || slot === 'tag') {
      return `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 12A9 9 0 0 1 23 8.5" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/>
        <polygon points="24.5,4.5 25.5,11 19,9.5" fill="#fde047"/>
        <path d="M24 20A9 9 0 0 1 9 23.5" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
        <polygon points="7.5,27.5 6.5,21 13,22.5" fill="#38bdf8"/>
      </svg>`;
    }

    const c = this.getSkillThemeColor(charId);
    const icons = {
      // ================= 10 CRYSTAL GEMS =================
      steven: {
        // Pink Rose Shield
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="11.5" fill="#ff5995" fill-opacity="0.28" stroke="#ff5995" stroke-width="2.4"/>
          <circle cx="16" cy="16" r="7" stroke="#fbcfe8" stroke-width="1.6"/>
          <path d="M16 11.5C18.5 11.5 20 13.5 18.8 16C17.6 18.4 14 18.5 13 16.2C12.2 14.3 14.2 12.8 16 14" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/>
        </svg>`,
        // Shield Ricochet
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 22L14 11L21 17L28 9" stroke="#fbcfe8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 2.5"/>
          <circle cx="24" cy="12" r="5.5" fill="#ff5995" stroke="#fff" stroke-width="1.8"/>
          <circle cx="24" cy="12" r="2" fill="#fbcfe8"/>
        </svg>`,
        // Spiky Bubble & Heal
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="10.5" fill="#f472b6" fill-opacity="0.28" stroke="#fbcfe8" stroke-width="2"/>
          <polygon points="16,2 18,6 14,6" fill="#ff5995"/>
          <polygon points="16,30 18,26 14,26" fill="#ff5995"/>
          <polygon points="2,16 6,14 6,18" fill="#ff5995"/>
          <polygon points="30,16 26,14 26,18" fill="#ff5995"/>
          <path d="M16 11.5V20.5M11.5 16H20.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
        </svg>`,
        // Bubble Roll Dash
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 11H13M3 16H11M5 21H13" stroke="#fbcfe8" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="20.5" cy="16" r="7.5" fill="#ff5995" fill-opacity="0.35" stroke="#fff" stroke-width="2"/>
          <path d="M18 12.5A4 4 0 0 1 24 14.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`,
        // Pink Diamond Dominion
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,3 27,9.5 27,22.5 16,29 5,22.5 5,9.5" fill="#ff4d9e" fill-opacity="0.32" stroke="#ff4d9e" stroke-width="2.2"/>
          <polygon points="16,8 22,16 16,24 10,16" fill="#fbcfe8" stroke="#fff" stroke-width="1.6"/>
        </svg>`
      },

      garnet: {
        // Power Boxer Gauntlet
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 14C7 10 10 8 14 8H21C24.5 8 26 10.5 26 14V20C26 23 23.5 25 20 25H12C9 25 7 22.5 7 19.5V14Z" fill="#ef4444" fill-opacity="0.88" stroke="#fde047" stroke-width="2"/>
          <path d="M12 8V15M16.5 8V15M21 8V15" stroke="#7f1d1d" stroke-width="2" stroke-linecap="round"/>
          <polygon points="16,17 19,20 16,23 13,20" fill="#fde047"/>
        </svg>`,
        // Rocket Gauntlet
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 16L10 12V20L3 16Z" fill="#fde047"/>
          <path d="M6 16L11 13.5V18.5L6 16Z" fill="#f97316"/>
          <rect x="11" y="10" width="15" height="12" rx="4" fill="#ef4444" stroke="#fff" stroke-width="2"/>
          <path d="M18 10V22" stroke="#7f1d1d" stroke-width="1.8"/>
          <circle cx="22" cy="16" r="2" fill="#fde047"/>
        </svg>`,
        // Giant Gauntlets Slam
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="4" width="16" height="14" rx="4" fill="#ef4444" stroke="#fde047" stroke-width="2"/>
          <path d="M4 26L11 22L16 27L21 22L28 26" stroke="#fde047" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M16 18V24" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        // Future-Vision Flash Step
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="6,11 18,11 15,21 3,21" fill="#ef4444" fill-opacity="0.55"/>
          <polygon points="14,11 28,11 25,21 11,21" fill="#38bdf8" fill-opacity="0.85" stroke="#fff" stroke-width="1.6"/>
          <polygon points="20,13 21.3,15.5 24,16 21.3,16.5 20,19 18.7,16.5 16,16 18.7,15.5" fill="#fde047"/>
        </svg>`,
        // Rocket Gauntlet Nova
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,2 19,11 29,11 21,17 24,27 16,21 8,27 11,17 3,11 13,11" fill="#ef4444" stroke="#fde047" stroke-width="1.9" stroke-linejoin="round"/>
          <circle cx="16" cy="15.5" r="4" fill="#fde047"/>
        </svg>`
      },

      amethyst: {
        // Spiked Dual Whip
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 25C10 25 11 19 16 17C21 15 26 17 25 10C24 6 19 5 15 8" stroke="#c084fc" stroke-width="2.8" stroke-linecap="round"/>
          <polygon points="15,8 11,6 13,11" fill="#fff"/>
          <polygon points="25,13 29,12 26,16" fill="#f0abfc"/>
          <polygon points="16,17 19,21 14,20" fill="#f0abfc"/>
        </svg>`,
        // Sonic Spin Dash
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="10.5" fill="#a855f7" fill-opacity="0.32" stroke="#c084fc" stroke-width="2.2"/>
          <path d="M16 6A10 10 0 0 1 26 16M16 26A10 10 0 0 1 6 16" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="16" cy="16" r="4" fill="#f0abfc"/>
        </svg>`,
        // Whip Quake
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="6,27 10,12 14,27" fill="#a855f7" stroke="#f0abfc" stroke-width="1.6"/>
          <polygon points="13,27 17,6 21,27" fill="#c084fc" stroke="#fff" stroke-width="1.6"/>
          <polygon points="20,27 24,14 28,27" fill="#a855f7" stroke="#f0abfc" stroke-width="1.6"/>
          <line x1="3" y1="27" x2="29" y2="27" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        // Cartwheel Evade
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 22C7 12 14 7 23 10" stroke="#c084fc" stroke-width="2.6" stroke-linecap="round"/>
          <polygon points="26,11 20,6 21,14" fill="#fff"/>
          <path d="M11 24C14 19 19 18 25 21" stroke="#a855f7" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        // Quartz Meteor Cyclone
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="16" cy="9" rx="11" ry="4" stroke="#f0abfc" stroke-width="2.2"/>
          <ellipse cx="16" cy="16" rx="8" ry="3.2" stroke="#c084fc" stroke-width="2.2"/>
          <ellipse cx="16" cy="23" rx="5" ry="2.4" stroke="#fff" stroke-width="2.2"/>
          <circle cx="16" cy="28" r="2" fill="#f0abfc"/>
        </svg>`
      },

      pearl: {
        // Ballet Spear Thrust
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="5" y1="27" x2="20" y2="12" stroke="#bae6fd" stroke-width="2.4" stroke-linecap="round"/>
          <polygon points="28,4 22,15 17,10" fill="#38bdf8" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M17 15L14 12" stroke="#fbcfe8" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        // Holo-Spear Volley (3 Spears)
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="5" y1="16" x2="25" y2="16" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>
          <polygon points="29,16 23,13 23,19" fill="#fff"/>
          <line x1="6" y1="9" x2="22" y2="9" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>
          <polygon points="26,9 20,6.5 20,11.5" fill="#bae6fd"/>
          <line x1="6" y1="23" x2="22" y2="23" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>
          <polygon points="26,23 20,20.5 20,25.5" fill="#bae6fd"/>
        </svg>`,
        // Holo-Pearl Silhouette
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="15" cy="8.5" r="3.8" fill="#38bdf8" fill-opacity="0.45" stroke="#e0f2fe" stroke-width="1.8"/>
          <path d="M15 13L10 26H20L15 13Z" fill="#38bdf8" fill-opacity="0.38" stroke="#bae6fd" stroke-width="1.8" stroke-linejoin="round"/>
          <line x1="17" y1="17" x2="28" y2="13" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        // Ribbon Dash
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 22C9 12 16 24 22 13C24 9 27 9 28 10" stroke="#f9a8d4" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M6 14C11 8 17 16 24 8" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        // Prism Blade Symphony
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,3 20,13 29,16 20,19 16,29 12,19 3,16 12,13" fill="#38bdf8" fill-opacity="0.45" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="16" cy="16" r="3.5" fill="#e0f2fe"/>
        </svg>`
      },

      bismuth: {
        // Forge Warhammer
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="7" y1="26" x2="17" y2="16" stroke="#cbd5e1" stroke-width="3.2" stroke-linecap="round"/>
          <rect x="13" y="5" width="14" height="10" rx="2.5" transform="rotate(35 20 10)" fill="#f97316" stroke="#fde047" stroke-width="2"/>
        </svg>`,
        // Molten Hammer Leap
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 23C8 10 19 7 25 14" stroke="#fde047" stroke-width="2.2" stroke-dasharray="3 2" stroke-linecap="round"/>
          <rect x="18" y="13" width="10" height="8" rx="2" fill="#f97316" stroke="#fff" stroke-width="1.8"/>
          <path d="M16 25H29" stroke="#fb923c" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`,
        // Breaking Point
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="9" y="5" width="14" height="10" rx="2" fill="#94a3b8" stroke="#f97316" stroke-width="2"/>
          <polygon points="16,28 10,15 22,15" fill="#f97316" stroke="#fde047" stroke-width="1.8" stroke-linejoin="round"/>
        </svg>`,
        // Iron Sidestep
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 12H16M3 16H19M5 20H16" stroke="#fb923c" stroke-width="2.4" stroke-linecap="round"/>
          <polygon points="28,16 19,9 19,23" fill="#fde047" stroke="#f97316" stroke-width="1.6"/>
        </svg>`,
        // Anvil Forge Cataclysm
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 13H27L23 20H9L5 13Z" fill="#64748b" stroke="#fde047" stroke-width="1.8"/>
          <rect x="10" y="20" width="12" height="5" fill="#475569" stroke="#f97316" stroke-width="1.6"/>
          <path d="M11 9L13 4M16 9V3M21 9L19 4" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`
      },

      peridot: {
        // Ferrokinetic Claws
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 24L18 7M13 26L24 9M19 25L27 14" stroke="#4ade80" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="16" cy="16" r="2.2" fill="#fde047"/>
        </svg>`,
        // Scrap Salvo (Gear & Metal)
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="6" stroke="#22c55e" stroke-width="2.6"/>
          <circle cx="16" cy="16" r="2.2" fill="#bbf7d0"/>
          <path d="M16 5V9M16 23V27M5 16H9M23 16H27M8.5 8.5L11 11M21 21L23.5 23.5M23.5 8.5L21 11M11 21L8.5 23.5" stroke="#86efac" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        // Flask Robonoid
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="13" r="7.5" fill="#22c55e" fill-opacity="0.35" stroke="#86efac" stroke-width="2"/>
          <polygon points="16,9 19.5,15.5 12.5,15.5" fill="#4ade80"/>
          <path d="M11 20L8 27M16 21V27M21 20L24 27" stroke="#bbf7d0" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        // Hover-Disc Evade
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="18" cy="19" rx="9" ry="4" fill="#22c55e" fill-opacity="0.45" stroke="#bbf7d0" stroke-width="2"/>
          <path d="M4 13H12M3 18H9" stroke="#86efac" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        // Ferro-Orbital Barrage
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="16" cy="16" rx="12" ry="6" transform="rotate(-25 16 16)" stroke="#4ade80" stroke-width="2.2"/>
          <ellipse cx="16" cy="16" rx="12" ry="6" transform="rotate(25 16 16)" stroke="#86efac" stroke-width="2.2"/>
          <polygon points="16,11 20,18 12,18" fill="#fde047"/>
        </svg>`
      },

      lapis: {
        // Water Scythe Blades
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 25C9 12 18 6 27 8C21 12 18 18 19 25C15 21 10 21 6 25Z" fill="#0ea5e9" fill-opacity="0.7" stroke="#bae6fd" stroke-width="1.8" stroke-linejoin="round"/>
        </svg>`,
        // Hydro Fist
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 19C8 19 10 15 13 12H23C26 12 28 14 28 17C28 20 26 22 22 22H12L4 19Z" fill="#0ea5e9" fill-opacity="0.78" stroke="#e0f2fe" stroke-width="2" stroke-linejoin="round"/>
          <path d="M16 12V17M21 12V17" stroke="#0369a1" stroke-width="1.8"/>
        </svg>`,
        // Tidal Wave
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 24C6 12 14 6 22 9C26 10.5 27 15 23 17C19 18.5 17 15 20 13" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
          <path d="M4 25H28" stroke="#bae6fd" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`,
        // Hydro Wing Glide
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 20C11 10 4 8 3 15C5 19 10 21 16 20Z" fill="#38bdf8" fill-opacity="0.7" stroke="#e0f2fe" stroke-width="1.6"/>
          <path d="M16 20C21 10 28 8 29 15C27 19 22 21 16 20Z" fill="#38bdf8" fill-opacity="0.7" stroke="#e0f2fe" stroke-width="1.6"/>
        </svg>`,
        // Ocean Monarch Tsunami
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 25C7 10 18 5 26 10C29 12 28 17 24 18C20 19 19 15 21 13" stroke="#bae6fd" stroke-width="2.8" stroke-linecap="round"/>
          <polygon points="10,7 13,11 16,6 19,11 22,7 20,12 12,12" fill="#fde047"/>
          <path d="M3 26C9 23 15 28 21 25C24 23.5 27 24.5 29 26" stroke="#0ea5e9" stroke-width="2.6" stroke-linecap="round"/>
        </svg>`
      },

      rose: {
        // Rose Broadsword
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="27,5 21,17 15,11" fill="#f43f5e" stroke="#fecdd3" stroke-width="1.6" stroke-linejoin="round"/>
          <line x1="18" y1="14" x2="8" y2="24" stroke="#fbcfe8" stroke-width="3" stroke-linecap="round"/>
          <path d="M9 17L15 23" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`,
        // Rose Crest Shield
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="11" fill="#f43f5e" fill-opacity="0.3" stroke="#fda4af" stroke-width="2.2"/>
          <polygon points="16,8 19,14 25,16 19,18 16,24 13,18 7,16 13,14" fill="#fde68a" stroke="#fff" stroke-width="1.2"/>
        </svg>`,
        // Sacred Tears of Life
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 5C16 5 24 14 24 19.5A8 8 0 0 1 8 19.5C8 14 16 5 16 5Z" fill="#f43f5e" fill-opacity="0.55" stroke="#fecdd3" stroke-width="2"/>
          <path d="M16 15V22M12.5 18.5H19.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        // Floating Petal Glide
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="21" cy="12" rx="6" ry="3.5" transform="rotate(-30 21 12)" fill="#fda4af" stroke="#fff" stroke-width="1.5"/>
          <ellipse cx="13" cy="21" rx="5" ry="3" transform="rotate(20 13 21)" fill="#f43f5e" stroke="#fecdd3" stroke-width="1.5"/>
          <path d="M5 16C9 12 15 15 22 19" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/>
        </svg>`,
        // Rose Quartz Sanctuary
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="11" stroke="#fde68a" stroke-width="2" stroke-dasharray="4 2.5"/>
          <circle cx="16" cy="16" r="6.5" fill="#f43f5e" fill-opacity="0.65" stroke="#fff" stroke-width="1.8"/>
          <circle cx="16" cy="16" r="2.2" fill="#fde68a"/>
        </svg>`
      },

      connie: {
        // Iaido Pink Sword
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 26L25 7" stroke="#f9a8d4" stroke-width="3" stroke-linecap="round"/>
          <path d="M10 10C16 9 22 14 23 21" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
          <path d="M7 20L12 25" stroke="#2dd4bf" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`,
        // Sworn Iai-Lunge
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 16H25" stroke="#ec4899" stroke-width="3" stroke-linecap="round"/>
          <polygon points="29,16 21,10 23,16 21,22" fill="#fff"/>
          <path d="M6 10H15M6 22H15" stroke="#2dd4bf" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        // Tactical Parry
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 25L25 7" stroke="#f9a8d4" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M7 7L25 25" stroke="#2dd4bf" stroke-width="2.6" stroke-linecap="round"/>
          <polygon points="16,9 18,14 23,16 18,18 16,23 14,18 9,16 14,14" fill="#fde047"/>
        </svg>`,
        // Shadow Step
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 20L14 10L12 18L22 8L20 16L28 11" stroke="#2dd4bf" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
        // Rose Crescent Tempest
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M8 24C14 10 24 8 27 12C22 15 19 21 20 26" stroke="#ec4899" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M5 17C11 6 20 5 24 8" stroke="#fef08a" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M12 27C18 18 25 16 28 19" stroke="#f9a8d4" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`
      },

      jasper: {
        // Beta Juggernaut Fist
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="6,13 13,8 24,10 27,18 21,25 10,24" fill="#f59e0b" fill-opacity="0.82" stroke="#fed7aa" stroke-width="2" stroke-linejoin="round"/>
          <path d="M11 13L18 16L12 20" stroke="#9a3412" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        // Crash Helmet Bull-Rush
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 21V13C6 9 11 7 17 7L27 14L24 22H6Z" fill="#f59e0b" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="27,14 30,11 25,18" fill="#fde047"/>
          <line x1="10" y1="15" x2="19" y2="15" stroke="#7c2d12" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        // Quartz Tornado
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="9.5" fill="#ea580c" fill-opacity="0.45" stroke="#fde047" stroke-width="2.2"/>
          <polygon points="16,3 19,8 13,8" fill="#f59e0b"/>
          <polygon points="29,16 24,19 24,13" fill="#f59e0b"/>
          <polygon points="16,29 13,24 19,24" fill="#f59e0b"/>
          <polygon points="3,16 8,13 8,19" fill="#f59e0b"/>
          <circle cx="16" cy="16" r="3.5" fill="#fff"/>
        </svg>`,
        // Juggernaut Step
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 11H16L22 16L16 21H4" stroke="#f59e0b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M18 10L26 16L18 22" stroke="#fde047" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
        // Apex Quartz Comet
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 25L15 14M6 17L14 9M14 26L22 18" stroke="#f97316" stroke-width="2.4" stroke-linecap="round"/>
          <polygon points="28,6 22,19 13,10" fill="#fde047" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
        </svg>`
      },

      // ================= 9 CANONICAL FUSIONS =================
      stevonnie: {
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="13" cy="17" r="7.5" fill="#ec4899" fill-opacity="0.45" stroke="#fbcfe8" stroke-width="2"/>
          <path d="M14 24L27 6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M15 19L20 23" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="16" cy="22" rx="11" ry="4.5" fill="#ec4899" fill-opacity="0.55" stroke="#fff" stroke-width="2"/>
          <path d="M16 6V17M11 12L16 17L21 12" stroke="#fde047" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M8 25C16 23 23 16 25 6C20 11 14 14 7 15" stroke="#f472b6" stroke-width="3" stroke-linecap="round"/>
          <polygon points="24,8 26,13 21,11" fill="#fff"/>
        </svg>`,
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 20L16 10L27 16L16 22" stroke="#f9a8d4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,3 20,12 29,12 22,18 24,27 16,22 8,27 10,18 3,12 12,12" fill="#ec4899" stroke="#fde047" stroke-width="1.8" stroke-linejoin="round"/>
        </svg>`
      },

      smoky: {
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="18" r="8" fill="#a855f7" fill-opacity="0.5" stroke="#f0abfc" stroke-width="2.2"/>
          <circle cx="16" cy="18" r="3" fill="#fff"/>
          <path d="M16 10C16 5 22 4 26 7" stroke="#fbcfe8" stroke-width="2" stroke-linecap="round"/>
        </svg>`,
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="9" cy="12" r="5" fill="#c084fc" stroke="#fff" stroke-width="1.6"/>
          <circle cx="23" cy="20" r="5" fill="#f472b6" stroke="#fff" stroke-width="1.6"/>
          <line x1="13" y1="14" x2="19" y2="18" stroke="#fde047" stroke-width="2.4"/>
        </svg>`,
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="16" cy="9" rx="10" ry="3.5" stroke="#f0abfc" stroke-width="2.2"/>
          <ellipse cx="16" cy="16" rx="7.5" ry="3" stroke="#a855f7" stroke-width="2.2"/>
          <ellipse cx="16" cy="23" rx="4.5" ry="2.2" stroke="#fff" stroke-width="2.2"/>
        </svg>`,
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 16H21" stroke="#c084fc" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="23" cy="16" r="5" fill="#a855f7" stroke="#fff" stroke-width="1.8"/>
        </svg>`,
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="10" r="4.5" fill="#f472b6" stroke="#fff" stroke-width="1.6"/>
          <circle cx="10" cy="21" r="4.5" fill="#a855f7" stroke="#fff" stroke-width="1.6"/>
          <circle cx="22" cy="21" r="4.5" fill="#c084fc" stroke="#fff" stroke-width="1.6"/>
        </svg>`
      },

      rainbow2: {
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 16C7 9 11 5 16 5C21 5 25 9 25 16H7Z" fill="#38bdf8" fill-opacity="0.65" stroke="#fbcfe8" stroke-width="2"/>
          <path d="M16 16V26C16 28 19 28 19 26" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`,
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 24C10 18 16 14 25 10" stroke="#f472b6" stroke-width="2.8" stroke-linecap="round"/>
          <path d="M7 27C12 21 18 17 27 13" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>
          <polygon points="27,7 22,14 19,9" fill="#fde047"/>
        </svg>`,
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="4" y1="12" x2="28" y2="12" stroke="#f472b6" stroke-width="3" stroke-linecap="round"/>
          <line x1="4" y1="16" x2="28" y2="16" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <line x1="4" y1="20" x2="28" y2="20" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
        </svg>`,
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 14A9 9 0 0 1 25 14" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M10 17A6 6 0 0 1 22 17" stroke="#f472b6" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,3 28,25 4,25" fill="#38bdf8" fill-opacity="0.35" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
          <line x1="16" y1="12" x2="28" y2="16" stroke="#f472b6" stroke-width="2.4"/>
          <line x1="16" y1="15" x2="28" y2="20" stroke="#fde047" stroke-width="2.4"/>
        </svg>`
      },

      sunstone: {
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="8" fill="#f97316" stroke="#fde047" stroke-width="2.2"/>
          <path d="M16 3V6M16 26V29M3 16H6M26 16H29" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`,
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 16L11 11V21L4 16Z" fill="#fde047"/>
          <rect x="11" y="10" width="16" height="12" rx="4" fill="#f97316" stroke="#fff" stroke-width="2"/>
        </svg>`,
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="6" fill="#fde047"/>
          <path d="M16 3V8M16 24V29M3 16H8M24 16H29M7 7L10.5 10.5M21.5 21.5L25 25M25 7L21.5 10.5M10.5 21.5L7 25" stroke="#f97316" stroke-width="2.4" stroke-linecap="round"/>
        </svg>`,
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 18H25" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
          <circle cx="10" cy="22" r="2.2" fill="#f97316"/>
          <circle cx="20" cy="22" r="2.2" fill="#f97316"/>
        </svg>`,
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,2 19,10 28,8 22,15 30,19 21,21 24,29 16,23 8,29 11,21 2,19 10,15 4,8 13,10" fill="#f97316" stroke="#fde047" stroke-width="1.6"/>
        </svg>`
      },

      sugilite: {
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="6" y1="26" x2="15" y2="17" stroke="#e9d5ff" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="20" cy="12" r="6.5" fill="#9333ea" stroke="#f0abfc" stroke-width="2"/>
          <polygon points="20,3 22,6 18,6" fill="#fff"/>
          <polygon points="29,12 26,14 26,10" fill="#fff"/>
        </svg>`,
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 24L10 18L16 25L22 18L28 24" stroke="#c084fc" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M16 5V17" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
        </svg>`,
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="14" r="7" fill="#7e22ce" stroke="#f0abfc" stroke-width="2"/>
          <path d="M5 26C10 21 22 21 27 26" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/>
        </svg>`,
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 23C10 10 22 10 26 23" stroke="#c084fc" stroke-width="2.6" stroke-linecap="round"/>
        </svg>`,
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,3 27,16 16,29 5,16" fill="#7e22ce" stroke="#f0abfc" stroke-width="2.2"/>
          <circle cx="16" cy="16" r="4" fill="#fde047"/>
        </svg>`
      },

      sardonyx: {
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="7" y1="26" x2="18" y2="15" stroke="#fdba74" stroke-width="2.8" stroke-linecap="round"/>
          <rect x="14" y="4" width="13" height="10" rx="2.5" transform="rotate(40 20 9)" fill="#fb7185" stroke="#fff" stroke-width="1.8"/>
        </svg>`,
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="28,16 10,8 10,24" fill="#fb7185" stroke="#fdba74" stroke-width="2" stroke-linejoin="round"/>
          <path d="M14 10V22M19 12V20" stroke="#fff" stroke-width="1.8"/>
        </svg>`,
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,4 19,13 28,16 19,19 16,28 13,19 4,16 13,13" fill="#fde047" stroke="#fb7185" stroke-width="1.8"/>
        </svg>`,
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,6 18,12 24,14 18,16 16,22 14,16 8,14 14,12" fill="#fdba74"/>
          <path d="M6 25H26" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,4 28,26 4,26" fill="#fde047" fill-opacity="0.35" stroke="#fb7185" stroke-width="2"/>
          <circle cx="16" cy="18" r="4" fill="#fff"/>
        </svg>`
      },

      opal: {
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 5C22 10 22 22 12 27" stroke="#a5f3fc" stroke-width="2.6" stroke-linecap="round"/>
          <line x1="12" y1="6" x2="12" y2="26" stroke="#c084fc" stroke-width="1.6"/>
          <line x1="8" y1="16" x2="26" y2="16" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
          <polygon points="29,16 24,13 24,19" fill="#fde047"/>
        </svg>`,
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 16H26M7 10L24 7M7 22L24 25" stroke="#a5f3fc" stroke-width="2.2" stroke-linecap="round"/>
          <polygon points="29,16 24,13.5 24,18.5" fill="#fff"/>
        </svg>`,
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M8 6V24M16 4V26M24 6V24" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
          <polygon points="8,27 5.5,22 10.5,22" fill="#a5f3fc"/>
          <polygon points="16,29 13.5,24 18.5,24" fill="#fff"/>
          <polygon points="24,27 21.5,22 26.5,22" fill="#a5f3fc"/>
        </svg>`,
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 20C12 10 20 10 27 16" stroke="#a5f3fc" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="24" cy="14" r="2.2" fill="#fff"/>
        </svg>`,
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,3 19,12 29,16 19,20 16,29 13,20 3,16 13,12" fill="#818cf8" stroke="#a5f3fc" stroke-width="1.8"/>
        </svg>`
      },

      malachite: {
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 25L15 7M13 26L21 8M19 25L27 11" stroke="#2dd4bf" stroke-width="2.6" stroke-linecap="round"/>
        </svg>`,
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,4 25,13 21,27 11,27 7,13" fill="#14b8a6" fill-opacity="0.65" stroke="#99f6e4" stroke-width="2"/>
          <path d="M16 4V27M7 13H25" stroke="#e0f2fe" stroke-width="1.4" opacity="0.7"/>
        </svg>`,
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 24C6 12 12 9 15 15M28 24C26 12 20 9 17 15" stroke="#2dd4bf" stroke-width="2.8" stroke-linecap="round"/>
          <line x1="4" y1="25" x2="28" y2="25" stroke="#99f6e4" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 20C10 10 4 9 3 15C6 20 11 21 16 20Z" fill="#14b8a6" stroke="#99f6e4" stroke-width="1.6"/>
          <path d="M16 20C22 10 28 9 29 15C26 20 21 21 16 20Z" fill="#14b8a6" stroke="#99f6e4" stroke-width="1.6"/>
        </svg>`,
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="10.5" fill="#0d9488" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="2.2"/>
          <polygon points="16,7 23,16 16,25 9,16" fill="#99f6e4"/>
        </svg>`
      },

      rainbowClassic: {
        j: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 25L25 7" stroke="#fda4af" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M8 15C13 9 20 11 23 18" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/>
        </svg>`,
        k: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="10" fill="#f43f5e" fill-opacity="0.35" stroke="#fda4af" stroke-width="2.2"/>
          <path d="M10 16H23M18 11L23 16L18 21" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
        l: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="16" cy="9" rx="3.5" ry="5" fill="#f43f5e" stroke="#fff" stroke-width="1.4"/>
          <ellipse cx="16" cy="23" rx="3.5" ry="5" fill="#38bdf8" stroke="#fff" stroke-width="1.4"/>
          <ellipse cx="9" cy="16" rx="5" ry="3.5" fill="#fde047" stroke="#fff" stroke-width="1.4"/>
          <ellipse cx="23" cy="16" rx="5" ry="3.5" fill="#f472b6" stroke="#fff" stroke-width="1.4"/>
        </svg>`,
        i: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 22C10 10 20 22 27 10" stroke="#fda4af" stroke-width="2.6" stroke-linecap="round"/>
        </svg>`,
        v: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="16,3 20,12 29,16 20,20 16,29 12,20 3,16 12,12" fill="#f43f5e" stroke="#fde68a" stroke-width="1.8"/>
        </svg>`
      }
    };

    const set = icons[charId];
    if (set && set[slot]) return set[slot];

    // Crisp fallback SVG if an unknown id ever appears
    return `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon points="16,4 20,12 28,16 20,20 16,28 12,20 4,16 12,12" fill="${c}" stroke="#fff" stroke-width="1.8"/>
    </svg>`;
  },

  updateActionBar() {
    this.syncMoveTypeChips();
    const active = this.player.activeChar;
    const isHyper = (this.isHyperAttack || this.isFused) && this.player.fusionData;
    const current = isHyper ? this.player.fusionData : (GUARDIAN_DATA[active] || GUARDIAN_DATA.steven);
    const p1Key = isHyper ? (this.player.fusionData.id || active) : active;

    const actionBars = document.getElementById('actionBarsContainer') || document.getElementById('actionBar');
    const barP1 = document.getElementById('actionBarP1');
    const barP2 = document.getElementById('actionBarP2');
    const barNameP1 = document.getElementById('barNameP1');
    const barNameP2 = document.getElementById('barNameP2');

    if (actionBars) {
      const inCombatState = (this.state === 'playing' || this.state === 'paused' || this.state === 'arcade_wait');
      actionBars.style.display = (this.isRealMobile || !inCombatState) ? 'none' : 'flex';
    }

    const applyTheme = (slotIds, color) => {
      slotIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && el.style) {
          el.style.setProperty('--skill-color', color);
          el.style.setProperty('--skill-glow', `${color}66`);
        }
      });
    };

    const p1Color = this.getSkillThemeColor(p1Key);
    const is2P = (this.playerMode === '2p' && !!this.player2);
    const isVersusMode = (this.gameMode === 'versus');
    const hasTag = !is2P && !isVersusMode && this.hasValidTagPartner();
    const hasTagPartner = hasTag && !isHyper;
    const partnerChar = is2P ? this.player2.activeChar : (hasTag ? this.partnerChar1P : null);
    const canonFusion = partnerChar ? getCanonFusion(this.player.activeChar, partnerChar) : null;
    const ultIconKey = (isHyper && this.player.fusionData)
      ? this.player.fusionData.id
      : (canonFusion ? canonFusion.id : active);
    const ultColor = this.getSkillThemeColor(ultIconKey);

    applyTheme(['slotJ', 'slotK', 'slotL', 'slotI'], p1Color);
    applyTheme(['slotQ'], '#38bdf8');
    applyTheme(['slotV'], ultColor);

    const slotQ = document.getElementById('slotQ');
    const iconQ = document.getElementById('iconQ');
    const slotV = document.getElementById('slotV');
    const iconV = document.getElementById('iconV');
    const slotP2_V = document.getElementById('slotP2_V');
    const iconP2_V = document.getElementById('iconP2_V');

    if (slotQ) slotQ.style.display = hasTagPartner ? 'flex' : 'none';
    if (iconQ && hasTagPartner) iconQ.innerHTML = this.getSkillIconSvg(active, 'tag');
    if (slotV) slotV.style.display = (this.gameMode === 'versus') ? 'none' : 'flex';
    if (iconV) iconV.innerHTML = this.getSkillIconSvg(ultIconKey, 'v');

    if (is2P) {
      if (actionBars) actionBars.classList.remove('mode-1p');
      if (barP1) barP1.style.display = 'flex';
      if (barP2) barP2.style.display = 'flex';

      const p2Key = isHyper ? (this.player.fusionData.id || this.player2.activeChar) : this.player2.activeChar;
      const p2Color = this.getSkillThemeColor(p2Key);
      applyTheme(['slotP2_J', 'slotP2_K', 'slotP2_L', 'slotP2_I'], p2Color);
      applyTheme(['slotP2_V'], ultColor);

      // Only show P2's Ult button when 2P pair has a canonical Fusion!
      if (slotP2_V) slotP2_V.style.display = (this.gameMode !== 'versus' && !!canonFusion) ? 'flex' : 'none';
      if (iconP2_V && canonFusion) iconP2_V.innerHTML = this.getSkillIconSvg(canonFusion.id, 'v');

      // Badges: P1 has F, G, H, E
      const badgeJ = document.getElementById('badgeJ');
      const badgeK = document.getElementById('badgeK');
      const badgeL = document.getElementById('badgeL');
      const badgeI = document.getElementById('badgeI');
      if (badgeJ) badgeJ.textContent = 'F';
      if (badgeK) badgeK.textContent = 'G';
      if (badgeL) badgeL.textContent = 'H';
      if (badgeI) badgeI.textContent = 'E';

      // Badges: P2 has J, K, L, I
      const badgeP2_J = document.getElementById('badgeP2_J');
      const badgeP2_K = document.getElementById('badgeP2_K');
      const badgeP2_L = document.getElementById('badgeP2_L');
      const badgeP2_I = document.getElementById('badgeP2_I');
      if (badgeP2_J) badgeP2_J.textContent = 'J';
      if (badgeP2_K) badgeP2_K.textContent = 'K';
      if (badgeP2_L) badgeP2_L.textContent = 'L';
      if (badgeP2_I) badgeP2_I.textContent = 'I';

      const iconJ = document.getElementById('iconJ');
      const iconK = document.getElementById('iconK');
      const iconL = document.getElementById('iconL');
      const iconI = document.getElementById('iconI');
      if (iconJ) iconJ.innerHTML = this.getSkillIconSvg(p1Key, 'j');
      if (iconK) iconK.innerHTML = this.getSkillIconSvg(p1Key, 'k');
      if (iconL) iconL.innerHTML = this.getSkillIconSvg(p1Key, 'l');
      if (iconI) iconI.innerHTML = this.getSkillIconSvg(p1Key, 'i');

      const iconP2_J = document.getElementById('iconP2_J');
      const iconP2_K = document.getElementById('iconP2_K');
      const iconP2_L = document.getElementById('iconP2_L');
      const iconP2_I = document.getElementById('iconP2_I');
      if (iconP2_J) iconP2_J.innerHTML = this.getSkillIconSvg(p2Key, 'j');
      if (iconP2_K) iconP2_K.innerHTML = this.getSkillIconSvg(p2Key, 'k');
      if (iconP2_L) iconP2_L.innerHTML = this.getSkillIconSvg(p2Key, 'l');
      if (iconP2_I) iconP2_I.innerHTML = this.getSkillIconSvg(p2Key, 'i');

      if (isHyper) {
        if (barNameP1) barNameP1.textContent = `TAG HYPER: ${this.player.fusionData.name}`.toUpperCase();
        if (barNameP2) barNameP2.textContent = `TAG HYPER: ${this.player.fusionData.name}`.toUpperCase();
      } else {
        const d1 = GUARDIAN_DATA[this.player.activeChar] || GUARDIAN_DATA.steven;
        const d2 = GUARDIAN_DATA[this.player2.activeChar] || GUARDIAN_DATA.garnet;
        if (barNameP1) barNameP1.textContent = d1.name.toUpperCase();
        if (barNameP2) barNameP2.textContent = d2.name.toUpperCase();
      }
    } else {
      // 1-Player Mode (Centered Floating Circular Skill Bar)
      if (actionBars) actionBars.classList.add('mode-1p');
      if (barP1) barP1.style.display = 'flex';
      if (barP2) barP2.style.display = 'none';
      if (slotP2_V) slotP2_V.style.display = 'none';

      if (barNameP1) barNameP1.textContent = (isHyper ? `TAG HYPER: ${this.player.fusionData.name}` : current.name).toUpperCase();

      const badgeJ = document.getElementById('badgeJ');
      const badgeK = document.getElementById('badgeK');
      const badgeL = document.getElementById('badgeL');
      const badgeI = document.getElementById('badgeI');
      if (badgeJ) badgeJ.textContent = 'J';
      if (badgeK) badgeK.textContent = 'K';
      if (badgeL) badgeL.textContent = 'L';
      if (badgeI) badgeI.textContent = 'I';

      const iconJ = document.getElementById('iconJ');
      const iconK = document.getElementById('iconK');
      const iconL = document.getElementById('iconL');
      const iconI = document.getElementById('iconI');

      if (iconJ) iconJ.innerHTML = this.getSkillIconSvg(p1Key, 'j');
      if (iconK) iconK.innerHTML = this.getSkillIconSvg(p1Key, 'k');
      if (iconL) iconL.innerHTML = this.getSkillIconSvg(p1Key, 'l');
      if (iconI) iconI.innerHTML = this.getSkillIconSvg(p1Key, 'i');
    }

    // 2. Sync Mobile Touch Controls
    const touchIconAtk = document.getElementById('touchIconAttack');
    const touchLblAtk = document.getElementById('touchLblAttack');
    const touchIconSp = document.getElementById('touchIconSpecial');
    const touchLblSp = document.getElementById('touchLblSpecial');
    const touchIconSk = document.getElementById('touchIconSkill');
    const touchLblSk = document.getElementById('touchLblSkill');

    if (touchIconAtk) touchIconAtk.innerHTML = this.getSkillIconSvg(p1Key, 'j');
    if (touchLblAtk) touchLblAtk.textContent = 'ATK';
    if (touchIconSp) touchIconSp.innerHTML = this.getSkillIconSvg(p1Key, 'k');
    if (touchLblSp) touchLblSp.textContent = 'SPC';
    if (touchIconSk) touchIconSk.innerHTML = this.getSkillIconSvg(p1Key, 'l');
    if (touchLblSk) touchLblSk.textContent = 'SKL';
  }
});
