export interface TransformRef {
  x: number;
  z: number;
  rotation: number;
}

export type AnimState = 'idle' | 'walk' | 'run' | 'attack';

export type EffectType = 'strike' | 'fireball' | 'heal' | 'monster_hit';

export interface CombatEffect {
  id: number;
  type: EffectType;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  startedAt: number;
}
