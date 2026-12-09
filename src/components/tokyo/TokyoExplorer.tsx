"use client";

import { useCallback, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import gsap from "gsap";
import { CityScene } from "./CityScene";
import { ExplorerUI } from "./ExplorerUI";
import { captureMapFrame } from "@/lib/captureCanvas";
import type { DayMode } from "@/lib/theme";

export function TokyoExplorer() {
  const [mode, setMode] = useState<DayMode>("day");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [resetNonce, setResetNonce] = useState(0);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [arenaReady, setArenaReady] = useState(false);
  const [paintBusy, setPaintBusy] = useState(false);
  const [paintError, setPaintError] = useState<string | null>(null);
  const [paintedUrl, setPaintedUrl] = useState<string | null>(null);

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

  return (
    <div className="explorer-shell">
      <Canvas
        orthographic
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          stencil: false,
          preserveDrawingBuffer: true,
        }}
        performance={{ min: 0.5 }}
        onCreated={({ gl }) => {
          gl.setClearColor("#c5d4e0");
        }}
      >
        <CityScene
          mode={mode}
          focusId={focusId}
          resetNonce={resetNonce}
          onSelectLandmark={setFocusId}
          onMapsStatus={setMapsError}
        />
      </Canvas>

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
