"use client";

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
          <group
            key={landmark.id}
            position={landmark.position}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(landmark.id);
            }}
          >
            <mesh position={[0, 0.2, 0]}>
              <sphereGeometry args={[0.7, 16, 16]} />
              <meshStandardMaterial
                color={active ? "#ffb45a" : night ? "#7eb6ff" : "#1f6feb"}
                emissive={active ? "#ff8a2a" : night ? "#3a6db5" : "#1f6feb"}
                emissiveIntensity={active ? 1.5 : 0.85}
              />
            </mesh>
            <mesh position={[0, -1.1, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 2.2, 8]} />
              <meshStandardMaterial
                color={active ? "#ffb45a" : night ? "#9ec4ff" : "#2f6fed"}
                emissive={active ? "#ff8a2a" : "#1f6feb"}
                emissiveIntensity={0.4}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
