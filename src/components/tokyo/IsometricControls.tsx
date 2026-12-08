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
};

const ISO = {
  position: [55, 55, 55] as [number, number, number],
  target: [0, 0, 0] as [number, number, number],
  zoom: 12,
};

export function IsometricControls({ focusId }: IsometricControlsProps) {
  const controls = useRef<MapControlsImpl>(null);
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(size.height, 1);
    const cam = camera as OrthographicCameraType;
    const frustum = 28;
    cam.left = -frustum * aspect;
    cam.right = frustum * aspect;
    cam.top = frustum;
    cam.bottom = -frustum;
    cam.near = -200;
    cam.far = 400;
    cam.position.set(...ISO.position);
    cam.zoom = ISO.zoom;
    cam.lookAt(...ISO.target);
    cam.updateProjectionMatrix();
    controls.current?.target.set(...ISO.target);
    controls.current?.update();
  }, [camera, size.width, size.height]);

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
      x: x + 38,
      y: 42,
      z: z + 38,
      duration: 1.1,
      ease: "power3.inOut",
      onUpdate: () => {
        cam.lookAt(ctrl.target);
        ctrl.update();
      },
    });
    gsap.to(cam, {
      zoom: 18,
      duration: 1.1,
      ease: "power3.inOut",
      onUpdate: () => cam.updateProjectionMatrix(),
    });
  }, [focusId, camera]);

  return (
    <>
      <OrthographicCamera makeDefault position={ISO.position} zoom={ISO.zoom} near={-200} far={400} />
      <MapControls
        ref={controls}
        enableRotate={false}
        enableDamping
        dampingFactor={0.08}
        minZoom={6}
        maxZoom={36}
        screenSpacePanning
      />
    </>
  );
}
