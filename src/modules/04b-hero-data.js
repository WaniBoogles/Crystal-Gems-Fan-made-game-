// Extracted static hero & fusion visual/animation data tables (loaded before 05-player-hero.js)
const HERO_AFTERIMAGE_THEMES = {
  steven: { fill: 'rgba(255, 20, 147, 0.35)', stroke: 'rgba(255, 105, 180, 0.65)' },
  garnet: { fill: 'rgba(239, 68, 68, 0.35)', stroke: 'rgba(56, 189, 248, 0.65)' },
  amethyst: { fill: 'rgba(168, 85, 247, 0.35)', stroke: 'rgba(233, 213, 255, 0.65)' },
  pearl: { fill: 'rgba(34, 211, 238, 0.35)', stroke: 'rgba(255, 255, 255, 0.72)' },
  bismuth: { fill: 'rgba(249, 115, 22, 0.35)', stroke: 'rgba(250, 204, 21, 0.65)' },
  peridot: { fill: 'rgba(34, 197, 94, 0.35)', stroke: 'rgba(163, 230, 53, 0.65)' },
  lapis: { fill: 'rgba(14, 165, 233, 0.35)', stroke: 'rgba(224, 242, 254, 0.72)' },
  rose: { fill: 'rgba(244, 114, 182, 0.35)', stroke: 'rgba(255, 228, 230, 0.72)' },
  connie: { fill: 'rgba(244, 114, 182, 0.45)', stroke: 'rgba(56, 189, 248, 0.8)' },
  jasper: { fill: 'rgba(234, 88, 12, 0.45)', stroke: 'rgba(251, 191, 36, 0.8)' }
};

const HERO_RIM_COLORS = {
  steven: 'rgba(244,114,182,0.16)', garnet: 'rgba(225,29,72,0.16)',
  amethyst: 'rgba(168,85,247,0.18)', pearl: 'rgba(56,189,248,0.16)',
  bismuth: 'rgba(251,146,60,0.18)', peridot: 'rgba(74,222,128,0.18)',
  lapis: 'rgba(59,130,246,0.19)', rose: 'rgba(251,113,133,0.18)',
  connie: 'rgba(249,168,212,0.16)', jasper: 'rgba(245,158,11,0.18)'
};

const HERO_SMEAR_PALETTES = {
  steven: { outer: 'rgba(244, 63, 94, 0.42)', mid: '#ff6097', core: '#fbcfe8', spark: '#fde047' },
  garnet: { outer: 'rgba(239, 68, 68, 0.45)', mid: '#e11d48', core: '#38bdf8', spark: '#fde047' },
  amethyst: { outer: 'rgba(147, 51, 234, 0.45)', mid: '#a855f7', core: '#f3e8ff', spark: '#e879f9' },
  pearl: { outer: 'rgba(6, 182, 212, 0.42)', mid: '#22d3ee', core: '#e0f2fe', spark: '#ffffff' },
  bismuth: { outer: 'rgba(234, 88, 12, 0.48)', mid: '#f97316', core: '#f5d0fe', spark: '#ffffff' },
  peridot: { outer: 'rgba(101, 163, 13, 0.44)', mid: '#84cc16', core: '#ecfccb', spark: '#d9f99d' },
  lapis: { outer: 'rgba(2, 132, 199, 0.46)', mid: '#0ea5e9', core: '#e0f2fe', spark: '#67e8f9' },
  rose: { outer: 'rgba(219, 39, 119, 0.44)', mid: '#f43f5e', core: '#ffe4e6', spark: '#fbcfe8' },
  connie: { outer: 'rgba(236, 72, 153, 0.45)', mid: '#f43f5e', core: '#fce7f3', spark: '#fbcfe8' },
  jasper: { outer: 'rgba(194, 65, 12, 0.50)', mid: '#ea580c', core: '#fed7aa', spark: '#ffffff' }
};

const FUSION_AFTERIMAGE_THEMES = {
  stevonnie: { fill: 'rgba(244, 63, 94, 0.36)', stroke: 'rgba(253, 224, 71, 0.72)' },
  smoky: { fill: 'rgba(168, 85, 247, 0.36)', stroke: 'rgba(251, 146, 60, 0.72)' },
  rainbow2: { fill: 'rgba(56, 189, 248, 0.36)', stroke: 'rgba(244, 114, 182, 0.72)' },
  sunstone: { fill: 'rgba(249, 115, 22, 0.38)', stroke: 'rgba(253, 224, 71, 0.78)' },
  sugilite: { fill: 'rgba(126, 34, 206, 0.38)', stroke: 'rgba(232, 121, 249, 0.74)' },
  sardonyx: { fill: 'rgba(244, 63, 94, 0.36)', stroke: 'rgba(253, 224, 71, 0.76)' },
  opal: { fill: 'rgba(103, 232, 249, 0.36)', stroke: 'rgba(224, 242, 254, 0.78)' },
  malachite: { fill: 'rgba(13, 148, 136, 0.38)', stroke: 'rgba(163, 230, 53, 0.74)' },
  rainbowClassic: { fill: 'rgba(244, 114, 182, 0.36)', stroke: 'rgba(103, 232, 249, 0.76)' }
};

