export type MapId = 'fox_forest' | 'turtle_lake';
export type GameScreen = 'menu' | 'playing' | 'gameover';

export interface MapInfo {
  id: MapId;
  name: string;
  groundColor: string;
  accentColor: string;
  description: string;
}

export const MAPS: Record<MapId, MapInfo> = {
  fox_forest: {
    id: 'fox_forest',
    name: 'Fox Forest',
    groundColor: '#2d7a34',
    accentColor: '#1e6b28',
    description: 'Defeat forest foxes and the Nine-Tail Boss',
  },
  turtle_lake: {
    id: 'turtle_lake',
    name: 'Turtle Lake',
    groundColor: '#3a7ca5',
    accentColor: '#2e6b8a',
    description: 'Battle lake turtles in shallow water',
  },
};
