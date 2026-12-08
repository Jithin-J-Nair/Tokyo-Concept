"use client";

import { useCallback, useState } from "react";
import { Canvas } from "@react-three/fiber";
import gsap from "gsap";
import { CityScene } from "./CityScene";
import { ExplorerUI } from "./ExplorerUI";
import type { DayMode } from "@/lib/theme";

export function TokyoExplorer() {
  const [mode, setMode] = useState<DayMode>("day");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [hoverName, setHoverName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState(0);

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
    setResetToken((n) => n + 1);
  }, []);

  return (
    <div className="explorer-shell">
      <Canvas
        key={resetToken}
        orthographic
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          stencil: false,
        }}
        performance={{ min: 0.5 }}
        onCreated={({ gl }) => {
          gl.setClearColor("#b9c9d8");
          gl.domElement.addEventListener("webglcontextlost", () => {
            setError("WebGL context lost. Reload the page.");
          });
        }}
      >
        <CityScene
          mode={mode}
          focusId={focusId}
          onHoverName={setHoverName}
          onSelectLandmark={setFocusId}
        />
      </Canvas>

      <ExplorerUI
        mode={mode}
        onToggleMode={onToggleMode}
        focusId={focusId}
        onFocus={setFocusId}
        onReset={onReset}
        hoverName={hoverName}
        loading={false}
        error={error}
      />
    </div>
  );
}
