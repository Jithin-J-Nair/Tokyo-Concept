export type DayMode = "day" | "night";

export const THEMES = {
  day: {
    background: "#a8c0d4",
    fog: "#a8c0d4",
    ambient: "#e8eef4",
    ambientIntensity: 0.55,
    sun: "#fff4df",
    sunIntensity: 0.9,
    sunPosition: [420, 560, 240] as [number, number, number],
    groundHint: "#6d7583",
  },
  night: {
    background: "#0b1020",
    fog: "#0b1020",
    ambient: "#3a4a66",
    ambientIntensity: 0.35,
    sun: "#9bb6ff",
    sunIntensity: 0.4,
    sunPosition: [-300, 280, -100] as [number, number, number],
    groundHint: "#1a2030",
  },
} as const;
