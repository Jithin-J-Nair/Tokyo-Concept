"use client";

import { useEffect, useRef } from "react";
import { MapControls, OrthographicCamera } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import type { OrthographicCamera as OrthographicCameraType } from "three";
import type { MapControls as MapControlsImpl } from "three-stdlib";
import { LANDMARKS } from "@/lib/landmarks";

type IsometricControlsProps = {
  focusId: string | null;
  resetNonce: number;
};

const ISO = {
  position: [70, 70, 70] as [number, number, number],
  target: [0, 0, 0] as [number, number, number],
  zoom: 1.55,
};

function fitOrtho(cam: OrthographicCameraType, aspect: number) {
  const frustum = 48;
  cam.left = -frustum * aspect;
  cam.right = frustum * aspect;
  cam.top = frustum;
  cam.bottom = -frustum;
  cam.near = -500;
  cam.far = 1000;
  cam.updateProjectionMatrix();
}

export function IsometricControls({ focusId, resetNonce }: IsometricControlsProps) {
  const controls = useRef<MapControlsImpl>(null);
  const { camera, size } = useThree();
  const booted = useRef(false);

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const cam = camera as OrthographicCameraType;
    fitOrtho(cam, aspect);
    if (!booted.current) {
      cam.position.set(...ISO.position);
      cam.zoom = ISO.zoom;
      cam.lookAt(...ISO.target);
      cam.updateProjectionMatrix();
      controls.current?.target.set(...ISO.target);
      controls.current?.update();
      booted.current = true;
    }
  }, [camera, size.width, size.height]);

  useEffect(() => {
    if (resetNonce === 0) return;
    const ctrl = controls.current;
    if (!ctrl) return;
    const cam = camera as OrthographicCameraType;

    gsap.to(ctrl.target, {
      x: 0,
      y: 0,
      z: 0,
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
    const [x, , z] = landmark.position;

    gsap.to(ctrl.target, {
      x,
      y: 0,
      z,
      duration: 1.1,
      ease: "power3.inOut",
      onUpdate: () => ctrl.update(),
    });
    gsap.to(cam.position, {
      x: x + 45,
      y: 48,
      z: z + 45,
      duration: 1.1,
      ease: "power3.inOut",
      onUpdate: () => {
        cam.lookAt(ctrl.target);
        ctrl.update();
      },
    });
    gsap.to(cam, {
      zoom: 3.2,
      duration: 1.1,
      ease: "power3.inOut",
      onUpdate: () => cam.updateProjectionMatrix(),
    });
  }, [focusId, camera]);

  return (
    <>
      <OrthographicCamera makeDefault position={ISO.position} zoom={ISO.zoom} near={-500} far={1000} />
      <MapControls
        ref={controls}
        enableRotate={false}
        enableDamping
        dampingFactor={0.08}
        minZoom={0.9}
        maxZoom={6}
        screenSpacePanning
      />
    </>
  );
}
