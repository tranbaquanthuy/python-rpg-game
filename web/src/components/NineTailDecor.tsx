import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

interface Props {
  transformRef: React.MutableRefObject<{ x: number; z: number; rotation: number }>;
}

/** Nine glowing tails behind the boss fox (procedural kitsune look). */
export function NineTailDecor({ transformRef }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const tails = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const spread = ((i - 4) / 4) * 0.9;
        return { spread, phase: i * 0.4 };
      }),
    [],
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const { x, z, rotation } = transformRef.current;
    groupRef.current.position.set(x, 0, z);
    groupRef.current.rotation.y = rotation;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((child, i) => {
      const tail = tails[i];
      const sway = Math.sin(t * 2 + tail.phase) * 0.15;
      child.rotation.z = tail.spread + sway;
    });
  });

  return (
    <group ref={groupRef}>
      {tails.map((tail, i) => (
        <mesh key={i} position={[-0.15, 0.9, -0.35]} rotation={[0.3, tail.spread, 0]}>
          <coneGeometry args={[0.18, 1.4, 6]} />
          <meshStandardMaterial
            color="#ff6f00"
            emissive="#ff3d00"
            emissiveIntensity={1.2}
            transparent
            opacity={0.92}
          />
        </mesh>
      ))}
    </group>
  );
}
