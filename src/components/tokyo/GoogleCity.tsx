"use client";

import { useEffect, useMemo, useState } from "react";
import { TilesRenderer, TilesPlugin } from "3d-tiles-renderer/r3f";
import {
  GLTFExtensionsPlugin,
  GoogleCloudAuthPlugin,
  ReorientationPlugin,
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
import { detectTilesPerfBudget } from "@/lib/tilesPerf";

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(
  "https://www.gstatic.com/draco/versioned/decoders/1.5.7/",
);

let queuesTuned = false;
function tuneQueues(budget: ReturnType<typeof detectTilesPerfBudget>) {
  if (queuesTuned) return;
  queuesTuned = true;
  // Prefer first-paint over filling a huge cache — technical-art texture budget
  DEFAULT_LRU_CACHE.minBytesSize = budget.cacheMinBytes;
  DEFAULT_LRU_CACHE.maxBytesSize = budget.cacheMaxBytes;
  DEFAULT_DOWNLOAD_QUEUE.maxJobsPerOrigin = budget.downloadJobs;
  DEFAULT_PARSE_QUEUE.maxJobs = budget.parseJobs;
}

type GoogleCityProps = {
  onStatus?: (msg: string | null) => void;
  onLoadProgress?: (phase: "auth" | "coarse" | "detail" | "ready") => void;
};

export function GoogleCity({ onStatus, onLoadProgress }: GoogleCityProps) {
  const [apiToken, setApiToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const budget = useMemo(() => detectTilesPerfBudget(), []);
  const [errorTarget, setErrorTarget] = useState(budget.initialErrorTarget);

  useEffect(() => {
    tuneQueues(budget);
    let cancelled = false;
    onLoadProgress?.("auth");
    fetch("/api/google-maps-key")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.key) {
          throw new Error(
            data.error === "forbidden"
              ? "Map locked (BAKE_SECRET mode). Explorer is off while Public bake is active."
              : data.error ||
                  "Missing MAP key. Enable Map Tiles API on that key.",
          );
        }
        if (!cancelled) {
          setApiToken(data.key);
          onStatus?.(null);
          onLoadProgress?.("coarse");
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
  }, [budget, onStatus, onLoadProgress]);

  // Coarse tiles first, then sharpen — faster perceived load
  useEffect(() => {
    if (!apiToken) return;
    const t = window.setTimeout(() => {
      setErrorTarget(budget.detailErrorTarget);
      onLoadProgress?.("detail");
      window.setTimeout(() => onLoadProgress?.("ready"), budget.settleMs);
    }, budget.settleMs);
    return () => window.clearTimeout(t);
  }, [apiToken, budget, onLoadProgress]);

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

  const gltfArgs = useMemo(() => [{ dracoLoader }], []);

  if (error) return null;
  if (!googleArgs) return null;

  return (
    <TilesRenderer errorTarget={errorTarget}>
      <TilesPlugin plugin={GoogleCloudAuthPlugin} args={googleArgs} />
      <TilesPlugin plugin={ReorientationPlugin} args={reorientArgs} />
      <TilesPlugin plugin={GLTFExtensionsPlugin} args={gltfArgs} />
      <TilesPlugin plugin={TileCompressionPlugin} />
      <TilesPlugin plugin={TilesFadePlugin} />
    </TilesRenderer>
  );
}
