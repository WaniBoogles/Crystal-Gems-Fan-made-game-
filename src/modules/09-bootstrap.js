// Bulletproof Game Bootstrapper (works whether DOM is loading, interactive, or complete)
// ---------------------------------------------------------------------------
// RESPONSIVE STAGE SCALING
// The game is authored at a fixed 1280x720. Scaling the whole stage (canvas, HUD,
// menus) as one unit makes the native window and every browser behave identically
// at any window size, with no HUD overflow on letterboxed viewports.
// ---------------------------------------------------------------------------
function fitGameToViewport() {
  const w = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 1280;
  const h = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 720;
  const baseFit = Math.min(w / 1280, h / 720);
  const scale = Math.max(0.35, baseFit);
  document.documentElement.style.setProperty('--gc-scale', String(scale));
}

// ---------------------------------------------------------------------------
// THEMED DROPDOWNS
// Native <select> widgets are painted by the platform (WebKitGTK ignores most CSS on
// them, which is why the jukebox turned white-on-white in the desktop window). Each
// select is kept in the DOM for its value/change API, but hidden behind a fully
// styled dropdown so the control looks identical in every browser and native shell.
// ---------------------------------------------------------------------------
function enhanceSelect(select) {
  if (!select || select.dataset.suEnhanced === 'true') return;
  select.dataset.suEnhanced = 'true';

  const wrap = document.createElement('div');
  wrap.className = 'su-dropdown';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'su-dropdown-btn';

  const label = document.createElement('span');
  label.className = 'su-dropdown-label';

  const chevron = document.createElement('span');
  chevron.className = 'su-dropdown-chevron';
  chevron.setAttribute('aria-hidden', 'true');
  chevron.textContent = '▾';

  btn.appendChild(label);
  btn.appendChild(chevron);

  const list = document.createElement('div');
  list.className = 'su-dropdown-list';
  list.setAttribute('role', 'listbox');

  wrap.appendChild(btn);
  wrap.appendChild(list);
  select.parentNode.insertBefore(wrap, select);
  select.classList.add('su-native-hidden');

  const close = () => wrap.classList.remove('open');
  const isOpen = () => wrap.classList.contains('open');

  const syncLabel = () => {
    const opt = select.options[select.selectedIndex];
    label.textContent = opt ? opt.textContent : '';
    list.querySelectorAll('.su-dropdown-item').forEach((item, i) => {
      item.classList.toggle('selected', i === select.selectedIndex);
    });
  };

  const rebuild = () => {
    list.innerHTML = '';
    Array.from(select.options).forEach((opt, index) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'su-dropdown-item';
      item.textContent = opt.textContent;
      item.setAttribute('role', 'option');
      if (index === select.selectedIndex) item.classList.add('selected');
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        select.selectedIndex = index;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        syncLabel();
        close();
      });
      list.appendChild(item);
    });
  };

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isOpen()) { close(); return; }
    rebuild();
    wrap.classList.add('open');
  });

  document.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  select.addEventListener('change', syncLabel);

  select.syncDropdownLabel = syncLabel;
  syncLabel();
}

function enhanceAllSelects() {
  document.querySelectorAll('select.su-select').forEach(enhanceSelect);
}

function bootStevenUniverseGame() {
  if (window.__suGameInitialized) return;
  window.__suGameInitialized = true;

  try {
    const game = new StevenUniverseGame();
    enhanceAllSelects();
    game.start();
    window.game = game;
    console.log('⭐ Steven Universe: Crystal Guardians Unleashed initialized successfully!');
  } catch (err) {
    console.error('Failed to initialize Steven Universe game:', err);
    const errBox = document.createElement('div');
    errBox.style.cssText = 'position:fixed;bottom:10px;left:10px;right:10px;background:#ef4444;color:#fff;padding:12px;border-radius:8px;font-family:sans-serif;font-size:12px;z-index:99999;box-shadow:0 4px 15px rgba(0,0,0,0.5);';
    errBox.innerHTML = `⚠️ <b>Game Initialization Alert:</b> ${err.message || err}`;
    if (document.body) document.body.appendChild(errBox);
  }
}

window.addEventListener('resize', fitGameToViewport);
window.addEventListener('orientationchange', fitGameToViewport);
window.addEventListener('fullscreenchange', fitGameToViewport);
if (typeof ResizeObserver === 'function' && document.documentElement) {
  try {
    new ResizeObserver(() => fitGameToViewport()).observe(document.documentElement);
  } catch (e) {}
}
fitGameToViewport();
setTimeout(fitGameToViewport, 60);
setTimeout(fitGameToViewport, 220);
setTimeout(fitGameToViewport, 500);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', fitGameToViewport);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootStevenUniverseGame);
} else {
  // DOM is already parsed (interactive or complete), boot immediately!
  bootStevenUniverseGame();
}
