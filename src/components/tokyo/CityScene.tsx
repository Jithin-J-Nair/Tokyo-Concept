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
};

export function CityScene({
  mode,
  focusId,
  resetNonce,
  onSelectLandmark,
  onMapsStatus,
}: CitySceneProps) {
  const theme = THEMES[mode];
  const night = mode === "night";
  const fogArgs = useMemo(
    () => [theme.fog, 2200, 7000] as [string, number, number],
    [theme.fog],
  );

  return (
    <>
      <color attach="background" args={[theme.background]} />
      <fog attach="fog" args={fogArgs} />

      <ambientLight intensity={night ? 0.35 : 0.55} color={theme.ambient} />
      <directionalLight
        position={theme.sunPosition}
        intensity={night ? 0.35 : 0.85}
        color={theme.sun}
      />
      <hemisphereLight
        intensity={night ? 0.25 : 0.4}
        color={night ? "#6e86b8" : "#f7f1e6"}
        groundColor={theme.groundHint}
      />

      <IsometricControls focusId={focusId} resetNonce={resetNonce} />

      <Suspense fallback={null}>
        <GoogleCity onStatus={onMapsStatus} />
        <LandmarkMarkers
          activeId={focusId}
          onSelect={onSelectLandmark}
          night={night}
        />
      </Suspense>
    </>
  );
}
