import type { MonsterState, PlayerState, QuestState } from '../game/combat';
import { FOX_KILLS_FOR_BOSS, MONSTER_RESPAWN_COOLDOWN, expMax, healAmount } from '../game/combat';
import type { BagSlot, ItemId } from '../game/items';
import { MAPS, type MapId } from '../game/maps';
import { ItemBag } from './ItemBag';
import { SavePanel } from './SaveLoadUI';

interface Props {
  mapId: MapId;
  player: PlayerState;
  monster: MonsterState;
  quest: QuestState;
  respawnTimer: number;
  log: string;
  levelUp: boolean;
  saveToast: string;
  showHomeMenu: boolean;
  bag: BagSlot[];
  bagOpen: boolean;
  onToggleBag: () => void;
  onUseItem: (itemId: ItemId) => void;
  onSave: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onNewGame: () => void;
  onExitToMenu: () => void;
}

export function HUD({
  mapId,
  player,
  monster,
  quest,
  respawnTimer,
  log,
  levelUp,
  saveToast,
  showHomeMenu,
  bag,
  bagOpen,
  onToggleBag,
  onUseItem,
  onSave,
  onExport,
  onImport,
  onNewGame,
  onExitToMenu,
}: Props) {
  const hpPct = (player.hp / player.hpMax) * 100;
  const mpPct = (player.mp / player.mpMax) * 100;
  const expPct = (player.exp / expMax(player.level)) * 100;
  const heal = healAmount(player);
  const mapName = MAPS[mapId].name;

  const questText =
    mapId === 'turtle_lake'
      ? 'Explore Turtle Lake — defeat lake turtles'
      : quest.bossDefeated
        ? 'Boss defeated! Keep training here — Turtle Lake unlocked in Home Menu'
        : quest.bossUnlocked
          ? 'Quest: Boss fox can respawn'
          : `Quest: Defeat forest foxes ${quest.forestFoxKills}/${FOX_KILLS_FOR_BOSS}`;

  const enemyLabel = monster.species === 'turtle' ? 'Turtle' : 'Fox';

  return (
    <div className="hud">
      <div className="left-column">
        <div className="panel stats">
          <div className="title">
            {player.name} · Lv.{player.level}
          </div>
          <div className="map-label">{mapName}</div>
          <div className="stat-row">
            <span className="stat-label">ATK</span>
            <span className="stat-value">{player.atk}</span>
            <span className="stat-hint">Strike / Fireball / Heal ({heal} HP)</span>
          </div>
          <div className="bar-row">
            <span>HP</span>
            <div className="bar">
              <div className="fill hp" style={{ width: `${hpPct}%` }} />
            </div>
            <span>
              {player.hp}/{player.hpMax}
            </span>
          </div>
          <div className="bar-row">
            <span>MP</span>
            <div className="bar">
              <div className="fill mp" style={{ width: `${mpPct}%` }} />
            </div>
            <span>
              {player.mp}/{player.mpMax}
            </span>
          </div>
          <div className="bar-row">
            <span>EXP</span>
            <div className="bar">
              <div className="fill exp" style={{ width: `${expPct}%` }} />
            </div>
            <span>
              {player.exp}/{expMax(player.level)}
            </span>
          </div>
          <div className="regen-hint">+1 HP / 2s · +1 MP / 5s</div>
        </div>

        <div className="panel quest">{questText}</div>

        <ItemBag bag={bag} open={bagOpen} onToggle={onToggleBag} onUseItem={onUseItem} />

        {showHomeMenu && (
          <button type="button" className="btn exit-btn" onClick={onExitToMenu}>
            Home Menu {quest.turtleLakeUnlocked ? '(Turtle Lake open)' : ''}
          </button>
        )}
      </div>

      <SavePanel toast={saveToast} onSave={onSave} onExport={onExport} onImport={onImport} onNewGame={onNewGame} />

      <div className="panel enemy">
        {monster.hp > 0 ? (
          <>
            {monster.name} — HP {monster.hp}/{monster.hpMax}
            {monster.tier === 'boss' && <span className="boss-tag"> BOSS</span>}
          </>
        ) : respawnTimer > 0 ? (
          <>{enemyLabel} respawning in {respawnTimer.toFixed(0)}s</>
        ) : (
          <>No enemy nearby</>
        )}
      </div>

      {levelUp && <div className="level-up">LEVEL UP — {player.level} · ATK {player.atk}</div>}
      {log && <div className="combat-log">{log}</div>}

      <div className="skills">
        <kbd>3</kbd> Strike · <kbd>1</kbd> Fireball · <kbd>2</kbd> Heal · <kbd>4</kbd> Mana Potion
      </div>
      <div className="hint">WASD move · Right-drag camera · Respawn {MONSTER_RESPAWN_COOLDOWN}s after kill</div>
    </div>
  );
}
