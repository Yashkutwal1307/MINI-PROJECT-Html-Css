
const GRID_SIZE = 10;
const INITIAL_COINS = 400;
const INITIAL_HEALTH = 100;
// Endless mode - no fixed wave count

// Tower Types Configuration
const TOWER_TYPES = {
    basic: {
        name: 'Basic Cannon',
        damage: 15,
        range: 2.5,
        cost: 0, // FREE BASIC TOWER
        color: '#ff9f1c',
        fireRate: 800,
        icon: 'shield',
        upgradeCost: 50
    },
    sniper: {
        name: 'Sniper Tower',
        damage: 50,
        range: 5,
        cost: 250,
        color: '#2ec4b6',
        fireRate: 2000,
        icon: 'target',
        upgradeCost: 150 // PREMIUM UPGRADE
    },
    rapid: {
        name: 'Rapid Tower',
        damage: 8,
        range: 2,
        cost: 200,
        color: '#3d5afe',
        fireRate: 300,
        icon: 'zap',
        upgradeCost: 120 // PREMIUM UPGRADE
    },
    splash: {
        name: 'Splash Tower',
        damage: 25,
        range: 3,
        cost: 350,
        color: '#e71d36',
        fireRate: 1200,
        icon: 'bomb',
        upgradeCost: 180,
        splashRadius: 1.5
    }
};

// Enemy Types Configuration
const ENEMY_TYPES = {
    basic: { health: 100, speed: 0.8, score: 100, coins: 20, color: '#e71d36' },
    fast: { health: 60, speed: 1.5, score: 150, coins: 30, color: '#ff9f1c' },
    tank: { health: 300, speed: 0.5, score: 300, coins: 60, color: '#3d5afe' },
    boss: { health: 1500, speed: 0.4, score: 1000, coins: 200, color: '#9c27b0' }
};

// Achievement Configuration
const ACHIEVEMENTS = [
    { id: 'first_defense', name: 'First Defense', desc: 'Survive Wave 1', icon: 'shield', condition: (gs) => gs.currentWave >= 1 && gs.phase === 'BUILD' },
    { id: 'tower_builder', name: 'Tower Builder', desc: 'Place 5 towers', icon: 'hammer', condition: (gs) => gs.towers.length >= 5 },
    { id: 'enemy_hunter', name: 'Enemy Hunter', desc: 'Defeat 20 enemies', icon: 'swords', condition: (gs) => gs.totalKills >= 20 },
    { id: 'survivor', name: 'Survivor', desc: 'Reach Wave 5', icon: 'castle', condition: (gs) => gs.currentWave >= 5 },
    { id: 'veteran_defender', name: 'Veteran Defender', desc: 'Reach Wave 10', icon: 'award', condition: (gs) => gs.currentWave >= 10 },
    { id: 'boss_slayer', name: 'Boss Slayer', desc: 'Defeat a Boss enemy', icon: 'skull', condition: (gs) => gs.bossesKilled >= 1 },
    { id: 'efficient_defender', name: 'Efficient Defender', desc: 'Win a wave without losing base health', icon: 'heart-pulse', condition: (gs) => gs.waveHealthLost === 0 && gs.phase === 'BUILD' && gs.currentWave > 0 },
    { id: 'economist', name: 'Economist', desc: 'Save 500 coins', icon: 'database', condition: (gs) => gs.coins >= 500 },
    { id: 'master_builder', name: 'Master Builder', desc: 'Place 10 towers', icon: 'layout-grid', condition: (gs) => gs.towers.length >= 10 },
    { id: 'elite_player', name: 'Elite Player', desc: 'Score 1000 points', icon: 'star', condition: (gs) => gs.score >= 1000 }
];

const RANKS = [
    { name: 'Bronze Defender', minScore: 0, icon: 'shield', color: '#cd7f32' },
    { name: 'Silver Defender', minScore: 500, icon: 'shield-check', color: '#c0c0c0' },
    { name: 'Gold Defender', minScore: 1000, icon: 'award', color: '#ffd700' },
    { name: 'Platinum Defender', minScore: 2000, icon: 'trophy', color: '#e5e4e2' },
    { name: 'Diamond Defender', minScore: 3000, icon: 'gem', color: '#b9f2ff' }
];

// Game State
let gameState = {
    coins: INITIAL_COINS,
    health: INITIAL_HEALTH,
    currentWave: 0,
    score: 0,
    phase: 'BUILD',
    selectedTowerType: null,
    selectedTowerInstance: null,
    towers: [],
    enemies: [],
    path: [],
    grid: [],
    enemiesSpawned: 0,
    enemiesKilledInWave: 0,
    totalEnemiesInWave: 0,
    isPaused: false,
    lastTimestamp: 0,
    spawnTimer: 0,
    spawnInterval: 1000,
    difficulty: 'normal',
    // Achievement tracking
    totalKills: 0,
    bossesKilled: 0,
    waveHealthLost: 0,
    unlockedAchievements: [],
    // Basic cannon free-usage tracking
    freeCannonCount: 0,
    FREE_CANNON_LIMIT: 4,
    CANNON_PAID_COST: 100
};

const DIFFICULTY_SETTINGS = {
    normal: { healthMult: 1.0, speedMult: 1.0, coinMult: 1.0 },
    hard: { healthMult: 1.5, speedMult: 1.2, coinMult: 0.8 },
    elite: { healthMult: 2.5, speedMult: 1.4, coinMult: 0.6 }
};

