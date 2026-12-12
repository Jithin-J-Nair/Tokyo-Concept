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
  // Bake needs fidelity over first-paint; still cap jobs to avoid parse storms
  DEFAULT_LRU_CACHE.minBytesSize = 2e8;
  DEFAULT_LRU_CACHE.maxBytesSize = 8e8;
  DEFAULT_DOWNLOAD_QUEUE.maxJobsPerOrigin = 20;
  DEFAULT_PARSE_QUEUE.maxJobs = 6;
}

function CameraRig({ col, row }: { col: number; row: number }) {
  const { camera } = useThree();
  const tile = buildTileInfo(col, row);
  // Aim slightly above ground so tower mass sits in-frame with the height pad
  const { position, target } = smallSfCameraLocal(tile.local.x, tile.local.z);
  const lookY = Math.min(80, BAKE.maxBuildingM * 0.12);

  useEffect(() => {
    const cam = camera as import("three").OrthographicCamera;
    cam.position.set(position[0], position[1], position[2]);
    cam.lookAt(target[0], lookY, target[2]);
    // Frustum includes ground tile + room for ~maxBuildingM rooftops
    const half = bakeOrthoHalfExtent();
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.zoom = 1;
    cam.near = -12000;
    cam.far = 40000;
    cam.updateProjectionMatrix();
  }, [camera, lookY, position, target]);

  return null;
}

/**
 * Ready only after Google mesh is present and download/parse queues stay
 * quiet — never fire on the timeout alone with an empty frame.
 */
function ReadySignal({
  tilesRef,
}: {
  tilesRef: RefObject<TilesRendererImpl | null>;
}) {
  const { gl } = useThree();
  const stable = useRef(0);
  const minFrames = useRef(0);
  const done = useRef(false);

  useFrame(() => {
    if (done.current) return;
    minFrames.current += 1;
    const tiles = tilesRef.current;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stats = tiles ? (tiles as any).stats : null;
    const downloading = stats?.downloading ?? 1;
    const parsing = stats?.parsing ?? 1;
    const visible =
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      stats?.visible ?? (tiles as any)?.group?.children?.length ?? 0;

    const quiet =
      downloading === 0 && parsing === 0 && visible >= 3 && minFrames.current > 90;
    if (quiet) stable.current += 1;
    else stable.current = 0;

    // ~4s of fully quiet refinement at 60fps before capture
    if (stable.current > 240) {
      done.current = true;
      gl.domElement.dataset.bakeReady = "1";
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__BAKE_READY__ = true;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__BAKE_META__ = {
        downloading,
        parsing,
        visible,
        frames: minFrames.current,
        stable: stable.current,
      };
      return;
    }

    // Soft fail: mark incomplete after long wait (Playwright can retry)
    if (minFrames.current > 2400 && !done.current) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__BAKE_FAILED__ = {
        reason: "tiles-not-settled",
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

  // Low errorTarget → finer mesh before we declare ready. No fade plugin
  // so the final frame is fully opaque when queues go quiet.
  return (
    <TilesRenderer ref={tilesRef} errorTarget={2}>
      <TilesPlugin plugin={GoogleCloudAuthPlugin} args={googleArgs} />
      <TilesPlugin plugin={ReorientationPlugin} args={reorientArgs} />
      <TilesPlugin plugin={GLTFExtensionsPlugin} args={gltfArgs} />
      <TilesPlugin plugin={TileCompressionPlugin} />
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
    // Hide Next.js / Turbopack overlays so they are not in screenshots
    const style = document.createElement("style");
    style.textContent =
      "nextjs-portal,[data-next-badge-root],[data-nextjs-toast],[data-nextjs-dev-overlay]{display:none!important}";
    document.head.appendChild(style);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).__BAKE_READY__ = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).__BAKE_FAILED__ = null;

    const secret =
      new URLSearchParams(window.location.search).get("secret") || "";
    fetch("/api/google-maps-key", {
      headers: secret ? { "x-bake-secret": secret } : {},
    })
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
        <OrthographicCamera makeDefault near={-12000} far={40000} />
        <CameraRig col={col} row={row} />
        <GoogleCityBake apiToken={apiToken} tilesRef={tilesRef} />
        <ReadySignal tilesRef={tilesRef} />
      </Canvas>
    </div>
  );
}
