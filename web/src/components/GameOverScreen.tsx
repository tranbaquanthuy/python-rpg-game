interface Props {
  mapName: string;
  level: number;
  onRestart: () => void;
  onMenu: () => void;
}

export function GameOverScreen({ mapName, level, onRestart, onMenu }: Props) {
  return (
    <div className="modal-overlay gameover-screen">
      <div className="modal-panel gameover-panel">
        <h2>GAME OVER</h2>
        <p>
          You fell in <strong>{mapName}</strong>
          <br />
          <span className="muted">Hero reached Level {level}</span>
        </p>
        <div className="modal-actions">
          <button type="button" className="btn primary" onClick={onRestart}>
            Start again
          </button>
          <button type="button" className="btn" onClick={onMenu}>
            Home menu
          </button>
        </div>
      </div>
    </div>
  );
}