// --- Sound Manager ---
const SoundManager = {
    ctx: null,
    isMuted: false,

    init() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    },

    play(type) {
        if (this.isMuted || !this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        switch (type) {
            case 'laser': this.laser(); break;
            case 'sniper': this.sniper(); break;
            case 'rapid': this.rapid(); break;
            case 'explosion': this.explosion(); break;
            case 'alarm': this.alarm(); break;
            case 'click': this.click(); break;
            case 'deploy': this.deploy(); break;
            case 'waveStart': this.waveStart(); break;
            case 'victory': this.victory(); break;
            case 'defeat': this.defeat(); break;
        }
    },

    laser() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(110, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    },

    sniper() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(440, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(55, this.ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.3);
    },

    rapid() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.03, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.05);
    },

    explosion() {
        const bufferSize = this.ctx.sampleRate * 0.2;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(400, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.2);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();
    },

    alarm() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(440, this.ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
    },

    click() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1000, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.05);
    },

    deploy() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(55, this.ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
    },

    waveStart() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(55, this.ctx.currentTime + 1);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 1);
    },

    victory() {
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime + i * 0.1);
            gain.gain.setValueAtTime(0.05, this.ctx.currentTime + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + i * 0.1 + 0.5);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(this.ctx.currentTime + i * 0.1);
            osc.stop(this.ctx.currentTime + i * 0.1 + 0.5);
        });
    },

    defeat() {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(27.5, this.ctx.currentTime + 2);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 2);
    }
};

// --- Classes ---
class Enemy {
    constructor(type) {
        const config = ENEMY_TYPES[type];
        const diff = DIFFICULTY_SETTINGS[gameState.difficulty];
        this.type = type;

        // Endless Scaling + Difficulty Multiplier
        const healthMultiplier = (1 + (gameState.currentWave * 0.15)) * diff.healthMult;
        this.health = Math.floor(config.health * healthMultiplier);
        this.maxHealth = this.health;

        this.speed = config.speed * diff.speedMult;
        this.coins = Math.floor(config.coins * diff.coinMult);
        this.score = config.score;
        this.color = config.color;

        this.pathIndex = 0;
        this.progress = 0;
        this.totalDistance = 0;

        this.x = gameState.path[0].x;
        this.y = gameState.path[0].y;
        this.id = Date.now() + Math.random();

        // DOM Element
        this.element = document.createElement('div');
        this.element.classList.add('enemy');
        this.element.style.backgroundColor = this.color;
        this.element.innerHTML = '<div class="enemy-health-bar"><div class="fill"></div></div>';
        gridElement.appendChild(this.element);
        this.updateDOM();
    }

    update(deltaTime) {

        const clampedDelta = Math.min(deltaTime, 100);
        const lastIndex = gameState.path.length - 1;

        // If enemy is already AT or PAST the last node, damage base and remove
        if (this.pathIndex >= lastIndex) {
            damageBase(10);
            return true;
        }

        const moveAmount = (this.speed * clampedDelta) / 1000;
        this.progress += moveAmount;

        // Advance through path segments
        while (this.progress >= 1 && this.pathIndex < lastIndex) {
            this.progress -= 1;
            this.pathIndex++;

            // Reached the last node — enemy is at the base
            if (this.pathIndex >= lastIndex) {
                damageBase(10);
                return true;
            }
        }

        const p1 = gameState.path[this.pathIndex];
        const p2 = gameState.path[this.pathIndex + 1];

        // Safety net: if somehow p2 is missing, treat as base reached
        if (!p1 || !p2) {
            damageBase(10);
            return true;
        }

        this.x = p1.x + (p2.x - p1.x) * this.progress;
        this.y = p1.y + (p2.y - p1.y) * this.progress;

        this.totalDistance = this.pathIndex + this.progress;

        this.updateDOM();
        return false;
    }



    updateDOM() {
        const gap = 4;
        const gridW = gridElement.offsetWidth;
        const gridH = gridElement.offsetHeight;
        const cellW = (gridW - gap * (GRID_SIZE - 1)) / GRID_SIZE;
        const cellH = (gridH - gap * (GRID_SIZE - 1)) / GRID_SIZE;
        const halfSize = 10; // half of enemy element size (20px)

        this.element.style.left = `${this.x * (cellW + gap) + cellW / 2 - halfSize}px`;
        this.element.style.top = `${this.y * (cellH + gap) + cellH / 2 - halfSize}px`;

        const fill = this.element.querySelector('.fill');
        if (fill) {
            fill.style.width = `${(this.health / this.maxHealth) * 100}%`;
        }
    }

    destroy() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
    }
}

class Tower {
    constructor(x, y, type) {
        const config = TOWER_TYPES[type];
        this.x = x;
        this.y = y;
        this.type = type;
        this.name = config.name;
        this.damage = config.damage;
        this.range = config.range;
        this.fireRate = config.fireRate;
        this.cost = config.cost;
        this.color = config.color;
        this.icon = config.icon;
        this.upgradeCost = config.upgradeCost;
        this.splashRadius = config.splashRadius || 0;
        this.level = 1;
        this.lastFired = 0;
        this.id = Date.now();
    }

    update(timestamp) {
        if (timestamp - this.lastFired < this.fireRate) return;


        let target = null;
        let maxDist = -Infinity;

        gameState.enemies.forEach(enemy => {
            const dx = enemy.x - this.x;
            const dy = enemy.y - this.y;
            const distSq = dx * dx + dy * dy;
            if (distSq <= this.range * this.range) {
                if (enemy.totalDistance > maxDist) {
                    maxDist = enemy.totalDistance;
                    target = enemy;
                }
            }
        });

        if (target) {
            this.fire(target, timestamp);
        }
    }

