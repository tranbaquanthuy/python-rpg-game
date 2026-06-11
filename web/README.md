# AI-Driven 3D RPG — Web Client

React + TypeScript + Three.js (React Three Fiber).

## Quick start

```bash
npm install
npm run download-models
npm run download-items
npm run dev
```

Open http://localhost:5173

Windows shortcuts: `run_web.bat`, `run-dev.cmd`, `download-models.cmd`

## Controls

| Input | Action |
|-------|--------|
| WASD | Move |
| Right-drag | Orbit camera |
| 1 | Fireball |
| 2 | Heal |
| 3 | Strike |
| 4 | Mana Potion (from bag) |

## Models

Downloaded to `public/models/` via `npm run download-models`:

| File | Character |
|------|-----------|
| `player.glb` | Soldier (rigged) |
| `fox.glb` | Forest fox |
| `boss_fox.glb` | Nine-Tail Boss |
| `turtle.glb` | Lake turtle |

Item icons: `npm run download-items` → `public/items/`
