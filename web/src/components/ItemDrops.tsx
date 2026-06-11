import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { ITEMS, type MapDrop } from '../game/items';

function DropSprite({ drop }: { drop: MapDrop }) {
  const ref = useRef<THREE.Sprite>(null);
  const tex = useTexture(ITEMS.mana_potion.icon);

  useFrame((state) => {
    if (!ref.current) return;
    ref.current.position.y = 0.9 + Math.sin(state.clock.elapsedTime * 2 + drop.id) * 0.12;
    ref.current.rotation.z = Math.sin(state.clock.elapsedTime + drop.id) * 0.08;
  });

  return (
    <sprite ref={ref} position={[drop.x, 0.9, drop.z]} scale={[1.1, 1.1, 1]}>
      <spriteMaterial map={tex} transparent depthWrite={false} />
    </sprite>
  );
}

interface Props {
  drops: MapDrop[];
}

export function ItemDrops({ drops }: Props) {
  return (
    <>
      {drops.map((drop) => (
        <DropSprite key={drop.id} drop={drop} />
      ))}
    </>
  );
}
