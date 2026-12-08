"use client";

import { useEffect, useRef } from "react";
import { MapControls, PerspectiveCamera } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import type { PerspectiveCamera as PerspectiveCameraType } from "three";
import type { MapControls as MapControlsImpl } from "three-stdlib";
import { LANDMARKS, enuToLocal } from "@/lib/tokyo";

type IsometricControlsProps = {
  focusId: string | null;
  resetNonce: number;
};

/**
 * Fixed 45°-ish view (no orbit). Perspective is required so 3D Tiles
 * screen-space error refines; true orthographic under-loads PLATEAU.
 */
const ISO = {
  // High oblique view over Shibuya Crossing so photoreal mesh + terrain read clearly
  position: [900, 780, 900] as [number, number, number],
  target: [0, 20, 0] as [number, number, number],
  fov: 42,
};

export function IsometricControls({ focusId, resetNonce }: IsometricControlsProps) {
  const controls = useRef<MapControlsImpl>(null);
  const { camera } = useThree();
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current) return;
    const cam = camera as PerspectiveCameraType;
    cam.position.set(...ISO.position);
    cam.fov = ISO.fov;
    cam.near = 1;
    cam.far = 20000;
    cam.lookAt(...ISO.target);
    cam.updateProjectionMatrix();
    controls.current?.target.set(...ISO.target);
    controls.current?.update();
    booted.current = true;
  }, [camera]);

  useEffect(() => {
    if (resetNonce === 0) return;
    const ctrl = controls.current;
    if (!ctrl) return;
    const cam = camera as PerspectiveCameraType;

    gsap.to(ctrl.target, {
      x: ISO.target[0],
      y: ISO.target[1],
      z: ISO.target[2],
      duration: 1,
      ease: "power3.inOut",
      onUpdate: () => ctrl.update(),
    });
    gsap.to(cam.position, {
      x: ISO.position[0],
      y: ISO.position[1],
      z: ISO.position[2],
      duration: 1,
      ease: "power3.inOut",
      onUpdate: () => {
        cam.lookAt(ctrl.target);
        ctrl.update();
      },
    });
  }, [resetNonce, camera]);

  useEffect(() => {
    if (!focusId) return;
    const landmark = LANDMARKS.find((l) => l.id === focusId);
    const ctrl = controls.current;
    if (!landmark || !ctrl) return;

    const cam = camera as PerspectiveCameraType;
    const [x, , z] = enuToLocal(landmark.east, landmark.north, 0);
    const height = Math.max(80, landmark.pinHeight * 0.45);

    gsap.to(ctrl.target, {
      x,
      y: height * 0.35,
      z,
      duration: 1.15,
      ease: "power3.inOut",
      onUpdate: () => ctrl.update(),
    });
    gsap.to(cam.position, {
      x: x + 320,
      y: height + 220,
      z: z + 320,
      duration: 1.15,
      ease: "power3.inOut",
      onUpdate: () => {
        cam.lookAt(ctrl.target);
        ctrl.update();
      },
    });
  }, [focusId, camera]);

  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={ISO.position}
        fov={ISO.fov}
        near={1}
        far={20000}
      />
      <MapControls
        ref={controls}
        enableRotate={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={200}
        maxDistance={4500}
        screenSpacePanning
      />
    </>
  );
}
