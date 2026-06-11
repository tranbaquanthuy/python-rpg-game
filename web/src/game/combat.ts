import type { MapId } from './maps';

export interface PlayerState {
  name: string;
  level: number;
  exp: number;
  hp: number;
  hpMax: number;
  mp: number;
  mpMax: number;
  atk: number;
  defense: number;
  crit: number;
  x: number;
  z: number;
  rotation: number;
  leveledUp: boolean;
}

export type MonsterSpecies = 'fox' | 'turtle';
export type MonsterTier = 'normal' | 'boss';

export interface MonsterState {
  id: string;
  name: string;
  species: MonsterSpecies;
  tier: MonsterTier;
  hp: number;
  hpMax: number;
  atk: number;
  defense: number;
  x: number;
  z: number;
  status: string;
  expReward: number;
  potions: number;
}

export interface QuestState {
  forestFoxKills: number;
  bossUnlocked: boolean;
  bossDefeated: boolean;
  turtleLakeUnlocked: boolean;
}

export const SKILLS = {
  basic_attack: { mp: 0, mult: 1.0, range: 3.5 },
  fireball: { mp: 10, mult: 2.2, range: 10 },
  heal: { mp: 15, heal: 20, range: 0 },
} as const;

export type SkillId = keyof typeof SKILLS;

export const MONSTER_RESPAWN_COOLDOWN = 12;
export const FOX_KILLS_FOR_BOSS = 3;
export const HP_REGEN_INTERVAL = 2;
export const MP_REGEN_INTERVAL = 5;
export const BASE_ATK = 12;
export const ATK_PER_LEVEL = 3;

export function playerAtkForLevel(level: number) {
  return BASE_ATK + (level - 1) * ATK_PER_LEVEL;
}

export function healAmount(player: PlayerState) {
  const base = SKILLS.heal.heal;
  return Math.floor(base + player.atk * 0.45);
}

export function expMax(level: number) {
  return level ** 2 * 100;
}

export function createPlayer(): PlayerState {
  return {
    name: 'Hero',
    level: 1,
    exp: 0,
    hp: 100,
    hpMax: 100,
    mp: 50,
    mpMax: 50,
    atk: playerAtkForLevel(1),
    defense: 5,
    crit: 0.08,
    x: 0,
    z: 0,
    rotation: 0,
    leveledUp: false,
  };
}

export function createQuest(): QuestState {
  return {
    forestFoxKills: 0,
    bossUnlocked: false,
    bossDefeated: false,
    turtleLakeUnlocked: false,
  };
}

export function createForestFox(): MonsterState {
  return {
    id: 'fox_001',
    name: 'Forest Fox',
    species: 'fox',
    tier: 'normal',
    hp: 120,
    hpMax: 120,
    atk: 14,
    defense: 4,
    x: 8,
    z: 6,
    status: 'idle',
    expReward: 75,
    potions: 2,
  };
}

export function createBossFox(): MonsterState {
  return {
    id: 'boss_fox',
    name: 'Nine-Tail Fox',
    species: 'fox',
    tier: 'boss',
    hp: 480,
    hpMax: 480,
    atk: 30,
    defense: 12,
    x: 8,
    z: 6,
    status: 'idle',
    expReward: 350,
    potions: 4,
  };
}

export function createLakeTurtle(): MonsterState {
  return {
    id: 'lake_turtle',
    name: 'Lake Turtle',
    species: 'turtle',
    tier: 'normal',
    hp: 160,
    hpMax: 160,
    atk: 18,
    defense: 8,
    x: 8,
    z: 6,
    status: 'idle',
    expReward: 90,
    potions: 2,
  };
}

/** @deprecated use createForestFox */
export function createMonster(): MonsterState {
  return createForestFox();
}

function calcDamage(atk: number, defense: number, mult = 1, crit = 0) {
  let base = Math.max(1, Math.floor(atk * mult - defense * 0.4));
  if (Math.random() < crit) base = Math.floor(base * 1.6);
  return base;
}

export function distance(ax: number, az: number, bx: number, bz: number) {
  return Math.hypot(ax - bx, az - bz);
}

function tryLevelUp(player: PlayerState) {
  player.leveledUp = false;
  while (player.exp >= expMax(player.level)) {
    player.exp -= expMax(player.level);
    player.level += 1;
    player.hpMax += 12;
    player.mpMax += 6;
    player.hp = player.hpMax;
    player.mp = player.mpMax;
    player.atk = playerAtkForLevel(player.level);
    player.defense += 1;
    player.crit = Math.min(0.45, player.crit + 0.01);
    player.leveledUp = true;
  }
}

export interface SkillResult {
  ok: boolean;
  msg?: string;
  damage?: number;
  healed?: number;
  killed?: boolean;
  exp?: number;
  crit?: boolean;
}

