"use client";

import { Suspense, useMemo } from "react";
import { PlateauCity } from "./PlateauCity";
import { CityDecor } from "./CityDecor";
import { IsometricControls } from "./IsometricControls";
import { LandmarkMarkers } from "./LandmarkMarkers";
import { THEMES, type DayMode } from "@/lib/theme";

type CitySceneProps = {
  mode: DayMode;
  focusId: string | null;
  resetNonce: number;
  onSelectLandmark: (id: string) => void;
};

export function CityScene({
  mode,
  focusId,
  resetNonce,
  onSelectLandmark,
}: CitySceneProps) {
  const theme = THEMES[mode];
  const night = mode === "night";
  const fogArgs = useMemo(
    () => [theme.fog, 1600, 4800] as [string, number, number],
    [theme.fog],
  );

  return (
    <>
      <color attach="background" args={[theme.background]} />
      <fog attach="fog" args={fogArgs} />

      <ambientLight intensity={theme.ambientIntensity} color={theme.ambient} />
      <directionalLight
        position={theme.sunPosition}
        intensity={theme.sunIntensity}
        color={theme.sun}
      />
      <hemisphereLight
        intensity={night ? 0.32 : 0.55}
        color={night ? "#6e86b8" : "#f7f1e6"}
        groundColor={theme.groundHint}
      />

      <IsometricControls focusId={focusId} resetNonce={resetNonce} />

      <Suspense fallback={null}>
        <PlateauCity night={night} />
        <CityDecor night={night} />
        <LandmarkMarkers
          activeId={focusId}
          onSelect={onSelectLandmark}
          night={night}
        />
      </Suspense>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}>
        <planeGeometry args={[4000, 4000]} />
        <meshStandardMaterial color={theme.ground} roughness={1} />
      </mesh>
    </>
  );
}
