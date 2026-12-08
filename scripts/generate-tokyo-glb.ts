/**
 * Builds a stand-in Tokyo city GLB for local/dev until the real Blender export
 * is dropped into public/tokyo.glb.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// GLTFExporter still expects browser FileReader in Node.
if (typeof globalThis.FileReader === "undefined") {
  class NodeFileReader {
    result: ArrayBuffer | null = null;
    onloadend: ((ev: ProgressEvent<FileReader>) => void) | null = null;
    onerror: ((ev: ProgressEvent<FileReader>) => void) | null = null;

    readAsArrayBuffer(blob: Blob) {
      blob
        .arrayBuffer()
        .then((buffer) => {
          this.result = buffer;
          this.onloadend?.({ target: this } as ProgressEvent<FileReader>);
        })
        .catch(() => {
          this.onerror?.({ target: this } as ProgressEvent<FileReader>);
        });
    }
  }
  // @ts-expect-error Node polyfill for three GLTFExporter
  globalThis.FileReader = NodeFileReader;
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function boxAt(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  y = 0,
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y + h / 2, z);
  return g;
}

function buildCity() {
  const rand = seeded(20261208);
  const buildingGeos: THREE.BufferGeometry[] = [];
  const roadGeos: THREE.BufferGeometry[] = [];
  const landmarkGeos: THREE.BufferGeometry[] = [];

  const ground = new THREE.PlaneGeometry(120, 120);
  ground.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(
    ground,
    new THREE.MeshStandardMaterial({ color: "#3d4450", roughness: 1 }),
  );
  groundMesh.name = "ground";

  for (let x = -50; x <= 50; x += 4) {
    roadGeos.push(boxAt(x, 0, 1.1, 0.04, 120, 0.02));
  }
  for (let z = -50; z <= 50; z += 4) {
    roadGeos.push(boxAt(0, z, 120, 0.04, 1.1, 0.02));
  }

  for (let gx = -11; gx <= 11; gx++) {
    for (let gz = -11; gz <= 11; gz++) {
      if (Math.abs(gx) < 1 && Math.abs(gz) < 1) continue;
      const cx = gx * 4;
      const cz = gz * 4;
      const density = 0.55 + 0.35 * Math.exp(-(cx * cx + cz * cz) / 1800);
      if (rand() > density) continue;
      const w = 1.2 + rand() * 1.8;
      const d = 1.2 + rand() * 1.8;
      const h = 1.5 + rand() * rand() * 18;
      buildingGeos.push(boxAt(cx + (rand() - 0.5), cz + (rand() - 0.5), w, h, d));
    }
  }

  // Tokyo Tower (approximate) — south-central
  landmarkGeos.push(boxAt(-8, 18, 1.2, 22, 1.2));
  landmarkGeos.push(boxAt(-8, 18, 2.4, 1.2, 2.4, 10));
  landmarkGeos.push(boxAt(-8, 18, 0.35, 6, 0.35, 22));

  // Shibuya Crossing plaza + mid-rises
  landmarkGeos.push(boxAt(-22, -16, 6, 0.2, 6, 0.05));
  for (const [ox, oz, h] of [
    [-25, -13, 14],
    [-19, -13, 16],
    [-25, -19, 12],
    [-19, -19, 18],
  ] as const) {
    landmarkGeos.push(boxAt(ox, oz, 2.2, h, 2.2));
  }

  // Skytree — northeast tall needle
  landmarkGeos.push(boxAt(26, -22, 2, 34, 2));
  landmarkGeos.push(boxAt(26, -22, 3.2, 1.5, 3.2, 20));
  landmarkGeos.push(boxAt(26, -22, 0.45, 10, 0.45, 34));

  const buildings = new THREE.Mesh(
    mergeGeometries(buildingGeos, false)!,
    new THREE.MeshStandardMaterial({ color: "#c4c8ce", roughness: 0.85, metalness: 0.05 }),
  );
  buildings.name = "buildings";

  const roads = new THREE.Mesh(
    mergeGeometries(roadGeos, false)!,
    new THREE.MeshStandardMaterial({ color: "#2a2e36", roughness: 1 }),
  );
  roads.name = "roads";

  const landmarks = new THREE.Mesh(
    mergeGeometries(landmarkGeos, false)!,
    new THREE.MeshStandardMaterial({ color: "#e8a07a", roughness: 0.55, metalness: 0.2 }),
  );
  landmarks.name = "landmarks";

  const root = new THREE.Group();
  root.name = "TokyoCity";
  root.add(groundMesh, roads, buildings, landmarks);
  return root;
}

async function exportGlb(root: THREE.Object3D): Promise<ArrayBuffer> {
  const exporter = new GLTFExporter();
  return new Promise((resolvePromise, reject) => {
    exporter.parse(
      root,
      (result) => {
        if (result instanceof ArrayBuffer) resolvePromise(result);
        else reject(new Error("Expected binary GLB"));
      },
      (err) => reject(err),
      { binary: true },
    );
  });
}

async function main() {
  const root = buildCity();
  const buffer = await exportGlb(root);
  const out = resolve(process.cwd(), "public/tokyo.glb");
  writeFileSync(out, Buffer.from(buffer));
  console.log(`Wrote ${out} (${(buffer.byteLength / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
