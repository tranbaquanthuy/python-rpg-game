import type { MapId } from './maps';
import type { MonsterState, PlayerState, QuestState } from './combat';
import { createForestFox, createPlayer, createQuest } from './combat';
import { createBag, createMapDrops, type BagSlot, type MapDrop } from './items';

const SAVE_KEY = 'ai-rpg-save-v1';

export interface GameSave {
  version: 4;
  savedAt: number;
  currentMap: MapId;
  player: PlayerState;
  monster: MonsterState;
  quest: QuestState;
  respawnTimer: number;
  bag: BagSlot[];
  mapDrops: MapDrop[];
  nextDropId: number;
}

export interface SaveMeta {
  level: number;
  name: string;
  savedAt: number;
  monsterHp: number;
  forestFoxKills: number;
  currentMap: MapId;
  turtleLakeUnlocked: boolean;
}

function stripTransient(player: PlayerState): PlayerState {
  return { ...player, leveledUp: false };
}

function normalizeMonster(data: Partial<MonsterState>): MonsterState {
  const base = createForestFox();
  const merged = { ...base, ...data };
  if (!merged.species) {
    merged.species = merged.id?.includes('turtle') ? 'turtle' : 'fox';
  }
  if (!merged.tier || (merged.tier as string) === 'forest') {
    merged.tier = merged.id === 'boss_fox' ? 'boss' : 'normal';
  }
  return merged;
}

function normalizeDrops(data: Record<string, unknown>): { drops: MapDrop[]; nextDropId: number } {
  const raw = data.mapDrops as MapDrop[] | undefined;
  const drops = Array.isArray(raw) ? raw.filter((d) => d && d.itemId === 'mana_potion') : [];
  let nextDropId = (data.nextDropId as number) ?? 0;
  if (drops.length > 0) {
    nextDropId = Math.max(nextDropId, ...drops.map((d) => d.id));
  }
  if (drops.length === 0) {
    const seeded = createMapDrops([], nextDropId, 4);
    nextDropId = seeded.reduce((m, d) => Math.max(m, d.id), nextDropId);
    return { drops: seeded, nextDropId };
  }
  return { drops, nextDropId };
}

function normalizeSave(data: Record<string, unknown>): GameSave | null {
  const version = data.version as number | undefined;
  if (!data.player || !data.monster) return null;
  if (!version || version < 1 || version > 4) return null;

  const quest: QuestState = data.quest
    ? { ...createQuest(), ...(data.quest as QuestState) }
    : createQuest();

  if (quest.bossDefeated && !quest.turtleLakeUnlocked) {
    quest.turtleLakeUnlocked = true;
  }

  const bag: BagSlot[] = Array.isArray(data.bag) ? (data.bag as BagSlot[]) : createBag();
  const { drops, nextDropId } = normalizeDrops(data);

  return {
    version: 4,
    savedAt: (data.savedAt as number) ?? Date.now(),
    currentMap: (data.currentMap as MapId) ?? 'fox_forest',
    player: { ...createPlayer(), ...(data.player as PlayerState), leveledUp: false },
    monster: normalizeMonster(data.monster as Partial<MonsterState>),
    quest,
    respawnTimer: (data.respawnTimer as number) ?? 0,
    bag,
    mapDrops: drops,
    nextDropId,
  };
}

export function hasSave(): boolean {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    return normalizeSave(JSON.parse(raw) as Record<string, unknown>) !== null;
  } catch {
    return false;
  }
}

export function getSaveMeta(): SaveMeta | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const save = normalizeSave(JSON.parse(raw) as Record<string, unknown>);
    if (!save) return null;
    return {
      level: save.player.level,
      name: save.player.name,
      savedAt: save.savedAt,
      monsterHp: save.monster.hp,
      forestFoxKills: save.quest.forestFoxKills,
      currentMap: save.currentMap,
      turtleLakeUnlocked: save.quest.turtleLakeUnlocked,
    };
  } catch {
    return null;
  }
}

export function loadGame(): GameSave | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return normalizeSave(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    return null;
  }
}

export function saveGame(
  currentMap: MapId,
  player: PlayerState,
  monster: MonsterState,
  quest: QuestState,
  respawnTimer: number,
  bag: BagSlot[],
  mapDrops: MapDrop[],
  nextDropId: number,
): void {
  try {
    const data: GameSave = {
      version: 4,
      savedAt: Date.now(),
      currentMap,
      player: stripTransient(player),
      monster: { ...monster },
      quest: { ...quest },
      respawnTimer,
      bag: bag.map((s) => ({ ...s })),
      mapDrops: mapDrops.map((d) => ({ ...d })),
      nextDropId,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // quota / private mode — ignore
  }
}

export function parseSaveJson(json: string): GameSave | null {
  try {
    return normalizeSave(JSON.parse(json) as Record<string, unknown>);
  } catch {
    return null;
  }
}

export function exportSaveJson(
  currentMap: MapId,
  player: PlayerState,
  monster: MonsterState,
  quest: QuestState,
  respawnTimer: number,
  bag: BagSlot[],
  mapDrops: MapDrop[],
  nextDropId: number,
): string {
  const data: GameSave = {
    version: 4,
    savedAt: Date.now(),
    currentMap,
    player: stripTransient(player),
    monster: { ...monster },
    quest: { ...quest },
    respawnTimer,
    bag: bag.map((s) => ({ ...s })),
    mapDrops: mapDrops.map((d) => ({ ...d })),
    nextDropId,
  };
  return JSON.stringify(data, null, 2);
}

export function downloadSaveFile(
  currentMap: MapId,
  player: PlayerState,
  monster: MonsterState,
  quest: QuestState,
  respawnTimer: number,
  bag: BagSlot[],
  mapDrops: MapDrop[],
  nextDropId: number,
): void {
  const json = exportSaveJson(
    currentMap,
    player,
    monster,
    quest,
    respawnTimer,
    bag,
    mapDrops,
    nextDropId,
  );
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ai-rpg-save-lv${player.level}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function importSaveFile(file: File): Promise<GameSave | null> {
  const text = await file.text();
  return parseSaveJson(text);
}

export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY);
}
