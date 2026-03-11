# 🛡️ TERRA DEFENSE — Tactical Command Protocol

> A browser-based tower defense game built with vanilla HTML, CSS, and JavaScript. No frameworks, no dependencies (except Lucide Icons). Pure DOM-driven gameplay with a premium, dark tactical UI.

---

## 📁 Project Structure

```
tower-defense-game/
├── index.html              # Full game markup — all views, HUD, overlays
├── game.js                 # Game engine — all logic, classes, state management
├── style.css               # Full styling — dark tactical theme, animations
├── tower-basic.png         # Avatar image for Basic Cannon card
├── tower-sniper.png        # Avatar image for Sniper Railgun card
├── tower-rapid.png         # Avatar image for Rapid Laser card
├── tower_mortar_avatar.png # Avatar image for Heavy Mortar card
├── handbook-bg.png         # Background image for How to Play view
├── bg-video.mp4            # Looping video background on Home screen
└── README.md               # This file
```

---

## 🎮 How to Play

1. Open `index.html` in any modern browser (Chrome, Firefox, Edge, Safari).
2. Click **PLAY** in the nav bar to enter the game.
3. Select a tower from the **Arsenal** panel on the left.
4. Click any non-path cell on the **10×10 grid** to place it.
5. Press **START WAVE** to release the enemy wave.
6. When the wave is cleared, you enter the **Build Phase** again — place or upgrade towers.
7. **Survive as many waves as possible.** The game is endless — waves scale in difficulty forever.

> ⚠️ If enemies reach the **Command Core** (shield icon, bottom-right), your **Base Integrity** drops. Reach 0% and it's **Game Over**.

---

## 🗺️ Views / Pages

The app is a single-page application with multiple views toggled by the nav bar. No page reloads.

| View | Description |
|------|-------------|
| **Home** | Landing screen with background video, quick stats (best score, waves survived, top commander), and action buttons |
| **Play** | The main gameplay screen — grid, arsenal, HUD, mission log |
| **How to Play** | Commander's Handbook — 4-phase illustrated guide to gameplay |
| **Leaderboard** | Top scores saved to `localStorage`, displayed as a ranked table |
| **Achievements** | All 10 achievements with lock/unlock status, rank badge, and progress bar |
| **Forum** | Simple in-game message board — post strategy tips (stored in `localStorage`) |

---

## 🏗️ Game Architecture (`game.js`)

### Constants

| Constant | Value | Purpose |
|----------|-------|---------|
| `GRID_SIZE` | `10` | Grid is 10×10 cells |
| `INITIAL_COINS` | `400` | Starting credits |
| `INITIAL_HEALTH` | `100` | Starting base integrity (%) |

---

### `gameState` — Global Game State Object

The single source of truth for the entire game. All functions read from and write to this object.

| Property | Type | Description |
|----------|------|-------------|
| `coins` | `number` | Current credits balance |
| `health` | `number` | Base integrity (0–100) |
| `currentWave` | `number` | Current wave number (starts at 0) |
| `score` | `number` | Cumulative score |
| `phase` | `string` | `'BUILD'` or `'WAVE'` or `'OVER'` |
| `towers` | `Tower[]` | All placed tower instances |
| `enemies` | `Enemy[]` | All active enemy instances |
| `path` | `{x,y}[]` | Ordered list of grid coordinates forming the enemy path |
| `grid` | `Cell[][]` | 2D array of cell objects (10×10) |
| `difficulty` | `string` | `'normal'`, `'hard'`, or `'elite'` |
| `totalKills` | `number` | Lifetime enemies killed (for achievements) |
| `bossesKilled` | `number` | Lifetime bosses killed |
| `waveHealthLost` | `number` | Health lost *in the current wave* (resets each wave) |
| `freeCannonCount` | `number` | How many Basic Cannons placed so far |
| `FREE_CANNON_LIMIT` | `number` | `4` — free placement limit for Basic Cannon |
| `CANNON_PAID_COST` | `number` | `100` — cost per Basic Cannon after the free limit |

