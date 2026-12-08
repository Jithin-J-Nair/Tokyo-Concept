"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
} from "3d-tiles-renderer";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { ORIGIN } from "@/lib/tokyo";
import { GRID_ORIGIN, TILE } from "@/lib/tileGrid";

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

function tileCenter(col: number, row: number) {
  const east = GRID_ORIGIN.east + (col + 0.5) * TILE.meters;
  const north = GRID_ORIGIN.north - (row + 0.5) * TILE.meters;
  return { x: -east, z: north };
}

function CameraRig({ col, row }: { col: number; row: number }) {
  const { camera, size } = useThree();
  const center = tileCenter(col, row);
  const dist = TILE.meters * 1.15;

  useEffect(() => {
    camera.position.set(center.x + dist, dist, center.z + dist);
    camera.lookAt(center.x, 30, center.z);
    const cam = camera as import("three").OrthographicCamera;
    const half = TILE.meters * 0.52;
    const aspect = size.width / Math.max(size.height, 1);
    cam.left = -half * aspect;
    cam.right = half * aspect;
    cam.top = half;
    cam.bottom = -half;
    cam.zoom = 1;
    cam.near = -5000;
    cam.far = 20000;
    cam.updateProjectionMatrix();
  }, [camera, center.x, center.z, dist, size.height, size.width]);

  return null;
}

function ReadySignal() {
  const { gl } = useThree();
  const frames = useRef(0);

  useFrame(() => {
    frames.current += 1;
    if (frames.current > 150) {
      gl.domElement.dataset.bakeReady = "1";
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__BAKE_READY__ = true;
    }
  });

  return null;
}

function GoogleCityBake({ apiToken }: { apiToken: string }) {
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
    <TilesRenderer errorTarget={8}>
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
  const col = Math.max(0, Math.min(3, Number(q.get("col") ?? 0) || 0));
  const row = Math.max(0, Math.min(3, Number(q.get("row") ?? 0) || 0));
  return { col, row };
}

export function BakeScene() {
  const [{ col, row }, setCoord] = useState({ col: 0, row: 0 });
  const [apiToken, setApiToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCoord(readTileCoord());
    document.documentElement.style.background = "#c5d4e0";
    document.body.style.margin = "0";
    document.body.style.overflow = "hidden";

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
      <div style={{ padding: 24, fontFamily: "sans-serif" }}>
        Bake needs Google Maps key: {error}
      </div>
    );
  }

  if (!apiToken) {
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif" }}>Loading key…</div>
    );
  }

  return (
    <div style={{ width: TILE.sizePx, height: TILE.sizePx }}>
      <Canvas
        orthographic
        dpr={1}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        style={{ width: TILE.sizePx, height: TILE.sizePx }}
        onCreated={({ gl }) => {
          gl.setClearColor("#c5d4e0");
          gl.domElement.dataset.bakeReady = "0";
        }}
      >
        <color attach="background" args={["#c5d4e0"]} />
        <ambientLight intensity={0.65} color="#f2ebe1" />
        <directionalLight
          position={[420, 560, 240]}
          intensity={0.7}
          color="#fff4df"
        />
        <OrthographicCamera makeDefault near={-5000} far={20000} />
        <CameraRig col={col} row={row} />
        <GoogleCityBake apiToken={apiToken} />
        <ReadySignal />
      </Canvas>
    </div>
  );
}
