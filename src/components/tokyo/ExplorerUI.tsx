"use client";

import { LANDMARKS } from "@/lib/landmarks";
import type { DayMode } from "@/lib/theme";

type ExplorerUIProps = {
  mode: DayMode;
  onToggleMode: () => void;
  focusId: string | null;
  onFocus: (id: string) => void;
  onReset: () => void;
  hoverName: string | null;
  loading: boolean;
  error: string | null;
};

export function ExplorerUI({
  mode,
  onToggleMode,
  focusId,
  onFocus,
  onReset,
  hoverName,
  loading,
  error,
}: ExplorerUIProps) {
  const active = LANDMARKS.find((l) => l.id === focusId) ?? null;

  return (
    <div className="ui-layer">
      <header className="brand-block">
        <p className="brand">Small Tokyo</p>
        <h1>An illustrated live map of the city</h1>
        <p className="lede">
          Drag to pan. Scroll to zoom. Tap a landmark to fly in.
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
        {loading && <p>Loading Tokyo mesh…</p>}
        {error && <p className="error">{error}</p>}
        {!loading && !error && (
          <>
            <p className="kicker">{hoverName ?? "Explore the grid"}</p>
            {active ? (
              <>
                <h2>{active.name}</h2>
                <p>{active.blurb}</p>
              </>
            ) : (
              <p>Hover buildings for a highlight. Landmarks sit above the skyline.</p>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
