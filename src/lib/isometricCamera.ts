/**
 * Small SF camera (from smallsf.com/about):
 * orthographic, tilts down 45°, looks southwest (camera from the northeast).
 *
 * Local mesh frame after ReorientationPlugin: +X west, +Y up, +Z north.
 */

export const ISOMETRIC = {
  azimuthDeg: 45,
  /** Small SF: "The view tilts down 45°" */
  elevationDeg: 45,
} as const;

/**
 * Offset from look-at → camera for Small SF 45° pitch.
 * Equal east & north; up = east * √2 so elevation = 45°.
 * `distance` is along the view ray (camera to target).
 */
export function isometricOffsetFromTarget(
  distance: number,
): [number, number, number] {
  // Direction from target to camera (NE + up): normalize (-1, √2, 1) in local x,y,z
  // |v| = sqrt(1+2+1)=2 → unit = (-0.5, √2/2, 0.5)
  const ux = -0.5;
  const uy = Math.SQRT1_2; // √2/2
  const uz = 0.5;
  return [distance * ux, distance * uy, distance * uz];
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
 * Orthographic half-extent for a ground square under 45° tilt,
 * plus optional height pad so rooftops stay in frame.
 */
export function isometricOrthoHalfExtent(
  groundMeters: number,
  maxBuildingM = 0,
) {
  const elev = Math.PI / 4; // 45°
  const groundHalf = (groundMeters / 2) * Math.cos(elev);
  const heightPad = maxBuildingM * Math.sin(elev);
  return groundHalf + heightPad;
}
