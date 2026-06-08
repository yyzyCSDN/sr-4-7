import React, { useState, useEffect, useRef, useCallback } from 'react';
import { TowerDefenseState, Position } from '../types/game';
import {
  createInitialDefenseState,
  placeTower,
  placeManaPool,
  startWaves,
  tickDefense,
  getDefenseResult,
  canPlaceTower,
  generateDefenseLevel,
} from '../utils/towerDefenseEngine';
import { TOWER_TEMPLATES, MANA_POOL_TEMPLATES, TOTAL_WAVES } from '../data/templates';
import { BattleLogPanel } from './BattleLogPanel';
import { GameResultModal } from './GameResultModal';

type PlacementMode = 'tower' | 'manaPool' | null;

const TowerDefenseBoard: React.FC<{
  state: TowerDefenseState;
  placementMode: PlacementMode;
  selectedTemplateId: string;
  onCellClick: (x: number, y: number) => void;
}> = ({ state, placementMode, selectedTemplateId, onCellClick }) => {
  const { level, crystal, towers, manaPools, waves } = state;

  const allMonsters = waves.flatMap(w => w.monsters.filter(m => m.alive && m.pathIndex >= 0));

  const getMonsterAt = (x: number, y: number): string => {
    for (const m of allMonsters) {
      const mPos = getPositionOnPath(level.path, m.pathIndex, m.pathProgress);
      if (mPos && Math.floor(mPos.x) === x && Math.floor(mPos.y) === y) {
        return m.emoji;
      }
    }
    return '';
  };

  const getPositionOnPath = (path: Position[], pathIndex: number, pathProgress: number): Position | null => {
    if (pathIndex < 0 || pathIndex >= path.length) return null;
    const current = path[pathIndex];
    if (pathIndex >= path.length - 1) return current;
    const next = path[pathIndex + 1];
    return {
      x: current.x + (next.x - current.x) * pathProgress,
      y: current.y + (next.y - current.y) * pathProgress,
    };
  };

  const getTowerAt = (x: number, y: number) => towers.find(t => t.position.x === x && t.position.y === y);
  const getPoolAt = (x: number, y: number) => manaPools.find(p => p.position.x === x && p.position.y === y);

  const getCellContent = (x: number, y: number): string => {
    if (crystal.position.x === x && crystal.position.y === y) return '💎';
    const tower = getTowerAt(x, y);
    if (tower) return tower.emoji;
    const pool = getPoolAt(x, y);
    if (pool) return pool.emoji;
    const monsterEmoji = getMonsterAt(x, y);
    if (monsterEmoji) return monsterEmoji;
    const cell = level.grid[y][x];
    switch (cell.type) {
      case 'floor': return '·';
      case 'wall': return '';
      default: return '';
    }
  };

  const getCellBgColor = (x: number, y: number): string => {
    const cell = level.grid[y][x];
    const isPath = level.path.some(p => p.x === x && p.y === y);
    const isSpawn = level.spawnPos.x === x && level.spawnPos.y === y;

    if (crystal.position.x === x && crystal.position.y === y) return 'bg-cyan-500 ring-2 ring-cyan-300';
    if (isSpawn) return 'bg-red-700';
    if (getTowerAt(x, y)) return 'bg-blue-800 ring-1 ring-blue-400';
    if (getPoolAt(x, y)) return 'bg-purple-800 ring-1 ring-purple-400';
    if (getMonsterAt(x, y)) return 'bg-red-900/70';

    if (cell.type === 'wall') return 'bg-gray-700';
    if (cell.type === 'empty') {
      if (placementMode && canPlaceTower(state, x, y)) return 'bg-gray-800 hover:bg-green-900/50 cursor-pointer';
      return 'bg-gray-900';
    }
    if (isPath) return 'bg-stone-600';
    if (cell.type === 'end') return 'bg-cyan-700';
    return 'bg-gray-900';
  };

  const selectedTemplate = placementMode === 'tower'
    ? TOWER_TEMPLATES.find(t => t.id === selectedTemplateId)
    : placementMode === 'manaPool'
      ? MANA_POOL_TEMPLATES.find(t => t.id === selectedTemplateId)
      : null;

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <h3 className="text-white font-bold mb-3">🗺️ 防守地图</h3>
      <div
        className="inline-grid gap-1"
        style={{ gridTemplateColumns: `repeat(${level.width}, minmax(0, 1fr))` }}
      >
        {level.grid.map((row, y) =>
          row.map((_, x) => (
            <div
              key={`${x}-${y}`}
              onClick={() => onCellClick(x, y)}
              className={`w-9 h-9 flex items-center justify-center text-sm rounded transition-all ${getCellBgColor(x, y)}`}
              title={selectedTemplate ? `${selectedTemplate.name} (${selectedTemplate.cost}法力)` : ''}
            >
              {getCellContent(x, y)}
            </div>
          ))
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-400">
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-cyan-500 rounded"></span> 水晶</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-700 rounded"></span> 怪物出生点</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-stone-600 rounded"></span> 行进路线</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-blue-800 rounded"></span> 防御塔</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-purple-800 rounded"></span> 法力池</span>
      </div>
    </div>
  );
};

const TowerDefenseGame: React.FC = () => {
  const [state, setState] = useState<TowerDefenseState>(() => createInitialDefenseState());
  const [placementMode, setPlacementMode] = useState<PlacementMode>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(TOWER_TEMPLATES[0].id);
  const [gameSpeed, setGameSpeed] = useState(1);
  const lastTickRef = useRef<number>(0);
  const animFrameRef = useRef<number>(0);

  const gameLoop = useCallback((timestamp: number) => {
    if (lastTickRef.current === 0) lastTickRef.current = timestamp;
    const dt = Math.min((timestamp - lastTickRef.current) / 1000, 0.1) * gameSpeed;
    lastTickRef.current = timestamp;

    setState(prev => {
      if (!prev.isRunning || prev.isFinished) return prev;
      return tickDefense(prev, dt);
    });

    animFrameRef.current = requestAnimationFrame(gameLoop);
  }, [gameSpeed]);

  useEffect(() => {
    if (state.isRunning && !state.isFinished) {
      lastTickRef.current = 0;
      animFrameRef.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [state.isRunning, state.isFinished, gameLoop]);

  const handleCellClick = (x: number, y: number) => {
    if (!state.isPreparing && !state.isRunning) return;
    if (!placementMode) return;

    if (placementMode === 'tower') {
      setState(prev => placeTower(prev, selectedTemplateId, x, y));
    } else if (placementMode === 'manaPool') {
      setState(prev => placeManaPool(prev, selectedTemplateId, x, y));
    }
  };

  const handleStartWaves = () => {
    setState(prev => startWaves(prev));
    setPlacementMode(null);
  };

  const handleNewGame = () => {
    const newLevel = generateDefenseLevel();
    setState(createInitialDefenseState(newLevel));
    setPlacementMode(null);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
  };

  const handleRetry = () => {
    const sameLevel = { ...state.level, grid: state.level.grid.map(row => row.map(cell => ({ ...cell }))) };
    setState(createInitialDefenseState(sameLevel));
    setPlacementMode(null);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
  };

  const crystalPercent = (state.crystal.hp / state.crystal.maxHp) * 100;
  const manaPercent = (state.mana / state.maxMana) * 100;

  const activeMonsters = state.waves.flatMap(w => w.monsters.filter(m => m.alive && m.pathIndex >= 0));
  const killedInWave = state.waves.length > 0
    ? state.waves[state.waves.length - 1].monsters.filter(m => !m.alive).length
    : 0;
  const totalInWave = state.waves.length > 0
    ? state.waves[state.waves.length - 1].monsters.length
    : 0;

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🏰</span>
            <h1 className="text-2xl font-bold">怪潮防守</h1>
          </div>
          <div className="flex items-center gap-3">
            {state.isPreparing && (
              <button
                onClick={handleStartWaves}
                className="px-6 py-2 bg-red-600 hover:bg-red-500 rounded-lg font-bold transition-colors"
              >
                🌊 开始防守
              </button>
            )}
            {state.isRunning && !state.isFinished && (
              <>
                <select
                  value={gameSpeed}
                  onChange={(e) => setGameSpeed(Number(e.target.value))}
                  className="px-4 py-2 bg-gray-700 rounded-lg border-0"
                >
                  <option value={0.5}>0.5x</option>
                  <option value={1}>1x</option>
                  <option value={2}>2x</option>
                  <option value={3}>3x</option>
                </select>
              </>
            )}
            <button
              onClick={handleNewGame}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
            >
              🆕 新游戏
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-3 space-y-4">
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-white font-bold mb-3">💎 水晶状态</h3>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-4xl">💎</span>
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-cyan-400">生命值</span>
                    <span className="text-white">{state.crystal.hp} / {state.crystal.maxHp}</span>
                  </div>
                  <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${crystalPercent > 50 ? 'bg-gradient-to-r from-cyan-600 to-cyan-400' : crystalPercent > 25 ? 'bg-gradient-to-r from-yellow-600 to-yellow-400' : 'bg-gradient-to-r from-red-600 to-red-400'}`}
                      style={{ width: `${crystalPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-white font-bold mb-3">🔮 法力</h3>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-purple-400">当前法力</span>
                <span className="text-white">{Math.floor(state.mana)} / {state.maxMana}</span>
              </div>
              <div className="h-3 bg-gray-700 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-purple-400 transition-all duration-300"
                  style={{ width: `${manaPercent}%` }}
                />
              </div>
              <div className="text-xs text-gray-400">回复速率: {state.manaRegen.toFixed(1)}/秒</div>
              <div className="mt-2 flex items-center gap-2 text-sm">
                <span className="text-yellow-400">💰</span>
                <span className="text-yellow-300 font-bold">{state.gold}</span>
                <span className="text-gray-400 text-xs">金币</span>
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-white font-bold mb-3">📊 战况</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">当前波次</span>
                  <span className="text-red-400 font-bold">{state.currentWave} / {TOTAL_WAVES}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">场内怪物</span>
                  <span className="text-red-400 font-bold">{activeMonsters.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">击杀数</span>
                  <span className="text-green-400 font-bold">{state.stats.monstersKilled}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">防御塔</span>
                  <span className="text-blue-400 font-bold">{state.towers.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">法力池</span>
                  <span className="text-purple-400 font-bold">{state.manaPools.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">总伤害</span>
                  <span className="text-orange-400 font-bold">{state.stats.damageDealt}</span>
                </div>
              </div>
            </div>

            {state.isRunning && !state.isFinished && state.waves.length > 0 && (
              <div className="bg-gray-800 rounded-lg p-4">
                <h3 className="text-white font-bold mb-2">🌊 当前波次进度</h3>
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all"
                    style={{ width: `${totalInWave > 0 ? (killedInWave / totalInWave) * 100 : 0}%` }}
                  />
                </div>
                <div className="text-xs text-gray-400 mt-1">{killedInWave} / {totalInWave} 已击杀</div>
              </div>
            )}
          </div>

          <div className="col-span-5">
            <TowerDefenseBoard
              state={state}
              placementMode={placementMode}
              selectedTemplateId={selectedTemplateId}
              onCellClick={handleCellClick}
            />
          </div>

          <div className="col-span-4 space-y-4">
            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-white font-bold mb-3">🏹 建造防御塔</h3>
              <div className="space-y-2">
                {TOWER_TEMPLATES.map(template => (
                  <button
                    key={template.id}
                    onClick={() => {
                      setPlacementMode('tower');
                      setSelectedTemplateId(template.id);
                    }}
                    className={`w-full p-2 rounded flex items-center gap-3 transition-all ${
                      placementMode === 'tower' && selectedTemplateId === template.id
                        ? 'bg-blue-700 ring-2 ring-blue-400'
                        : state.mana >= template.cost && (state.isPreparing || state.isRunning)
                          ? 'bg-gray-700 hover:bg-gray-600'
                          : 'bg-gray-800 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span className="text-2xl">{template.emoji}</span>
                    <div className="text-left flex-1">
                      <div className="text-white font-medium text-sm">{template.name}</div>
                      <div className="text-gray-400 text-xs">{template.description}</div>
                      <div className="text-gray-500 text-xs">
                        伤害:{template.damage} 射程:{template.range} 攻速:{template.attackSpeed}/s
                      </div>
                    </div>
                    <div className="text-purple-400 text-sm font-bold">{template.cost}🔮</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-4">
              <h3 className="text-white font-bold mb-3">💧 建造法力池</h3>
              <div className="space-y-2">
                {MANA_POOL_TEMPLATES.map(template => (
                  <button
                    key={template.id}
                    onClick={() => {
                      setPlacementMode('manaPool');
                      setSelectedTemplateId(template.id);
                    }}
                    className={`w-full p-2 rounded flex items-center gap-3 transition-all ${
                      placementMode === 'manaPool' && selectedTemplateId === template.id
                        ? 'bg-purple-700 ring-2 ring-purple-400'
                        : state.mana >= template.cost && (state.isPreparing || state.isRunning)
                          ? 'bg-gray-700 hover:bg-gray-600'
                          : 'bg-gray-800 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <span className="text-2xl">{template.emoji}</span>
                    <div className="text-left flex-1">
                      <div className="text-white font-medium text-sm">{template.name}</div>
                      <div className="text-gray-400 text-xs">{template.description}</div>
                    </div>
                    <div className="text-purple-400 text-sm font-bold">{template.cost}🔮</div>
                  </button>
                ))}
              </div>
            </div>

            {placementMode && (
              <div className="bg-green-900/30 border border-green-700 rounded-lg p-3 text-center">
                <p className="text-green-300 text-sm">
                  {placementMode === 'tower' ? '🏹 点击空地放置防御塔' : '💧 点击空地放置法力池'}
                </p>
                <button
                  onClick={() => setPlacementMode(null)}
                  className="mt-2 px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded text-sm transition-colors"
                >
                  取消
                </button>
              </div>
            )}

            <div className="h-[200px]">
              <BattleLogPanel logs={state.logs} />
            </div>
          </div>
        </div>
      </main>

      {state.isFinished && (
        <GameResultModal
          result={{
            victory: state.crystal.hp > 0,
            totalGold: state.gold,
            totalExp: state.stats.damageDealt,
            monstersKilled: state.stats.monstersKilled,
            treasuresFound: state.stats.manaPoolsBuilt,
            trapsTriggered: 0,
            steps: state.currentWave,
            heroFinalHp: state.crystal.hp,
            heroMaxHp: state.crystal.maxHp,
          }}
          onClose={handleNewGame}
          onRetry={handleRetry}
        />
      )}
    </div>
  );
};

export default TowerDefenseGame;
