# AI-Driven 3D RPG

Browser-based 3D action RPG built with React, TypeScript, and Three.js. Offline-first — no server required.
https://rpg-game-deploy.vercel.app/
## Quick start

```bash
cd web
npm install
npm run download-models
npm run download-items
npm run dev
```

Open http://localhost:5173 — or double-click `web/run_web.bat` (Windows).

## Controls

| Input | Action |
|-------|--------|
| WASD | Move |
| Right-drag | Orbit camera |
| 1 | Fireball |
| 2 | Heal |
| 3 | Strike |
| 4 | Use Mana Potion |

## Maps

- **Fox Forest** — defeat forest foxes, unlock the Nine-Tail Boss
- **Turtle Lake** — unlocked after beating the boss; fight lake turtles

## Features

- Animated glTF characters (soldier, fox, boss fox, turtle)
- AI enemy combat (chase, attack, evade, heal)
- Quest system, leveling, HP/MP regen
- Item bag with map-dropped mana potions
- Save/load (browser storage + JSON export/import)

## Project structure

```
web/
├── src/
│   ├── game/          # combat, maps, save, items
│   └── components/    # 3D scene, HUD, menus
├── public/models/     # downloaded via npm script
├── scripts/           # model & item downloaders
└── package.json
```

## Stack

- Vite + React 19 + TypeScript
- @react-three/fiber + @react-three/drei
- Three.js
