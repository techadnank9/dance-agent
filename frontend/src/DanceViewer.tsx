import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, useGLTF } from "@react-three/drei";
import { Suspense, useMemo, useRef } from "react";
import type { Group } from "three";
import * as THREE from "three";

import type { DanceResult, MotionFrame } from "./api";

const FRAME_FALLBACK: MotionFrame = {
  mixamorigHips: { rotation: [0, 0, 0] },
  mixamorigSpine: { rotation: [0, 0, 0] },
  mixamorigLeftArm: { rotation: [0, 0, 0] },
  mixamorigRightArm: { rotation: [0, 0, 0] },
  mixamorigLeftForeArm: { rotation: [0, 0, 0] },
  mixamorigRightForeArm: { rotation: [0, 0, 0] },
  mixamorigLeftUpLeg: { rotation: [0, 0, 0] },
  mixamorigRightUpLeg: { rotation: [0, 0, 0] },
};

const applyRotation = (target: THREE.Object3D | undefined, rotation?: [number, number, number]) => {
  if (!target || !rotation) {
    return;
  }

  target.rotation.set(rotation[0], rotation[1], rotation[2]);
};

const FallbackAvatar = ({
  frames,
  playbackRate,
}: {
  frames: MotionFrame[];
  playbackRate: number;
}) => {
  const rootRef = useRef<Group>(null);
  const leftArmRef = useRef<Group>(null);
  const rightArmRef = useRef<Group>(null);
  const leftLegRef = useRef<Group>(null);
  const rightLegRef = useRef<Group>(null);
  const spineRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    const motion = frames.length > 0 ? frames[Math.floor(clock.getElapsedTime() * playbackRate * 24) % frames.length] : FRAME_FALLBACK;

    applyRotation(rootRef.current ?? undefined, motion.mixamorigHips?.rotation);
    applyRotation(spineRef.current ?? undefined, motion.mixamorigSpine?.rotation);
    applyRotation(leftArmRef.current ?? undefined, motion.mixamorigLeftArm?.rotation);
    applyRotation(rightArmRef.current ?? undefined, motion.mixamorigRightArm?.rotation);
    applyRotation(leftLegRef.current ?? undefined, motion.mixamorigLeftUpLeg?.rotation);
    applyRotation(rightLegRef.current ?? undefined, motion.mixamorigRightUpLeg?.rotation);
  });

  return (
    <group ref={rootRef}>
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.22, 24, 24]} />
        <meshStandardMaterial color="#f1b08c" />
      </mesh>
      <group ref={spineRef}>
        <mesh position={[0, 0.95, 0]}>
          <capsuleGeometry args={[0.22, 0.8, 8, 16]} />
          <meshStandardMaterial color="#d96640" />
        </mesh>
      </group>
      <group ref={leftArmRef} position={[-0.35, 1.2, 0]}>
        <mesh position={[0, -0.32, 0]}>
          <capsuleGeometry args={[0.08, 0.6, 8, 16]} />
          <meshStandardMaterial color="#ef9661" />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.35, 1.2, 0]}>
        <mesh position={[0, -0.32, 0]}>
          <capsuleGeometry args={[0.08, 0.6, 8, 16]} />
          <meshStandardMaterial color="#ef9661" />
        </mesh>
      </group>
      <group ref={leftLegRef} position={[-0.14, 0.4, 0]}>
        <mesh position={[0, -0.45, 0]}>
          <capsuleGeometry args={[0.09, 0.9, 8, 16]} />
          <meshStandardMaterial color="#724f30" />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.14, 0.4, 0]}>
        <mesh position={[0, -0.45, 0]}>
          <capsuleGeometry args={[0.09, 0.9, 8, 16]} />
          <meshStandardMaterial color="#724f30" />
        </mesh>
      </group>
    </group>
  );
};

const MixamoAvatar = ({
  frames,
  playbackRate,
}: {
  frames: MotionFrame[];
  playbackRate: number;
}) => {
  const { scene } = useGLTF("/character.glb");
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useFrame(({ clock }) => {
    const frame = frames.length > 0 ? frames[Math.floor(clock.getElapsedTime() * playbackRate * 24) % frames.length] : FRAME_FALLBACK;

    Object.entries(frame).forEach(([boneName, boneFrame]) => {
      applyRotation(clonedScene.getObjectByName(boneName), boneFrame.rotation);
    });
  });

  return <primitive object={clonedScene} position={[0, -1.2, 0]} scale={1.4} />;
};

export const DanceViewer = ({
  result,
  playbackRate,
}: {
  result: DanceResult;
  playbackRate: number;
}) => {
  const frames = result.motion.frames;

  return (
    <div className="viewer-shell">
      <Canvas>
        <color attach="background" args={["#fff6ed"]} />
        <ambientLight intensity={1.2} />
        <directionalLight position={[3, 6, 3]} intensity={1.5} />
        <PerspectiveCamera makeDefault position={[0, 1.8, 5]} />
        <OrbitControls enablePan={false} />
        <gridHelper args={[10, 10, "#d7a98c", "#edd8ca"]} position={[0, -1.2, 0]} />
        <Suspense fallback={<FallbackAvatar frames={frames} playbackRate={playbackRate} />}>
          <MixamoAvatar frames={frames} playbackRate={playbackRate} />
        </Suspense>
      </Canvas>
    </div>
  );
};

useGLTF.preload("/character.glb");
