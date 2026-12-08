export type DayMode = "day" | "night";

export const THEMES = {
  day: {
    background: "#c9d6c8",
    fog: "#c9d6c8",
    ambient: "#f2ebe0",
    ambientIntensity: 1.15,
    sun: "#ffe2b0",
    sunIntensity: 1.9,
    sunPosition: [420, 560, 240] as [number, number, number],
    groundHint: "#7a8a6e",
    ground: "#3f4a42",
  },
  night: {
    background: "#0c1220",
    fog: "#0c1220",
    ambient: "#4a5a7a",
    ambientIntensity: 0.55,
    sun: "#9bb6ff",
    sunIntensity: 0.6,
    sunPosition: [-300, 280, -100] as [number, number, number],
    groundHint: "#1a2030",
    ground: "#10161f",
  },
} as const;
