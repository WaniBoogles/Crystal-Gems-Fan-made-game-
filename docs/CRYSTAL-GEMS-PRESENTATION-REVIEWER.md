# 💎 Crystal Gems! — Game Reviewer & Presentation Guide

> **Purpose of this file:** A complete, up-to-date reviewer covering **what the game is**, **how it was built**, **its core gameplay systems**, **controls**, and **ready-to-answer Q&A prompts** for a live presentation or defense.

---

## 🎤 1. The 30-Second Elevator Pitch (Start the Presentation With This)

> *"Crystal Gems! is a fan-made 2D side-scrolling action fighting game set in the Steven Universe universe. What makes it unique technically is that it was built **completely from scratch without a commercial game engine** like Unity or Godot. Across **42,627 lines** of pure HTML5 Canvas, CSS3, and modular ES6 JavaScript, every character animation, boss pattern, bespoke arena, lore-accurate ultimate ability, and even the music and sound effects are procedurally drawn and synthesized in real time through code. The entire game compiles into a single self-contained 6.5 MB HTML file and a standalone Windows `.exe` executable that runs 100% offline."*

---

## 📊 2. Quick Facts at a Glance (Memorize These Numbers)

| Category | Details |
| :--- | :--- |
| **Title** | *Crystal Gems! — Crystal Guardians Unleashed* |
| **Genre** | 2D Side-Scrolling Action Fighter / Beat 'Em Up / Roguelite Arcade |
| **Tech Stack** | Vanilla HTML5 Canvas 2D, CSS3, Modular ES6 JavaScript (8 modules), Web Audio API, Python (Bundler), C#/.NET (Windows `.exe`), Node.js (Automated Test Suite) |
| **External Game Engine Used?** | **None** (Zero Unity, Zero Unreal, Zero Phaser/PixiJS — 100% custom engine) |
| **Total Lines of Code** | **42,627 lines** in `src/` (`35,610` JS + `5,777` CSS + `1,240` HTML) |
| **Playable Roster** | **10 Playable Crystal Gems** + **9 Playable Canonical Fusions** (19 distinct kits) |
| **Game Modes** | **Story Mode** (10 Episodes), **Roguelite Endless Arcade**, **1v1 Local Versus** (Best-of-3), **Practice Dojo**, plus **1P Solo / 1P Tag-Team / 2P Local Co-Op** |
| **Arenas & Bosses** | **10 Bespoke Stage Arenas** with unique platform layouts, **14 Boss Variants** (plus Double Bosses in Arcade Wave 9+), and **Milestone Randomized Puzzles** (Episodes 1, 3, 6, 9) |
| **Automated Quality Checks** | **151/151 unit & regression tests passing** (`node tools/test-types.js`) + zero-external-asset bundle check |
| **Build Output** | Single-file `build/Crystal-Gems.html` (**6.5 MB**) & standalone `build/Crystal Gems.exe` (**6.6 MB**) |

---

## 🛠️ 3. How the Game Is Made (4 Technical Pillars)

### Pillar A: Custom Modular 2D Engine in Pure JavaScript (`src/modules/01`–`08` → `src/game.js`, 35,610 lines)
Instead of relying on a pre-made engine, the game uses a custom **delta-time (`dt`) game loop** driven by `requestAnimationFrame` organized across 8 clean source modules:
* **Combat & Physics Engine:** Explicit `startup → active → recovery` attack frame discipline, hit-confirm cancel windows, directional & aerial moves, gravity, bespoke multi-tier platform collision, knockback resistance, hitstun + Tech-Roll, and unified hurtbox/hitbox collision checks (supporting both PvE and 1v1 PvP).
* **Smart Camera & Frame Pacing:** Smoothly tracks active fighters across a **2,600-pixel-wide scrolling arena** with combat hitstop, camera zoom, particle budget caps, and multi-enemy AoE VFX throttling so dense waves stay responsive.
* **Graphics & FPS Controls:** Supports **Low, Medium, and High** quality presets and selectable frame-rate caps (**30 / 60 / 120 FPS**).

