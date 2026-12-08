"use client";

import { MAP_LANDMARKS } from "@/lib/tileGrid";

type MapUIProps = {
  focusId: string | null;
  onFocus: (id: string) => void;
  onReset: () => void;
};

export function MapUI({ focusId, onFocus, onReset }: MapUIProps) {
  const active = MAP_LANDMARKS.find((l) => l.id === focusId) ?? null;

  return (
    <div className="ui-layer">
      <header className="brand-block">
        <p className="brand">Small Tokyo</p>
        <h1>Shibuya — illustrated tile map</h1>
        <p className="lede">
          Static baked tiles (not live 3D), stitched like Small SF. Drag to pan,
          scroll to zoom.
        </p>
      </header>

      <div className="controls">
        <button type="button" className="chip chip-ghost" onClick={onReset}>
          Reset view
        </button>
      </div>

      <nav className="landmark-rail" aria-label="Landmarks">
        {MAP_LANDMARKS.map((landmark) => (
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
        {active ? (
          <>
            <p className="kicker">Landmark</p>
            <h2>{active.name}</h2>
            <p>{active.blurb}</p>
          </>
        ) : (
          <>
            <p className="kicker">Shibuya slice</p>
            <p>
              4×4 illustrated tiles around the scramble, generated with free
              Pollinations (Flux). Not photoreal Google mesh — a painted map you
              explore offline.
            </p>
          </>
        )}
        <p className="credit">
          Illustrations via pollinations.ai · Inspired by Small SF
        </p>
      </aside>
    </div>
  );
}
