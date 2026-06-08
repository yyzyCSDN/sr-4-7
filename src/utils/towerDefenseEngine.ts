import { TowerDefenseState, TowerDefenseLevel, Tower, ManaPool, WaveMonster, Wave, Position, BattleLog, TowerDefenseResult, Cell, CellType } from '../types/game';
import { TOWER_TEMPLATES, MANA_POOL_TEMPLATES, TOTAL_WAVES, generateWaveMonsters } from '../data/templates';

function createLog(type: BattleLog['type'], message: string): BattleLog {
  return {
    id: `tdl_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp: Date.now(),
    type,
    message,
  };
}

export function generateDefenseLevel(width: number = 14, height: number = 10): TowerDefenseLevel {
  const grid: Cell[][] = Array(height).fill(null).map(() =>
    Array(width).fill(null).map(() => ({ type: 'wall' as CellType }))
  );

  const path: Position[] = [];
  const spawnPos: Position = { x: 0, y: Math.floor(height / 2) };
  const crystalPos: Position = { x: width - 1, y: Math.floor(height / 2) };

  let cx = 0;
  let cy = Math.floor(height / 2);
  const rng = (seed: number) => {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  };
  let seed = 42;

  while (cx < width - 1) {
    path.push({ x: cx, y: cy });
    grid[cy][cx] = { type: 'floor' };

    seed++;
    const r = rng(seed);

    if (r < 0.6 || cy <= 1 || cy >= height - 2) {
      cx++;
    } else if (r < 0.8 && cy > 1) {
      cy--;
    } else if (cy < height - 2) {
      cy++;
    } else {
      cx++;
    }
  }

  while (cy !== crystalPos.y) {
    path.push({ x: cx, y: cy });
    grid[cy][cx] = { type: 'floor' };
    if (cy < crystalPos.y) cy++;
    else cy--;
  }

  path.push({ x: cx, y: cy });
  grid[cy][cx] = { type: 'floor' };

  path.push(crystalPos);
  grid[crystalPos.y][crystalPos.x] = { type: 'end' };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y][x].type === 'floor' || grid[y][x].type === 'end') {
        if (y > 0 && grid[y - 1][x].type === 'wall') grid[y - 1][x] = { type: 'empty' };
        if (y < height - 1 && grid[y + 1][x].type === 'wall') grid[y + 1][x] = { type: 'empty' };
        if (x > 0 && grid[y][x - 1].type === 'wall') grid[y][x - 1] = { type: 'empty' };
        if (x < width - 1 && grid[y][x + 1].type === 'wall') grid[y][x + 1] = { type: 'empty' };
      }
    }
  }

  return {
    id: `td_${Date.now()}`,
    name: '怪潮防守关',
    width,
    height,
    grid,
    path,
    crystalPos,
    spawnPos,
  };
}

export function createInitialDefenseState(level?: TowerDefenseLevel): TowerDefenseState {
  const lvl = level || generateDefenseLevel();
  return {
    level: lvl,
    crystal: { hp: 100, maxHp: 100, position: lvl.crystalPos },
    towers: [],
    manaPools: [],
    waves: [],
    currentWave: 0,
    mana: 100,
    maxMana: 200,
    manaRegen: 1,
    gold: 200,
    isRunning: false,
    isFinished: false,
    isPreparing: true,
    logs: [createLog('move', '🏰 怪潮防守关开始！放置防御塔和法力池来保护水晶！')],
    stats: {
      monstersKilled: 0,
      totalWaves: TOTAL_WAVES,
      towersBuilt: 0,
      manaPoolsBuilt: 0,
      damageDealt: 0,
    },
  };
}

export function canPlaceTower(state: TowerDefenseState, x: number, y: number): boolean {
  if (x < 0 || x >= state.level.width || y < 0 || y >= state.level.height) return false;
  const cell = state.level.grid[y][x];
  if (cell.type !== 'empty') return false;
  if (state.towers.some(t => t.position.x === x && t.position.y === y)) return false;
  if (state.manaPools.some(p => p.position.x === x && p.position.y === y)) return false;
  return true;
}

export function placeTower(state: TowerDefenseState, templateId: string, x: number, y: number): TowerDefenseState {
  const template = TOWER_TEMPLATES.find(t => t.id === templateId);
  if (!template || !canPlaceTower(state, x, y)) return state;
  if (state.mana < template.cost) return state;

  const tower: Tower = {
    id: `tower_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    templateId: template.id,
    name: template.name,
    emoji: template.emoji,
    damage: template.damage,
    range: template.range,
    attackSpeed: template.attackSpeed,
    cost: template.cost,
    position: { x, y },
    effect: template.effect,
    effectValue: template.effectValue,
    cooldown: 0,
  };

  const logs = [...state.logs, createLog('move', `${template.emoji} 在 (${x},${y}) 建造了${template.name}，消耗 ${template.cost} 法力`)];
  return {
    ...state,
    towers: [...state.towers, tower],
    mana: state.mana - template.cost,
    stats: { ...state.stats, towersBuilt: state.stats.towersBuilt + 1 },
    logs,
  };
}