### Pillar B: 100% Procedural Vector & Cel-Shaded Art (Zero External Sprite Sheets)
Every hero, fusion, corrupted gem, boss, weapon, arena, and ultimate ability is drawn live using HTML5 Canvas 2D vector geometry (`beginPath`, `arc`, `bezierCurveTo`, faceted cel-shading).
* **Resolution Independence:** Crisp outlines at 720p, 1080p, or 4K fullscreen.
* **Lore-Accurate Visuals:** Dynamic hair, capes, water wings, Steven's mobile Spiky Bubble, Connie's **Pink Connie** revival form, custom SVG Gem Boon emblems, and **10 unique visual `[V]` Ultimates**.
* **Stylized 2D UI:** Clean cel-shaded matte indigo panels, crisp solid borders, hard 2D offset shadows, unified geometric typography, and an organized keycap Combat Guide.

### Pillar C: Algorithmic Web Audio Synthesizer (`GemAudioEngine`)
Instead of bundling large `.mp3` or `.wav` files, `GemAudioEngine` synthesizes audio live via the Web Audio API:
* **Procedural Soundtrack:** 13 episode, boss, and menu musical themes built from real-time oscillator sequences with a built-in Main Menu & Pause Soundtrack Jukebox.
* **Throttled Combat SFX:** 40+ sound effects with per-sound cooldown gates and a master compressor/warm low-pass filter so rapid continuous hits never clip or stutter.

### Pillar D: Single-File Bundler (`tools/build.py`) & Native Windows `.exe` (`CrystalGemsLauncher.cs`)
* **Python Bundler (`tools/build.py`):** Concatenates `src/modules/01`–`08` into `src/game.js`, inlines CSS, HTML, and base64 artwork into one offline-ready **`build/Crystal-Gems.html` (6.5 MB)**, and verifies zero unresolved external assets (`--check`).
* **Windows Executable (`build/Crystal Gems.exe`):** Written in C# and compiled with Mono (`mcs -target:winexe`). It embeds `Crystal-Gems.html`, starts a private local loopback server (`127.0.0.1`), opens Edge/Chrome in borderless `--app` desktop mode, and cleanly shuts down via `/quit` when the player exits from the Main Menu Quit confirmation modal.

---

## 🌟 4. Core Gameplay Systems & Steven Universe Lore

### 1. *Steven Universe* Lore, Stats & Character Identity
* **10-Episode Story Arc:** Follows the series from *Beach City Boardwalk* and *Galaxy Warp & Spire* through *The Prime Kindergarten*, *The Cluster*, *Bismuth's Forge*, *The Frozen North*, *Pink Diamond's Zoo*, *Homeworld Shore*, *Trial & Off-Colors*, and *Change Your Mind* against White Diamond.
* **Lore-Driven RPG Stats:** Every Gem and Fusion has 6 balanced stats (**HP, Attack, Magic, Defense, Crit Chance, Crit Damage**), where *Magic* represents Gem hard-light projection, hydrokinesis, ferrokinesis, and healing.
* **Spinel Gem Hearts HUD:** Top-left Spinel Hearts scale with each hero's HP + Defense buffer — dimming smoothly as damage is absorbed before blacking out, and refilling when healed.
* **2P Arcade Reformation & Pink Connie:** A fallen teammate's gemstone floats for an 18-second countdown before reforming in a 3-second beam of light; reviving human Connie channels Steven's healing power, transforming her into **Pink Connie**.

