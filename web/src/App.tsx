import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import './App.css';
import { GameOverScreen } from './components/GameOverScreen';
import { GameScene, type CameraBasis } from './components/GameScene';
import { HomeMenu } from './components/HomeMenu';
import { HUD } from './components/HUD';
import {
  FOX_KILLS_FOR_BOSS,
  HP_REGEN_INTERVAL,
  MONSTER_RESPAWN_COOLDOWN,
  MP_REGEN_INTERVAL,
  applyMonsterAction,
  aiDecide,
  createForestFox,
  createPlayer,
  createQuest,
  monsterFacingOffset,
  onMonsterKilled,
  spawnMonsterForMap,
  useSkill,
  type MonsterState,
  type PlayerState,
  type QuestState,
  type SkillId,
} from './game/combat';
import {
  DROP_RESPAWN_INTERVAL,
  createBag,
  createMapDrops,
  spawnRandomDrop,
  tryPickupDrop,
  useManaPotion,
  type BagSlot,
  type ItemId,
  type MapDrop,
} from './game/items';
import { type GameScreen, type MapId } from './game/maps';
import {
  clearSave,
  downloadSaveFile,
  hasSave,
  importSaveFile,
  loadGame,
  saveGame,
} from './game/save';
import type { AnimState, CombatEffect, EffectType } from './game/types';

const MOVE_SPEED = 7;
const AI_INTERVAL = 1.4;
const SAVE_DEBOUNCE_MS = 2000;
const PLAYER_FACING_OFFSET = Math.PI;

function facingAngle(moveX: number, moveZ: number, offset: number) {
  return Math.atan2(moveX, moveZ) + offset;
}

function monsterFacingAngle(
  px: number,
  pz: number,
  mx: number,
  mz: number,
  fleeing: boolean,
  species: MonsterState['species'],
) {
  const dx = fleeing ? mx - px : px - mx;
  const dz = fleeing ? mz - pz : pz - mz;
  return facingAngle(dx, dz, monsterFacingOffset(species));
}

