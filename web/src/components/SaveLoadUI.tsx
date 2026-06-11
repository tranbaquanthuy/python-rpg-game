import { useRef } from 'react';
import type { SaveMeta } from '../game/save';

interface LoadPromptProps {
  meta: SaveMeta;
  onLoad: () => void;
  onNewGame: () => void;
}

export function LoadPrompt({ meta, onLoad, onNewGame }: LoadPromptProps) {
  const savedDate = new Date(meta.savedAt).toLocaleString();

  return (
    <div className="modal-overlay">
      <div className="modal-panel">
        <h2>Saved game found</h2>
        <p>
          <strong>{meta.name}</strong> · Level {meta.level}
          <br />
          Fox kills: {meta.forestFoxKills}/3 · HP: {meta.monsterHp > 0 ? meta.monsterHp : 'defeated'}
          <br />
          <span className="muted">Last saved: {savedDate}</span>
        </p>
        <div className="modal-actions">
          <button type="button" className="btn primary" onClick={onLoad}>
            Load save
          </button>
          <button type="button" className="btn" onClick={onNewGame}>
            New game
          </button>
        </div>
      </div>
    </div>
  );
}

interface SavePanelProps {
  toast: string;
  onSave: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onNewGame: () => void;
}

export function SavePanel({ toast, onSave, onExport, onImport, onNewGame }: SavePanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="panel save-panel">
      <div className="save-title">Progress</div>
      <div className="save-actions">
        <button type="button" className="btn primary" onClick={onSave}>
          Save
        </button>
        <button type="button" className="btn" onClick={onExport}>
          Export JSON
        </button>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          Import JSON
        </button>
        <button type="button" className="btn danger" onClick={onNewGame}>
          New game
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImport(file);
          e.target.value = '';
        }}
      />
      {toast && <div className="save-toast">{toast}</div>}
    </div>
  );
}
