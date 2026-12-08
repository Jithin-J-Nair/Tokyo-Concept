"use client";

import { useEffect, useMemo, useRef } from "react";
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
  type TilesRenderer as TilesRendererImpl,
} from "3d-tiles-renderer";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { ORIGIN, SHIBUYA_TILESET } from "@/lib/tokyo";
import { styleBuildings } from "@/lib/styleBuildings";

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

type PlateauCityProps = {
  night: boolean;
  errorTarget?: number;
};

export function PlateauCity({ night, errorTarget = 4 }: PlateauCityProps) {
  const tilesRef = useRef<TilesRendererImpl | null>(null);
  const nightRef = useRef(night);
  nightRef.current = night;

  useEffect(() => {
    tuneQueues();
  }, []);

  useEffect(() => {
    const group = tilesRef.current?.group;
    if (group) styleBuildings(group, night);
  }, [night]);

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
      ref={tilesRef}
      url={SHIBUYA_TILESET}
      errorTarget={errorTarget}
      onLoadModel={({ scene }) => {
        if (scene) styleBuildings(scene, nightRef.current);
      }}
    >
      <TilesPlugin plugin={ReorientationPlugin} args={reorientArgs} />
      <TilesPlugin plugin={GLTFExtensionsPlugin} args={gltfArgs} />
      <TilesPlugin plugin={TilesFadePlugin} fadeRootTiles />
    </TilesRenderer>
  );
}
