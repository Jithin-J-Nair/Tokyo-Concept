/** OpenAI-compatible Arena gateway — image *edits* keep Google mesh layout. */
export const ARENA_BASE_URL = "https://api.arena.ai/v1";

export const DEFAULT_ARENA_IMAGE_MODEL = "gpt-image-1";

/**
 * Must insist on preserving the input photo’s layout — this is img2img, not
 * inventing a new city.
 */
export const ILLUSTRATE_PROMPT = [
  "Redraw this exact aerial photograph of Shibuya as a clean hand-painted illustration,",
  "Small SF style: soft flat colors, clear roofs, streets, trees and terrain.",
  "CRITICAL: keep every building, road, tree and landmark in the exact same place and shape.",
  "Do not invent new buildings or move anything. Same camera, same block layout.",
  "No text, no labels, no watermark, no people faces.",
].join(" ");
