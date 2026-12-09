import { NextResponse } from "next/server";

/**
 * Same-origin Maps key for Photorealistic 3D Tiles.
 * Restrict the key by HTTP referrer in Google Cloud Console.
 * Requires Sec-Fetch-Site (missing header → 403) so bare curl cannot mint it.
 */
export async function GET(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site !== "same-origin" && site !== "none") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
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
