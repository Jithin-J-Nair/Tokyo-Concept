"use client";

import { useCallback, useState } from "react";
import { IllustratedMap } from "./IllustratedMap";
import { MapUI } from "./MapUI";

export function MapExplorer() {
  const [focusId, setFocusId] = useState<string | null>(null);
  const [resetNonce, setResetNonce] = useState(0);

  const onReset = useCallback(() => {
    setFocusId(null);
    setResetNonce((n) => n + 1);
  }, []);

  return (
    <div className="explorer-shell">
      <IllustratedMap focusId={focusId} resetNonce={resetNonce} />
      <MapUI
        focusId={focusId}
        onFocus={setFocusId}
        onReset={onReset}
      />
    </div>
  );
}
