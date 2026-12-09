"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ACESFilmicToneMapping,
  SRGBColorSpace,
} from "three";
import gsap from "gsap";
import { CityScene } from "./CityScene";
import { ExplorerUI } from "./ExplorerUI";
import { captureMapFrame } from "@/lib/captureCanvas";
import { detectTilesPerfBudget } from "@/lib/tilesPerf";
import type { DayMode } from "@/lib/theme";

type LoadPhase = "auth" | "coarse" | "detail" | "ready";

const LOAD_LABEL: Record<LoadPhase, string> = {
  auth: "Connecting to Google Photorealistic…",
  coarse: "Streaming city mesh…",
  detail: "Refining building detail…",
  ready: "",
};

export function TokyoExplorer() {
  const [mode, setMode] = useState<DayMode>("day");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [resetNonce, setResetNonce] = useState(0);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [loadPhase, setLoadPhase] = useState<LoadPhase>("auth");
  const [arenaReady, setArenaReady] = useState(false);
  const [paintBusy, setPaintBusy] = useState(false);
  const [paintError, setPaintError] = useState<string | null>(null);
  const [paintedUrl, setPaintedUrl] = useState<string | null>(null);
  const budget = useMemo(() => detectTilesPerfBudget(), []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/illustrate")
      .then(async (res) => {
        const data = await res.json();
        if (!cancelled) setArenaReady(Boolean(data.ready));
      })
      .catch(() => {
        if (!cancelled) setArenaReady(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onToggleMode = useCallback(() => {
    setMode((m) => {
      gsap.fromTo(
        ".ui-layer",
        { opacity: 0.7 },
        { opacity: 1, duration: 0.45, ease: "power2.out" },
      );
      return m === "day" ? "night" : "day";
    });
  }, []);

  const onReset = useCallback(() => {
    setFocusId(null);
    setResetNonce((n) => n + 1);
  }, []);

  const onPaint = useCallback(async () => {
    setPaintError(null);
    setPaintBusy(true);
    try {
      const canvas = document.querySelector(
        ".explorer-shell canvas",
      ) as HTMLCanvasElement | null;
      if (!canvas) throw new Error("Map canvas not found.");
      const image = captureMapFrame(canvas);
      const res = await fetch("/api/illustrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image }),
      });
      const data = await res.json();
      if (!res.ok || !data.image) {
        throw new Error(data.error || "Illustration failed");
      }
      setPaintedUrl(data.image as string);
    } catch (err) {
      setPaintError(err instanceof Error ? err.message : "Illustration failed");
    } finally {
      setPaintBusy(false);
    }
  }, []);

  const loading = !mapsError && loadPhase !== "ready";

  return (
    <div className="explorer-shell">
      <Canvas
        orthographic
        dpr={budget.dpr}
        gl={{
          antialias: !budget.mobile,
          powerPreference: "high-performance",
          stencil: false,
          preserveDrawingBuffer: true,
        }}
        performance={{ min: budget.mobile ? 0.35 : 0.5 }}
        onCreated={({ gl }) => {
          gl.setClearColor("#b9c8d6");
          gl.outputColorSpace = SRGBColorSpace;
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = mode === "night" ? 0.85 : 1.05;
        }}
      >
        <CityScene
          mode={mode}
          focusId={focusId}
          resetNonce={resetNonce}
          onSelectLandmark={setFocusId}
          onMapsStatus={setMapsError}
          onLoadProgress={setLoadPhase}
        />
      </Canvas>

      {loading ? (
        <div className="load-veil" role="status" aria-live="polite">
          <div className="load-card">
            <p className="load-brand">Small Tokyo</p>
            <p className="load-copy">{LOAD_LABEL[loadPhase]}</p>
            <div className="load-bar" data-phase={loadPhase} />
          </div>
        </div>
      ) : null}

      {paintedUrl ? (
        <div className="paint-overlay" role="img" aria-label="Illustrated Shibuya">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={paintedUrl} alt="Illustrated Shibuya from Google mesh" />
        </div>
      ) : null}

      <ExplorerUI
        mode={mode}
        onToggleMode={onToggleMode}
        focusId={focusId}
        onFocus={setFocusId}
        onReset={onReset}
        mapsError={mapsError}
        arenaReady={arenaReady}
        paintBusy={paintBusy}
        paintError={paintError}
        painted={Boolean(paintedUrl)}
        onPaint={onPaint}
        onClearPaint={() => {
          setPaintedUrl(null);
          setPaintError(null);
        }}
      />
    </div>
  );
}