    fire(target, timestamp) {
        this.lastFired = timestamp;

        // Play tower specific sound
        if (this.type === 'sniper') SoundManager.play('sniper');
        else if (this.type === 'rapid') SoundManager.play('rapid');
        else SoundManager.play('laser');

        if (this.splashRadius > 0) {
            gameState.enemies.forEach(enemy => {
                const dist = Math.sqrt(Math.pow(enemy.x - target.x, 2) + Math.pow(enemy.y - target.y, 2));
                if (dist <= this.splashRadius) {
                    this.damageEnemy(enemy);
                }
            });
        } else {
            this.damageEnemy(target);
        }

        createShotEffect(this, target);
        this.triggerRecoil();
    }

    damageEnemy(enemy) {
        enemy.health -= this.damage;
        showDamageNumber(enemy, this.damage);

        if (enemy.health <= 0) {
        }
    }

    triggerRecoil() {
        const cellDiv = document.querySelector(`.grid-cell[data-x="${this.x}"][data-y="${this.y}"]`);
        const towerEl = cellDiv?.querySelector('.tower');
        if (towerEl) {
            towerEl.classList.remove('tower-recoil');
            void towerEl.offsetWidth;
            towerEl.classList.add('tower-recoil');
        }
    }
}

// DOM Elements
const gridElement = document.getElementById('game-grid');
const coinDisplay = document.getElementById('coin-count');
const healthDisplay = document.getElementById('health-bar-fill');
const healthText = document.getElementById('base-health-text');
const waveDisplay = document.getElementById('current-wave');
const scoreDisplay = document.getElementById('score-display');
const deployBtn = document.getElementById('deploy-wave-btn');
const waveProgress = document.getElementById('wave-progress');
const enemiesRemaining = document.getElementById('enemies-remaining');
const upgradePanel = document.getElementById('upgrade-panel');
const gameLog = document.getElementById('game-log');
const pauseBtn = document.getElementById('pause-btn');
const restartBtn = document.getElementById('restart-btn');
const muteBtn = document.getElementById('mute-btn');
const playView = document.getElementById('play-view');
const victoryOverlay = document.getElementById('victory-overlay');
const defeatOverlay = document.getElementById('defeat-overlay');

// Initialize App
function init() {
    SoundManager.init();
    setupNavigation();
    setupLeaderboard();
    setupForum();
    createGrid();
    definePath();
    renderGrid();
    setupEventListeners();
    updateHUD();
    loadStats();
    AchievementManager.init();

    deployBtn.disabled = false;
    document.getElementById('build-phase-msg').classList.remove('hidden');
    updateCannonCardLabel(); // Show correct cost label on load
}

// Navigation Logic
function setupNavigation() {
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            SoundManager.play('click');
            const view = link.dataset.view;
            switchView(view);
        });
    });
}

function switchView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));

    const view = document.getElementById(`${viewId}-view`);
    if (view) view.classList.add('active');

    const navLink = document.querySelector(`[data-view="${viewId}"]`);
    if (navLink) navLink.classList.add('active');

    if (viewId === 'achievements') {
        AchievementManager.render();
    }

    if (viewId === 'play' && gameState.phase === 'OVER') {
        resetGame();
    }
}

// Grid & Path Logic
function createGrid() {
    gameState.grid = [];
    for (let r = 0; r < GRID_SIZE; r++) {
        gameState.grid[r] = [];
        for (let c = 0; c < GRID_SIZE; c++) {
            gameState.grid[r][c] = {
                tower: null,
                isPath: false,
                x: c,
                y: r
            };
        }
    }
}

function definePath() {
    gameState.path = [
        { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 },
        { x: 3, y: 2 }, { x: 3, y: 3 }, { x: 4, y: 3 }, { x: 5, y: 3 },
        { x: 6, y: 3 }, { x: 7, y: 3 }, { x: 7, y: 4 }, { x: 7, y: 5 },
        { x: 7, y: 6 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 },
        { x: 3, y: 6 }, { x: 3, y: 7 }, { x: 3, y: 8 }, { x: 4, y: 8 },
        { x: 5, y: 8 }, { x: 6, y: 8 }, { x: 7, y: 8 }, { x: 8, y: 8 },
        { x: 9, y: 8 }
    ];

    gameState.path.forEach(p => {
        if (gameState.grid[p.y] && gameState.grid[p.y][p.x]) {
            gameState.grid[p.y][p.x].isPath = true;
        }
    });
}

function renderGrid() {
    gridElement.innerHTML = '';
    const cellSize = gridElement.offsetWidth / GRID_SIZE;

    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const cell = gameState.grid[r][c];
            const cellDiv = document.createElement('div');
            cellDiv.classList.add('grid-cell');
            cellDiv.style.width = `${cellSize - 4}px`;
            cellDiv.style.height = `${cellSize - 4}px`;
            cellDiv.dataset.x = c;
            cellDiv.dataset.y = r;

            if (cell.isPath) {
                cellDiv.classList.add('path');
                if (c === gameState.path[0].x && r === gameState.path[0].y) {
                    cellDiv.innerHTML = '<div class="portal entry"><i data-lucide="door-open"></i></div>';
                }
                if (c === gameState.path[gameState.path.length - 1].x && r === gameState.path[gameState.path.length - 1].y) {
                    cellDiv.innerHTML = '<div class="command-core"><i data-lucide="shield-check"></i></div>';
                }
            } else if (cell.tower) {
                const towerDiv = document.createElement('div');
                towerDiv.classList.add('tower');
                towerDiv.innerHTML = `<i data-lucide="${cell.tower.icon}" style="color: ${cell.tower.color}; width: 20px;"></i>`;
                cellDiv.appendChild(towerDiv);
            }

            cellDiv.addEventListener('click', () => handleCellClick(cell, cellDiv));
            gridElement.appendChild(cellDiv);
        }
    }
    lucide.createIcons();
}

