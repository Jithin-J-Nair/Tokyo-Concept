"use client";

import { Suspense, useMemo } from "react";
import { Bvh, ContactShadows, Environment } from "@react-three/drei";
import { CityModel } from "./CityModel";
import { IsometricControls } from "./IsometricControls";
import { LandmarkMarkers } from "./LandmarkMarkers";
import { THEMES, type DayMode } from "@/lib/theme";

type CitySceneProps = {
  mode: DayMode;
  focusId: string | null;
  onHoverName: (name: string | null) => void;
  onSelectLandmark: (id: string) => void;
};

export function CityScene({ mode, focusId, onHoverName, onSelectLandmark }: CitySceneProps) {
  const theme = THEMES[mode];
  const night = mode === "night";
  const fogArgs = useMemo(() => [theme.fog, 90, 220] as [string, number, number], [theme.fog]);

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
        intensity={night ? 0.25 : 0.45}
        color={night ? "#6e86b8" : "#f0f4f8"}
        groundColor={theme.groundHint}
      />

      <IsometricControls focusId={focusId} />

      <Suspense fallback={null}>
        <Bvh firstHitOnly>
          <CityModel night={night} onHoverName={onHoverName} />
        </Bvh>
        <LandmarkMarkers
          activeId={focusId}
          onSelect={onSelectLandmark}
          night={night}
        />
        {!night && (
          <ContactShadows
            position={[0, 0.01, 0]}
            opacity={0.35}
            scale={140}
            blur={2.4}
            far={40}
          />
        )}
        <Environment preset={night ? "night" : "city"} />
      </Suspense>
    </>
  );
}
