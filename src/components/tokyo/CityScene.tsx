"use client";

import { Suspense, useMemo } from "react";
import { GoogleCity } from "./GoogleCity";
import { IsometricControls } from "./IsometricControls";
import { LandmarkMarkers } from "./LandmarkMarkers";
import { THEMES, type DayMode } from "@/lib/theme";

type CitySceneProps = {
  mode: DayMode;
  focusId: string | null;
  resetNonce: number;
  onSelectLandmark: (id: string) => void;
  onMapsStatus: (msg: string | null) => void;
  onLoadProgress?: (phase: "auth" | "coarse" | "detail" | "ready") => void;
};

export function CityScene({
  mode,
  focusId,
  resetNonce,
  onSelectLandmark,
  onMapsStatus,
  onLoadProgress,
}: CitySceneProps) {
  const theme = THEMES[mode];
  const night = mode === "night";
  const fogArgs = useMemo(
    () =>
      [
        theme.fog,
        night ? 2200 : 3200,
        night ? 7200 : 11000,
      ] as [string, number, number],
    [theme.fog, night],
  );

  return (
    <>
      <color attach="background" args={[theme.background]} />
      <fog attach="fog" args={fogArgs} />

      {/* Material-role lighting kit (graphics-builder): ambient fill + key + cool bounce */}
      <ambientLight
        intensity={theme.ambientIntensity}
        color={theme.ambient}
      />
      <directionalLight
        position={theme.sunPosition}
        intensity={theme.sunIntensity}
        color={theme.sun}
      />
      <directionalLight
        position={
          night
            ? ([180, 120, -220] as [number, number, number])
            : ([-260, 180, -140] as [number, number, number])
        }
        intensity={night ? 0.18 : 0.22}
        color={night ? "#7ea0ff" : "#dfe9f4"}
      />
      <hemisphereLight
        intensity={night ? 0.28 : 0.42}
        color={night ? "#6e86b8" : "#f7f1e6"}
        groundColor={theme.groundHint}
      />

      <IsometricControls focusId={focusId} resetNonce={resetNonce} />

      <Suspense fallback={null}>
        <GoogleCity onStatus={onMapsStatus} onLoadProgress={onLoadProgress} />
        <LandmarkMarkers
          activeId={focusId}
          onSelect={onSelectLandmark}
          night={night}
        />
      </Suspense>
    </>
  );
}