// Per-character power-type K / L / U / V animation profiles (zero-allocation lookup)
// lArchetype: 'spin' (tucked 360° vortex), 'leap' (parabolic jump -> heavy slam), 'dome' (upright channeled barrier/geyser/circle)
const SKILL_ANIM_PROFILES = {
  steven:         { lArchetype: 'dome', kStyle: 'shieldRing',     lStyle: 'crystalDome', vStyle: 'diamondDome',  gemPosY: 0.42, primary: '#ff6097', secondary: '#fbcfe8', core: '#fde047' },
  garnet:         { lArchetype: 'leap', kStyle: 'rocketGauntlet', lStyle: 'slamShock',   vStyle: 'dualMeteor',   gemPosY: 0.50, primary: '#e11d48', secondary: '#38bdf8', core: '#fde047' },
  amethyst:       { lArchetype: 'spin', kStyle: 'whipArc',        lStyle: 'vortexSpin',  vStyle: 'cometVortex',  gemPosY: 0.58, primary: '#a855f7', secondary: '#e879f9', core: '#f3e8ff' },
  pearl:          { lArchetype: 'dome', kStyle: 'spearBeams',     lStyle: 'holoCircle',  vStyle: 'spearPhalanx', gemPosY: 0.78, primary: '#22d3ee', secondary: '#e0f2fe', core: '#ffffff' },
  bismuth:        { lArchetype: 'leap', kStyle: 'forgeHammer',    lStyle: 'slamShock',   vStyle: 'dualMeteor',   gemPosY: 0.54, primary: '#f97316', secondary: '#facc15', core: '#fef08a' },
  peridot:        { lArchetype: 'dome', kStyle: 'ferroCone',      lStyle: 'ferroDome',   vStyle: 'ferroStorm',   gemPosY: 0.74, primary: '#84cc16', secondary: '#4ade80', core: '#ecfccb' },
  lapis:          { lArchetype: 'dome', kStyle: 'hydroLance',     lStyle: 'hydroGeyser', vStyle: 'tsunami',      gemPosY: 0.60, primary: '#0ea5e9', secondary: '#67e8f9', core: '#e0f2fe' },
  rose:           { lArchetype: 'dome', kStyle: 'roseSlash',      lStyle: 'crystalDome', vStyle: 'diamondDome',  gemPosY: 0.40, primary: '#f43f5e', secondary: '#fbcfe8', core: '#fde047' },
  connie:         { lArchetype: 'dome', kStyle: 'roseSlash',      lStyle: 'holoCircle',  vStyle: 'spearPhalanx', gemPosY: 0.54, primary: '#ec4899', secondary: '#38bdf8', core: '#ffffff' },
  jasper:         { lArchetype: 'spin', kStyle: 'cometLance',     lStyle: 'vortexSpin',  vStyle: 'cometVortex',  gemPosY: 0.66, primary: '#ea580c', secondary: '#fbbf24', core: '#ffffff' },
  // Fusions
  stevonnie:      { lArchetype: 'leap', kStyle: 'shieldRing',     lStyle: 'slamShock',   vStyle: 'diamondDome',  gemPosY: 0.44, primary: '#f43f5e', secondary: '#fde047', core: '#ffffff' },
  smoky:          { lArchetype: 'spin', kStyle: 'whipArc',        lStyle: 'vortexSpin',  vStyle: 'cometVortex',  gemPosY: 0.48, primary: '#a855f7', secondary: '#fb923c', core: '#f3e8ff' },
  rainbow2:       { lArchetype: 'dome', kStyle: 'spearBeams',     lStyle: 'holoCircle',  vStyle: 'diamondDome',  gemPosY: 0.48, primary: '#38bdf8', secondary: '#f472b6', core: '#ffffff' },
  sunstone:       { lArchetype: 'leap', kStyle: 'rocketGauntlet', lStyle: 'slamShock',   vStyle: 'dualMeteor',   gemPosY: 0.46, primary: '#f97316', secondary: '#fde047', core: '#ffffff' },
  sugilite:       { lArchetype: 'spin', kStyle: 'whipArc',        lStyle: 'vortexSpin',  vStyle: 'cometVortex',  gemPosY: 0.58, primary: '#7e22ce', secondary: '#e879f9', core: '#fde047' },
  sardonyx:       { lArchetype: 'leap', kStyle: 'forgeHammer',    lStyle: 'slamShock',   vStyle: 'dualMeteor',   gemPosY: 0.56, primary: '#f43f5e', secondary: '#fde047', core: '#ffffff' },
  opal:           { lArchetype: 'dome', kStyle: 'spearBeams',     lStyle: 'holoCircle',  vStyle: 'spearPhalanx', gemPosY: 0.76, primary: '#67e8f9', secondary: '#e0f2fe', core: '#ffffff' },
  malachite:      { lArchetype: 'dome', kStyle: 'hydroLance',     lStyle: 'hydroGeyser', vStyle: 'tsunami',      gemPosY: 0.58, primary: '#0d9488', secondary: '#a3e635', core: '#e0f2fe' },
  rainbowClassic: { lArchetype: 'dome', kStyle: 'roseSlash',      lStyle: 'holoCircle',  vStyle: 'diamondDome',  gemPosY: 0.52, primary: '#f472b6', secondary: '#67e8f9', core: '#ffffff' }
};

function getSkillAnimProfile(charId) {
  return SKILL_ANIM_PROFILES[charId] || SKILL_ANIM_PROFILES.steven;
}
