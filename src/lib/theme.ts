export type DayMode = "day" | "night";

export const THEMES = {
  day: {
    background: "#b9c9d8",
    fog: "#b9c9d8",
    ambient: "#dfe7ef",
    ambientIntensity: 1.05,
    sun: "#fff1d6",
    sunIntensity: 1.8,
    sunPosition: [400, 550, 200] as [number, number, number],
    groundHint: "#6d7583",
  },
  night: {
    background: "#0b1020",
    fog: "#0b1020",
    ambient: "#4a5a7a",
    ambientIntensity: 0.45,
    sun: "#9bb6ff",
    sunIntensity: 0.55,
    sunPosition: [-300, 280, -100] as [number, number, number],
    groundHint: "#1a2030",
  },
} as const;
