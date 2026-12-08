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
    () => [theme.fog, 2800, 9000] as [string, number, number],
    [theme.fog],
  );

  return (
    <>
      <color attach="background" args={[theme.background]} />
      <fog attach="fog" args={fogArgs} />

      <ambientLight
        intensity={theme.ambientIntensity}
        color={theme.ambient}
      />
      <directionalLight
        position={theme.sunPosition}
        intensity={theme.sunIntensity}
        color={theme.sun}
      />
      <hemisphereLight
        intensity={night ? 0.3 : 0.5}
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
