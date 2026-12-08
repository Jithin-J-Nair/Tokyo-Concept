"use client";

import { useEffect, useRef } from "react";
import { MapControls, OrthographicCamera } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import type { OrthographicCamera as OrthographicCameraType } from "three";
import type { MapControls as MapControlsImpl } from "three-stdlib";
import { LANDMARKS, enuToLocal } from "@/lib/tokyo";
import { clampToTokyo } from "@/lib/tokyoBounds";

type IsometricControlsProps = {
  focusId: string | null;
  resetNonce: number;
};

/** Fixed 45° isometric — Small SF viewing language, pan only inside Tokyo. */
const ISO = {
  position: [900, 900, 900] as [number, number, number],
  target: [0, 20, 0] as [number, number, number],
  zoom: 0.42,
};

export function IsometricControls({ focusId, resetNonce }: IsometricControlsProps) {
  const controls = useRef<MapControlsImpl>(null);
  const { camera } = useThree();
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current) return;
    const cam = camera as OrthographicCameraType;
    cam.position.set(...ISO.position);
    cam.zoom = ISO.zoom;
    cam.near = -8000;
    cam.far = 20000;
    cam.lookAt(...ISO.target);
    cam.updateProjectionMatrix();
    controls.current?.target.set(...ISO.target);
    controls.current?.update();
    booted.current = true;
  }, [camera]);

  // Soft wall: keep look-at + camera offset inside Tokyo 23-wards envelope
  useFrame(() => {
    const ctrl = controls.current;
    if (!ctrl) return;
    const cam = camera as OrthographicCameraType;

    const clamped = clampToTokyo(ctrl.target.x, ctrl.target.z);
    if (clamped.x !== ctrl.target.x || clamped.z !== ctrl.target.z) {
      const dx = clamped.x - ctrl.target.x;
      const dz = clamped.z - ctrl.target.z;
      ctrl.target.x = clamped.x;
      ctrl.target.z = clamped.z;
      cam.position.x += dx;
      cam.position.z += dz;
      ctrl.update();
    }
  });

  useEffect(() => {
    if (resetNonce === 0) return;
    const ctrl = controls.current;
    if (!ctrl) return;
    const cam = camera as OrthographicCameraType;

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
    gsap.to(cam, {
      zoom: ISO.zoom,
      duration: 1,
      ease: "power3.inOut",
      onUpdate: () => cam.updateProjectionMatrix(),
    });
  }, [resetNonce, camera]);

  useEffect(() => {
    if (!focusId) return;
    const landmark = LANDMARKS.find((l) => l.id === focusId);
    const ctrl = controls.current;
    if (!landmark || !ctrl) return;

    const cam = camera as OrthographicCameraType;
    const [x, , z] = enuToLocal(landmark.east, landmark.north, 0);
    const { x: cx, z: cz } = clampToTokyo(x, z);
    const height = Math.max(80, landmark.pinHeight * 0.45);
    const offset = 420;

    gsap.to(ctrl.target, {
      x: cx,
      y: height * 0.35,
      z: cz,
      duration: 1.15,
      ease: "power3.inOut",
      onUpdate: () => ctrl.update(),
    });
    gsap.to(cam.position, {
      x: cx + offset,
      y: offset,
      z: cz + offset,
      duration: 1.15,
      ease: "power3.inOut",
      onUpdate: () => {
        cam.lookAt(ctrl.target);
        ctrl.update();
      },
    });
    gsap.to(cam, {
      zoom: 0.85,
      duration: 1.15,
      ease: "power3.inOut",
      onUpdate: () => cam.updateProjectionMatrix(),
    });
  }, [focusId, camera]);

  return (
    <>
      <OrthographicCamera
        makeDefault
        position={ISO.position}
        zoom={ISO.zoom}
        near={-8000}
        far={20000}
      />
      <MapControls
        ref={controls}
        enableRotate={false}
        enableDamping
        dampingFactor={0.08}
        minZoom={0.18}
        maxZoom={1.6}
        screenSpacePanning
      />
    </>
  );
}
