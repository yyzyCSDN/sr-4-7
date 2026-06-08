import { MonsterTemplate, TrapTemplate, TreasureTemplate, Hero, TowerTemplate, ManaPoolTemplate } from '../types/game';

export const MONSTER_TEMPLATES: MonsterTemplate[] = [
  { id: 'slime', name: '史莱姆', emoji: '🟢', hp: 30, attack: 5, defense: 2, expReward: 10, goldReward: 5 },
  { id: 'goblin', name: '哥布林', emoji: '👺', hp: 50, attack: 10, defense: 5, expReward: 25, goldReward: 15 },
  { id: 'skeleton', name: '骷髅兵', emoji: '💀', hp: 60, attack: 12, defense: 8, expReward: 35, goldReward: 20 },
  { id: 'orc', name: '兽人', emoji: '👹', hp: 80, attack: 15, defense: 10, expReward: 50, goldReward: 30 },
  { id: 'demon', name: '恶魔', emoji: '😈', hp: 120, attack: 20, defense: 15, expReward: 80, goldReward: 50 },
  { id: 'dragon', name: '小龙', emoji: '🐉', hp: 200, attack: 30, defense: 20, expReward: 150, goldReward: 100 },
];

export const TRAP_TEMPLATES: TrapTemplate[] = [
  { id: 'spike', name: '尖刺陷阱', emoji: '📍', damage: 15, effect: 'damage' },
  { id: 'poison', name: '毒气陷阱', emoji: '☠️', damage: 10, effect: 'poison', duration: 3 },
  { id: 'fire', name: '火焰陷阱', emoji: '🔥', damage: 25, effect: 'damage' },
  { id: 'freeze', name: '冰冻陷阱', emoji: '❄️', damage: 5, effect: 'slow', duration: 2 },
];

export const TREASURE_TEMPLATES: TreasureTemplate[] = [
  { id: 'small_gold', name: '小钱袋', emoji: '💰', gold: 20 },
  { id: 'medium_gold', name: '金币箱', emoji: '🪙', gold: 50 },
  { id: 'large_gold', name: '宝藏箱', emoji: '👑', gold: 100 },
  { id: 'potion', name: '生命药水', emoji: '🧪', gold: 10, item: 'health_potion', effect: 'restore_50_hp' },
  { id: 'sword', name: '宝剑', emoji: '⚔️', gold: 30, item: 'sword', effect: 'attack_+10' },
  { id: 'shield', name: '盾牌', emoji: '🛡️', gold: 30, item: 'shield', effect: 'defense_+10' },
];

export const DEFAULT_HERO: Omit<Hero, 'position'> = {
  id: 'hero_1',
  name: '勇者',
  emoji: '🦸',
  hp: 100,
  maxHp: 100,
  attack: 15,
  defense: 10,
  level: 1,
  exp: 0,
  gold: 0,
  items: [],
};

export const EXP_PER_LEVEL = [0, 50, 120, 200, 350, 500, 750, 1000, 1500, 2000];

export function getExpRequired(level: number): number {
  return EXP_PER_LEVEL[level] || EXP_PER_LEVEL[EXP_PER_LEVEL.length - 1];
}

export const TOWER_TEMPLATES: TowerTemplate[] = [
  { id: 'arrow', name: '箭塔', emoji: '🏹', damage: 15, range: 3, attackSpeed: 1.0, cost: 50, description: '快速射击，单体伤害', effect: undefined, effectValue: undefined },
  { id: 'magic', name: '法塔', emoji: '🔮', damage: 25, range: 3, attackSpeed: 0.6, cost: 80, description: '魔法攻击，范围溅射', effect: 'splash', effectValue: 0.5 },
  { id: 'cannon', name: '炮塔', emoji: '💣', damage: 50, range: 2, attackSpeed: 0.3, cost: 120, description: '强力炮击，高额伤害', effect: undefined, effectValue: undefined },
  { id: 'ice', name: '冰塔', emoji: '❄️', damage: 8, range: 3, attackSpeed: 0.8, cost: 60, description: '冰冻减速，控制敌人', effect: 'slow', effectValue: 0.5 },
];

export const MANA_POOL_TEMPLATES: ManaPoolTemplate[] = [
  { id: 'small_pool', name: '小法力池', emoji: '💧', manaRegen: 2, cost: 30, description: '每秒恢复2点法力' },
  { id: 'medium_pool', name: '中法力池', emoji: '🔵', manaRegen: 5, cost: 70, description: '每秒恢复5点法力' },
  { id: 'large_pool', name: '大法力池', emoji: '🟣', manaRegen: 10, cost: 130, description: '每秒恢复10点法力' },
];

export const TOTAL_WAVES = 10;

export function generateWaveMonsters(waveNumber: number): { name: string; emoji: string; hp: number; speed: number; attack: number; goldReward: number }[] {
  const monsters: { name: string; emoji: string; hp: number; speed: number; attack: number; goldReward: number }[] = [];
  const count = 5 + waveNumber * 2;
  const hpMultiplier = 1 + waveNumber * 0.3;
  const speedMultiplier = 1 + waveNumber * 0.05;
  const attackMultiplier = 1 + waveNumber * 0.2;

  const monsterTypes = [
    { name: '史莱姆', emoji: '🟢', baseHp: 30, baseSpeed: 0.8, baseAttack: 5, baseGold: 3 },
    { name: '哥布林', emoji: '👺', baseHp: 50, baseSpeed: 1.0, baseAttack: 10, baseGold: 5 },
    { name: '骷髅兵', emoji: '💀', baseHp: 60, baseSpeed: 0.6, baseAttack: 12, baseGold: 7 },
    { name: '兽人', emoji: '👹', baseHp: 80, baseSpeed: 0.7, baseAttack: 15, baseGold: 10 },
    { name: '恶魔', emoji: '😈', baseHp: 120, baseSpeed: 0.5, baseAttack: 20, baseGold: 15 },
  ];

  for (let i = 0; i < count; i++) {
    const typeIndex = Math.min(Math.floor(waveNumber / 2), monsterTypes.length - 1);
    const type = monsterTypes[Math.floor(Math.random() * (typeIndex + 1))];
    const isElite = waveNumber >= 5 && Math.random() < 0.15;

    monsters.push({
      name: isElite ? `精英${type.name}` : type.name,
      emoji: isElite ? '👑' : type.emoji,
      hp: Math.floor(type.baseHp * hpMultiplier * (isElite ? 3 : 1)),
      speed: type.baseSpeed * speedMultiplier * (isElite ? 0.6 : 1),
      attack: Math.floor(type.baseAttack * attackMultiplier * (isElite ? 2 : 1)),
      goldReward: Math.floor(type.baseGold * (1 + waveNumber * 0.2) * (isElite ? 3 : 1)),
    });
  }

  return monsters;
}
