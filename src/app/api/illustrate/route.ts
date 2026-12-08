import { NextResponse } from "next/server";
import {
  ARENA_BASE_URL,
  DEFAULT_ARENA_IMAGE_MODEL,
  ILLUSTRATE_PROMPT,
} from "@/lib/arena";

function forbidCrossSite(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  return null;
}

function arenaKey() {
  return process.env.ARENA_API_KEY || "";
}

function arenaModel() {
  return process.env.ARENA_IMAGE_MODEL || DEFAULT_ARENA_IMAGE_MODEL;
}

/** Ready check — never returns the key. */
export async function GET(request: Request) {
  const blocked = forbidCrossSite(request);
  if (blocked) return blocked;

  const key = arenaKey();
  if (!key) {
    return NextResponse.json({
      ready: false,
      error: "Missing ARENA_API_KEY. Add it in Cursor secrets to paint the view.",
    });
  }
  return NextResponse.json({ ready: true, model: arenaModel() });
}

type Body = {
  image?: string;
  prompt?: string;
};

/**
 * Redraw a captured map frame via Arena /v1/images/edits (OpenAI-compatible).
 * Falls back to /v1/images/generations if edits is unavailable.
 */
export async function POST(request: Request) {
  const blocked = forbidCrossSite(request);
  if (blocked) return blocked;

  const key = arenaKey();
  if (!key) {
    return NextResponse.json(
      {
        error:
          "Missing ARENA_API_KEY. Add it in Cursor secrets to paint the view.",
      },
      { status: 503 },
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const dataUrl = body.image;
  if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) {
    return NextResponse.json(
      { error: "Expected image as a data URL" },
      { status: 400 },
    );
  }

  const prompt =
    typeof body.prompt === "string" && body.prompt.trim()
      ? body.prompt.trim()
      : ILLUSTRATE_PROMPT;
  const model = arenaModel();

  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) {
    return NextResponse.json(
      { error: "Unsupported image data URL" },
      { status: 400 },
    );
  }
  const mime = match[1];
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.byteLength > 8_000_000) {
    return NextResponse.json(
      { error: "Image too large (max 8MB)" },
      { status: 413 },
    );
  }

  const ext = mime.includes("png") ? "png" : "jpg";
  const file = new File([buffer], `tokyo-view.${ext}`, { type: mime });

  // Prefer image edit so layout stays tied to the capture
  const editForm = new FormData();
  editForm.append("model", model);
  editForm.append("prompt", prompt);
  editForm.append("image", file);
  editForm.append("n", "1");

  let arenaRes = await fetch(`${ARENA_BASE_URL}/images/edits`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: editForm,
  });

  if (!arenaRes.ok && (arenaRes.status === 404 || arenaRes.status === 405)) {
    // Some gateways only expose text-to-image
    arenaRes = await fetch(`${ARENA_BASE_URL}/images/generations`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        prompt: `${prompt}\n\n(Based on an isometric Tokyo city capture.)`,
        n: 1,
        size: "1024x1024",
      }),
    });
  }

  const raw = await arenaRes.text();
  let parsed: {
    data?: Array<{ b64_json?: string; url?: string }>;
    error?: { message?: string };
  } = {};
  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    /* keep empty */
  }

  if (!arenaRes.ok) {
    const message =
      parsed.error?.message ||
      raw.slice(0, 240) ||
      `Arena image request failed (${arenaRes.status})`;
    return NextResponse.json(
      { error: message },
      { status: arenaRes.status >= 400 ? arenaRes.status : 502 },
    );
  }

  const first = parsed.data?.[0];
  if (first?.b64_json) {
    return NextResponse.json({
      image: `data:image/png;base64,${first.b64_json}`,
    });
  }
  if (first?.url) {
    return NextResponse.json({ image: first.url });
  }

  return NextResponse.json(
    { error: "Arena returned no image data" },
    { status: 502 },
  );
}
