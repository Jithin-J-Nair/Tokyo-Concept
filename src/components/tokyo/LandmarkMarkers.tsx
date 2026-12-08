"use client";

import { Html } from "@react-three/drei";
import { LANDMARKS } from "@/lib/landmarks";

type LandmarkMarkersProps = {
  activeId: string | null;
  onSelect: (id: string) => void;
  night: boolean;
};

export function LandmarkMarkers({ activeId, onSelect, night }: LandmarkMarkersProps) {
  return (
    <group>
      {LANDMARKS.map((landmark) => {
        const active = activeId === landmark.id;
        return (
          <group key={landmark.id} position={landmark.position}>
            <mesh position={[0, 0.2, 0]}>
              <sphereGeometry args={[0.55, 16, 16]} />
              <meshStandardMaterial
                color={active ? "#ffb45a" : night ? "#7eb6ff" : "#1f6feb"}
                emissive={active ? "#ff8a2a" : night ? "#3a6db5" : "#1f6feb"}
                emissiveIntensity={active ? 1.4 : 0.7}
              />
            </mesh>
            <Html center distanceFactor={60} zIndexRange={[20, 0]} style={{ pointerEvents: "auto" }}>
              <button
                type="button"
                onClick={() => onSelect(landmark.id)}
                className={`marker-pill ${active ? "is-active" : ""}`}
              >
                {landmark.name}
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
