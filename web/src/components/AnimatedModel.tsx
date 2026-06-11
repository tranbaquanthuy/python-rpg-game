import { useGLTF, useAnimations } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';
import type { AnimState } from '../game/types';

interface Props {
  url: string;
  transformRef: React.MutableRefObject<{ x: number; z: number; rotation: number }>;
  animRef: React.MutableRefObject<AnimState>;
  scale?: number;
  yOffset?: number;
  animMap: Record<string, string[]>;
  /** Prevent run/walk root motion from sliding the mesh when idle */
  lockRootMotion?: boolean;
}

function stripRootMotion(clips: THREE.AnimationClip[]): THREE.AnimationClip[] {
  return clips.map((clip) => {
    const tracks = clip.tracks.filter((track) => {
      if (!track.name.endsWith('.position')) return true;
      const joint = track.name.slice(0, -'.position'.length).toLowerCase();
      return !joint.includes('hips') && !joint.includes('root');
    });
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  });
}

export function AnimatedModel({
  url,
  transformRef,
  animRef,
  scale = 1,
  yOffset = 0,
  animMap,
  lockRootMotion = false,
}: Props) {
  const modelRef = useRef<THREE.Group>(null);
  const cloneRef = useRef<THREE.Group | null>(null);
  const lastAnim = useRef<AnimState | null>(null);
  const currentAction = useRef<THREE.AnimationAction | null>(null);
  const { scene, animations } = useGLTF(url);

  const clone = useMemo(() => {
    const c = SkeletonUtils.clone(scene) as THREE.Group;
    cloneRef.current = c;
    return c;
  }, [scene]);

  const clips = useMemo(
    () => (lockRootMotion ? stripRootMotion(animations) : animations),
    [animations, lockRootMotion],
  );

  useEffect(() => {
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }, [clone]);

  const { actions, names } = useAnimations(clips, modelRef);

  const playAnim = useRef((anim: AnimState) => {
    const candidates = animMap[anim] ?? animMap.idle ?? [];
    let clipName = candidates.find((c) => names.includes(c));
    if (!clipName && names.length > 0) clipName = names[0];
    const action = clipName ? actions[clipName] : null;
    if (!action) return;

    if (currentAction.current && currentAction.current !== action) {
      currentAction.current.fadeOut(0.2);
    }
    action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
    currentAction.current = action;
  });

  playAnim.current = (anim: AnimState) => {
    const candidates = animMap[anim] ?? animMap.idle ?? [];
    let clipName = candidates.find((c) => names.includes(c));
    if (!clipName && names.length > 0) clipName = names[0];
    const action = clipName ? actions[clipName] : null;
    if (!action) return;

    if (currentAction.current && currentAction.current !== action) {
      currentAction.current.fadeOut(0.2);
    }
    action.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
    currentAction.current = action;
  };

  useEffect(() => {
    playAnim.current(animRef.current);
    lastAnim.current = animRef.current;
  }, [actions, names, animMap, animRef]);

  useFrame(() => {
    if (!modelRef.current) return;
    const { x, z, rotation } = transformRef.current;
    modelRef.current.position.set(x, yOffset, z);
    modelRef.current.rotation.y = rotation;

    if (animRef.current !== lastAnim.current) {
      lastAnim.current = animRef.current;
      playAnim.current(animRef.current);
    }
  }, 0);

  return (
    <group ref={modelRef} scale={scale}>
      <primitive object={clone} />
    </group>
  );
}

useGLTF.preload('/models/player.glb');
useGLTF.preload('/models/fox.glb');
useGLTF.preload('/models/boss_fox.glb');

export const PLAYER_ANIMS = {
  idle: ['Idle', 'idle', 'TPose'],
  walk: ['Walk', 'walk'],
  run: ['Run', 'run', 'Walk', 'walk'],
  attack: ['Run', 'Walk'],
};

export const FOX_ANIMS = {
  idle: ['Survey', 'idle', 'Idle'],
  walk: ['Walk', 'walk'],
  run: ['Run', 'run', 'Walk'],
  attack: ['Run', 'Walk'],
};
