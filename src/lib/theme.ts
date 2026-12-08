export type DayMode = "day" | "night";

export const THEMES = {
  day: {
    background: "#b9c9d8",
    fog: "#b9c9d8",
    ambient: "#dfe7ef",
    ambientIntensity: 0.75,
    sun: "#fff1d6",
    sunIntensity: 1.35,
    sunPosition: [40, 55, 20] as [number, number, number],
    groundHint: "#6d7583",
  },
  night: {
    background: "#0b1020",
    fog: "#0b1020",
    ambient: "#4a5a7a",
    ambientIntensity: 0.35,
    sun: "#9bb6ff",
    sunIntensity: 0.45,
    sunPosition: [-30, 28, -10] as [number, number, number],
    groundHint: "#1a2030",
  },
} as const;