export function useSkill(player: PlayerState, monster: MonsterState, skillId: SkillId): SkillResult {
  const skill = SKILLS[skillId];
  if (player.mp < skill.mp) return { ok: false, msg: 'Not enough MP' };

  player.mp -= skill.mp;

  if (skillId === 'heal') {
    const amount = healAmount(player);
    const healed = Math.min(amount, player.hpMax - player.hp);
    player.hp += healed;
    return { ok: true, healed };
  }

  if (monster.hp <= 0) return { ok: false, msg: 'No valid target' };

  const d = distance(player.x, player.z, monster.x, monster.z);
  if (d > skill.range) return { ok: false, msg: `Out of range (${d.toFixed(1)}m)` };

  const mult = 'mult' in skill ? skill.mult : 1;
  const dmg = calcDamage(player.atk, monster.defense, mult, player.crit);
  monster.hp = Math.max(0, monster.hp - dmg);
  monster.status = 'hit';

  const result: SkillResult = { ok: true, damage: dmg, crit: dmg > player.atk };
  if (monster.hp <= 0) {
    monster.status = 'dead';
    player.exp += monster.expReward;
    tryLevelUp(player);
    result.killed = true;
    result.exp = monster.expReward;
  }
  return result;
}

export function onMonsterKilled(quest: QuestState, monster: MonsterState): QuestState {
  const next = { ...quest };
  if (monster.tier === 'boss' && monster.species === 'fox') {
    next.bossDefeated = true;
    next.turtleLakeUnlocked = true;
    return next;
  }
  if (monster.species === 'fox' && monster.tier === 'normal') {
    next.forestFoxKills += 1;
    if (next.forestFoxKills >= FOX_KILLS_FOR_BOSS) {
      next.bossUnlocked = true;
    }
  }
  return next;
}

export function spawnMonsterForMap(mapId: MapId, quest: QuestState): MonsterState {
  if (mapId === 'turtle_lake') {
    return createLakeTurtle();
  }
  if (quest.bossUnlocked && !quest.bossDefeated) {
    return createBossFox();
  }
  return createForestFox();
}

/** @deprecated use spawnMonsterForMap */
export function spawnMonsterForQuest(quest: QuestState): MonsterState {
  return spawnMonsterForMap('fox_forest', quest);
}

export function aiDecide(player: PlayerState, monster: MonsterState): string {
  const mPct = monster.hp / monster.hpMax;
  const pPct = player.hp / player.hpMax;
  const d = distance(player.x, player.z, monster.x, monster.z);

  const w: Record<string, number> = { basic_attack: 0.4, ultimate: 0, evade: 0, heal: 0 };
  if (d < 3.5) w.basic_attack += 0.5;
  if (monster.tier === 'boss') w.ultimate += 0.35;
  if (monster.species === 'turtle') w.heal += 0.25;
  if (pPct < 0.35) w.ultimate += 0.85;
  if (mPct < 0.2 && pPct > 0.5) w.evade += 0.6;
  if (mPct < 0.45 && monster.potions > 0) w.heal += 0.55;
  for (const k of Object.keys(w)) w[k] += Math.random() * 0.07;
  return Object.entries(w).sort((a, b) => b[1] - a[1])[0][0];
}

export interface MonsterActionResult {
  action: string;
  damage?: number;
  healed?: number;
}

export function applyMonsterAction(
  player: PlayerState,
  monster: MonsterState,
  action: string,
): MonsterActionResult {
  const result: MonsterActionResult = { action };
  const d = distance(player.x, player.z, monster.x, monster.z);
  const chaseStep =
    monster.tier === 'boss' ? 2.4 : monster.species === 'turtle' ? 1.2 : 1.8;

  if (action === 'basic_attack') {
    if (d <= 2.8) {
      const dmg = calcDamage(monster.atk, player.defense);
      player.hp = Math.max(0, player.hp - dmg);
      monster.status = 'attacking';
      result.damage = dmg;
    } else {
      const dx = player.x - monster.x;
      const dz = player.z - monster.z;
      const len = Math.hypot(dx, dz) || 1;
      monster.x += (dx / len) * chaseStep;
      monster.z += (dz / len) * chaseStep;
      monster.status = 'running';
    }
  } else if (action === 'ultimate' && d <= 4.5) {
    const mult = monster.tier === 'boss' ? 2.8 : 2.4;
    const dmg = calcDamage(Math.floor(monster.atk * mult), player.defense);
    player.hp = Math.max(0, player.hp - dmg);
    monster.status = 'casting_magic';
    result.damage = dmg;
  } else if (action === 'evade') {
    const dx = monster.x - player.x;
    const dz = monster.z - player.z;
    const len = Math.hypot(dx, dz) || 1;
    monster.x += (dx / len) * 2.2;
    monster.z += (dz / len) * 2.2;
    monster.status = 'running';
  } else if (action === 'heal' && monster.potions > 0) {
    const heal = Math.floor(monster.hpMax * (monster.tier === 'boss' ? 0.18 : 0.28));
    monster.hp = Math.min(monster.hpMax, monster.hp + heal);
    monster.potions -= 1;
    monster.status = 'idle';
    result.healed = heal;
  }

  return result;
}

export function monsterFacingOffset(species: MonsterSpecies) {
  return species === 'fox' ? 0 : 0;
}