// Returns the effective cost for placing a tower (accounts for free cannon limit)
function getEffectiveCost(type) {
    if (type === 'basic') {
        return gameState.freeCannonCount < gameState.FREE_CANNON_LIMIT
            ? 0
            : gameState.CANNON_PAID_COST;
    }
    return TOWER_TYPES[type].cost;
}

// Updates the Basic Cannon card cost label to reflect current price
function updateCannonCardLabel() {
    const card = document.querySelector('.tower-card[data-tower="basic"]');
    if (!card) return;
    const costEl = card.querySelector('.cost');
    if (!costEl) return;
    const remaining = gameState.FREE_CANNON_LIMIT - gameState.freeCannonCount;
    if (remaining > 0) {
        costEl.className = 'cost FREE';
        costEl.innerHTML = `FREE <span style="font-size:0.6rem;opacity:0.6">(${remaining} left)</span>`;
    } else {
        costEl.className = 'cost';
        costEl.innerHTML = `<i data-lucide="database" class="hud-icon-tiny"></i> ${gameState.CANNON_PAID_COST}`;
        lucide.createIcons();
    }
}

// Gameplay Logic
function handleCellClick(cell, element) {
    // Allow tower placement even during waves
    if (!cell.isPath) {
        if (gameState.selectedTowerType) {
            if (!cell.tower) {
                const effectiveCost = getEffectiveCost(gameState.selectedTowerType);
                if (gameState.coins >= effectiveCost) {
                    SoundManager.play('deploy');
                    placeTower(cell, element, gameState.selectedTowerType);
                } else {
                    SoundManager.play('alarm');
                    addLog(`Insufficient credits! Need ${effectiveCost} credits.`);
                }
            } else {
                SoundManager.play('click');
                selectTowerForUpgrade(cell.tower);
            }
        } else if (cell.tower) {
            SoundManager.play('click');
            selectTowerForUpgrade(cell.tower);
        } else {
            addLog("Select a unit from the Arsenal.");
        }
    }
}

function placeTower(cell, element, type) {
    const config = TOWER_TYPES[type];
    const effectiveCost = getEffectiveCost(type);
    gameState.coins -= effectiveCost;

    // Track free cannon usage
    if (type === 'basic') {
        gameState.freeCannonCount++;
        const wasFree = effectiveCost === 0;
        addLog(
            wasFree
                ? `Deployed ${config.name} at [${cell.x}, ${cell.y}] — FREE (${gameState.FREE_CANNON_LIMIT - gameState.freeCannonCount} free left)`
                : `Deployed ${config.name} at [${cell.x}, ${cell.y}] — Cost: ${effectiveCost} credits`
        );
        updateCannonCardLabel();
    } else {
        addLog(`Deployed ${config.name} at [${cell.x}, ${cell.y}]`);
    }

    updateHUD();

    const tower = new Tower(cell.x, cell.y, type);
    cell.tower = tower;
    gameState.towers.push(tower);

    const towerDiv = document.createElement('div');
    towerDiv.classList.add('tower');
    towerDiv.innerHTML = `<i data-lucide="${config.icon}" style="color: ${config.color}; width: 20px;"></i>`;
    element.appendChild(towerDiv);
    lucide.createIcons();
    AchievementManager.check();
}

function selectTowerForUpgrade(tower) {
    gameState.selectedTowerInstance = tower;
    const panel = document.getElementById('upgrade-panel');
    panel.classList.remove('hidden');

    document.getElementById('upgrade-name').textContent = tower.name;
    document.getElementById('upgrade-icon').dataset.lucide = tower.icon;

    const levelTag = panel.querySelector('.level-tag');
    if (levelTag) levelTag.textContent = `LEVEL ${tower.level}`;

    document.getElementById('upgrade-damage').querySelector('.upgrade-cost').textContent = `Cost: ${tower.upgradeCost}`;
    document.getElementById('upgrade-range').querySelector('.upgrade-cost').textContent = `Cost: ${Math.floor(tower.upgradeCost * 0.8)}`;
    document.getElementById('sell-tower').querySelector('.refund-amount').textContent = `Refund: ${Math.floor(tower.cost * 0.5)}`;

    lucide.createIcons();
}

function closeUpgradePanel() {
    document.getElementById('upgrade-panel').classList.add('hidden');
    gameState.selectedTowerInstance = null;
}

