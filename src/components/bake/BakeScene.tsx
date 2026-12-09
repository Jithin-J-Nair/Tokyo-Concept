"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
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
  type TilesRenderer as TilesRendererImpl,
} from "3d-tiles-renderer";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { ORIGIN } from "@/lib/tokyo";
import {
  BAKE,
  GRID,
  bakeOrthoHalfExtent,
  buildTileInfo,
  smallSfCameraLocal,
} from "@/lib/tokyoBakeGrid";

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

function CameraRig({ col, row }: { col: number; row: number }) {
  const { camera } = useThree();
  const tile = buildTileInfo(col, row);
  const { position, target } = smallSfCameraLocal(tile.local.x, tile.local.z);

  useEffect(() => {
    const cam = camera as import("three").OrthographicCamera;
    cam.position.set(...position);
    cam.lookAt(...target);
    // View-plane frustum sized for this isometric tilt + ground tile
    const half = bakeOrthoHalfExtent();
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.zoom = 1;
    cam.near = -8000;
    cam.far = 30000;
    cam.updateProjectionMatrix();
  }, [camera, position, target]);

  return null;
}

function ReadySignal({
  tilesRef,
}: {
  tilesRef: RefObject<TilesRendererImpl | null>;
}) {
  const { gl } = useThree();
  const stable = useRef(0);
  const minFrames = useRef(0);

  useFrame(() => {
    minFrames.current += 1;
    const tiles = tilesRef.current;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stats = tiles ? (tiles as any).stats : null;
    const downloading = stats?.downloading ?? 0;
    const parsing = stats?.parsing ?? 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const visible = stats?.visible ?? (tiles as any)?.group?.children?.length ?? 0;

    const quiet = downloading === 0 && parsing === 0 && visible > 0;
    if (quiet) stable.current += 1;
    else stable.current = 0;

    // Need mesh present + queue quiet for ~2s at 60fps, or timeout fallback
    if (
      (stable.current > 90 && minFrames.current > 120) ||
      minFrames.current > 600
    ) {
      gl.domElement.dataset.bakeReady = "1";
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__BAKE_READY__ = true;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__BAKE_META__ = {
        downloading,
        parsing,
        visible,
        frames: minFrames.current,
      };
    }
  });

  return null;
}

function GoogleCityBake({
  apiToken,
  tilesRef,
}: {
  apiToken: string;
  tilesRef: RefObject<TilesRendererImpl | null>;
}) {
  useEffect(() => {
    tuneQueues();
  }, []);

  const reorientArgs = useMemo(
    () => [{ lat: ORIGIN.lat, lon: ORIGIN.lon, height: 0, recenter: true }],
    [],
  );
  const googleArgs = useMemo(
    () => [
      {
        apiToken,
        autoRefreshToken: true,
        useRecommendedSettings: true,
      },
    ],
    [apiToken],
  );
  const gltfArgs = useMemo(() => [{ dracoLoader }], []);

  return (
    <TilesRenderer ref={tilesRef} errorTarget={6}>
      <TilesPlugin plugin={GoogleCloudAuthPlugin} args={googleArgs} />
      <TilesPlugin plugin={ReorientationPlugin} args={reorientArgs} />
      <TilesPlugin plugin={GLTFExtensionsPlugin} args={gltfArgs} />
      <TilesPlugin plugin={TileCompressionPlugin} />
      <TilesPlugin plugin={TilesFadePlugin} />
    </TilesRenderer>
  );
}

function readTileCoord() {
  if (typeof window === "undefined") return { col: 0, row: 0 };
  const q = new URLSearchParams(window.location.search);
  const col = Math.max(
    0,
    Math.min(GRID.cols - 1, Number(q.get("col") ?? 0) || 0),
  );
  const row = Math.max(
    0,
    Math.min(GRID.rows - 1, Number(q.get("row") ?? 0) || 0),
  );
  return { col, row };
}

export function BakeScene() {
  const tilesRef = useRef<TilesRendererImpl | null>(null);
  const [{ col, row }, setCoord] = useState({ col: 0, row: 0 });
  const [apiToken, setApiToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCoord(readTileCoord());
    document.documentElement.style.background = "#b9c9d8";
    document.body.style.margin = "0";
    document.body.style.overflow = "hidden";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).__BAKE_READY__ = false;

    fetch("/api/google-maps-key")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.key) {
          throw new Error(data.error || "Missing MAP key");
        }
        setApiToken(data.key);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif", color: "#300" }}>
        Bake needs Google Maps key: {error}
      </div>
    );
  }

  if (!apiToken) {
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif" }}>Loading MAP…</div>
    );
  }

  const tile = buildTileInfo(col, row);

  return (
    <div
      style={{ width: BAKE.sizePx, height: BAKE.sizePx }}
      data-tile-id={tile.id}
      data-tile-file={tile.filename}
    >
      <Canvas
        orthographic
        dpr={1}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        style={{ width: BAKE.sizePx, height: BAKE.sizePx }}
        onCreated={({ gl }) => {
          gl.setClearColor("#b9c9d8");
          gl.domElement.dataset.bakeReady = "0";
        }}
      >
        <color attach="background" args={["#b9c9d8"]} />
        <ambientLight intensity={0.7} color="#f4f0e8" />
        <directionalLight
          position={[-400, 600, 400]}
          intensity={0.85}
          color="#fff4df"
        />
        <hemisphereLight intensity={0.35} color="#e8eef4" groundColor="#8a9188" />
        <OrthographicCamera makeDefault near={-8000} far={30000} />
        <CameraRig col={col} row={row} />
        <GoogleCityBake apiToken={apiToken} tilesRef={tilesRef} />
        <ReadySignal tilesRef={tilesRef} />
      </Canvas>
    </div>
  );
}