function nowSec() {
  return performance.now() / 1000;
}

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('menu');
  const [currentMap, setCurrentMap] = useState<MapId>('fox_forest');
  const [player, setPlayer] = useState<PlayerState>(createPlayer);
  const [monster, setMonster] = useState<MonsterState>(createForestFox);
  const [quest, setQuest] = useState<QuestState>(createQuest);
  const [respawnTimer, setRespawnTimer] = useState(0);
  const [log, setLog] = useState('');
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [saveToast, setSaveToast] = useState('');
  const [effectsVersion, setEffectsVersion] = useState(0);
  const [bag, setBag] = useState<BagSlot[]>(createBag);
  const [mapDrops, setMapDrops] = useState<MapDrop[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [dropsVersion, setDropsVersion] = useState(0);

  const currentMapRef = useRef<MapId>('fox_forest');
  const playerRef = useRef(player);
  const monsterRef = useRef(monster);
  const questRef = useRef(quest);
  const respawnTimerRef = useRef(0);
  const hpRegenRef = useRef(0);
  const mpRegenRef = useRef(0);
  const keysRef = useRef(new Set<string>());
  const aiTimerRef = useRef(0);
  const attackCdRef = useRef(0);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playerAnimRef = useRef<AnimState>('idle');
  const monsterAnimRef = useRef<AnimState>('idle');
  const monsterLastActionRef = useRef('');
  const effectIdRef = useRef(0);
  const effectsRef = useRef<CombatEffect[]>([]);
  const bagRef = useRef(bag);
  const mapDropsRef = useRef(mapDrops);
  const nextDropIdRef = useRef(0);
  const dropSpawnTimerRef = useRef(0);

  const playerTransformRef = useRef({ x: 0, z: 0, rotation: 0 });
  const monsterTransformRef = useRef({ x: 8, z: 6, rotation: 0 });

  const cameraBasisRef = useRef<CameraBasis>({
    forward: new THREE.Vector3(0, 0, 1),
    right: new THREE.Vector3(1, 0, 0),
  });

  playerRef.current = player;
  monsterRef.current = monster;
  questRef.current = quest;
  respawnTimerRef.current = respawnTimer;
  currentMapRef.current = currentMap;
  bagRef.current = bag;
  mapDropsRef.current = mapDrops;

  const seedMapDrops = useCallback((existing: MapDrop[], startId: number) => {
    const drops = createMapDrops(existing, startId, 4);
    const nextId = drops.reduce((m, d) => Math.max(m, d.id), startId);
    nextDropIdRef.current = nextId;
    mapDropsRef.current = drops;
    setMapDrops(drops);
    setDropsVersion((v) => v + 1);
    return drops;
  }, []);

  const persist = useCallback(() => {
    saveGame(
      currentMapRef.current,
      playerRef.current,
      monsterRef.current,
      questRef.current,
      respawnTimerRef.current,
      bagRef.current,
      mapDropsRef.current,
      nextDropIdRef.current,
    );
  }, []);

  const showToast = useCallback((msg: string) => {
    setSaveToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setSaveToast(''), 2500);
  }, []);

  const syncTransforms = useCallback((p: PlayerState, m: MonsterState) => {
    playerTransformRef.current.x = p.x;
    playerTransformRef.current.z = p.z;
    playerTransformRef.current.rotation = p.rotation;
    monsterTransformRef.current.x = m.x;
    monsterTransformRef.current.z = m.z;
    if (m.hp > 0) {
      monsterTransformRef.current.rotation = monsterFacingAngle(
        p.x,
        p.z,
        m.x,
        m.z,
        monsterLastActionRef.current === 'evade',
        m.species,
      );
    }
  }, []);

  const applyFullState = useCallback(
    (
      mapId: MapId,
      p: PlayerState,
      m: MonsterState,
      q: QuestState,
      respawn: number,
      nextBag: BagSlot[],
      drops: MapDrop[],
      nextDropId: number,
    ) => {
      syncTransforms(p, m);
      currentMapRef.current = mapId;
      playerRef.current = p;
      monsterRef.current = m;
      questRef.current = q;
      respawnTimerRef.current = respawn;
      bagRef.current = nextBag;
      mapDropsRef.current = drops;
      nextDropIdRef.current = nextDropId;
      dropSpawnTimerRef.current = 0;
      setCurrentMap(mapId);
      setPlayer(p);
      setMonster(m);
      setQuest(q);
      setRespawnTimer(respawn);
      setBag(nextBag);
      setMapDrops(drops);
      setDropsVersion((v) => v + 1);
    },
    [syncTransforms],
  );

  const scheduleSave = useCallback(
    (immediate = false) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (immediate) {
        persist();
        return;
      }
      saveTimerRef.current = setTimeout(persist, SAVE_DEBOUNCE_MS);
    },
    [persist],
  );

  const spawnEffect = useCallback(
    (type: EffectType, fromX: number, fromZ: number, toX: number, toZ: number) => {
      effectsRef.current.push({
        id: ++effectIdRef.current,
        type,
        fromX,
        fromZ,
        toX,
        toZ,
        startedAt: nowSec(),
      });
      setEffectsVersion((v) => v + 1);
    },
    [],
  );

  const pushState = useCallback(
    (p: PlayerState, m: MonsterState, save = true) => {
      syncTransforms(p, m);
      playerRef.current = p;
      monsterRef.current = m;
      setPlayer(p);
      setMonster(m);
      if (save) scheduleSave();
    },
    [scheduleSave, syncTransforms],
  );

  const beginMap = useCallback(
    (mapId: MapId) => {
      const q = { ...questRef.current };
      const p = {
        ...playerRef.current,
        x: 0,
        z: 0,
        rotation: 0,
        hp: playerRef.current.hpMax,
        mp: playerRef.current.mpMax,
      };
      const m = spawnMonsterForMap(mapId, q);
      const drops = seedMapDrops([], nextDropIdRef.current);
      applyFullState(mapId, p, m, q, 0, [...bagRef.current], drops, nextDropIdRef.current);
      setLog('');
      setScreen('playing');
      showToast(`Entered ${mapId === 'fox_forest' ? 'Fox Forest' : 'Turtle Lake'}`);
    },
    [applyFullState, seedMapDrops, showToast],
  );

  const goToMenu = useCallback(() => {
    persist();
    setScreen('menu');
    showToast('Returned to home menu');
  }, [persist, showToast]);

  const restartMap = useCallback(() => {
    const p = {
      ...playerRef.current,
      hp: playerRef.current.hpMax,
      mp: playerRef.current.mpMax,
      x: 0,
      z: 0,
      rotation: 0,
    };
    const m = spawnMonsterForMap(currentMapRef.current, questRef.current);
    const drops = seedMapDrops([], nextDropIdRef.current);
    applyFullState(
      currentMapRef.current,
      p,
      m,
      questRef.current,
      0,
      bagRef.current,
      drops,
      nextDropIdRef.current,
    );
    setLog('');
    setScreen('playing');
  }, [applyFullState, seedMapDrops]);

  const handleManualSave = useCallback(() => {
    persist();
    showToast('Game saved to browser storage');
  }, [persist, showToast]);

  const handleExport = useCallback(() => {
    persist();
    downloadSaveFile(
      currentMapRef.current,
      playerRef.current,
      monsterRef.current,
      questRef.current,
      respawnTimerRef.current,
      bagRef.current,
      mapDropsRef.current,
      nextDropIdRef.current,
    );
    showToast('JSON file downloaded');
  }, [persist, showToast]);

  const handleImport = useCallback(
    async (file: File) => {
      const save = await importSaveFile(file);
      if (!save) {
        showToast('Invalid save file');
        return;
      }
      saveGame(
        save.currentMap,
        save.player,
        save.monster,
        save.quest,
        save.respawnTimer,
        save.bag,
        save.mapDrops,
        save.nextDropId,
      );
      applyFullState(
        save.currentMap,
        save.player,
        save.monster,
        save.quest,
        save.respawnTimer,
        save.bag,
        save.mapDrops,
        save.nextDropId,
      );
      setScreen('playing');
      showToast(`Loaded ${save.player.name} · Lv.${save.player.level}`);
    },
    [applyFullState, showToast],
  );

  const handleNewGame = useCallback(() => {
    clearSave();
    const p = createPlayer();
    const m = createForestFox();
    const q = createQuest();
    const drops = seedMapDrops([], 0);
    applyFullState('fox_forest', p, m, q, 0, createBag(), drops, nextDropIdRef.current);
    setLog('');
    setScreen('menu');
    showToast('Save cleared — pick a map');
  }, [applyFullState, seedMapDrops, showToast]);

  const handleContinue = useCallback(() => {
    const save = loadGame();
    if (!save) return;
    applyFullState(
      save.currentMap,
      save.player,
      save.monster,
      save.quest,
      save.respawnTimer,
      save.bag,
      save.mapDrops,
      save.nextDropId,
    );
    setScreen('playing');
    showToast(`Continued · ${save.player.name} Lv.${save.player.level}`);
  }, [applyFullState, showToast]);

  const tryAttack = useCallback(
    (skillId: SkillId) => {
      if (screen !== 'playing' || attackCdRef.current > 0 || playerRef.current.hp <= 0) return;
      const p = { ...playerRef.current };
      const m = { ...monsterRef.current };
      const result = useSkill(p, m, skillId);
      if (!result.ok) {
        setLog(result.msg ?? 'Failed');
        return;
      }
      attackCdRef.current = 0.45;
      playerAnimRef.current = 'attack';
      setTimeout(() => {
        if (playerAnimRef.current === 'attack') playerAnimRef.current = 'idle';
      }, 400);

      if (skillId === 'basic_attack') {
        spawnEffect('strike', p.x, p.z, m.x, m.z);
      } else if (skillId === 'fireball') {
        spawnEffect('fireball', p.x, p.z, m.x, m.z);
      } else if (skillId === 'heal') {
        spawnEffect('heal', p.x, p.z, p.x, p.z);
      }

      if (result.damage) spawnEffect('monster_hit', p.x, p.z, m.x, m.z);

      if (result.healed) setLog(`Healed ${result.healed} HP`);
      if (result.damage) setLog(`Hit for ${result.damage} damage!`);

      if (result.killed) {
        const killedTier = m.tier;
        const killedSpecies = m.species;
        questRef.current = onMonsterKilled(questRef.current, m);
        setQuest({ ...questRef.current });

        if (killedTier === 'boss') {
          setLog(`Nine-Tail Boss defeated! +${result.exp} EXP — keep training or try Turtle Lake`);
        } else if (killedSpecies === 'turtle') {
          setLog(`Lake turtle defeated! +${result.exp} EXP`);
        } else if (questRef.current.bossUnlocked && questRef.current.forestFoxKills === FOX_KILLS_FOR_BOSS) {
          setLog(`3rd fox down! Boss will spawn after cooldown (+${result.exp} EXP)`);
        } else {
          setLog(`Defeated fox! +${result.exp} EXP (${questRef.current.forestFoxKills}/${FOX_KILLS_FOR_BOSS})`);
        }

        respawnTimerRef.current = MONSTER_RESPAWN_COOLDOWN;
        setRespawnTimer(MONSTER_RESPAWN_COOLDOWN);
      }

      if (p.leveledUp) {
        setShowLevelUp(true);
        setTimeout(() => setShowLevelUp(false), 3000);
      }
      pushState(p, m, true);
      scheduleSave(true);
    },
    [pushState, scheduleSave, screen, spawnEffect],
  );

  const tryUseItem = useCallback(
    (itemId: ItemId) => {
      if (screen !== 'playing' || playerRef.current.hp <= 0) return;
      if (itemId !== 'mana_potion') return;

      const p = { ...playerRef.current };
      const result = useManaPotion(p, bagRef.current);
      if (!result.ok) {
        setLog(result.msg ?? 'Cannot use item');
        return;
      }

      bagRef.current = result.bag;
      playerRef.current = p;
      setBag(result.bag);
      setPlayer(p);
      spawnEffect('heal', p.x, p.z, p.x, p.z);
      setLog(`Mana Potion: +${result.restored} MP`);
      scheduleSave(true);
    },
    [scheduleSave, screen, spawnEffect],
  );

  useEffect(() => {
    const save = loadGame();
    if (save) {
      applyFullState(
        save.currentMap,
        save.player,
        save.monster,
        save.quest,
        save.respawnTimer,
        save.bag,
        save.mapDrops,
        save.nextDropId,
      );
    }
  }, [applyFullState]);

  useEffect(() => {
    const onUnload = () => persist();
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [persist]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd'].includes(k)) e.preventDefault();
      keysRef.current.add(k);
      if (k === '1') tryAttack('fireball');
      if (k === '2') tryAttack('heal');
      if (k === '3') tryAttack('basic_attack');
      if (k === '4') tryUseItem('mana_potion');
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [screen, tryAttack, tryUseItem]);

  useEffect(() => {
    let frame: number;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (screen !== 'playing') {
        frame = requestAnimationFrame(tick);
        return;
      }

      if (attackCdRef.current > 0) attackCdRef.current -= dt;
      aiTimerRef.current -= dt;

      const p = playerRef.current;
      const m = monsterRef.current;
      const k = keysRef.current;
      const { forward, right } = cameraBasisRef.current;

      if (p.hp <= 0) {
        setScreen('gameover');
        frame = requestAnimationFrame(tick);
        return;
      }

      let moveX = 0;
      let moveZ = 0;
      if (k.has('w')) {
        moveX += forward.x;
        moveZ += forward.z;
      }
      if (k.has('s')) {
        moveX -= forward.x;
        moveZ -= forward.z;
      }
      if (k.has('a')) {
        moveX -= right.x;
        moveZ -= right.z;
      }
      if (k.has('d')) {
        moveX += right.x;
        moveZ += right.z;
      }

      const moving = moveX !== 0 || moveZ !== 0;
      let moved = false;
      let combatDirty = false;

      if (moving) {
        const len = Math.hypot(moveX, moveZ) || 1;
        moveX /= len;
        moveZ /= len;
        p.x += moveX * MOVE_SPEED * dt;
        p.z += moveZ * MOVE_SPEED * dt;
        p.rotation = facingAngle(moveX, moveZ, PLAYER_FACING_OFFSET);
        playerTransformRef.current.x = p.x;
        playerTransformRef.current.z = p.z;
        playerTransformRef.current.rotation = p.rotation;
        if (playerAnimRef.current !== 'attack') playerAnimRef.current = 'run';
        moved = true;
      } else if (playerAnimRef.current !== 'attack') {
        playerAnimRef.current = 'idle';
        playerTransformRef.current.x = p.x;
        playerTransformRef.current.z = p.z;
        playerTransformRef.current.rotation = p.rotation;
      }

      hpRegenRef.current += dt;
      if (hpRegenRef.current >= HP_REGEN_INTERVAL) {
        hpRegenRef.current = 0;
        if (p.hp < p.hpMax) {
          p.hp += 1;
          combatDirty = true;
        }
      }

      mpRegenRef.current += dt;
      if (mpRegenRef.current >= MP_REGEN_INTERVAL) {
        mpRegenRef.current = 0;
        if (p.mp < p.mpMax) {
          p.mp += 1;
          combatDirty = true;
        }
      }

      if (m.hp <= 0 && respawnTimerRef.current > 0) {
        respawnTimerRef.current = Math.max(0, respawnTimerRef.current - dt);
        if (respawnTimerRef.current <= 0) {
          const spawned = spawnMonsterForMap(currentMapRef.current, questRef.current);
          Object.assign(m, spawned);
          m.status = 'idle';
          monsterTransformRef.current.x = m.x;
          monsterTransformRef.current.z = m.z;
          if (spawned.tier === 'boss') {
            setLog('Nine-Tail Boss Fox appears!');
          } else if (spawned.species === 'turtle') {
            setLog('A lake turtle surfaces!');
          }
          combatDirty = true;
        }
        setRespawnTimer(respawnTimerRef.current);
      }

      if (m.hp > 0) {
        if (m.status === 'running') monsterAnimRef.current = 'run';
        else if (m.status === 'attacking' || m.status === 'casting_magic') monsterAnimRef.current = 'attack';
        else monsterAnimRef.current = 'idle';
        if (m.status === 'hit') m.status = 'idle';

        monsterTransformRef.current.rotation = monsterFacingAngle(
          p.x,
          p.z,
          m.x,
          m.z,
          m.status === 'running' && monsterLastActionRef.current === 'evade',
          m.species,
        );

        if (aiTimerRef.current <= 0) {
          aiTimerRef.current = AI_INTERVAL;
          const action = aiDecide(p, m);
          monsterLastActionRef.current = action;
          const result = applyMonsterAction(p, m, action);
          if (result.damage) {
            setLog(`${m.name} ${action}: ${result.damage} damage!`);
            spawnEffect('monster_hit', m.x, m.z, p.x, p.z);
            if (p.hp <= 0) {
              combatDirty = true;
            }
          }
          monsterTransformRef.current.x = m.x;
          monsterTransformRef.current.z = m.z;
          combatDirty = true;
        }
      } else {
        monsterAnimRef.current = 'idle';
      }

      const pickup = tryPickupDrop(p, bagRef.current, mapDropsRef.current);
      if (pickup.picked) {
        bagRef.current = pickup.bag;
        mapDropsRef.current = pickup.drops;
        setBag(pickup.bag);
        setMapDrops(pickup.drops);
        setDropsVersion((v) => v + 1);
        setLog('Picked up Mana Potion');
        combatDirty = true;
      }

      dropSpawnTimerRef.current += dt;
      if (dropSpawnTimerRef.current >= DROP_RESPAWN_INTERVAL) {
        dropSpawnTimerRef.current = 0;
        const spawned = spawnRandomDrop(mapDropsRef.current, nextDropIdRef.current);
        if (spawned.drops.length > mapDropsRef.current.length) {
          nextDropIdRef.current = spawned.id;
          mapDropsRef.current = spawned.drops;
          setMapDrops(spawned.drops);
          setDropsVersion((v) => v + 1);
        }
      }

      if (combatDirty) {
        setPlayer({ ...p });
        setMonster({ ...m });
        scheduleSave(true);
      } else if (moved) {
        scheduleSave(false);
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [scheduleSave, screen, spawnEffect]);

  const mapLabel = currentMap === 'fox_forest' ? 'Fox Forest' : 'Turtle Lake';

  return (
    <>
      {screen !== 'menu' && (
        <GameScene
          mapId={currentMap}
          playerTransformRef={playerTransformRef}
          monsterTransformRef={monsterTransformRef}
          playerAnimRef={playerAnimRef}
          monsterAnimRef={monsterAnimRef}
          monsterHp={monster.hp}
          monsterTier={monster.tier}
          monsterSpecies={monster.species}
          cameraBasisRef={cameraBasisRef}
          effectsRef={effectsRef}
          effectsVersion={effectsVersion}
          mapDrops={mapDrops}
          dropsVersion={dropsVersion}
        />
      )}

      {screen === 'playing' && (
        <HUD
          mapId={currentMap}
          player={player}
          monster={monster}
          quest={quest}
          respawnTimer={respawnTimer}
          log={log}
          levelUp={showLevelUp}
          saveToast={saveToast}
          showHomeMenu
          bag={bag}
          bagOpen={bagOpen}
          onToggleBag={() => setBagOpen((o) => !o)}
          onUseItem={tryUseItem}
          onSave={handleManualSave}
          onExport={handleExport}
          onImport={handleImport}
          onNewGame={handleNewGame}
          onExitToMenu={goToMenu}
        />
      )}

      {screen === 'menu' && (
        <HomeMenu
          player={player}
          currentMap={currentMap}
          turtleLakeUnlocked={quest.turtleLakeUnlocked}
          hasSave={hasSave()}
          onSelectMap={beginMap}
          onContinue={handleContinue}
        />
      )}

      {screen === 'gameover' && (
        <GameOverScreen
          mapName={mapLabel}
          level={player.level}
          onRestart={restartMap}
          onMenu={goToMenu}
        />
      )}
    </>
  );
}
