export type DayMode = "day" | "night";

export const THEMES = {
  day: {
    background: "#b9c8d6",
    fog: "#b9c8d6",
    ambient: "#f4eee6",
    ambientIntensity: 0.62,
    sun: "#ffe2b8",
    sunIntensity: 0.72,
    sunPosition: [420, 560, 240] as [number, number, number],
    groundHint: "#8a9188",
  },
  night: {
    background: "#0f1524",
    fog: "#0f1524",
    ambient: "#3e4e6c",
    ambientIntensity: 0.4,
    sun: "#9bb6ff",
    sunIntensity: 0.32,
    sunPosition: [-300, 280, -100] as [number, number, number],
    groundHint: "#1a2030",
  },
} as const;
