"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import gsap from "gsap";
import {
  MAP_HEIGHT_M,
  MAP_LANDMARKS,
  MAP_WIDTH_M,
  TILE,
  tilePath,
} from "@/lib/tileGrid";

type IllustratedMapProps = {
  focusId: string | null;
  resetNonce: number;
};

type View = { x: number; y: number; scale: number };

const MIN_SCALE = 0.35;
const MAX_SCALE = 2.8;

function worldToPx(east: number, north: number) {
  // Map: +east → right, +north → up in world; CSS y grows down
  const x = ((east + MAP_WIDTH_M / 2) / MAP_WIDTH_M) * TILE.cols * TILE.sizePx;
  const y =
    ((MAP_HEIGHT_M / 2 - north) / MAP_HEIGHT_M) * TILE.rows * TILE.sizePx;
  return { x, y };
}

export function IllustratedMap({ focusId, resetNonce }: IllustratedMapProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 0.85 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const drag = useRef<{
    pointerId: number;
    ox: number;
    oy: number;
    vx: number;
    vy: number;
  } | null>(null);

  const worldW = TILE.cols * TILE.sizePx;
  const worldH = TILE.rows * TILE.sizePx;

  const centerOn = useCallback((east: number, north: number, scale?: number) => {
    const el = viewportRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const { x, y } = worldToPx(east, north);
    const nextScale = scale ?? Math.max(viewRef.current.scale, 1.15);
    const target: View = {
      scale: nextScale,
      x: width / 2 - x * nextScale,
      y: height / 2 - y * nextScale,
    };
    gsap.to(viewRef.current, {
      x: target.x,
      y: target.y,
      scale: target.scale,
      duration: 0.95,
      ease: "power3.inOut",
      onUpdate: () => {
        setView({ ...viewRef.current });
      },
    });
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const fit = Math.min(width / worldW, height / worldH) * 1.05;
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, fit));
    setView({
      scale,
      x: (width - worldW * scale) / 2,
      y: (height - worldH * scale) / 2,
    });
  }, [worldW, worldH]);

  useEffect(() => {
    if (resetNonce === 0) return;
    centerOn(0, 0, 0.9);
  }, [resetNonce, centerOn]);

  useEffect(() => {
    if (!focusId) return;
    const lm = MAP_LANDMARKS.find((l) => l.id === focusId);
    if (!lm) return;
    centerOn(lm.east, lm.north, 1.45);
  }, [focusId, centerOn]);

  const onWheel = (e: ReactWheelEvent) => {
    e.preventDefault();
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const v = viewRef.current;
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
    const wx = (mx - v.x) / v.scale;
    const wy = (my - v.y) / v.scale;
    setView({
      scale: nextScale,
      x: mx - wx * nextScale,
      y: my - wy * nextScale,
    });
  };

  const onPointerDown = (e: ReactPointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = {
      pointerId: e.pointerId,
      ox: e.clientX,
      oy: e.clientY,
      vx: viewRef.current.x,
      vy: viewRef.current.y,
    };
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    setView((v) => ({
      ...v,
      x: d.vx + (e.clientX - d.ox),
      y: d.vy + (e.clientY - d.oy),
    }));
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    if (drag.current?.pointerId === e.pointerId) drag.current = null;
  };

  const tiles = useMemo(() => {
    const list: { col: number; row: number; src: string }[] = [];
    for (let row = 0; row < TILE.rows; row++) {
      for (let col = 0; col < TILE.cols; col++) {
        list.push({ col, row, src: tilePath(col, row) });
      }
    }
    return list;
  }, []);

  return (
    <div
      ref={viewportRef}
      className="map-viewport"
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div
        className="map-world"
        style={{
          width: worldW,
          height: worldH,
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
        }}
      >
        {tiles.map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${t.row}-${t.col}`}
            className="map-tile"
            src={t.src}
            alt=""
            draggable={false}
            style={{
              left: t.col * TILE.sizePx - TILE.overlapPx / 2,
              top: t.row * TILE.sizePx - TILE.overlapPx / 2,
              width: TILE.sizePx + TILE.overlapPx,
              height: TILE.sizePx + TILE.overlapPx,
            }}
          />
        ))}
        {MAP_LANDMARKS.map((lm) => {
          const { x, y } = worldToPx(lm.east, lm.north);
          return (
            <div
              key={lm.id}
              className={`map-pin ${focusId === lm.id ? "is-active" : ""}`}
              style={{ left: x, top: y }}
              title={lm.name}
            />
          );
        })}
      </div>
    </div>
  );
}
