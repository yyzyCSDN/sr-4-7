export interface Position {
  x: number;
  y: number;
}

export interface Monster {
  id: string;
  name: string;
  emoji: string;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  expReward: number;
  goldReward: number;
}

export interface Trap {
  id: string;
  name: string;
  emoji: string;
  damage: number;
  effect: 'damage' | 'slow' | 'poison';
  duration?: number;
}

export interface Treasure {
  id: string;
  name: string;
  emoji: string;
  gold: number;
  item?: string;
  effect?: string;
}

export interface Hero {
  id: string;
  name: string;
  emoji: string;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  level: number;
  exp: number;
  gold: number;
  position: Position;
  items: string[];
}

export type CellType = 'empty' | 'wall' | 'floor' | 'start' | 'end' | 'monster' | 'trap' | 'treasure';

export interface Cell {
  type: CellType;
  monster?: Monster;
  trap?: Trap;
  treasure?: Treasure;
  visited?: boolean;
}

export interface Level {
  id: string;
  name: string;
  width: number;
  height: number;
  grid: Cell[][];
  startPos: Position;
  endPos: Position;
}

export interface BattleLog {
  id: string;
  timestamp: number;
  type: 'move' | 'battle' | 'trap' | 'treasure' | 'levelup' | 'death' | 'victory';
  message: string;
  heroHp?: number;
  heroMaxHp?: number;
}

export interface GameResult {
  victory: boolean;
  totalGold: number;
  totalExp: number;
  monstersKilled: number;
  treasuresFound: number;
  trapsTriggered: number;
  steps: number;
  heroFinalHp: number;
  heroMaxHp: number;
}

export interface MonsterTemplate {
  id: string;
  name: string;
  emoji: string;
  hp: number;
  attack: number;
  defense: number;
  expReward: number;
  goldReward: number;
}

export interface TrapTemplate {
  id: string;
  name: string;
  emoji: string;
  damage: number;
  effect: 'damage' | 'slow' | 'poison';
  duration?: number;
}

export interface TreasureTemplate {
  id: string;
  name: string;
  emoji: string;
  gold: number;
  item?: string;
  effect?: string;
}

export interface TowerTemplate {
  id: string;
  name: string;
  emoji: string;
  damage: number;
  range: number;
  attackSpeed: number;
  cost: number;
  description: string;
  effect?: 'slow' | 'splash';
  effectValue?: number;
}

export interface ManaPoolTemplate {
  id: string;
  name: string;
  emoji: string;
  manaRegen: number;
  cost: number;
  description: string;
}

export interface Tower {
  id: string;
  templateId: string;
  name: string;
  emoji: string;
  damage: number;
  range: number;
  attackSpeed: number;
  cost: number;
  position: Position;
  effect?: 'slow' | 'splash';
  effectValue?: number;
  cooldown: number;
}

export interface ManaPool {
  id: string;
  templateId: string;
  name: string;
  emoji: string;
  manaRegen: number;
  cost: number;
  position: Position;
}

export interface Crystal {
  hp: number;
  maxHp: number;
  position: Position;
}

export interface WaveMonster {
  id: string;
  name: string;
  emoji: string;
  hp: number;
  maxHp: number;
  speed: number;
  attack: number;
  pathIndex: number;
  pathProgress: number;
  alive: boolean;
  goldReward: number;
  slowTimer: number;
}

export interface Wave {
  number: number;
  monsters: WaveMonster[];
  spawnInterval: number;
  spawned: number;
  spawnTimer: number;
}

export interface TowerDefenseLevel {
  id: string;
  name: string;
  width: number;
  height: number;
  grid: Cell[][];
  path: Position[];
  crystalPos: Position;
  spawnPos: Position;
}

export interface TowerDefenseState {
  level: TowerDefenseLevel;
  crystal: Crystal;
  towers: Tower[];
  manaPools: ManaPool[];
  waves: Wave[];
  currentWave: number;
  mana: number;
  maxMana: number;
  manaRegen: number;
  gold: number;
  isRunning: boolean;
  isFinished: boolean;
  isPreparing: boolean;
  logs: BattleLog[];
  stats: {
    monstersKilled: number;
    totalWaves: number;
    towersBuilt: number;
    manaPoolsBuilt: number;
    damageDealt: number;
  };
}

export interface TowerDefenseResult {
  victory: boolean;
  crystalHp: number;
  crystalMaxHp: number;
  monstersKilled: number;
  totalWaves: number;
  towersBuilt: number;
  manaPoolsBuilt: number;
  damageDealt: number;
}
