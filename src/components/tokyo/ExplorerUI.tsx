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
};

export function ExplorerUI({
  mode,
  onToggleMode,
  focusId,
  onFocus,
  onReset,
  mapsError,
}: ExplorerUIProps) {
  const active = LANDMARKS.find((l) => l.id === focusId) ?? null;

  return (
    <div className="ui-layer">
      <header className="brand-block">
        <p className="brand">Small Tokyo</p>
        <h1>Shibuya — Google Photorealistic 3D</h1>
        <p className="lede">
          Pan inside Tokyo only. Google photoreal mesh — Small SF illustration
          comes next (needs an image API).
        </p>
      </header>

      <div className="controls">
        <button type="button" className="chip" onClick={onToggleMode}>
          {mode === "day" ? "Switch to night" : "Switch to day"}
        </button>
        <button type="button" className="chip chip-ghost" onClick={onReset}>
          Reset view
        </button>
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
              <code>localhost</code> cannot read Cursor secrets. Confirm the{" "}
              <strong>small-tokyo</strong> publish, then open the app from the
              preview pill (not localhost). Also enable{" "}
              <strong>Map Tiles API</strong> on that Google key.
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
            <p className="kicker">Shibuya</p>
            <p>
              View is locked to Tokyo (~23 wards). Photoreal Google mesh is the
              base; the painted Small SF look needs an AI illustration pass.
            </p>
          </>
        )}
        <p className="credit">Map data © Google · Photorealistic 3D Tiles</p>
      </aside>
    </div>
  );
}
