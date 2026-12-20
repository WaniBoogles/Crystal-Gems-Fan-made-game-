// Lazy zero-alloc cache for HD 4x2 transparent WebP 2D Sprite Sheets (window.SPRITE_SHEETS, SPRITE_RUN_SHEETS & SPRITE_SKILLS_SHEETS)
const HERO_SPRITE_CACHE = {};
const HERO_RUN_SPRITE_CACHE = {};
const HERO_SKILLS_SPRITE_CACHE = {};
let _SPRITE_FLASH_CANVAS = null;
let _SPRITE_FLASH_CTX = null;
function getSpriteFlashBuffer(w, h) {
  if (typeof document === 'undefined') return null;
  if (!_SPRITE_FLASH_CANVAS) {
    _SPRITE_FLASH_CANVAS = document.createElement('canvas');
    _SPRITE_FLASH_CANVAS.width = Math.max(420, w);
    _SPRITE_FLASH_CANVAS.height = Math.max(300, h);
    _SPRITE_FLASH_CTX = _SPRITE_FLASH_CANVAS.getContext('2d');
  } else if (_SPRITE_FLASH_CANVAS.width < w || _SPRITE_FLASH_CANVAS.height < h) {
    _SPRITE_FLASH_CANVAS.width = Math.max(_SPRITE_FLASH_CANVAS.width, w);
    _SPRITE_FLASH_CANVAS.height = Math.max(_SPRITE_FLASH_CANVAS.height, h);
    _SPRITE_FLASH_CTX = _SPRITE_FLASH_CANVAS.getContext('2d');
  }
  return { canvas: _SPRITE_FLASH_CANVAS, ctx: _SPRITE_FLASH_CTX };
}

// Heroic HD cartoon proportions (CELL_H=272, TARGET_H=220 => ~81% fill => 104-141px painted hero, crisp readable faces!)
const HERO_SPRITE_HEIGHTS = {
  amethyst: 128,
  steven: 132,
  peridot: 132,
  connie: 136,
  lapis: 152,
  pearl: 156,
  bismuth: 162,
  garnet: 164,
  rose: 170,
  jasper: 174,
  // Fusions (drawn inside drawFusionHero which already applies fusion.scale ~1.35-1.55)
  stevonnie: 108,
  smoky: 112,
  rainbow2: 114,
  rainbowClassic: 116,
  sunstone: 118,
  opal: 120,
  sardonyx: 122,
  sugilite: 126,
  malachite: 128
};

function getHeroSpriteSheetImg(charId) {
  if (typeof window === 'undefined' || !window.SPRITE_SHEETS || !window.SPRITE_SHEETS[charId]) return null;
  let img = HERO_SPRITE_CACHE[charId];
  if (!img && typeof Image !== 'undefined') {
    img = new Image();
    img.src = window.SPRITE_SHEETS[charId];
    HERO_SPRITE_CACHE[charId] = img;
  }
  return (img && img.complete && img.naturalWidth > 0) ? img : null;
}

function getHeroRunSpriteSheetImg(charId) {
  if (typeof window === 'undefined' || !window.SPRITE_RUN_SHEETS || !window.SPRITE_RUN_SHEETS[charId]) return null;
  let img = HERO_RUN_SPRITE_CACHE[charId];
  if (!img && typeof Image !== 'undefined') {
    img = new Image();
    img.src = window.SPRITE_RUN_SHEETS[charId];
    HERO_RUN_SPRITE_CACHE[charId] = img;
  }
  return (img && img.complete && img.naturalWidth > 0) ? img : null;
}

function getHeroSkillsSpriteSheetImg(charId) {
  if (typeof window === 'undefined' || !window.SPRITE_SKILLS_SHEETS || !window.SPRITE_SKILLS_SHEETS[charId]) return null;
  let img = HERO_SKILLS_SPRITE_CACHE[charId];
  if (!img && typeof Image !== 'undefined') {
    img = new Image();
    img.src = window.SPRITE_SKILLS_SHEETS[charId];
    HERO_SKILLS_SPRITE_CACHE[charId] = img;
  }
  return (img && img.complete && img.naturalWidth > 0) ? img : null;
}

