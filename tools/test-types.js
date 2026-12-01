#!/usr/bin/env node
/**
 * Crystal Gems! — Combat Traits, Frame Data, Arena & Content Integrity Tests
 *
 * Exercises pure combat data tables, frame data, bespoke arena layouts,
 * boss wave alignment, roguelite boons, and cleanliness checks without a DOM.
 *
 *   node tools/test-types.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'game.js');
const code = fs.readFileSync(SRC, 'utf8');

const start = code.indexOf('const TYPE_META = {');
const end = code.indexOf('class PlayerHero {');
if (start < 0 || end < 0) {
  console.error('Could not locate the combat-traits & profiles block in src/game.js');
  process.exit(1);
}

const sandbox = {};
vm.createContext(sandbox);
const block = code.slice(start, end) +
  '\nglobalThis.__combat = { TYPE_META, COMBAT_TRAITS, TYPE_STATUS, HERO_MOVE_TYPES, FUSION_MOVE_TYPES, ENEMY_TYPES, HERO_COMBO_PROFILES, FUSION_COMBO_PROFILES, HERO_PASSIVES, typeMultiplier, getTypeMeta, getMoveTrait, isGuardBreakMove, isArmorPierceMove, getMoveFrameData, typeEffectLabel };';
vm.runInContext(block, sandbox);

const {
  TYPE_META, COMBAT_TRAITS, TYPE_STATUS, HERO_MOVE_TYPES, FUSION_MOVE_TYPES, ENEMY_TYPES,
  HERO_COMBO_PROFILES, FUSION_COMBO_PROFILES, HERO_PASSIVES,
  typeMultiplier, getTypeMeta, getMoveTrait, isGuardBreakMove, isArmorPierceMove, getMoveFrameData, typeEffectLabel
} = sandbox.__combat;

let pass = 0, fail = 0;
const eq = (label, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) { pass++; console.log(`  ✓ ${label}`); }
  else { fail++; console.log(`  ✗ ${label} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
};

console.log('\n3-Trait Combat System (No Hidden Matchup Immunities)');
eq('COMBAT_TRAITS has guard_break', !!COMBAT_TRAITS.guard_break, true);
eq('COMBAT_TRAITS has armor_pierce', !!COMBAT_TRAITS.armor_pierce, true);
eq('COMBAT_TRAITS has elemental', !!COMBAT_TRAITS.elemental, true);
eq('break -> guard_break trait', getMoveTrait('break'), 'guard_break');
eq('pierce -> armor_pierce trait', getMoveTrait('pierce'), 'armor_pierce');
eq('burn -> elemental trait', getMoveTrait('burn'), 'elemental');
eq('isGuardBreakMove(break)', isGuardBreakMove('break'), true);
eq('isArmorPierceMove(pierce)', isArmorPierceMove('pierce'), true);
eq('typeMultiplier is always flat 1x (break vs steel)', typeMultiplier('break', ['steel']), 1);
eq('typeMultiplier is always flat 1x (psychic vs dark)', typeMultiplier('psychic', ['dark']), 1);
eq('typeMultiplier is always flat 1x (dragon vs fairy)', typeMultiplier('dragon', ['fairy']), 1);
eq('typeEffectLabel(1) is null', typeEffectLabel(1), null);

console.log('\nFrame Discipline Data');
const neutralJ = getMoveFrameData(0.20, 'neutral');
const upJ = getMoveFrameData(0.20, 'up');
const downJ = getMoveFrameData(0.20, 'down');
const airJ = getMoveFrameData(0.20, 'air');
eq('neutral startup > 0', neutralJ.startup > 0 && neutralJ.active > 0 && neutralJ.recovery > 0, true);
eq('up launcher has startup/active/recovery', upJ.startup > 0 && upJ.active > 0 && upJ.recovery > 0, true);
eq('down sweep has startup/active/recovery', downJ.startup > 0 && downJ.active > 0 && downJ.recovery > 0, true);
eq('air slash has startup/active/recovery', airJ.startup > 0 && airJ.active > 0 && airJ.recovery > 0, true);

console.log('\nRoster & Fusion Integrity');
const heroes = ['steven', 'garnet', 'amethyst', 'pearl', 'bismuth', 'peridot', 'lapis', 'rose', 'connie', 'jasper'];
heroes.forEach(h => {
  const set = HERO_MOVE_TYPES[h];
  eq(`${h} has j/k/l types`, !!(set && set.j && set.k && set.l), true);
  eq(`${h} has combo profile (>= 3 hits)`, !!(HERO_COMBO_PROFILES[h] && Array.isArray(HERO_COMBO_PROFILES[h].moves) && HERO_COMBO_PROFILES[h].moves.length >= 3), true);
  eq(`${h} has passive metadata`, !!(HERO_PASSIVES[h] && HERO_PASSIVES[h].name), true);
  ['j', 'k', 'l'].forEach(slot => {
    eq(`  ${h}.${slot} has valid TYPE_META`, !!getTypeMeta(set[slot]).label, true);
  });
});

Object.entries(FUSION_MOVE_TYPES).forEach(([id, set]) => {
  eq(`fusion ${id} has j/k/l types`, !!(set.j && set.k && set.l), true);
  eq(`fusion ${id} has combo profile`, !!(FUSION_COMBO_PROFILES[id] && Array.isArray(FUSION_COMBO_PROFILES[id].moves) && FUSION_COMBO_PROFILES[id].moves.length >= 3), true);
});

Object.entries(ENEMY_TYPES).forEach(([enemy, types]) => {
  eq(`enemy ${enemy} typing is lowercase & valid`, types.every(t => TYPE_META[t] && t === t.toLowerCase()), true);
});

console.log('\nBespoke 10-Stage Platforms, Boss Alignment & Roguelite Boons');
// Test Stage 2 Boss alignment between EPISODE_WAVES and ARCADE_MAPS
const epMatch = code.match(/const EPISODE_WAVES = \{[\s\S]*?\n\};/);
const mapsMatch = code.match(/const ARCADE_MAPS = \[[\s\S]*?\n\];/);
const boonsMatch = code.match(/const ARCADE_BOONS = \[[\s\S]*?\n\];/);
const soloUltMatch = code.match(/const SOLO_ULTIMATES = \{[\s\S]*?\n\};/);
const envSandbox = {};
vm.createContext(envSandbox);
vm.runInContext(
  (epMatch ? epMatch[0] : 'const EPISODE_WAVES = {};') + '\n' +
  (mapsMatch ? mapsMatch[0] : 'const ARCADE_MAPS = [];') + '\n' +
  (boonsMatch ? boonsMatch[0] : 'const ARCADE_BOONS = [];') + '\n' +
  (soloUltMatch ? soloUltMatch[0] : 'const SOLO_ULTIMATES = {};') + '\n' +
  'globalThis.__data = { EPISODE_WAVES, ARCADE_MAPS, ARCADE_BOONS, SOLO_ULTIMATES };',
  envSandbox
);
const { EPISODE_WAVES, ARCADE_MAPS, ARCADE_BOONS, SOLO_ULTIMATES } = envSandbox.__data;
eq('Stage 2 story boss matches Giant Bird', EPISODE_WAVES[2] && EPISODE_WAVES[2].boss, 'boss_giant_bird');
eq('Stage 2 arcade map boss matches story boss', ARCADE_MAPS[1] && ARCADE_MAPS[1].boss, EPISODE_WAVES[2] && EPISODE_WAVES[2].boss);
eq('ARCADE_BOONS has at least 6 roguelite blessings', Array.isArray(ARCADE_BOONS) && ARCADE_BOONS.length >= 6, true);
eq('Every ARCADE_BOON has id/icon/name/desc', ARCADE_BOONS.every(b => b.id && b.icon && b.name && b.desc), true);
eq('SOLO_ULTIMATES covers all 10 playable Gems', ['steven','garnet','amethyst','pearl','bismuth','peridot','lapis','rose','connie','jasper'].every(h => SOLO_ULTIMATES && SOLO_ULTIMATES[h] && SOLO_ULTIMATES[h].name && SOLO_ULTIMATES[h].dmg > 0), true);

// Test getPlatformsForStage(1..10) produces distinct bespoke layouts
const envStart = code.indexOf('class EnvironmentRenderer {');
const envEnd = code.indexOf('const TYPE_META = {');
const platSandbox = {};
vm.createContext(platSandbox);
vm.runInContext(code.slice(envStart, envEnd) + '\nglobalThis.EnvironmentRenderer = EnvironmentRenderer;', platSandbox);
const envInst = new platSandbox.EnvironmentRenderer(1280, 720, 2600);
const layoutSigs = new Set();
for (let s = 1; s <= 10; s++) {
  const plats = envInst.getPlatformsForStage(s, false);
  eq(`Stage ${s} has bespoke platforms (>= 3)`, Array.isArray(plats) && plats.length >= 3, true);
  layoutSigs.add(JSON.stringify(plats.map(p => [p.x, p.y, p.width])));
}
eq('All 10 stages have unique platform layouts', layoutSigs.size, 10);

console.log('\nNaming Hygiene Check');
const forbiddenRe = /\b(tekken|brawlhalla|terraria|pokemon|pokémon|genshin|street fighter|left 4 dead)\b/i;
const checkFiles = [
  path.join(ROOT, 'src', 'game.html'),
  path.join(ROOT, 'src', 'game.css'),
  ...fs.readdirSync(path.join(ROOT, 'src', 'modules'))
    .filter(f => f.endsWith('.js'))
    .map(f => path.join(ROOT, 'src', 'modules', f))
];
let badHits = [];
for (const fp of checkFiles) {
  const txt = fs.readFileSync(fp, 'utf8');
  const m = txt.match(forbiddenRe);
  if (m) badHits.push(`${path.basename(fp)}: ${m[0]}`);
}
eq('Zero external game names in src/', badHits, []);

console.log('\nAudit Regression Checks (Hurtbox, Reach & Arcade Boons)');
const heroStart = code.indexOf('class PlayerHero {');
const heroEnd = code.indexOf('class EnemyManager {');
const heroSandbox = { Math, performance: { now: () => 0 }, getHeroCombatStats: () => ({ hp: 140, attack: 34, magic: 36, defense: 35, critChance: 0.16, critDamage: 1.65 }) };
vm.createContext(heroSandbox);
vm.runInContext(code.slice(heroStart, heroEnd) + '\nglobalThis.PlayerHero = PlayerHero;', heroSandbox);
const mockHero = { x: 200, y: 500, width: 52, height: 74, isFusion: false, activeChar: 'steven', activeMoveVariant: 'neutral' };
const hb = heroSandbox.PlayerHero.prototype.getHurtbox.call(mockHero);
eq('getHurtbox returns unified box shape', hb && hb.w === 36 && hb.h === 68 && hb.left === hb.x && hb.right === hb.x + hb.w && hb.top === hb.y && hb.bottom === hb.y + hb.h, true);
const reach = heroSandbox.PlayerHero.prototype.getMeleeReach.call(mockHero);
eq('getMeleeReach returns positive reach', typeof reach === 'number' && reach >= 70, true);

const ctrlSrc = fs.readFileSync(path.join(ROOT, 'src', 'modules', '08-game-controller.js'), 'utf8');
const boonFnStart = ctrlSrc.indexOf('  applyArcadeBoon(boonId) {');
const boonFnEnd = ctrlSrc.indexOf('  onArcadeWaveCleared() {', boonFnStart);
const boonSandbox = { ARCADE_BOONS };
vm.createContext(boonSandbox);
vm.runInContext(`const __cls = class {\n${ctrlSrc.slice(boonFnStart, boonFnEnd)}\n}; globalThis.applyArcadeBoon = __cls.prototype.applyArcadeBoon;`, boonSandbox);
const mockGame = {
  arcadeBoons: {},
  maxHearts: 5,
  perHeartHpP1: 100,
  reserveMaxHeartHp1P: 500,
  reserveHeartHp1P: 200,
  syncHeartPoolCounts() { this._synced = true; },
  healPlayerHearts(isP2, amt) { this._healed = (this._healed || 0) + amt; },
  updateHUD() {},
  showCombatBadge() {},
  player: { getGuardMax() { return Math.round(100 * (mockGame.arcadeBoons.guardMult || 1)); }, guardMax: 100, guardMeter: 40 }
};
boonSandbox.applyArcadeBoon.call(mockGame, 'forge_temper');
boonSandbox.applyArcadeBoon.call(mockGame, 'starlight_dynamo');
boonSandbox.applyArcadeBoon.call(mockGame, 'fencer_focus');
boonSandbox.applyArcadeBoon.call(mockGame, 'rapid_resonance');
boonSandbox.applyArcadeBoon.call(mockGame, 'sky_acrobat');
boonSandbox.applyArcadeBoon.call(mockGame, 'parry_nova');
boonSandbox.applyArcadeBoon.call(mockGame, 'aegis_wall');
boonSandbox.applyArcadeBoon.call(mockGame, 'rose_blessing');
eq('applyArcadeBoon sets atkMult', Number(mockGame.arcadeBoons.atkMult.toFixed(2)), 1.18);
eq('applyArcadeBoon sets meterMult', Number(mockGame.arcadeBoons.meterMult.toFixed(2)), 1.35);
eq('applyArcadeBoon sets critChanceAdd', Number(mockGame.arcadeBoons.critChanceAdd.toFixed(2)), 0.10);
eq('applyArcadeBoon sets critDmgAdd', Number(mockGame.arcadeBoons.critDmgAdd.toFixed(2)), 0.25);
eq('applyArcadeBoon sets cdMult', Number(mockGame.arcadeBoons.cdMult.toFixed(2)), 0.82);
eq('applyArcadeBoon sets extraAirJump', mockGame.arcadeBoons.extraAirJump, 1);
eq('applyArcadeBoon sets parryShockwave', mockGame.arcadeBoons.parryShockwave, true);
eq('applyArcadeBoon sets guardMult & refills guard', mockGame.player.guardMax === 135 && mockGame.player.guardMeter === 135, true);
eq('applyArcadeBoon rose_blessing scales hearts & reserve without initPlayerHeartPools', mockGame.maxHearts === 6 && mockGame._synced === true && mockGame._healed === 2 && mockGame.reserveMaxHeartHp1P === 600 && mockGame.reserveHeartHp1P === 400, true);

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
