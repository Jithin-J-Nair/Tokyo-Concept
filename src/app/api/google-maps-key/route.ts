import { NextResponse } from "next/server";

/**
 * Exposes the Maps key to the same-origin client for Photorealistic 3D Tiles.
 * Restrict this key by HTTP referrer / API in Google Cloud Console.
 */
export async function GET(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  // Prefer MAP (user-named secret), fall back to GOOGLE_MAPS_API_KEY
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
