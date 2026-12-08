export type DayMode = "day" | "night";

export const THEMES = {
  day: {
    background: "#c5d4e0",
    fog: "#c5d4e0",
    ambient: "#f2ebe1",
    ambientIntensity: 0.72,
    sun: "#ffe8c8",
    sunIntensity: 0.55,
    sunPosition: [420, 560, 240] as [number, number, number],
    groundHint: "#8a9188",
  },
  night: {
    background: "#12182a",
    fog: "#12182a",
    ambient: "#4a5a78",
    ambientIntensity: 0.45,
    sun: "#9bb6ff",
    sunIntensity: 0.28,
    sunPosition: [-300, 280, -100] as [number, number, number],
    groundHint: "#1a2030",
  },
} as const;
