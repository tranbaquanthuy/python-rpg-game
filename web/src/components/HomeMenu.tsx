import type { PlayerState } from '../game/combat';
import { MAPS, type MapId } from '../game/maps';

interface Props {
  player: PlayerState;
  currentMap: MapId;
  turtleLakeUnlocked: boolean;
  hasSave: boolean;
  onSelectMap: (map: MapId) => void;
  onContinue: () => void;
}

export function HomeMenu({
  player,
  currentMap,
  turtleLakeUnlocked,
  hasSave,
  onSelectMap,
  onContinue,
}: Props) {
  const heroLine = `${player.name} · Lv.${player.level} · ATK ${player.atk}`;

  return (
    <div className="modal-overlay menu-screen">
      <div className="modal-panel menu-panel">
        <h1>AI RPG</h1>
        <p className="menu-sub">Choose your adventure</p>
        <p className="menu-hero">{heroLine}</p>

        <div className="map-list">
          <button type="button" className="map-card" onClick={() => onSelectMap('fox_forest')}>
            <span className="map-name">{MAPS.fox_forest.name}</span>
            <span className="map-desc">{MAPS.fox_forest.description}</span>
            <span className="map-hero-level">Hero enters at {heroLine}</span>
            {currentMap === 'fox_forest' && hasSave && (
              <span className="map-last-played">Last played here</span>
            )}
          </button>

          <button
            type="button"
            className={`map-card ${turtleLakeUnlocked ? '' : 'locked'}`}
            disabled={!turtleLakeUnlocked}
            onClick={() => onSelectMap('turtle_lake')}
          >
            <span className="map-name">{MAPS.turtle_lake.name}</span>
            <span className="map-desc">
              {turtleLakeUnlocked ? MAPS.turtle_lake.description : 'Defeat the Nine-Tail Boss to unlock'}
            </span>
            {turtleLakeUnlocked && (
              <span className="map-hero-level">Hero enters at {heroLine}</span>
            )}
            {currentMap === 'turtle_lake' && hasSave && (
              <span className="map-last-played">Last played here</span>
            )}
          </button>
        </div>

        {hasSave && (
          <button type="button" className="btn primary menu-continue" onClick={onContinue}>
            Continue saved game · {heroLine}
          </button>
        )}
      </div>
    </div>
  );
}
