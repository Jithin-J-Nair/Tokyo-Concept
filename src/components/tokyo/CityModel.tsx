"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useCursor, useGLTF } from "@react-three/drei";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";

type CityModelProps = {
  night: boolean;
  onHoverName: (name: string | null) => void;
};

useGLTF.preload("/tokyo.glb");

export function CityModel({ night, onHoverName }: CityModelProps) {
  const { scene } = useGLTF("/tokyo.glb");
  const root = useMemo(() => scene.clone(true), [scene]);
  const hovered = useRef<THREE.Mesh | null>(null);
  const baseColors = useRef(new Map<string, THREE.Color>());
  const [isHovering, setIsHovering] = useState(false);

  useCursor(isHovering);

  useEffect(() => {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;

      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat, i) => {
        if (!(mat instanceof THREE.MeshStandardMaterial)) return;
        const cloned = mat.clone();
        cloned.envMapIntensity = 0.4;
        if (Array.isArray(mesh.material)) mesh.material[i] = cloned;
        else mesh.material = cloned;
        baseColors.current.set(`${mesh.uuid}:${i}`, cloned.color.clone());
      });

      mesh.geometry.computeBoundingSphere();
      mesh.geometry.computeBoundingBox();
    });
  }, [root]);

  useEffect(() => {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (!(mat instanceof THREE.MeshStandardMaterial)) return;
        const name = mesh.name.toLowerCase();
        if (name.includes("landmark")) {
          gsap.to(mat.emissive, {
            r: night ? 0.55 : 0.08,
            g: night ? 0.22 : 0.05,
            b: night ? 0.08 : 0.02,
            duration: 0.9,
            ease: "power2.inOut",
          });
          gsap.to(mat, {
            emissiveIntensity: night ? 1.4 : 0.15,
            duration: 0.9,
            ease: "power2.inOut",
          });
        } else if (name.includes("building")) {
          gsap.to(mat.emissive, {
            r: night ? 0.12 : 0,
            g: night ? 0.14 : 0,
            b: night ? 0.18 : 0,
            duration: 0.9,
          });
          gsap.to(mat, {
            emissiveIntensity: night ? 0.55 : 0,
            duration: 0.9,
          });
        }
      });
    });
  }, [night, root]);

  useFrame(() => {
    const mesh = hovered.current;
    if (!mesh) return;
    const mat = mesh.material;
    if (mat instanceof THREE.MeshStandardMaterial) {
      mat.emissiveIntensity = 0.35 + Math.sin(performance.now() * 0.006) * 0.15;
    }
  });

  const clearHover = () => {
    const mesh = hovered.current;
    if (mesh) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat, i) => {
        if (!(mat instanceof THREE.MeshStandardMaterial)) return;
        const base = baseColors.current.get(`${mesh.uuid}:${i}`);
        if (base) mat.color.copy(base);
        const name = mesh.name.toLowerCase();
        mat.emissiveIntensity = night && name.includes("building") ? 0.55 : 0.15;
      });
    }
    hovered.current = null;
    setIsHovering(false);
    onHoverName(null);
  };

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const mesh = e.object as THREE.Mesh;
    if (!mesh?.isMesh) return;
    if (hovered.current === mesh) return;
    clearHover();
    hovered.current = mesh;
    setIsHovering(true);
    onHoverName(prettyName(mesh.name));

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;
      gsap.to(mat.color, { r: 1, g: 0.72, b: 0.42, duration: 0.2 });
    });
  };

  return (
    <primitive
      object={root}
      onPointerMove={onPointerMove}
      onPointerOut={clearHover}
    />
  );
}

function prettyName(name: string) {
  if (!name) return "City block";
  if (name === "buildings") return "City block";
  if (name === "landmarks") return "Landmark structure";
  if (name === "roads") return "Street grid";
  if (name === "ground") return "City ground";
  return name;
}
