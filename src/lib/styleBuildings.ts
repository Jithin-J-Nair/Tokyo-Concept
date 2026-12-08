import {
  Box3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
} from "three";

/** Warm diorama palette — not pure white CAD. */
const PALETTE = [
  "#e8dcc8",
  "#d9c4a8",
  "#cfc6b8",
  "#b9c4c0",
  "#c8b8a4",
  "#d6cfc4",
  "#b7a894",
  "#9eaea8",
  "#e0c9b0",
  "#c2b09a",
].map((hex) => new Color(hex));

const USAGE_COLORS: Record<string, string> = {
  "411": "#d4c4a8", // office-ish
  "412": "#d4c4a8",
  "413": "#c9b8a0",
  "414": "#e2d2bc", // residential
  "415": "#e2d2bc",
  "421": "#c5b7a6",
  "422": "#b8c5c0", // commercial / retail lean cooler
  "431": "#c5b7a6",
};

const _box = new Box3();
const _color = new Color();

function hash01(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function colorForBatch(batchId: number, usage?: string) {
  if (usage && USAGE_COLORS[usage]) {
    return _color.set(USAGE_COLORS[usage]);
  }
  const idx = Math.floor(hash01(batchId + 17) * PALETTE.length);
  return _color.copy(PALETTE[idx]);
}

function getBatchTable(object: Object3D) {
  for (let c: Object3D | null = object; c; c = c.parent) {
    // b3dm batch tables hang on an ancestor, not the mesh
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((c as any).batchTable) return (c as any).batchTable;
  }
  return null;
}

/** Tint PLATEAU meshes so the city reads as a warm model, not white CAD. */
export function styleBuildings(root: Object3D, night: boolean) {
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;

    mesh.frustumCulled = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      const m = mat as MeshStandardMaterial;
      if (!m?.isMeshStandardMaterial) continue;
      m.side = DoubleSide;
      m.metalness = 0.05;
      m.roughness = 0.82;
      m.vertexColors = true;
      if (night) {
        m.emissive.set("#1a2233");
        m.emissiveIntensity = 0.35;
      } else {
        m.emissive.set("#000000");
        m.emissiveIntensity = 0;
      }
      m.needsUpdate = true;
    }

    const position = mesh.geometry.getAttribute("position");
    if (!position) return;

    const batchAttr = mesh.geometry.getAttribute("_batchid");
    const colors = new Float32Array(position.count * 3);
    const batchTable = getBatchTable(mesh);
    const usages: string[] | null = batchTable?.getPropertyArray?.("bldg:usage") ?? null;

    if (batchAttr) {
      for (let i = 0; i < position.count; i++) {
        const id = Math.round(batchAttr.getX(i));
        const usage = usages?.[id];
        colorForBatch(id, usage != null ? String(usage) : undefined);
        colors[i * 3] = _color.r;
        colors[i * 3 + 1] = _color.g;
        colors[i * 3 + 2] = _color.b;
      }
    } else {
      _box.setFromObject(mesh);
      const h = Math.max(1, _box.max.y - _box.min.y);
      const idx = Math.min(PALETTE.length - 1, Math.floor(h / 25));
      _color.copy(PALETTE[idx]);
      for (let i = 0; i < position.count; i++) {
        colors[i * 3] = _color.r;
        colors[i * 3 + 1] = _color.g;
        colors[i * 3 + 2] = _color.b;
      }
    }

    mesh.geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  });
}
