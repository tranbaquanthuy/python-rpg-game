import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { AnimState } from '../game/types';

interface Props {
  transformRef: React.MutableRefObject<{ x: number; z: number; rotation: number }>;
  animRef: React.MutableRefObject<AnimState>;
}

/** Visible placeholder if player.glb fails to load */
export function PlayerFallback({ transformRef, animRef }: Props) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const { x, z, rotation } = transformRef.current;
    const bob =
      animRef.current === 'run'
        ? Math.sin(state.clock.elapsedTime * 10) * 0.04
        : 0;
    groupRef.current.position.set(x, bob, z);
    groupRef.current.rotation.y = rotation;
  });

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <capsuleGeometry args={[0.35, 1.0, 6, 12]} />
        <meshStandardMaterial color="#5c8fd6" emissive="#2a5080" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0, 1.65, 0]} castShadow>
        <sphereGeometry args={[0.28, 10, 10]} />
        <meshStandardMaterial color="#e8c4a0" />
      </mesh>
    </group>
  );
}
