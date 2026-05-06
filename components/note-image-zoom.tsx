"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;
const WHEEL_STEP = 0.12;

/** 展开后的图片：点击打开悬浮层，支持滚轮/按钮缩放与拖拽平移（缩放>1） */
export function NoteImageZoom({ src }: { src: string }) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; px: number; py: number } | null>(
    null,
  );
  const panRef = useRef(pan);

  useLayoutEffect(() => {
    panRef.current = pan;
  }, [pan]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 避免 SSR 时 createPortal 无 document
    setMounted(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setScale(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close]);

  const zoomIn = () => setScale((s) => Math.min(MAX_SCALE, s + WHEEL_STEP * 2));
  const zoomOut = () =>
    setScale((s) => {
      const n = Math.max(MIN_SCALE, s - WHEEL_STEP * 2);
      if (n <= 1) setPan({ x: 0, y: 0 });
      return n;
    });
  const resetZoom = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -WHEEL_STEP : WHEEL_STEP;
    setScale((s) => {
      const n = Math.min(MAX_SCALE, Math.max(MIN_SCALE, s + delta));
      if (n <= 1) setPan({ x: 0, y: 0 });
      return n;
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (scale <= 1) return;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      sx: e.clientX,
      sy: e.clientY,
      px: panRef.current.x,
      py: panRef.current.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d?.active) return;
    setPan({
      x: d.px + (e.clientX - d.sx),
      y: d.py + (e.clientY - d.sy),
    });
  };

  const onPointerEnd = () => {
    const d = dragRef.current;
    if (d) d.active = false;
  };

  const viewportCursor = scale > 1 ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-default";

  const lightbox =
    open && mounted ? (
      <div className="fixed inset-0 z-[220] flex touch-none flex-col bg-black/85 backdrop-blur-[2px]">
        <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2.5 text-white sm:gap-4 sm:px-4 sm:py-3">
          <p className="hidden min-w-0 text-xs text-white/90 sm:block sm:truncate">
            滚轮缩放 · 放大后可拖拽 · Esc 关闭
          </p>
          <div className="flex w-full shrink-0 flex-wrap items-center justify-end gap-1.5 sm:w-auto">
            <div className="flex items-center rounded-lg bg-white/12 p-0.5 ring-1 ring-white/15">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  zoomOut();
                }}
                className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-white hover:bg-white/15"
                aria-label="缩小"
              >
                −
              </button>
              <span className="min-w-[3.25rem] text-center tabular-nums text-[11px] text-white/95 sm:text-xs">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  zoomIn();
                }}
                className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-white hover:bg-white/15"
                aria-label="放大"
              >
                +
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  resetZoom();
                }}
                className="ml-0.5 rounded-md px-2 py-1.5 text-[11px] text-white/90 hover:bg-white/15"
              >
                重置
              </button>
            </div>
            <a
              href={src}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-white/12 px-2.5 py-1.5 text-[11px] text-white ring-1 ring-white/15 hover:bg-white/18 sm:px-3 sm:text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              原图
            </a>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                close();
              }}
              className="rounded-lg bg-white/18 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/28"
            >
              关闭
            </button>
          </div>
        </div>
        <div className={`relative flex min-h-0 flex-1 flex-col px-3 pb-6 sm:px-4 ${viewportCursor}`} onWheel={onWheel}>
          <div
            className={`flex flex-1 items-center justify-center overflow-hidden rounded-lg ${viewportCursor}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              draggable={false}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
              }}
              className="max-h-[min(85dvh,calc(100dvh-8rem))] max-w-[min(100%,96vw)] select-none object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      </div>
    ) : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative block w-full overflow-hidden rounded-xl border border-[var(--ui-border)] bg-[var(--ui-elevated)] text-left shadow-sm outline-none ring-[var(--ui-accent)] transition hover:border-[color-mix(in_srgb,var(--ui-accent)_50%,var(--ui-border))] focus-visible:ring-2"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="aspect-[4/3] h-full w-full object-cover transition duration-300 ease-out group-hover:scale-[1.04]"
          loading="lazy"
        />
        <span className="pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/60 via-black/10 to-transparent pb-2.5 opacity-0 transition duration-300 group-hover:opacity-100 sm:pb-3">
          <span className="rounded-full bg-white/93 px-2.5 py-1 text-[11px] font-medium text-stone-800 shadow-md sm:text-xs">
            点击预览 · 滚轮缩放
          </span>
        </span>
      </button>
      {lightbox ? createPortal(lightbox, document.body) : null}
    </>
  );
}