### 2. Precision Fighting Core & Universal Defense
* **Frame Discipline & Directional Moves:** Neutral `[J]` combos, `Up + J` Rising Launcher, `Down + J` Low Sweep, `Air J` Aerial Slash, and `Air Down + J` Meteor Plunge, with hit-confirm cancel windows.
* **Finite Guard Gauge & Perfect Parry:** Guarding (`Shift` / `C` for P1, `RShift` / `/` for P2) drains a visible Guard Gauge (preventing infinite blocking). Tapping Guard or Dodge right before impact triggers a **Perfect Parry** (`1.5×` Counter Strike, hitstop, shockwave, and +20% Surge & Sync). Steven's Spiky Bubble preserves full walking, sprinting, and jumping mobility.
* **Transparent 3-Trait Combat System:** Every move uses clean `1.0×` base multipliers with 3 readable traits — **Guard Break** (shatters shields), **Armor Pierce** (breaks Hyper Armor), and **Elemental Status** (Burn, Chill slow, Shock conductive burst, Launch).

### 3. Solo Mode (10 Individual `[V]` Ultimates), 1P Tag-Team & Canonical Fusions
* **1P Solo Mode (Default):** Hides the Tag button for a clean HUD and unlocks each Gem's **lore-accurate `[V]` Ultimate** at 100% charge:
  * **Steven:** *Pink Diamond Dominion* (hexagonal barrier dome + heal)
  * **Garnet:** *Rocket Gauntlet Nova* (twin flaming rocket gauntlets)
  * **Amethyst:** *Quartz Meteor Cyclone* (spinning violet spin-dash meteors)
  * **Pearl:** *Prism Blade Symphony* (6 fanning Holo-Spear lances)
  * **Bismuth:** *Anvil Forge Cataclysm* (erupting molten forge anvil pillars)
  * **Peridot:** *Ferro-Orbital Barrage* (levitated emerald scrap-metal blades)
  * **Lapis Lazuli:** *Ocean Monarch Tsunami* (towering hydro-wave sweep)
  * **Rose Quartz:** *Rose Quartz Sanctuary* (swirling petal vortex + heal)
  * **Connie:** *Rose Crescent Tempest* (5 pink-gold Rose Sword crescent waves)
  * **Jasper:** *Apex Quartz Comet* (golden-orange Quartz helmet comet drill)
* **1P Tag-Team & 2P Co-Op:** In Character Select, 1P players can opt into a distinct **Tag Partner** (`[Q]` Tag Swap with separate reserve HP/Surge pools, `[V]` Quick Assist at 50–99%, and `[V]` at 100% for one of **9 Canonical Fusions** or a **Dual Tag Ultimate**).

### 4. 10 Bespoke Arenas, Roguelite Endless Arcade & 1v1 Local Versus
* **10 Unique Stage Layouts:** Each of the 10 stages has its own distinct platform architecture, environmental hazards, and readable enemy telegraphs (`Gold !` blockable, `Crimson !!` unblockable, `Violet` ranged).
* **Roguelite Endless Arcade:** Endless wave scaling with Double Bosses starting at Wave 9+, boss checkpoint modals offering 3 of **8 stackable Gem Blessings** (custom SVG Gem emblems + full `←/→/↓/↑/Enter` keyboard navigation), and Score/Gem Out banking.
* **1v1 Local Versus:** Best-of-3 local duels between any two Gems on any of the 10 bespoke arenas with round timers and instant rematch.
* **Paced Story Mode:** Retrying after a defeat restarts the **exact episode you fell on** (with an optional button to restart from Episode 1), and randomized lore puzzles appear on milestone episodes (`1, 3, 6, 9`).

---

## 🎮 5. Keyboard Controls Quick Table

| Action | 1-Player Mode | 2P Co-Op / 1v1: P1 | 2P Co-Op / 1v1: P2 |
| :--- | :--- | :--- | :--- |
| **Move / Double-Tap Sprint** | `A` / `D` | `A` / `D` | `←` / `→` |
| **Jump / Double Jump** | `W` or `Space` | `W` | `↑` |
| **Crouch / Platform Drop** | `S` | `S` | `↓` |
| **Combo & Directional Moves** | `J` (`↑J`, `↓J`, Air `↓J`) | `F` (`↑F`, `↓F`, Air `↓F`) | `J` (`↑J`, `↓J`, Air `↓J`) |
| **Special / Signature Skill** | `K` / `L` | `G` / `H` | `K` / `L` |
| **Dodge / Tech-Roll** | `I` | `E` | `I` |
| **Guard & Perfect Parry** | `Shift` or `C` | `Left Shift` | `Right Shift` or `/` |
| **Gem Surge (Overdrive)** | `U` | `R` | `O` |
| **Solo Ultimate / Assist / Fusion** | `V` | `V` | `V` or `Enter` |
| **1P Tag-Team Swap** | `Q` (when Partner selected) | — | — |
| **Pause / Quit Confirm** | `Esc` (In-game: Pause; Title: Quit Confirm) | `Esc` | `Esc` |

