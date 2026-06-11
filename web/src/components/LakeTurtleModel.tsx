import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import type { AnimState } from '../game/types';

interface Props {
  transformRef: React.MutableRefObject<{ x: number; z: number; rotation: number }>;
  animRef: React.MutableRefObject<AnimState>;
}

/** Low-poly lake turtle (procedural CC0-style). */
export function LakeTurtleModel({ transformRef, animRef }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const flippersRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const { x, z, rotation } = transformRef.current;
    const t = state.clock.elapsedTime;
    const swim = animRef.current === 'run' || animRef.current === 'walk';
    const bob = swim ? Math.sin(t * 6) * 0.08 : Math.sin(t * 2) * 0.03;

    groupRef.current.position.set(x, 0.35 + bob, z);
    groupRef.current.rotation.y = rotation;

    if (flippersRef.current) {
      const flap = swim ? Math.sin(t * 8) * 0.35 : 0;
      flippersRef.current.children.forEach((flip, i) => {
        flip.rotation.x = (i < 2 ? 1 : -1) * (0.4 + flap);
      });
    }
  });

  return (
    <group ref={groupRef} scale={1.1}>
      <mesh castShadow position={[0, 0.25, 0]} scale={[1.1, 0.55, 1.3]}>
        <sphereGeometry args={[0.55, 12, 10]} />
        <meshStandardMaterial color="#5d8a3c" roughness={0.7} />
      </mesh>
      <mesh castShadow position={[0, 0.42, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.5, 12, 10]} />
        <meshStandardMaterial color="#3d6b28" roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0, 0.2, 0.62]} rotation={[0.3, 0, 0]}>
        <sphereGeometry args={[0.22, 8, 8]} />
        <meshStandardMaterial color="#6fa84a" />
      </mesh>
      <group ref={flippersRef}>
        <mesh position={[-0.55, 0.05, 0.15]} rotation={[0.5, 0, 0.4]} castShadow>
          <boxGeometry args={[0.45, 0.08, 0.25]} />
          <meshStandardMaterial color="#4a7a35" />
        </mesh>
        <mesh position={[0.55, 0.05, 0.15]} rotation={[0.5, 0, -0.4]} castShadow>
          <boxGeometry args={[0.45, 0.08, 0.25]} />
          <meshStandardMaterial color="#4a7a35" />
        </mesh>
        <mesh position={[-0.4, 0.05, -0.35]} rotation={[-0.4, 0, 0.3]} castShadow>
          <boxGeometry args={[0.35, 0.07, 0.2]} />
          <meshStandardMaterial color="#4a7a35" />
        </mesh>
        <mesh position={[0.4, 0.05, -0.35]} rotation={[-0.4, 0, -0.3]} castShadow>
          <boxGeometry args={[0.35, 0.07, 0.2]} />
          <meshStandardMaterial color="#4a7a35" />
        </mesh>
      </group>
    </group>
  );
}
