"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { fetchShibuyaDecor, type DecorData, type RoadSegment } from "@/lib/osmDecor";
import { buildFallbackDecor } from "@/lib/shibuyaDecorFallback";

function buildRoadGeometry(roads: RoadSegment[]) {
  const geos: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 0, 1);
  const dir = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  for (const road of roads) {
    dir.set(road.b[0] - road.a[0], 0, road.b[2] - road.a[2]);
    const len = dir.length();
    if (len < 0.5) continue;
    dir.normalize();
    mid.set(
      (road.a[0] + road.b[0]) / 2,
      0.4,
      (road.a[2] + road.b[2]) / 2,
    );
    const g = new THREE.BoxGeometry(road.width, 0.35, len);
    quat.setFromUnitVectors(up, dir);
    g.applyQuaternion(quat);
    g.translate(mid.x, mid.y, mid.z);
    geos.push(g);
  }

  if (!geos.length) return null;
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  return merged;
}

type CityDecorProps = {
  night: boolean;
};

export function CityDecor({ night }: CityDecorProps) {
  const [data, setData] = useState<DecorData>(() => buildFallbackDecor());
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    let cancelled = false;
    fetchShibuyaDecor()
      .then((d) => {
        if (!cancelled && d.roads.length > 20) setData(d);
      })
      .catch(() => {
        /* keep fallback */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const roadGeo = useMemo(() => buildRoadGeometry(data.roads), [data]);
  const trees = data.trees;

  useEffect(() => {
    if (!trunkRef.current || !canopyRef.current || !trees.length) return;
    const trunk = trunkRef.current;
    const canopy = canopyRef.current;
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(1, 1, 1);

    trees.forEach((pos, i) => {
      p.set(pos[0], pos[1] + 3.2, pos[2]);
      s.set(1.4, 1.4, 1.4);
      m.compose(p, q, s);
      trunk.setMatrixAt(i, m);

      p.set(pos[0], pos[1] + 7.2, pos[2]);
      s.set(1.6, 1.6, 1.6);
      m.compose(p, q, s);
      canopy.setMatrixAt(i, m);
    });
    trunk.count = trees.length;
    canopy.count = trees.length;
    trunk.instanceMatrix.needsUpdate = true;
    canopy.instanceMatrix.needsUpdate = true;
  }, [trees]);

  return (
    <group renderOrder={2}>
      {roadGeo && (
        <mesh geometry={roadGeo} renderOrder={2}>
          <meshStandardMaterial
            color={night ? "#2a3142" : "#5c6575"}
            roughness={1}
            metalness={0}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      )}

      {trees.length > 0 && (
        <>
          <instancedMesh
            ref={trunkRef}
            args={[undefined, undefined, Math.max(trees.length, 1)]}
            frustumCulled={false}
            renderOrder={3}
          >
            <cylinderGeometry args={[0.45, 0.65, 5.2, 6]} />
            <meshStandardMaterial color={night ? "#3a2a1c" : "#6b4a32"} />
          </instancedMesh>
          <instancedMesh
            ref={canopyRef}
            args={[undefined, undefined, Math.max(trees.length, 1)]}
            frustumCulled={false}
            renderOrder={3}
          >
            <sphereGeometry args={[3.4, 8, 8]} />
            <meshStandardMaterial
              color={night ? "#1e3a28" : "#4f9a55"}
              roughness={0.9}
              emissive={night ? "#0a1a10" : "#000000"}
              emissiveIntensity={night ? 0.15 : 0}
            />
          </instancedMesh>
        </>
      )}
    </group>
  );
}
