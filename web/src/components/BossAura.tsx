import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

interface Props {
  transformRef: React.MutableRefObject<{ x: number; z: number }>;
}

export function BossAura({ transformRef }: Props) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ringRef.current) return;
    const { x, z } = transformRef.current;
    ringRef.current.position.set(x, 0.08, z);
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.08;
    ringRef.current.scale.set(pulse * 3.5, pulse * 3.5, 1);
  });

  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[2.8, 3.4, 48]} />
      <meshStandardMaterial
        color="#ff6d00"
        emissive="#e65100"
        emissiveIntensity={1.5}
        transparent
        opacity={0.45}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
