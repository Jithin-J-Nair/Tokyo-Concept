"use client";

import { LANDMARKS } from "@/lib/tokyo";
import type { DayMode } from "@/lib/theme";

type ExplorerUIProps = {
  mode: DayMode;
  onToggleMode: () => void;
  focusId: string | null;
  onFocus: (id: string) => void;
  onReset: () => void;
};

export function ExplorerUI({
  mode,
  onToggleMode,
  focusId,
  onFocus,
  onReset,
}: ExplorerUIProps) {
  const active = LANDMARKS.find((l) => l.id === focusId) ?? null;

  return (
    <div className="ui-layer">
      <header className="brand-block">
        <p className="brand">Small Tokyo</p>
        <h1>Shibuya — isometric city map</h1>
        <p className="lede">
          Drag to pan. Scroll to zoom. Real buildings from Project PLATEAU.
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
        <p className="kicker">{active ? "Landmark" : "Shibuya-ku"}</p>
        {active ? (
          <>
            <h2>{active.name}</h2>
            <p>{active.blurb}</p>
          </>
        ) : (
          <p>
            A Small SF–style slice of Tokyo. Buildings stream in from Japan&apos;s
            open PLATEAU 3D city model — start at the scramble and explore.
          </p>
        )}
        <p className="credit">
          出典：国土交通省 PLATEAU（渋谷区 建築物モデル）
        </p>
      </aside>
    </div>
  );
}