---

### `DIFFICULTY_SETTINGS`

Multipliers applied to enemies at game start:

| Difficulty | HP Multiplier | Speed Multiplier | Coin Multiplier |
|------------|--------------|-----------------|----------------|
| Normal     | ×1.0         | ×1.0            | ×1.0           |
| Hard       | ×1.5         | ×1.2            | ×0.8           |
| Elite      | ×2.5         | ×1.4            | ×0.6           |

> ⚠️ Difficulty can only be changed **before Wave 1**. Locked mid-mission.

---

## 🗼 Towers (`TOWER_TYPES`)

| Tower | Cost | Damage | Range | Fire Rate | Special |
|-------|------|--------|-------|-----------|---------|
| **Basic Cannon** | FREE (first 4), then 100 credits | 15 | 2.5 cells | 800ms | — |
| **Sniper Railgun** | 250 credits | 50 | 5 cells | 2000ms | Extreme range |
| **Rapid Laser** | 200 credits | 8 | 2 cells | 300ms | Very high fire rate |
| **Heavy Mortar** | 350 credits | 25 | 3 cells | 1200ms | Splash radius 1.5 — damages all enemies nearby the target |

### Basic Cannon — Free Limit System
- The first **4 Basic Cannons** are completely free.
- From the **5th onward**, each costs **100 credits**.
- The Arsenal card label updates live: `FREE (4 left)` → `FREE (3 left)` → `⚡ 100`.
- The counter resets when you restart the game.

### Tower Upgrades
Click any placed tower to open the **Upgrade Panel**:

| Upgrade | Effect | Cost |
|---------|--------|------|
| Upgrade Damage | +50% damage, upgradeCost ×1.5 for next level | upgradeCost |
| Upgrade Range | +0.5 range | 80% of upgradeCost |
| Sell Tower | Remove tower, refund 50% of base cost | — |

Towers have a **level** counter that increments with each damage upgrade.

---

## 👾 Enemies (`ENEMY_TYPES`)

| Type | Base HP | Speed | Score | Coin Reward | Color |
|------|---------|-------|-------|-------------|-------|
| **Basic** | 100 | 0.8 | 100 | 20 | Red |
| **Fast** | 60 | 1.5 | 150 | 30 | Orange |
| **Tank** | 300 | 0.5 | 300 | 60 | Blue |
| **Boss** | 1500 | 0.4 | 1000 | 200 | Purple |

### Endless Scaling
Enemy HP scales with wave number:
```
HP = base_HP × (1 + wave × 0.15) × difficulty_multiplier
```
So by Wave 10 on Elite, a Basic enemy has: `100 × 2.5 × 2.5 = 625 HP`.

### Boss Waves
Every **5th wave** (Wave 5, 10, 15…) is a Boss Wave — only **1 boss** spawns but it's extremely tanky and worth the most coins and score.

---

## 🛣️ Enemy Path

The path is a **fixed 24-step route** across the 10×10 grid, defined as grid coordinates `{x, y}`:

```
(0,1) → (3,1) → (3,3) → (7,3) → (7,6) → (3,6) → (3,8) → (9,8)
```

- **Entry Portal**: top-left area `(0, 1)` — marked with a door icon
- **Command Core (Base)**: bottom-right `(9, 8)` — marked with a shield icon
- Path cells are highlighted and cannot have towers placed on them

---

## 🎯 Enemy Movement System (`Enemy` class)

### `constructor(type)`
- Reads stats from `ENEMY_TYPES`, applies difficulty and wave scaling
- Creates a DOM `<div>` element, appends it to `#game-grid`
- Starts at `path[0]`

### `update(deltaTime)`
The core movement logic runs every frame:
1. Clamps `deltaTime` to max 100ms to prevent teleportation on tab-switch
2. If already at/past the last path node → `damageBase(10)` + remove
3. Calculates `moveAmount = speed × deltaTime / 1000` (units: grid cells/second)
4. Advances `progress` along current segment; when `progress ≥ 1`, increments `pathIndex`
5. When reaching the final node → `damageBase(10)` + remove
6. Interpolates `(x, y)` between current and next path point using `progress`

