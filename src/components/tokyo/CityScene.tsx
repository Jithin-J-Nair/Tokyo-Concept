"use client";

import { Suspense, useMemo } from "react";
import { PlateauCity } from "./PlateauCity";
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
    () => [theme.fog, 1800, 5500] as [string, number, number],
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
        intensity={night ? 0.28 : 0.5}
        color={night ? "#6e86b8" : "#f0f4f8"}
        groundColor={theme.groundHint}
      />

      <IsometricControls focusId={focusId} resetNonce={resetNonce} />

      <Suspense fallback={null}>
        <PlateauCity />
        <LandmarkMarkers
          activeId={focusId}
          onSelect={onSelectLandmark}
          night={night}
        />
      </Suspense>

      {/* Ground plane so empty roads aren't a void while tiles stream in */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]} receiveShadow>
        <planeGeometry args={[4000, 4000]} />
        <meshStandardMaterial
          color={night ? "#121824" : "#3a4250"}
          roughness={1}
        />
      </mesh>
    </>
  );
}
