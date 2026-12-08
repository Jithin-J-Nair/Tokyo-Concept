"use client";

import { useEffect, useMemo, useState } from "react";
import { Sphere, Vector3 } from "three";
import { TilesRenderer, TilesPlugin, TilesAttributionOverlay } from "3d-tiles-renderer/r3f";
import {
  GLTFExtensionsPlugin,
  GoogleCloudAuthPlugin,
  LoadRegionPlugin,
  ReorientationPlugin,
  SphereRegion,
  TileCompressionPlugin,
  TilesFadePlugin,
} from "3d-tiles-renderer/plugins";
import {
  DEFAULT_DOWNLOAD_QUEUE,
  DEFAULT_LRU_CACHE,
  DEFAULT_PARSE_QUEUE,
} from "3d-tiles-renderer";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { ORIGIN } from "@/lib/tokyo";
import { TOKYO_LOAD_RADIUS_M } from "@/lib/tokyoBounds";

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(
  "https://www.gstatic.com/draco/versioned/decoders/1.5.7/",
);

let queuesTuned = false;
function tuneQueues() {
  if (queuesTuned) return;
  queuesTuned = true;
  DEFAULT_LRU_CACHE.minBytesSize = 3e8;
  DEFAULT_LRU_CACHE.maxBytesSize = 1e9;
  DEFAULT_DOWNLOAD_QUEUE.maxJobsPerOrigin = 40;
  DEFAULT_PARSE_QUEUE.maxJobs = 10;
}

type GoogleCityProps = {
  onStatus?: (msg: string | null) => void;
};

export function GoogleCity({ onStatus }: GoogleCityProps) {
  const [apiToken, setApiToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    tuneQueues();
    let cancelled = false;
    fetch("/api/google-maps-key")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.key) {
          throw new Error(
            data.error ||
              "Missing MAP key. Enable Map Tiles API on that key.",
          );
        }
        if (!cancelled) {
          setApiToken(data.key);
          onStatus?.(null);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message);
          onStatus?.(err.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [onStatus]);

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

  const googleArgs = useMemo(
    () =>
      apiToken
        ? [
            {
              apiToken,
              autoRefreshToken: true,
              useRecommendedSettings: true,
            },
          ]
        : null,
    [apiToken],
  );

  const regionArgs = useMemo(
    () => [
      {
        regions: [
          new SphereRegion({
            // After reorientation, Shibuya is at the origin — mask loads to Tokyo only
            sphere: new Sphere(new Vector3(0, 0, 0), TOKYO_LOAD_RADIUS_M),
            mask: true,
            errorTarget: 12,
          }),
        ],
      },
    ],
    [],
  );

  const gltfArgs = useMemo(() => [{ dracoLoader }], []);

  if (error) return null;
  if (!googleArgs) return null;

  return (
    <TilesRenderer errorTarget={12}>
      <TilesPlugin plugin={GoogleCloudAuthPlugin} args={googleArgs} />
      <TilesPlugin plugin={ReorientationPlugin} args={reorientArgs} />
      <TilesPlugin plugin={LoadRegionPlugin} args={regionArgs} />
      <TilesPlugin plugin={GLTFExtensionsPlugin} args={gltfArgs} />
      <TilesPlugin plugin={TileCompressionPlugin} />
      <TilesPlugin plugin={TilesFadePlugin} />
      <TilesAttributionOverlay />
    </TilesRenderer>
  );
}