### `updateDOM()`
Positions the enemy element using gap-aware math:
```js
cellW = (gridWidth - 4px_gap × 9) / 10
left  = x × (cellW + 4) + cellW/2 - 10
top   = y × (cellH + 4) + cellH/2 - 10
```

### `destroy()`
Removes the enemy's DOM element from the grid safely.

---

## 🔫 Tower Targeting & Firing (`Tower` class)

### `update(timestamp)`
Each frame, finds the **most advanced enemy** (highest `totalDistance`) within range:
```js
distSq = (enemy.x - tower.x)² + (enemy.y - tower.y)²
if distSq ≤ range² → candidate
```
Fires at the candidate that has traveled farthest along the path (prioritizes enemies closest to the base).

### `fire(target, timestamp)`
- Records `lastFired = timestamp`
- Plays the tower's sound (laser / sniper / rapid)
- For splash towers: damages **all enemies within `splashRadius`** of the target
- Calls `createShotEffect()` (visual line) and `triggerRecoil()` (CSS animation)

### `damageEnemy(enemy)`
Subtracts tower damage from enemy health. Displays a floating damage number.

---

## 🔁 Game Loop (`gameLoop`)

Runs via `requestAnimationFrame`. Each frame:

1. **Guard**: stops if `phase !== 'WAVE'` or game is paused
2. **Delta time**: `deltaTime = timestamp - lastTimestamp` (capped for precision)
3. **Spawning**: uses `spawnTimer` + `spawnInterval` to release enemies at timed intervals
   - Spawn interval starts at 1000ms, shrinks by 40ms per wave (minimum 300ms)
   - Wave size: `10 + wave × 2` enemies (or 1 Boss on boss waves)
4. **Enemy updates**: calls `enemy.update(deltaTime)` on each enemy
   - Removes dead enemies, awards coins + score
   - Removes enemies that reached the base, calls `damageBase()`
5. **Tower updates**: calls `tower.update(timestamp)` on each tower
6. **Wave clear check**: if all enemies spawned and array is empty → `endWave()`
7. **Game over check**: if `health ≤ 0` → `endGame()`

---

## 💥 Visual Effects

| Effect | Trigger | Implementation |
|--------|---------|----------------|
| **Shot Line** | Tower fires | Div positioned/rotated between tower and target, fades in 100ms |
| **Explosion** | Enemy dies | Radial gradient div, CSS `explode` animation, 400ms |
| **Coin Float** | Enemy dies | `+N` text floats upward, 800ms |
| **Damage Number** | Enemy hit | `-N` text floats, 500ms |
| **Tower Recoil** | Tower fires | CSS `scale(0.85)` animation on tower div |
| **Screen Flash Red** | Base takes damage | `screen-flash-red` class on `#play-view` |

---

## 🔊 Sound Manager (`SoundManager`)

Generates all audio **procedurally** using the Web Audio API — zero audio files needed.

| Sound | Tower/Event | Character |
|-------|-------------|-----------|
| `laser` | Basic Cannon | Sawtooth, 880→110Hz sweep |
| `sniper` | Sniper Railgun | Square wave, 440→55Hz |
| `rapid` | Rapid Laser | Sine, 1200→600Hz |
| `explosion` | Enemy death | White noise, lowpass filtered |
| `alarm` | Base hit / no credits | Sine, 880→440Hz |
| `deploy` | Tower placed | Triangle, 220→55Hz |
| `waveStart` | Wave begins | Sawtooth drone |
| `victory` | Wave cleared | Four-note ascending arpeggio |
| `defeat` | Game over | Descending sawtooth drone |
| `click` | UI interaction | Short sine click |

Mute toggle suspends the AudioContext entirely. Resumes on first user interaction (browser autoplay policy).

---

## 🏆 Achievements

