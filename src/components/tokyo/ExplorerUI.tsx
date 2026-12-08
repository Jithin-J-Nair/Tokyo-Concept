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
        <h1>Tokyo — locked isometric map</h1>
        <p className="lede">
          Pan stays inside Tokyo. Paint this view sends the frame through Arena
          for a Small SF–style illustration.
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
                ? "Redraw this frame with Arena"
                : "Add ARENA_API_KEY to enable painting"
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
              Confirm the <strong>small-tokyo</strong> publish, then open the app
              from the preview pill. Enable <strong>Map Tiles API</strong> on
              that Google key.
            </p>
          </>
        ) : paintError ? (
          <>
            <p className="kicker">Arena paint</p>
            <p className="error">{paintError}</p>
            <p>
              Check that <code>ARENA_API_KEY</code> can call image models on{" "}
              <code>api.arena.ai</code>, and that the model id matches your
              workspace.
            </p>
          </>
        ) : painted ? (
          <>
            <p className="kicker">Illustrated</p>
            <p>
              Arena redraw of the current frame. Pan the 3D map, then paint again
              for a new tile.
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
            <p className="kicker">Tokyo</p>
            <p>
              Camera and tile loads stay in Tokyo.{" "}
              {arenaReady
                ? "Arena is ready — paint any frame for the illustrated look."
                : "Add ARENA_API_KEY to unlock Paint this view."}
            </p>
          </>
        )}
        <p className="credit">
          Map data © Google · Photorealistic 3D Tiles · Illustration via Arena
        </p>
      </aside>
    </div>
  );
}
