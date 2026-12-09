/**
 * True isometric camera (no perspective foreshortening).
 *
 * Azimuth 45°, elevation asin(1/√3) ≈ 35.264° (same as atan(1/√2)).
 * Local mesh frame after ReorientationPlugin: +X west, +Y up, +Z north.
 * Camera sits northeast of the look-at, looking southwest.
 */

export const ISOMETRIC = {
  azimuthDeg: 45,
  /** ≈ 35.264264… */
  elevationDeg: (Math.asin(1 / Math.sqrt(3)) * 180) / Math.PI,
} as const;

const SQRT3 = Math.sqrt(3);

/**
 * Offset from look-at → camera for classic isometric.
 * Equal |east|, |north|, |up| components → elevation atan(1/√2).
 * `distance` is along the view ray (camera to target).
 */
export function isometricOffsetFromTarget(
  distance: number,
): [number, number, number] {
  const s = distance / SQRT3;
  // east=+s, north=+s, up=+s → local (-s, +s, +s)
  return [-s, s, s];
}

export function isometricCameraPose(
  targetX: number,
  targetY: number,
  targetZ: number,
  distance: number,
) {
  const [ox, oy, oz] = isometricOffsetFromTarget(distance);
  return {
    position: [targetX + ox, targetY + oy, targetZ + oz] as [
      number,
      number,
      number,
    ],
    target: [targetX, targetY, targetZ] as [number, number, number],
  };
}

/**
 * Orthographic half-extent (view-plane metres) so a ground square of
 * side `groundMeters` fills the frame under this isometric tilt,
 * plus room for tall buildings so rooftops are not clipped (Small SF).
 */
export function isometricOrthoHalfExtent(
  groundMeters: number,
  maxBuildingM = 0,
) {
  const elev = Math.atan(1 / Math.SQRT2);
  const groundHalf = (groundMeters / 2) * Math.cos(elev);
  // Building height projects into the view plane under this elevation.
  const heightPad = maxBuildingM * Math.sin(elev);
  return groundHalf + heightPad;
}