| ID | Name | Condition |
|----|------|-----------|
| `first_defense` | First Defense | Survive Wave 1 |
| `tower_builder` | Tower Builder | Place 5 towers |
| `enemy_hunter` | Enemy Hunter | Defeat 20 enemies |
| `survivor` | Survivor | Reach Wave 5 |
| `veteran_defender` | Veteran Defender | Reach Wave 10 |
| `boss_slayer` | Boss Slayer | Defeat a Boss |
| `efficient_defender` | Efficient Defender | Clear a wave without losing any base health |
| `economist` | Economist | Hold 500+ credits at once |
| `master_builder` | Master Builder | Place 10 towers |
| `elite_player` | Elite Player | Score 1000+ points |

Achievements are **persisted in `localStorage`** (`td_achievements`) and survive page refreshes.

---

## 🎖️ Ranks

Progress through ranks based on your **best score ever**:

| Rank | Min Score | Color |
|------|-----------|-------|
| Bronze Defender | 0 | `#cd7f32` |
| Silver Defender | 500 | `#c0c0c0` |
| Gold Defender | 1000 | `#ffd700` |
| Platinum Defender | 2000 | `#e5e4e2` |
| Diamond Defender | 3000 | `#b9f2ff` |

---

## 💾 Local Storage

The game uses `localStorage` to persist data between sessions:

| Key | Contents |
|-----|----------|
| `td_scores` | Array of `{ name, score, wave }` objects — Leaderboard data |
| `td_achievements` | Array of unlocked achievement IDs |
| `td_best_score` | Highest score ever achieved |
| `td_best_wave` | Highest wave ever reached |
| `td_forum_posts` | Array of forum message objects |

---

## ⌨️ Controls

| Action | How |
|--------|-----|
| Select a tower | Click a card in the Arsenal panel |
| Place a tower | Click any non-path cell on the grid |
| Upgrade / sell tower | Click a placed tower |
| Start wave | Click START WAVE button |
| Pause/Resume | Click the ⏸ icon button in the HUD |
| Mute/Unmute | Click the 🔊 icon button in the HUD |
| Restart game | Click the ↺ icon button in the HUD |

---

## 🧩 Key Functions Reference

| Function | File | Purpose |
|----------|------|---------|
| `init()` | game.js | Bootstraps the entire app |
| `createGrid()` | game.js | Builds the 10×10 `gameState.grid` data structure |
| `definePath()` | game.js | Sets `gameState.path` array and marks path cells |
| `renderGrid()` | game.js | Clears and re-draws all grid cell DOM elements |
| `startWave()` | game.js | Increments wave, sets spawn params, starts game loop |
| `gameLoop(ts)` | game.js | Main RAF loop — spawning, movement, combat, HUD |
| `damageBase(n)` | game.js | Reduces health, triggers flash + alarm + log entry |
| `endWave()` | game.js | Switches to BUILD phase, shows victory overlay |
| `endGame()` | game.js | Sets phase to OVER, shows defeat overlay |
| `resetGame()` | game.js | Full reset — wipes state, re-renders grid |
| `getEffectiveCost(type)` | game.js | Returns actual cost for a tower (handles free cannon limit) |
| `updateCannonCardLabel()` | game.js | Refreshes Basic Cannon Arsenal card price display |
| `switchView(id)` | game.js | Shows the correct view section, hides others |
| `saveScore()` | game.js | Writes player score to localStorage + redirects to leaderboard |

---

## 🛠️ Tech Stack

| Technology | Usage |
|------------|-------|
| **HTML5** | Structure, semantic sections, canvas-free DOM rendering |
| **CSS3** | Grid layout, animations, glassmorphism, responsive design |
| **Vanilla JavaScript (ES6+)** | Classes, arrow functions, template literals, `requestAnimationFrame` |
| **Web Audio API** | Procedural sound generation (no audio files) |
| **Lucide Icons** | CDN icon library (`unpkg.com/lucide@latest`) |
| **localStorage** | Leaderboard, achievements, forum, stats persistence |

---

