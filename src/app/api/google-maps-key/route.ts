import { NextResponse } from "next/server";

/**
 * Photorealistic tiles need a browser token.
 *
 * If BAKE_SECRET is set (Public / production capture mode):
 *   key is ONLY returned when x-bake-secret (or ?secret=) matches.
 *   Normal visitors and DevTools on `/` cannot obtain it.
 *
 * If BAKE_SECRET is unset (local private explorer):
 *   same-origin only (no direct URL / curl).
 */
export async function GET(request: Request) {
  const bakeSecret = process.env.BAKE_SECRET || "";
  const url = new URL(request.url);
  const provided =
    request.headers.get("x-bake-secret") || url.searchParams.get("secret") || "";

  if (bakeSecret) {
    if (provided !== bakeSecret) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  } else {
    const site = request.headers.get("sec-fetch-site");
    if (site !== "same-origin") {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  }

  const key = process.env.MAP || process.env.GOOGLE_MAPS_API_KEY || "";
  if (!key) {
    return NextResponse.json(
      {
        key: null,
        error:
          "Missing Maps key. Add a Cursor secret named MAP (or GOOGLE_MAPS_API_KEY) and enable Map Tiles API.",
      },
      { status: 503 },
    );
  }

  return NextResponse.json({ key });
}
