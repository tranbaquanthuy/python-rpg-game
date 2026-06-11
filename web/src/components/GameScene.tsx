import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { Suspense, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { AnimatedModel, FOX_ANIMS, PLAYER_ANIMS } from './AnimatedModel';
import { BossAura } from './BossAura';
import { CombatEffects } from './CombatEffects';
import { LakeTurtleModel } from './LakeTurtleModel';
import { ModelErrorBoundary } from './ModelErrorBoundary';
import { NineTailDecor } from './NineTailDecor';
import { PlayerFallback } from './PlayerFallback';
import { ItemDrops } from './ItemDrops';
import { WorldMarkers } from './WorldMarkers';
import { MAPS, type MapId } from '../game/maps';
import type { MapDrop } from '../game/items';
import type { MonsterSpecies, MonsterTier } from '../game/combat';
import type { AnimState, CombatEffect } from '../game/types';

export interface CameraBasis {
  forward: THREE.Vector3;
  right: THREE.Vector3;
}

interface Props {
  mapId: MapId;
  playerTransformRef: React.MutableRefObject<{ x: number; z: number; rotation: number }>;
  monsterTransformRef: React.MutableRefObject<{ x: number; z: number; rotation: number }>;
  playerAnimRef: React.MutableRefObject<AnimState>;
  monsterAnimRef: React.MutableRefObject<AnimState>;
  monsterHp: number;
  monsterTier: MonsterTier;
  monsterSpecies: MonsterSpecies;
  cameraBasisRef: React.MutableRefObject<CameraBasis>;
  effectsRef: React.MutableRefObject<CombatEffect[]>;
  effectsVersion: number;
  mapDrops: MapDrop[];
  dropsVersion: number;
}

function SceneBackground({ color }: { color: string }) {
  const { scene } = useThree();
  useFrame(() => {
    scene.background = new THREE.Color(color);
  });
  return null;
}

function CameraBasisTracker({ basisRef }: { basisRef: React.MutableRefObject<CameraBasis> }) {
  const { camera } = useThree();

  useFrame(() => {
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, 1);
    forward.normalize();

    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    basisRef.current.forward.copy(forward);
    basisRef.current.right.copy(right);
  });

  return null;
}

function CameraFollow({
  targetRef,
  controlsRef,
}: {
  targetRef: React.MutableRefObject<{ x: number; z: number }>;
  controlsRef: React.RefObject<THREE.EventDispatcher | null>;
}) {
  useFrame(() => {
    const controls = controlsRef.current as unknown as {
      target: THREE.Vector3;
      update: () => void;
    } | null;
    if (!controls) return;
    controls.target.set(targetRef.current.x, 1.2, targetRef.current.z);
    controls.update();
  });
  return null;
}

function Ground({ color }: { color: string }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function ForestTrees() {
  const spots = useMemo(
    () => [
      [8, -6],
      [-10, 5],
      [14, 12],
      [-6, -10],
    ],
    [],
  );
  return (
    <>
      {spots.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.25, 3, 8]} />
            <meshStandardMaterial color="#5a3a22" />
          </mesh>
          <mesh position={[0, 3.2, 0]} castShadow>
            <sphereGeometry args={[1.4, 8, 8]} />
            <meshStandardMaterial color="#1e6b28" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function LakeWater() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial color="#4aa3d8" transparent opacity={0.45} />
    </mesh>
  );
}

function LakeReeds() {
  const spots = useMemo(
    () => [
      [6, -4],
      [-8, 3],
      [12, 8],
      [-4, -8],
      [3, 10],
    ],
    [],
  );
  return (
    <>
      {spots.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.08, 1.2, 6]} />
            <meshStandardMaterial color="#3d7a4a" />
          </mesh>
        </group>
      ))}
    </>
  );
}

function SceneContent({
  mapId,
  playerTransformRef,
  monsterTransformRef,
  playerAnimRef,
  monsterAnimRef,
  monsterHp,
  monsterTier,
  monsterSpecies,
  cameraBasisRef,
  effectsRef,
  effectsVersion,
  mapDrops,
  dropsVersion,
}: Props) {
  const controlsRef = useRef(null);
  const map = MAPS[mapId];
  const isBoss = monsterTier === 'boss' && monsterSpecies === 'fox';
  const foxScale = isBoss ? 0.055 : 0.025;
  const foxModel = isBoss ? '/models/boss_fox.glb' : '/models/fox.glb';
  const skyColor = mapId === 'turtle_lake' ? '#7ec8e3' : '#87ceeb';

  return (
    <>
      <SceneBackground color={skyColor} />
      <CameraBasisTracker basisRef={cameraBasisRef} />
      <CameraFollow targetRef={playerTransformRef} controlsRef={controlsRef} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[10, 20, 10]} intensity={1.4} castShadow />
      <hemisphereLight args={['#ffffff', map.groundColor, 0.5]} />
      <Ground color={map.groundColor} />
      {mapId === 'turtle_lake' ? (
        <>
          <LakeWater />
          <LakeReeds />
        </>
      ) : (
        <ForestTrees />
      )}

      <WorldMarkers />

      <Suspense
        fallback={
          <Html center>
            <div style={{ color: '#fff', fontFamily: 'sans-serif', whiteSpace: 'nowrap' }}>
              Loading 3D models…
            </div>
          </Html>
        }
      >
        <ModelErrorBoundary fallback={<PlayerFallback transformRef={playerTransformRef} animRef={playerAnimRef} />}>
          <AnimatedModel
            url="/models/player.glb"
            transformRef={playerTransformRef}
            animRef={playerAnimRef}
            scale={1}
            yOffset={0}
            animMap={PLAYER_ANIMS}
            lockRootMotion
          />
        </ModelErrorBoundary>

        {monsterHp > 0 && monsterSpecies === 'fox' && (
          <>
            {isBoss && <BossAura transformRef={monsterTransformRef} />}
            <AnimatedModel
              url={foxModel}
              transformRef={monsterTransformRef}
              animRef={monsterAnimRef}
              scale={foxScale}
              yOffset={0}
              animMap={FOX_ANIMS}
            />
            {isBoss && <NineTailDecor transformRef={monsterTransformRef} />}
          </>
        )}
        {monsterHp > 0 && monsterSpecies === 'turtle' && (
          <LakeTurtleModel transformRef={monsterTransformRef} animRef={monsterAnimRef} />
        )}
      </Suspense>

      <CombatEffects effectsRef={effectsRef} version={effectsVersion} />

      {mapDrops.length > 0 && (
        <Suspense fallback={null}>
          <ItemDrops key={dropsVersion} drops={mapDrops} />
        </Suspense>
      )}

      <OrbitControls
        ref={controlsRef}
        target={[0, 1.2, 0]}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={8}
        maxDistance={28}
        maxPolarAngle={Math.PI / 2.15}
        makeDefault
        mouseButtons={{
          LEFT: null!,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        }}
      />
    </>
  );
}

export function GameScene(props: Props) {
  return (
    <div className="game-canvas-wrap">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 10, -16], fov: 55, near: 0.1, far: 500 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#87ceeb');
          gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        }}
      >
        <SceneContent {...props} />
      </Canvas>
    </div>
  );
}
