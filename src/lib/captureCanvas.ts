/** Downscale the WebGL canvas to a JPEG data URL for Arena redraw. */
export function captureMapFrame(
  canvas: HTMLCanvasElement,
  maxEdge = 1024,
): string {
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h) {
    throw new Error("Map canvas is empty — wait for tiles to load.");
  }

  const scale = Math.min(1, maxEdge / Math.max(w, h));
  const outW = Math.max(1, Math.round(w * scale));
  const outH = Math.max(1, Math.round(h * scale));

  const off = document.createElement("canvas");
  off.width = outW;
  off.height = outH;
  const ctx = off.getContext("2d");
  if (!ctx) throw new Error("Could not create capture canvas.");
  ctx.drawImage(canvas, 0, 0, outW, outH);
  return off.toDataURL("image/jpeg", 0.88);
}