---

## ❓ 6. Likely Q&A Questions & Ready-to-Use Answers

**Q1: "Why did you build this in HTML5 Canvas and JavaScript instead of Unity or Godot?"**
> **Answer:** *"Building a custom engine in HTML5 Canvas and modular JavaScript gave us complete control over combat frame timing, procedural vector art, and Web Audio synthesis with zero engine runtime bloat. The entire game compiles into a single 6.5 MB file and standalone Windows `.exe` that launches offline on any PC."*

**Q2: "How do the graphics and music work without external sprite sheets or MP3 files?"**
> **Answer:** *"All 19 playable characters/fusions, 14 bosses, 10 bespoke arenas, and 10 individual ultimates are rendered live using Canvas 2D vector paths and cel-shading. `GemAudioEngine` synthesizes 13 soundtracks and 40+ sound effects mathematically using Web Audio oscillators, filters, and cooldown throttling."*

**Q3: "What makes the combat feel responsive instead of button-mashing?"**
> **Answer:** *"Every move has explicit startup, active, and recovery frames with hit-confirm cancel windows, directional attacks (launcher, sweep, air slash, meteor plunge), a finite Guard Gauge with Perfect Parry counters, and color-coded enemy telegraphs so players read and react to attacks."*

**Q4: "How does the `.exe` file work on Windows?"**
> **Answer:** *"A native C# launcher (`CrystalGemsLauncher.cs`) embeds the compiled `Crystal-Gems.html` inside the executable, starts a private local loopback server on `127.0.0.1`, and opens Edge or Chrome in borderless `--app` mode with automatic server cleanup on exit."*

**Q5: "How did you verify that all features and fixes work reliably?"**
> **Answer:** *"We maintain an automated 151-test Node.js verification suite (`tools/test-types.js`) covering combat traits, frame data, roster and fusion integrity, all 10 unique stage layouts, solo ultimates, hurtbox math, and Roguelite Boon scaling, alongside an automated bundle integrity checker (`tools/build.py --check`)."*

---

## 🎬 7. Suggested 3-Minute Live Demo Flow

1. **0:00 – 0:30 | Launch & Main Menu:** Open `Crystal Gems.exe` (or `Crystal-Gems.html`). Show the living menu backdrop, Soundtrack Jukebox, Combat Guide, and Quit Confirmation (`Esc`).
2. **0:30 – 1:15 | Character Select (Solo vs. Tag-Team):** Open Character Select to show the 10 Guardians, lore RPG stats, and the **Solo vs. Tag Partner** toggle.
3. **1:15 – 2:00 | Combat Depth & Lore Ultimate (`[V]`):** Enter an arena to demonstrate directional combos (`Up+J` launcher, `Air Down+J` plunge), Guard Gauge / Perfect Parry, and a **lore-accurate Solo `[V]` Ultimate** (e.g., Peridot's Ferro-Orbital Barrage or Lapis's Ocean Tsunami).
4. **2:00 – 2:30 | Roguelite Arcade Checkpoint:** Clear a boss checkpoint to show the custom SVG **Gem Blessing** cards and smooth arrow-key selection (`←/→/Enter`).
5. **2:30 – 3:00 | 1v1 Local Versus / Canonical Fusion:** Briefly showcase **1v1 Local Versus** or a **Canonical Fusion** (e.g., Amethyst + Pearl → Opal) across one of the 10 bespoke arenas.
