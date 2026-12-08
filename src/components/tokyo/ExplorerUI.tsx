"use client";

import { LANDMARKS } from "@/lib/tokyo";
import type { DayMode } from "@/lib/theme";

type ExplorerUIProps = {
  mode: DayMode;
  onToggleMode: () => void;
  focusId: string | null;
  onFocus: (id: string) => void;
  onReset: () => void;
  mapsError: string | null;
  arenaReady: boolean;
  paintBusy: boolean;
  paintError: string | null;
  painted: boolean;
  onPaint: () => void;
  onClearPaint: () => void;
};

export function ExplorerUI({
  mode,
  onToggleMode,
  focusId,
  onFocus,
  onReset,
  mapsError,
  arenaReady,
  paintBusy,
  paintError,
  painted,
  onPaint,
  onClearPaint,
}: ExplorerUIProps) {
  const active = LANDMARKS.find((l) => l.id === focusId) ?? null;

  return (
    <div className="ui-layer">
      <header className="brand-block">
        <p className="brand">Small Tokyo</p>
        <h1>Shibuya — real Google mesh → illustration</h1>
        <p className="lede">
          Explore the actual Photorealistic 3D city, then Paint this view to
          redraw that exact frame as an illustration (buildings stay put).
        </p>
      </header>

      <div className="controls">
        <button type="button" className="chip" onClick={onToggleMode}>
          {mode === "day" ? "Switch to night" : "Switch to day"}
        </button>
        <button type="button" className="chip chip-ghost" onClick={onReset}>
          Reset view
        </button>
        {painted ? (
          <button type="button" className="chip" onClick={onClearPaint}>
            Back to 3D
          </button>
        ) : (
          <button
            type="button"
            className="chip chip-accent"
            onClick={onPaint}
            disabled={paintBusy || !arenaReady}
            title={
              arenaReady
                ? "Illustrate this exact Google frame"
                : "Needs ARENA_API_KEY for image edit"
            }
          >
            {paintBusy ? "Painting…" : "Paint this view"}
          </button>
        )}
      </div>

      <nav className="landmark-rail" aria-label="Landmarks">
        {LANDMARKS.map((landmark) => (
          <button
            key={landmark.id}
            type="button"
            className={`rail-item ${focusId === landmark.id ? "is-active" : ""}`}
            onClick={() => onFocus(landmark.id)}
          >
            <span>{landmark.name}</span>
          </button>
        ))}
      </nav>

      <aside className="status-panel" aria-live="polite">
        {mapsError ? (
          <>
            <p className="kicker">Maps key</p>
            <p className="error">{mapsError}</p>
            <p>
              Enable <strong>Map Tiles API</strong> on the Google key used by
              this app.
            </p>
          </>
        ) : paintError ? (
          <>
            <p className="kicker">Illustration</p>
            <p className="error">{paintError}</p>
            <p>
              Paint uses Arena <code>/images/edits</code> on the Google capture
              so layout stays real. Check the key can call that model.
            </p>
          </>
        ) : painted ? (
          <>
            <p className="kicker">Illustrated</p>
            <p>
              This is a redraw of the Google frame you were looking at — same
              buildings and streets, painted.
            </p>
          </>
        ) : active ? (
          <>
            <p className="kicker">Landmark</p>
            <h2>{active.name}</h2>
            <p>{active.blurb}</p>
          </>
        ) : (
          <>
            <p className="kicker">How it works</p>
            <p>
              1) Real Google Photorealistic mesh. 2) Paint runs image-edit on
              that capture (not inventing new buildings). Same idea as Small SF.
            </p>
          </>
        )}
        <p className="credit">
          Map data © Google · Photorealistic 3D Tiles · Illustrate via Arena
        </p>
      </aside>
    </div>
  );
}