// Achievement Manager
const AchievementManager = {
    init() {
        try {
            const saved = localStorage.getItem('td_achievements');
            if (saved) {
                gameState.unlockedAchievements = JSON.parse(saved);
            }
        } catch (e) {
            console.error("Failed to load achievements", e);
        }
    },

    check() {
        try {
            ACHIEVEMENTS.forEach(ach => {
                if (!gameState.unlockedAchievements.includes(ach.id)) {
                    if (ach.condition(gameState)) {
                        this.unlock(ach);
                    }
                }
            });
            this.updateRank();
        } catch (e) {
            console.error("Achievement check failed", e);
        }
    },

    unlock(achievement) {
        gameState.unlockedAchievements.push(achievement.id);
        localStorage.setItem('td_achievements', JSON.stringify(gameState.unlockedAchievements));
        this.showNotification(achievement);
        addLog(`Achievement Unlocked: ${achievement.name}`);
        SoundManager.play('victory');
    },

    showNotification(achievement) {
        const notif = document.getElementById('achievement-notification');
        const name = document.getElementById('notif-achievement-name');
        const desc = document.getElementById('notif-achievement-desc');
        const icon = notif.querySelector('.notif-icon i');

        name.textContent = achievement.name;
        desc.textContent = achievement.desc;
        icon.dataset.lucide = achievement.icon;
        lucide.createIcons();

        notif.classList.remove('hidden');
        setTimeout(() => notif.classList.add('show'), 100);

        setTimeout(() => {
            notif.classList.remove('show');
            setTimeout(() => notif.classList.add('hidden'), 500);
        }, 5000);
    },

    updateRank() {
        const score = Math.max(gameState.score, localStorage.getItem('td_best_score') || 0);
        let currentRank = RANKS[0];
        let nextRank = RANKS[1];

        for (let i = RANKS.length - 1; i >= 0; i--) {
            if (score >= RANKS[i].minScore) {
                currentRank = RANKS[i];
                nextRank = RANKS[i + 1] || null;
                break;
            }
        }

        // Only update UI if rank or progress changed significantly
        const rankName = document.getElementById('current-rank-name');
        if (rankName && rankName.textContent !== currentRank.name.toUpperCase()) {
            rankName.textContent = currentRank.name.toUpperCase();
            const rankIcon = document.getElementById('rank-icon');
            if (rankIcon) {
                rankIcon.dataset.lucide = currentRank.icon;
                rankIcon.style.color = currentRank.color;
                rankIcon.style.filter = `drop-shadow(0 0 10px ${currentRank.color}66)`;
            }
            lucide.createIcons();
        }

        const rankProgress = document.getElementById('rank-progress');
        const nextRankInfo = document.getElementById('next-rank-info');

        if (nextRank) {
            const range = nextRank.minScore - currentRank.minScore;
            const progress = ((score - currentRank.minScore) / range) * 100;
            if (rankProgress) rankProgress.style.width = `${Math.min(100, progress)}%`;
            if (nextRankInfo) nextRankInfo.textContent = `Next Rank: ${nextRank.name} (${nextRank.minScore} Score)`;
        } else {
            if (rankProgress) rankProgress.style.width = '100%';
            if (nextRankInfo) nextRankInfo.textContent = 'MAX RANK ACHIEVED';
        }
    },

    render() {
        const grid = document.getElementById('achievements-grid');
        if (!grid) return;
        grid.innerHTML = '';

        ACHIEVEMENTS.forEach(ach => {
            const isUnlocked = gameState.unlockedAchievements.includes(ach.id);
            const card = document.createElement('div');
            card.className = `achievement-card ${isUnlocked ? 'unlocked' : 'locked'}`;
            card.innerHTML = `
                <div class="achievement-icon-box">
                    <i data-lucide="${ach.icon}"></i>
                </div>
                <div class="achievement-info">
                    <h3>${ach.name}</h3>
                    <p>${ach.desc}</p>
                </div>
                <div class="achievement-status">
                    <span class="status-tag">${isUnlocked ? 'Unlocked' : 'Locked'}</span>
                    ${isUnlocked ? '<i data-lucide="check-circle" style="color: var(--accent-green)"></i>' : '<i data-lucide="lock" style="color: var(--text-secondary)"></i>'}
                </div>
            `;
            grid.appendChild(card);
        });
        this.updateRank();
        lucide.createIcons();
    }
};

// Wave Management
function startWave() {
    if (gameState.phase !== 'BUILD') return;

    gameState.currentWave++;
    gameState.phase = 'WAVE';
    gameState.enemiesSpawned = 0;
    gameState.enemiesKilledInWave = 0;
    gameState.waveHealthLost = 0;
    gameState.spawnTimer = 0;
    gameState.spawnInterval = Math.max(300, 1000 - gameState.currentWave * 40);
    gameState.lastTimestamp = 0;

    const isBossWave = gameState.currentWave % 5 === 0;
    gameState.totalEnemiesInWave = isBossWave ? 1 : 10 + (gameState.currentWave * 2);

    if (isBossWave) showBossWarning();

    deployBtn.disabled = true;
    document.getElementById('build-phase-msg').classList.add('hidden');
    const waveAlert = document.getElementById('wave-alert');
    waveAlert.classList.remove('hidden');
    waveAlert.textContent = isBossWave ? "⚠ BOSS WAVE INCOMING" : `⚠ WAVE ${gameState.currentWave} INCOMING`;

    setTimeout(() => waveAlert.classList.add('hidden'), 3000);
    addLog(`Wave ${gameState.currentWave} started!`);
    SoundManager.play('waveStart');

    gameState.lastTimestamp = performance.now();
    requestAnimationFrame(gameLoop);
}

function getRandomEnemyType() {
    const types = ['basic', 'fast', 'tank'];
    if (gameState.currentWave < 3) return 'basic';
    if (gameState.currentWave < 6) return types[Math.floor(Math.random() * 2)];
    return types[Math.floor(Math.random() * 3)];
}

