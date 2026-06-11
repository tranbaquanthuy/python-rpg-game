import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { CombatEffect } from '../game/types';

interface Props {
  effectsRef: React.MutableRefObject<CombatEffect[]>;
  version: number;
}

const DURATION: Record<CombatEffect['type'], number> = {
  strike: 0.45,
  fireball: 0.7,
  heal: 0.9,
  monster_hit: 0.4,
};

function nowSec() {
  return performance.now() / 1000;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function StrikeBurst({ effect }: { effect: CombatEffect }) {
  const groupRef = useRef<THREE.Group>(null);
  const midX = lerp(effect.fromX, effect.toX, 0.65);
  const midZ = lerp(effect.fromZ, effect.toZ, 0.65);
  const angle = Math.atan2(effect.toX - effect.fromX, effect.toZ - effect.fromZ);

  useFrame(() => {
    if (!groupRef.current) return;
    const t = Math.min(1, (nowSec() - effect.startedAt) / DURATION.strike);
    const scale = 0.4 + t * 2.2;
    groupRef.current.scale.set(scale, scale, scale);
    groupRef.current.rotation.y = angle;
    groupRef.current.children.forEach((child) => {
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat) mat.opacity = 1 - t;
    });
  });

  return (
    <group ref={groupRef} position={[midX, 1.1, midZ]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.55, 0.08, 8, 24, Math.PI * 0.85]} />
        <meshStandardMaterial color="#fff3b0" emissive="#ffab00" emissiveIntensity={2} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <sphereGeometry args={[0.25, 8, 8]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffe082" emissiveIntensity={3} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

function FireballEffect({ effect }: { effect: CombatEffect }) {
  const ballRef = useRef<THREE.Mesh>(null);
  const burstRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const elapsed = nowSec() - effect.startedAt;
    const t = Math.min(1, elapsed / DURATION.fireball);
    const travelEnd = 0.55;
    const travelT = Math.min(1, t / travelEnd);
    const burstT = Math.max(0, (t - travelEnd) / (1 - travelEnd));
    const x = lerp(effect.fromX, effect.toX, travelT);
    const z = lerp(effect.fromZ, effect.toZ, travelT);
    const y = 1.2 + Math.sin(travelT * Math.PI) * 1.5;

    if (ballRef.current) {
      ballRef.current.visible = burstT <= 0;
      ballRef.current.position.set(x, y, z);
      ballRef.current.scale.setScalar(0.35 + travelT * 0.15);
    }
    if (burstRef.current) {
      burstRef.current.visible = burstT > 0;
      burstRef.current.position.set(effect.toX, 1.3, effect.toZ);
      const s = 0.5 + burstT * 3;
      burstRef.current.scale.set(s, s, s);
      burstRef.current.children.forEach((child) => {
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat) mat.opacity = 1 - burstT;
      });
    }
  });

  return (
    <>
      <mesh ref={ballRef}>
        <sphereGeometry args={[0.4, 12, 12]} />
        <meshStandardMaterial color="#ff6d00" emissive="#ff3d00" emissiveIntensity={4} transparent opacity={0.95} />
      </mesh>
      <group ref={burstRef} visible={false}>
        <mesh>
          <sphereGeometry args={[0.5, 10, 10]} />
          <meshStandardMaterial color="#ff9100" emissive="#ff6d00" emissiveIntensity={3} transparent opacity={0.8} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.3, 1.2, 16]} />
          <meshStandardMaterial color="#ffab40" emissive="#ff6d00" emissiveIntensity={2} transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </>
  );
}

function HealEffect({ effect }: { effect: CombatEffect }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        angle: (i / 12) * Math.PI * 2,
        speed: 0.6 + (i % 3) * 0.2,
        radius: 0.3 + (i % 4) * 0.15,
      })),
    [],
  );

  useFrame(() => {
    const t = Math.min(1, (nowSec() - effect.startedAt) / DURATION.heal);
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, i) => {
      if (i >= particles.length) return;
      const p = particles[i];
      const rise = t * p.speed * 2.5;
      child.position.set(Math.cos(p.angle) * p.radius * (1 - t * 0.5), 0.5 + rise, Math.sin(p.angle) * p.radius * (1 - t * 0.5));
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat) mat.opacity = 1 - t;
    });
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshStandardMaterial;
      if (mat) mat.opacity = 0.6 - t * 0.5;
      ringRef.current.scale.set(1 + t * 2, 1 + t * 2, 1);
    }
  });

  return (
    <group ref={groupRef} position={[effect.fromX, 0, effect.fromZ]}>
      {particles.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.12, 6, 6]} />
          <meshStandardMaterial color="#69f0ae" emissive="#00e676" emissiveIntensity={2.5} transparent opacity={0.9} />
        </mesh>
      ))}
      <mesh ref={ringRef} position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.7, 24]} />
        <meshStandardMaterial color="#b9f6ca" emissive="#00c853" emissiveIntensity={1.5} transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function HitBurst({ effect }: { effect: CombatEffect }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!groupRef.current) return;
    const t = Math.min(1, (nowSec() - effect.startedAt) / DURATION.monster_hit);
    const s = 0.5 + t * 2;
    groupRef.current.scale.set(s, s, s);
    groupRef.current.children.forEach((child) => {
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat) mat.opacity = 1 - t;
    });
  });

  return (
    <group ref={groupRef} position={[effect.toX, 1.2, effect.toZ]}>
      <mesh>
        <sphereGeometry args={[0.35, 8, 8]} />
        <meshStandardMaterial color="#ff5252" emissive="#d50000" emissiveIntensity={3} transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.9, 12]} />
        <meshStandardMaterial color="#ff8a80" emissive="#ff1744" emissiveIntensity={2} transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function EffectItem({ effect }: { effect: CombatEffect }) {
  switch (effect.type) {
    case 'strike':
      return <StrikeBurst effect={effect} />;
    case 'fireball':
      return <FireballEffect effect={effect} />;
    case 'heal':
      return <HealEffect effect={effect} />;
    case 'monster_hit':
      return <HitBurst effect={effect} />;
  }
}

export function CombatEffects({ effectsRef, version }: Props) {
  const [active, setActive] = useState<CombatEffect[]>([]);

  useFrame(() => {
    const now = nowSec();
    const next = effectsRef.current.filter((e) => now - e.startedAt < DURATION[e.type]);
    if (next.length !== effectsRef.current.length) {
      effectsRef.current = next;
      setActive([...next]);
    }
  });

  useEffect(() => {
    setActive([...effectsRef.current]);
  }, [version, effectsRef]);

  return (
    <>
      {active.map((effect) => (
        <EffectItem key={effect.id} effect={effect} />
      ))}
    </>
  );
}
