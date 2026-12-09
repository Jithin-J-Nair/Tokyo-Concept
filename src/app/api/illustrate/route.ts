import { NextResponse } from "next/server";
import {
  ARENA_BASE_URL,
  DEFAULT_ARENA_IMAGE_MODEL,
  ILLUSTRATE_PROMPT,
} from "@/lib/arena";

/** Off unless ILLUSTRATE_ENABLED=1 — keep off while Public. */
function illustrateEnabled() {
  return process.env.ILLUSTRATE_ENABLED === "1";
}

function forbidCrossSite(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site !== "same-origin") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  return null;
}

/** Tiny in-memory rate limit (per isolate): 3 posts / 10 minutes. */
const buckets = new Map<string, { n: number; reset: number }>();
function rateLimited(ip: string) {
  const now = Date.now();
  const slot = buckets.get(ip);
  if (!slot || now > slot.reset) {
    buckets.set(ip, { n: 1, reset: now + 10 * 60_000 });
    return false;
  }
  slot.n += 1;
  return slot.n > 3;
}

function arenaKey() {
  return process.env.ARENA_API_KEY || "";
}

function arenaModel() {
  return process.env.ARENA_IMAGE_MODEL || DEFAULT_ARENA_IMAGE_MODEL;
}

export async function GET(request: Request) {
  const blocked = forbidCrossSite(request);
  if (blocked) return blocked;
  if (!illustrateEnabled()) {
    return NextResponse.json({
      ready: false,
      error: "Illustration disabled (ILLUSTRATE_ENABLED≠1).",
    });
  }
  const key = arenaKey();
  if (!key) {
    return NextResponse.json({
      ready: false,
      error: "Missing ARENA_API_KEY for illustration.",
    });
  }
  return NextResponse.json({ ready: true, model: arenaModel() });
}

export async function POST(request: Request) {
  const blocked = forbidCrossSite(request);
  if (blocked) return blocked;

  if (!illustrateEnabled()) {
    return NextResponse.json(
      { error: "Illustration disabled (ILLUSTRATE_ENABLED≠1)." },
      { status: 403 },
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "rate limit" }, { status: 429 });
  }

  const key = arenaKey();
  if (!key) {
    return NextResponse.json(
      { error: "Missing ARENA_API_KEY for illustration." },
      { status: 503 },
    );
  }

  let body: { image?: string; prompt?: string };
  try {
    body = (await request.json()) as { image?: string; prompt?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const dataUrl = body.image;
  if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) {
    return NextResponse.json(
      { error: "Expected Google frame as a data URL" },
      { status: 400 },
    );
  }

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
    return NextResponse.json({ error: "Image too large" }, { status: 413 });
  }

  const prompt =
    typeof body.prompt === "string" && body.prompt.trim()
      ? body.prompt.trim()
      : ILLUSTRATE_PROMPT;
  const model = arenaModel();
  const ext = mime.includes("png") ? "png" : "jpg";
  const file = new File([buffer], `shibuya-google.${ext}`, { type: mime });

  const form = new FormData();
  form.append("model", model);
  form.append("prompt", prompt);
  form.append("image", file);
  form.append("n", "1");

  const arenaRes = await fetch(`${ARENA_BASE_URL}/images/edits`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });

  const raw = await arenaRes.text();
  let parsed: {
    data?: Array<{ b64_json?: string; url?: string }>;
    error?: { message?: string };
  } = {};
  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    /* keep */
  }

  if (!arenaRes.ok) {
    return NextResponse.json(
      {
        error:
          parsed.error?.message ||
          raw.slice(0, 280) ||
          `Arena image edit failed (${arenaRes.status})`,
      },
      { status: arenaRes.status >= 400 ? arenaRes.status : 502 },
    );
  }

  const first = parsed.data?.[0];
  if (first?.b64_json) {
    return NextResponse.json({
      image: `data:image/png;base64,${first.b64_json}`,
    });
  }
  if (first?.url && /^https:\/\//i.test(first.url)) {
    return NextResponse.json({ image: first.url });
  }

  return NextResponse.json(
    { error: "Arena returned no image data from edit" },
    { status: 502 },
  );
}
