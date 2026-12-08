/** OpenAI-compatible Arena gateway for image redraw. */
export const ARENA_BASE_URL = "https://api.arena.ai/v1";

/** Override with ARENA_IMAGE_MODEL if your workspace uses a different id. */
export const DEFAULT_ARENA_IMAGE_MODEL = "gpt-image-1";

export const ILLUSTRATE_PROMPT = [
  "Redraw this exact isometric aerial city view as a clean illustrated map,",
  "Small SF / hand-painted style: flat colors, soft shadows, clear roofs and streets.",
  "Keep every building, road, and landmark in the same place and proportions.",
  "No photoreal textures, no people faces, no text labels, no watermark.",
].join(" ");