export function placeManaPool(state: TowerDefenseState, templateId: string, x: number, y: number): TowerDefenseState {
  const template = MANA_POOL_TEMPLATES.find(t => t.id === templateId);
  if (!template || !canPlaceTower(state, x, y)) return state;
  if (state.mana < template.cost) return state;

  const pool: ManaPool = {
    id: `pool_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    templateId: template.id,
    name: template.name,
    emoji: template.emoji,
    manaRegen: template.manaRegen,
    cost: template.cost,
    position: { x, y },
  };

  const logs = [...state.logs, createLog('move', `${template.emoji} 在 (${x},${y}) 建造了${template.name}，消耗 ${template.cost} 法力`)];
  return {
    ...state,
    manaPools: [...state.manaPools, pool],
    mana: state.mana - template.cost,
    manaRegen: state.manaRegen + template.manaRegen,
    stats: { ...state.stats, manaPoolsBuilt: state.stats.manaPoolsBuilt + 1 },
    logs,
  };
}

function createWave(waveNumber: number): Wave {
  const defs = generateWaveMonsters(waveNumber);
  const monsters: WaveMonster[] = defs.map((def, i) => ({
    id: `wm_${waveNumber}_${i}_${Date.now()}`,
    name: def.name,
    emoji: def.emoji,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed,
    attack: def.attack,
    pathIndex: -1,
    pathProgress: 0,
    alive: true,
    goldReward: def.goldReward,
    slowTimer: 0,
  }));

  return {
    number: waveNumber,
    monsters,
    spawnInterval: Math.max(0.3, 1.2 - waveNumber * 0.05),
    spawned: 0,
    spawnTimer: 0,
  };
}

export function startWaves(state: TowerDefenseState): TowerDefenseState {
  if (!state.isPreparing) return state;
  const firstWave = createWave(1);
  const logs = [...state.logs, createLog('battle', `🌊 第 1 波怪物来袭！共 ${firstWave.monsters.length} 只怪物！`)];
  return {
    ...state,
    isPreparing: false,
    isRunning: true,
    currentWave: 1,
    waves: [firstWave],
    logs,
  };
}

function getPositionOnPath(path: Position[], pathIndex: number, pathProgress: number): Position | null {
  if (pathIndex < 0 || pathIndex >= path.length) return null;
  const current = path[pathIndex];
  if (pathIndex >= path.length - 1) return current;
  const next = path[pathIndex + 1];
  return {
    x: current.x + (next.x - current.x) * pathProgress,
    y: current.y + (next.y - current.y) * pathProgress,
  };
}

function distance(a: Position, b: Position): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export function tickDefense(state: TowerDefenseState, dt: number): TowerDefenseState {
  if (!state.isRunning || state.isFinished) return state;

  const newState = { ...state };
  const towers = state.towers.map(t => ({ ...t }));
  const waves = state.waves.map(w => ({ ...w, monsters: w.monsters.map(m => ({ ...m })) }));
  const crystal = { ...state.crystal };
  let mana = state.mana;
  let gold = state.gold;
  let manaRegen = state.manaRegen;
  const logs = [...state.logs];
  const stats = { ...state.stats };
  let currentWave = state.currentWave;

  mana = Math.min(state.maxMana, mana + manaRegen * dt);

  for (const wave of waves) {
    if (wave.spawned < wave.monsters.length) {
      wave.spawnTimer += dt;
      if (wave.spawnTimer >= wave.spawnInterval) {
        wave.spawnTimer = 0;
        const monster = wave.monsters[wave.spawned];
        monster.pathIndex = 0;
        monster.pathProgress = 0;
        wave.spawned++;
      }
    }
  }

  const allMonsters = waves.flatMap(w => w.monsters.filter(m => m.alive && m.pathIndex >= 0));

  for (const tower of towers) {
    tower.cooldown = Math.max(0, tower.cooldown - dt);
    if (tower.cooldown > 0) continue;

    const towerPos = tower.position;
    let target: WaveMonster | null = null;
    let targetDist = Infinity;

    for (const monster of allMonsters) {
      if (!monster.alive) continue;
      const mPos = getPositionOnPath(state.level.path, monster.pathIndex, monster.pathProgress);
      if (!mPos) continue;
      const dist = distance(towerPos, mPos);
      if (dist <= tower.range && dist < targetDist) {
        target = monster;
        targetDist = dist;
      }
    }

    if (!target) continue;

    tower.cooldown = 1 / tower.attackSpeed;

    if (tower.effect === 'splash' && tower.effectValue) {
      const tPos = getPositionOnPath(state.level.path, target.pathIndex, target.pathProgress);
      if (tPos) {
        for (const monster of allMonsters) {
          if (!monster.alive) continue;
          const mPos = getPositionOnPath(state.level.path, monster.pathIndex, monster.pathProgress);
          if (!mPos) continue;
          if (distance(tPos, mPos) <= 1.5) {
            const dmg = Math.floor(tower.damage * tower.effectValue);
            monster.hp -= dmg;
            stats.damageDealt += dmg;
          }
        }
        const dmg = Math.floor(tower.damage * (1 - tower.effectValue));
        target.hp -= dmg;
        stats.damageDealt += dmg;
      }
    } else if (tower.effect === 'slow' && tower.effectValue) {
      target.hp -= tower.damage;
      stats.damageDealt += tower.damage;
      target.slowTimer = 2;
    } else {
      target.hp -= tower.damage;
      stats.damageDealt += tower.damage;
    }

    if (target.hp <= 0) {
      target.alive = false;
      stats.monstersKilled++;
      gold += target.goldReward;
    }
  }

  for (const wave of waves) {
    for (const monster of wave.monsters) {
      if (!monster.alive || monster.pathIndex < 0) continue;

      const speed = monster.slowTimer > 0 ? monster.speed * 0.4 : monster.speed;
      monster.slowTimer = Math.max(0, monster.slowTimer - dt);

      monster.pathProgress += speed * dt;

      while (monster.pathProgress >= 1 && monster.pathIndex < state.level.path.length - 1) {
        monster.pathProgress -= 1;
        monster.pathIndex++;
      }

      if (monster.pathIndex >= state.level.path.length - 1) {
        monster.alive = false;
        crystal.hp -= monster.attack;
        logs.push(createLog('battle', `${monster.emoji} ${monster.name} 攻击了水晶！造成 ${monster.attack} 点伤害`));

        if (crystal.hp <= 0) {
          crystal.hp = 0;
          logs.push(createLog('death', '💀 水晶被摧毁了！防守失败！'));
          return {
            ...newState,
            towers,
            waves,
            crystal,
            mana,
            gold,
            logs,
            stats,
            isRunning: false,
            isFinished: true,
            currentWave,
          };
        }
      }
    }
  }

  const allDead = waves.every(w => w.spawned >= w.monsters.length && w.monsters.every(m => !m.alive));
  if (allDead && currentWave >= TOTAL_WAVES) {
    logs.push(createLog('victory', `🎉 所有 ${TOTAL_WAVES} 波怪物已击退！水晶剩余 ${crystal.hp} HP！`));
    return {
      ...newState,
      towers,
      waves,
      crystal,
      mana,
      gold,
      logs,
      stats,
      isRunning: false,
      isFinished: true,
      currentWave,
    };
  }

  if (allDead && currentWave < TOTAL_WAVES) {
    currentWave++;
    const nextWave = createWave(currentWave);
    waves.push(nextWave);
    logs.push(createLog('battle', `🌊 第 ${currentWave} 波怪物来袭！共 ${nextWave.monsters.length} 只怪物！`));
  }

  return {
    ...newState,
    towers,
    waves,
    crystal,
    mana,
    gold,
    logs,
    stats,
    currentWave,
  };
}

export function getDefenseResult(state: TowerDefenseState): TowerDefenseResult {
  return {
    victory: state.crystal.hp > 0,
    crystalHp: state.crystal.hp,
    crystalMaxHp: state.crystal.maxHp,
    monstersKilled: state.stats.monstersKilled,
    totalWaves: state.currentWave,
    towersBuilt: state.stats.towersBuilt,
    manaPoolsBuilt: state.stats.manaPoolsBuilt,
    damageDealt: state.stats.damageDealt,
  };
}
