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

  const key = process.env.GOOGLE_MAPS_API_KEY ?? "";
  if (!key) {
    return NextResponse.json(
      {
        key: null,
        error:
          "GOOGLE_MAPS_API_KEY is not set. Bind it in Cursor secrets and ensure Map Tiles API is enabled.",
      },
      { status: 503 },
    );
  }

  return NextResponse.json({ key });
}
