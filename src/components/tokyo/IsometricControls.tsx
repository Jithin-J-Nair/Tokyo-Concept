"use client";

import { useEffect, useRef } from "react";
import { MapControls, OrthographicCamera } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import type { OrthographicCamera as OrthographicCameraType } from "three";
import type { MapControls as MapControlsImpl } from "three-stdlib";
import { isometricCameraPose } from "@/lib/isometricCamera";
import { LANDMARKS, enuToLocal } from "@/lib/tokyo";
import { clampToTokyo } from "@/lib/tokyoBounds";

type IsometricControlsProps = {
  focusId: string | null;
  resetNonce: number;
};

/** View-ray length (m). Offset is true isometric: 45° az / ~35.26° el. */
const VIEW_DISTANCE = 1600;
const TARGET0 = { x: 0, y: 20, z: 0 };
const HALF0 = 420;

function poseAt(x: number, y: number, z: number) {
  return isometricCameraPose(x, y, z, VIEW_DISTANCE);
}

const HOME = poseAt(TARGET0.x, TARGET0.y, TARGET0.z);

export function IsometricControls({ focusId, resetNonce }: IsometricControlsProps) {
  const controls = useRef<MapControlsImpl>(null);
  const { camera, size } = useThree();
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current) return;
    const cam = camera as OrthographicCameraType;
    const aspect = size.width / Math.max(size.height, 1);
    cam.position.set(...HOME.position);
    cam.lookAt(...HOME.target);
    cam.left = -HALF0 * aspect;
    cam.right = HALF0 * aspect;
    cam.top = HALF0;
    cam.bottom = -HALF0;
    cam.near = -5000;
    cam.far = 25000;
    cam.zoom = 1;
    cam.updateProjectionMatrix();
    controls.current?.target.set(...HOME.target);
    controls.current?.update();
    booted.current = true;
  }, [camera, size.height, size.width]);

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
    const next = poseAt(TARGET0.x, TARGET0.y, TARGET0.z);

    gsap.to(ctrl.target, {
      x: next.target[0],
      y: next.target[1],
      z: next.target[2],
      duration: 1,
      ease: "power3.inOut",
      onUpdate: () => ctrl.update(),
    });
    gsap.to(cam.position, {
      x: next.position[0],
      y: next.position[1],
      z: next.position[2],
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

    const cam = camera as OrthographicCameraType;
    const [x, , z] = enuToLocal(landmark.east, landmark.north, 0);
    const { x: cx, z: cz } = clampToTokyo(x, z);
    const height = Math.max(40, landmark.pinHeight * 0.2);
    const next = poseAt(cx, height, cz);

    gsap.to(ctrl.target, {
      x: next.target[0],
      y: next.target[1],
      z: next.target[2],
      duration: 1.15,
      ease: "power3.inOut",
      onUpdate: () => ctrl.update(),
    });
    gsap.to(cam.position, {
      x: next.position[0],
      y: next.position[1],
      z: next.position[2],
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
      <OrthographicCamera
        makeDefault
        position={HOME.position}
        near={-5000}
        far={25000}
      />
      <MapControls
        ref={controls}
        enableRotate={false}
        enableDamping
        dampingFactor={0.08}
        minZoom={0.35}
        maxZoom={4}
        screenSpacePanning
      />
    </>
  );
}
