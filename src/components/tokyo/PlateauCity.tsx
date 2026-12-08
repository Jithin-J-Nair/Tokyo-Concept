"use client";

import { useEffect, useMemo } from "react";
import { TilesRenderer, TilesPlugin } from "3d-tiles-renderer/r3f";
import {
  GLTFExtensionsPlugin,
  ReorientationPlugin,
  TilesFadePlugin,
} from "3d-tiles-renderer/plugins";
import {
  DEFAULT_DOWNLOAD_QUEUE,
  DEFAULT_LRU_CACHE,
  DEFAULT_PARSE_QUEUE,
} from "3d-tiles-renderer";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import type { Object3D, Mesh, MeshStandardMaterial } from "three";
import { ORIGIN, SHIBUYA_TILESET } from "@/lib/tokyo";

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(
  "https://www.gstatic.com/draco/versioned/decoders/1.5.7/",
);

let queuesTuned = false;

function tuneQueues() {
  if (queuesTuned) return;
  queuesTuned = true;
  DEFAULT_LRU_CACHE.minBytesSize = 2e8;
  DEFAULT_LRU_CACHE.maxBytesSize = 6e8;
  DEFAULT_DOWNLOAD_QUEUE.maxJobsPerOrigin = 32;
  DEFAULT_PARSE_QUEUE.maxJobs = 8;
}

function hardenMaterials(root: Object3D) {
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      const m = mat as MeshStandardMaterial;
      if (!m) continue;
      m.side = 2; // DoubleSide — avoids missing walls after reorientation
      if ("metalness" in m) m.metalness = Math.min(m.metalness ?? 0, 0.15);
      if ("roughness" in m) m.roughness = Math.max(m.roughness ?? 0.7, 0.55);
      m.needsUpdate = true;
    }
  });
}

type PlateauCityProps = {
  errorTarget?: number;
};

export function PlateauCity({ errorTarget = 4 }: PlateauCityProps) {
  useEffect(() => {
    tuneQueues();
  }, []);

  const reorientArgs = useMemo(
    () => [
      {
        lat: ORIGIN.lat,
        lon: ORIGIN.lon,
        height: 0,
        recenter: true,
      },
    ],
    [],
  );

  const gltfArgs = useMemo(() => [{ dracoLoader }], []);

  return (
    <TilesRenderer
      url={SHIBUYA_TILESET}
      errorTarget={errorTarget}
      onLoadModel={({ scene }) => {
        if (scene) hardenMaterials(scene);
      }}
    >
      <TilesPlugin plugin={ReorientationPlugin} args={reorientArgs} />
      <TilesPlugin plugin={GLTFExtensionsPlugin} args={gltfArgs} />
      <TilesPlugin plugin={TilesFadePlugin} fadeRootTiles />
    </TilesRenderer>
  );
}