// Game Loop
function gameLoop(timestamp) {
    if (gameState.phase !== 'WAVE' || gameState.isPaused) {
        gameState.lastTimestamp = 0;
        return;
    }

    if (gameState.lastTimestamp === 0) {
        gameState.lastTimestamp = timestamp;
        requestAnimationFrame(gameLoop);
        return;
    }

    const deltaTime = Math.max(0, timestamp - gameState.lastTimestamp);
    gameState.lastTimestamp = timestamp;

    // Spawning with catch-up logic
    if (gameState.enemiesSpawned < gameState.totalEnemiesInWave) {
        gameState.spawnTimer += deltaTime;
        while (gameState.spawnTimer >= gameState.spawnInterval && gameState.enemiesSpawned < gameState.totalEnemiesInWave) {
            gameState.spawnTimer -= gameState.spawnInterval;
            const isBossWave = gameState.currentWave % 5 === 0;
            const type = isBossWave ? 'boss' : getRandomEnemyType();
            gameState.enemies.push(new Enemy(type));
            gameState.enemiesSpawned++;
        }
    }

    // Update Entities
    for (let i = gameState.enemies.length - 1; i >= 0; i--) {
        const enemy = gameState.enemies[i];

        // Move and check if reached end
        const reachedEnd = enemy.update(deltaTime);
        if (reachedEnd) {
            enemy.destroy();
            gameState.enemies.splice(i, 1);
            AchievementManager.check(); // Ensure check on base reach
            continue;
        }

        // Check if dead
        if (enemy.health <= 0) {
            gameState.coins += enemy.coins;
            gameState.score += enemy.score;
            gameState.enemiesKilledInWave++;
            gameState.totalKills++;
            if (enemy.type === 'boss') gameState.bossesKilled++;

            SoundManager.play('explosion');
            createExplosion(enemy);
            createCoinFloat(enemy, enemy.coins);

            enemy.destroy();
            gameState.enemies.splice(i, 1);
            AchievementManager.check();
            continue;
        }
    }

    // Update Towers
    gameState.towers.forEach(tower => tower.update(timestamp));

    updateHUD();
    updateWaveProgress();

    if (gameState.enemies.length === 0 && gameState.enemiesSpawned >= gameState.totalEnemiesInWave) {
        // Wave Clear Bonus
        const bonus = Math.floor(gameState.currentWave * 50 * DIFFICULTY_SETTINGS[gameState.difficulty].coinMult);
        gameState.coins += bonus;
        addLog(`Wave ${gameState.currentWave} Clear! Bonus: +${bonus} Credits`);
        endWave();
        AchievementManager.check();
        return;
    }

    if (gameState.health <= 0) {
        endGame();
        return;
    }

    requestAnimationFrame(gameLoop);
}

function createExplosion(enemy) {
    const explosion = document.createElement('div');
    explosion.classList.add('enemy-explosion');
    explosion.style.left = enemy.element.style.left;
    explosion.style.top = enemy.element.style.top;
    gridElement.appendChild(explosion);
    setTimeout(() => explosion.remove(), 400);
}

function createCoinFloat(enemy, amount) {
    const coin = document.createElement('div');
    coin.classList.add('coin-float');
    coin.textContent = `+${amount}`;
    coin.style.left = enemy.element.style.left;
    coin.style.top = enemy.element.style.top;
    gridElement.appendChild(coin);
    setTimeout(() => coin.remove(), 800);
}

function showDamageNumber(enemy, damage) {
    const num = document.createElement('div');
    num.classList.add('damage-number');
    num.textContent = `-${damage}`;
    num.style.left = enemy.element.style.left;
    num.style.top = enemy.element.style.top;
    gridElement.appendChild(num);
    setTimeout(() => num.remove(), 500);
}

function createShotEffect(tower, target) {
    const gap = 4;
    const gridW = gridElement.offsetWidth;
    const gridH = gridElement.offsetHeight;
    const cellW = (gridW - gap * (GRID_SIZE - 1)) / GRID_SIZE;
    const cellH = (gridH - gap * (GRID_SIZE - 1)) / GRID_SIZE;

    const startX = tower.x * (cellW + gap) + cellW / 2;
    const startY = tower.y * (cellH + gap) + cellH / 2;

    const endX = target.x * (cellW + gap) + cellW / 2;
    const endY = target.y * (cellH + gap) + cellH / 2;

    const line = document.createElement('div');
    line.classList.add('shot-line');
    line.style.background = tower.color;
    line.style.boxShadow = `0 0 10px ${tower.color}`;

    const dist = Math.sqrt((endX - startX) ** 2 + (endY - startY) ** 2);
    const angle = Math.atan2(endY - startY, endX - startX) * 180 / Math.PI;

    line.style.width = `${dist}px`;
    line.style.left = `${startX}px`;
    line.style.top = `${startY}px`;
    line.style.transform = `rotate(${angle}deg)`;

    gridElement.appendChild(line);

    setTimeout(() => line.remove(), 100);
}

function damageBase(amount) {
    if (gameState.phase === 'OVER') return;

    gameState.health -= amount;
    gameState.waveHealthLost += amount;
    if (gameState.health < 0) gameState.health = 0;

    updateHUD();

    if (playView) {
        playView.classList.add('screen-flash-red');
        setTimeout(() => playView.classList.remove('screen-flash-red'), 200);
    }

    SoundManager.play('alarm');
    addLog(`⚠ BASE UNDER ATTACK! Integrity: ${gameState.health}%`);
}

// UI Updates
function updateHUD() {
    coinDisplay.innerHTML = `<i data-lucide="database" class="hud-icon-small"></i> ${gameState.coins}`;
    waveDisplay.textContent = `SURVIVAL WAVE: ${gameState.currentWave}`;
    scoreDisplay.innerHTML = `<i data-lucide="star" class="hud-icon-small"></i> ${gameState.score}`;
    healthDisplay.style.width = `${gameState.health}%`;
    healthText.textContent = `${gameState.health} / 100`;

    if (gameState.health < 30) healthDisplay.style.backgroundColor = 'var(--accent-red)';
    else if (gameState.health < 60) healthDisplay.style.backgroundColor = 'var(--accent-amber)';
    else healthDisplay.style.backgroundColor = 'var(--accent-green)';

    lucide.createIcons();
}

function updateWaveProgress() {
    const total = gameState.totalEnemiesInWave || 1;
    const progress = (gameState.enemiesKilledInWave / total) * 100;
    waveProgress.style.width = `${progress}%`;
    enemiesRemaining.textContent = `ENEMIES REMAINING: ${Math.max(0, gameState.totalEnemiesInWave - gameState.enemiesKilledInWave)}`;
}

function addLog(msg) {
    const entry = document.createElement('p');
    entry.classList.add('log-entry');
    entry.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
    gameLog.prepend(entry);
}

function showBossWarning() {
    const warning = document.getElementById('boss-warning');
    warning.classList.remove('hidden');
    setTimeout(() => warning.classList.add('hidden'), 3000);
}

