"use client";

import { LANDMARKS, enuToLocal } from "@/lib/tokyo";

type LandmarkMarkersProps = {
  activeId: string | null;
  onSelect: (id: string) => void;
  night: boolean;
};

export function LandmarkMarkers({
  activeId,
  onSelect,
  night,
}: LandmarkMarkersProps) {
  return (
    <group>
      {LANDMARKS.map((landmark) => {
        const active = activeId === landmark.id;
        const [x, , z] = enuToLocal(landmark.east, landmark.north, 0);
        return (
          <group
            key={landmark.id}
            position={[x, landmark.pinHeight, z]}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(landmark.id);
            }}
          >
            <mesh>
              <sphereGeometry args={[6, 16, 16]} />
              <meshStandardMaterial
                color={active ? "#ffb45a" : night ? "#7eb6ff" : "#1f6feb"}
                emissive={active ? "#ff8a2a" : night ? "#3a6db5" : "#1f6feb"}
                emissiveIntensity={active ? 1.5 : 0.9}
              />
            </mesh>
            <mesh position={[0, -landmark.pinHeight / 2, 0]}>
              <cylinderGeometry args={[1.2, 1.2, landmark.pinHeight, 8]} />
              <meshStandardMaterial
                color={active ? "#ffb45a" : night ? "#9ec4ff" : "#2f6fed"}
                emissive={active ? "#ff8a2a" : "#1f6feb"}
                emissiveIntensity={0.35}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
