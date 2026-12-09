/**
 * Device-aware Google Photorealistic / Three.js budgets.
 * Sourced from threejs-aaa-graphics-builder technical-art starting contracts.
 */

export type TilesPerfBudget = {
  mobile: boolean;
  /** Higher = coarser tiles, faster first paint */
  initialErrorTarget: number;
  /** After settle — sharper city */
  detailErrorTarget: number;
  settleMs: number;
  dpr: [number, number];
  cacheMinBytes: number;
  cacheMaxBytes: number;
  downloadJobs: number;
  parseJobs: number;
};

export function detectTilesPerfBudget(
  ua = typeof navigator !== "undefined" ? navigator.userAgent : "",
  cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4,
): TilesPerfBudget {
  const mobile =
    /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || cores <= 4;

  if (mobile) {
    return {
      mobile: true,
      initialErrorTarget: 16,
      detailErrorTarget: 8,
      settleMs: 1800,
      dpr: [1, 1.25],
      cacheMinBytes: 8e7,
      cacheMaxBytes: 2.5e8,
      downloadJobs: 10,
      parseJobs: 4,
    };
  }

  return {
    mobile: false,
    initialErrorTarget: 12,
    detailErrorTarget: 6,
    settleMs: 2200,
    dpr: [1, 1.5],
    cacheMinBytes: 1.5e8,
    cacheMaxBytes: 6e8,
    downloadJobs: 24,
    parseJobs: 8,
  };
}