// End Game Logic
function endWave() {
    gameState.phase = 'BUILD';
    deployBtn.disabled = false;
    document.getElementById('build-phase-msg').classList.remove('hidden');

    // Populate Victory Stats
    const bonus = Math.floor(gameState.currentWave * 50 * DIFFICULTY_SETTINGS[gameState.difficulty].coinMult);
    document.getElementById('victory-enemies').textContent = gameState.enemiesKilledInWave;
    document.getElementById('victory-coins').textContent = bonus;
    document.getElementById('victory-score-gain').textContent = gameState.enemiesKilledInWave * 100; // Simplified score gain display

    victoryOverlay.classList.remove('hidden');
    SoundManager.play('victory');
    AchievementManager.check();
}

function endGame() {
    gameState.phase = 'OVER';
    document.getElementById('defeat-score').textContent = gameState.score;
    document.getElementById('defeat-waves').textContent = gameState.currentWave;
    defeatOverlay.classList.remove('hidden');
    SoundManager.play('defeat');
    saveStats();
}

// Leaderboard & Forum Data
function setupLeaderboard() {
    let scores = JSON.parse(localStorage.getItem('td_scores') || '[]');

    // Add mock data if empty
    if (scores.length === 0) {
        scores = [
            { name: 'Commander Shepard', score: 25000, wave: 25 },
            { name: 'Master Chief', score: 22000, wave: 22 },
            { name: 'Sarah Kerrigan', score: 19500, wave: 20 },
            { name: 'Jim Raynor', score: 18000, wave: 18 },
            { name: 'Artanis', score: 15500, wave: 16 },
            { name: 'Nova Terra', score: 14000, wave: 15 },
            { name: 'Tychus Findlay', score: 12500, wave: 14 },
            { name: 'Zeratul', score: 11000, wave: 12 },
            { name: 'Abathur', score: 9500, wave: 10 },
            { name: 'Dehaka', score: 8000, wave: 8 }
        ];
        localStorage.setItem('td_scores', JSON.stringify(scores));
    }

    const body = document.getElementById('leaderboard-body');
    if (!body) return;
    body.innerHTML = '';

    scores.sort((a, b) => b.score - a.score).slice(0, 10).forEach((s, i) => {
        const row = body.insertRow();
        const rank = i + 1;
        row.innerHTML = `
            <td class="rank-${rank}">${rank}</td>
            <td>${s.name}</td>
            <td>${s.score}</td>
            <td>${s.wave}</td>
        `;
    });
}

function setupForum() {
    let posts = JSON.parse(localStorage.getItem('td_forum') || '[]');

    // Add mock posts if empty
    if (posts.length === 0) {
        posts = [
            { name: 'Commander Shepard', message: 'The Sniper Railgun is essential for taking down Boss units. Focus on range upgrades early!', time: '2026-03-07 10:30:00' },
            { name: 'Master Chief', message: 'Try placing Rapid Lasers near the portal to thin out the fast enemies.', time: '2026-03-07 11:15:00' },
            { name: 'Sarah Kerrigan', message: 'Heavy Mortars are great for splash damage, but their fire rate is slow. Pair them with Basic Cannons.', time: '2026-03-07 12:45:00' }
        ];
        localStorage.setItem('td_forum', JSON.stringify(posts));
    }

    const container = document.getElementById('forum-posts');
    if (!container) return;
    container.innerHTML = '';

    posts.reverse().forEach(p => {
        const post = document.createElement('div');
        post.classList.add('forum-post');
        post.innerHTML = `
            <div class="post-header">
                <span class="post-author">${p.name}</span>
                <span class="post-time">${p.time}</span>
            </div>
            <div class="post-content">${p.message}</div>
        `;
        container.appendChild(post);
    });
}

function postToForum() {
    const name = document.getElementById('forum-name').value || 'Anonymous';
    const msg = document.getElementById('forum-message').value;
    if (!msg) return;

    const posts = JSON.parse(localStorage.getItem('td_forum') || '[]');
    posts.push({ name, message: msg, time: new Date().toLocaleString() });
    localStorage.setItem('td_forum', JSON.stringify(posts));

    document.getElementById('forum-message').value = '';
    setupForum();
}

function saveScore() {
    const name = document.getElementById('player-name').value || 'Unknown Commander';
    const scores = JSON.parse(localStorage.getItem('td_scores') || '[]');
    scores.push({ name, score: gameState.score, wave: gameState.currentWave });
    localStorage.setItem('td_scores', JSON.stringify(scores));
    setupLeaderboard();
    switchView('leaderboard');
}

function saveStats() {
    const stats = {
        bestScore: Math.max(gameState.score, localStorage.getItem('td_best_score') || 0),
        bestWave: Math.max(gameState.currentWave, localStorage.getItem('td_best_wave') || 0)
    };
    localStorage.setItem('td_best_score', stats.bestScore);
    localStorage.setItem('td_best_wave', stats.bestWave);
    loadStats();
}

function loadStats() {
    const bestScore = document.getElementById('best-score-home');
    const bestWave = document.getElementById('best-wave-home');
    const topPlayer = document.getElementById('top-player-home');

    if (bestScore) bestScore.textContent = localStorage.getItem('td_best_score') || 0;
    if (bestWave) bestWave.textContent = localStorage.getItem('td_best_wave') || 0;

    const scores = JSON.parse(localStorage.getItem('td_scores') || '[]');
    if (scores.length > 0 && topPlayer) {
        const top = scores.sort((a, b) => b.score - a.score)[0];
        topPlayer.textContent = top.name;
    }
}

// Event Listeners
function setupEventListeners() {
    document.querySelectorAll('.tower-card').forEach(card => {
        card.addEventListener('click', () => {
            SoundManager.play('click');
            document.querySelectorAll('.tower-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            gameState.selectedTowerType = card.dataset.tower;
            highlightPlacementTiles();
            addLog(`Selected ${TOWER_TYPES[card.dataset.tower].name}.`);
        });
    });

    deployBtn.addEventListener('click', () => {
        SoundManager.play('click');
        startWave();
    });

    pauseBtn.addEventListener('click', togglePause);
    restartBtn.addEventListener('click', () => {
        SoundManager.play('click');
        resetGame();
    });

    muteBtn.addEventListener('click', toggleMute);

    document.getElementById('next-wave-btn').addEventListener('click', () => {
        SoundManager.play('click');
        document.getElementById('victory-overlay').classList.add('hidden');
    });

    document.getElementById('save-score-btn').addEventListener('click', () => {
        SoundManager.play('click');
        saveScore();
    });

    document.getElementById('retry-btn').addEventListener('click', () => {
        SoundManager.play('click');
        resetGame();
    });

    // Difficulty Selectors
    document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (gameState.phase !== 'BUILD' || gameState.currentWave > 0) {
                addLog("Difficulty cannot be changed mid-mission!");
                SoundManager.play('alarm');
                return;
            }
            SoundManager.play('click');
            document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            gameState.difficulty = btn.dataset.diff;
            addLog(`Difficulty set to ${gameState.difficulty.toUpperCase()}`);
        });
    });

    document.getElementById('upgrade-damage').addEventListener('click', () => {
        const t = gameState.selectedTowerInstance;
        if (gameState.coins >= t.upgradeCost) {
            SoundManager.play('deploy');
            gameState.coins -= t.upgradeCost;
            t.damage = Math.floor(t.damage * 1.5);
            t.upgradeCost = Math.floor(t.upgradeCost * 1.5);
            t.level++;
            updateHUD();
            selectTowerForUpgrade(t);
            addLog(`Upgraded ${t.name} to Level ${t.level}!`);
        } else {
            SoundManager.play('alarm');
        }
    });

    document.getElementById('upgrade-range').addEventListener('click', () => {
        const t = gameState.selectedTowerInstance;
        const cost = Math.floor(t.upgradeCost * 0.8);
        if (gameState.coins >= cost) {
            SoundManager.play('deploy');
            gameState.coins -= cost;
            t.range += 0.5;
            updateHUD();
            selectTowerForUpgrade(t);
            addLog(`Upgraded ${t.name} range!`);
        } else {
            SoundManager.play('alarm');
        }
    });

    document.getElementById('sell-tower').addEventListener('click', () => {
        SoundManager.play('click');
        const t = gameState.selectedTowerInstance;
        gameState.coins += Math.floor(t.cost * 0.5);
        const cell = gameState.grid[t.y][t.x];
        cell.tower = null;
        gameState.towers = gameState.towers.filter(tower => tower.id !== t.id);
        renderGrid();
        closeUpgradePanel();
        updateHUD();
        addLog(`Sold ${t.name}`);
    });
}

function toggleMute() {
    SoundManager.isMuted = !SoundManager.isMuted;
    muteBtn.innerHTML = SoundManager.isMuted ? '<i data-lucide="volume-x"></i>' : '<i data-lucide="volume-2"></i>';
    lucide.createIcons();
    addLog(SoundManager.isMuted ? "Audio Muted." : "Audio Enabled.");
}

function togglePause() {
    SoundManager.play('click');
    gameState.isPaused = !gameState.isPaused;
    pauseBtn.innerHTML = gameState.isPaused ? '<i data-lucide="play"></i>' : '<i data-lucide="pause"></i>';
    lucide.createIcons();

    if (gameState.isPaused) {
        addLog("Mission Paused.");
    } else {
        addLog("Mission Resumed.");
        gameState.lastTimestamp = performance.now();
        requestAnimationFrame(gameLoop);
    }
}

function highlightPlacementTiles() {
    const cells = document.querySelectorAll('.grid-cell');
    cells.forEach(cellDiv => {
        const x = parseInt(cellDiv.dataset.x);
        const y = parseInt(cellDiv.dataset.y);
        const cell = gameState.grid[y][x];
        if (!cell.isPath && !cell.tower) {
            cellDiv.classList.add('placement-glow');
        } else {
            cellDiv.classList.remove('placement-glow');
        }
    });
}

function resetGame() {
    // Clear existing enemies
    gameState.enemies.forEach(e => e.destroy());

    gameState.coins = INITIAL_COINS;
    gameState.health = INITIAL_HEALTH;
    gameState.currentWave = 0;
    gameState.score = 0;
    gameState.phase = 'BUILD';
    gameState.selectedTowerType = null;
    gameState.selectedTowerInstance = null;
    gameState.towers = [];
    gameState.enemies = [];
    gameState.enemiesSpawned = 0;
    gameState.enemiesKilledInWave = 0;
    gameState.totalEnemiesInWave = 0;
    gameState.isPaused = false;
    gameState.freeCannonCount = 0; // reset free cannon counter

    createGrid();
    definePath();

    victoryOverlay.classList.add('hidden');
    defeatOverlay.classList.add('hidden');
    closeUpgradePanel();
    document.getElementById('build-phase-msg').classList.remove('hidden');
    gameLog.innerHTML = '<p class="log-entry">System Reset. Awaiting deployment...</p>';

    updateHUD();
    renderGrid();
    updateCannonCardLabel(); // refresh label after reset
    deployBtn.disabled = false;
}

// Start the app
init();

// Audio Context Resume on first interaction
document.addEventListener('click', () => {
    if (SoundManager.ctx && SoundManager.ctx.state === 'suspended') {
        SoundManager.ctx.resume();
    }
}, { once: true });
