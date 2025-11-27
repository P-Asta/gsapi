"use client";

import { useCallback, useMemo, useRef } from "react";

import { useTimelineStore } from "@/store/useTimelineStore";

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

type ClipProps = {
  layerId: string;
  clip: {
    id: string;
    label: string;
    start: number;
    duration: number;
  };
  color: string;
  pxPerSecond: number;
  onMove: (layerId: string, clipId: string, start: number) => void;
  onResize: (layerId: string, clipId: string, duration: number) => void;
  onSelect: (layerId: string, clipId: string) => void;
  onDelete: (layerId: string, clipId: string) => void;
  isActive: boolean;
  setHovered: (id?: string) => void;
  totalDuration: number;
};

const ClipBlock = ({
  layerId,
  clip,
  color,
  pxPerSecond,
  onMove,
  onResize,
  onSelect,
  onDelete,
  isActive,
  setHovered,
  totalDuration,
}: ClipProps) => {
  const blockRef = useRef<HTMLDivElement | null>(null);

  const left = clip.start * pxPerSecond;
  const width = Math.max(clip.duration * pxPerSecond, 32);

  const bindDrag = useCallback(
    (event: React.PointerEvent, mode: 'move' | 'left' | 'right') => {
      event.preventDefault();
      event.stopPropagation();
      onSelect(layerId, clip.id);
      const startX = event.clientX;
      const initialStart = clip.start;
      const initialDuration = clip.duration;

      const handleMove = (moveEvent: PointerEvent) => {
        const deltaSeconds = (moveEvent.clientX - startX) / pxPerSecond;
        if (mode === 'move') {
          const nextStart = clamp(
            initialStart + deltaSeconds,
            0,
            totalDuration - clip.duration,
          );
          onMove(layerId, clip.id, Number(nextStart.toFixed(2)));
        }
        if (mode === 'right') {
          const nextDuration = clamp(
            initialDuration + deltaSeconds,
            0.2,
            totalDuration - clip.start,
          );
          onResize(layerId, clip.id, Number(nextDuration.toFixed(2)));
        }
        if (mode === 'left') {
          const nextStart = clamp(
            initialStart + deltaSeconds,
            0,
            initialStart + initialDuration - 0.2,
          );
          const deltaStart = nextStart - initialStart;
          const nextDuration = clamp(initialDuration - deltaStart, 0.2, totalDuration);
          onMove(layerId, clip.id, Number(nextStart.toFixed(2)));
          onResize(layerId, clip.id, Number(nextDuration.toFixed(2)));
        }
      };

      const handleUp = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
      };

      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
    },
    [
      clip.duration,
      clip.id,
      clip.start,
      layerId,
      onMove,
      onResize,
      onSelect,
      pxPerSecond,
      totalDuration,
    ],
  );

  return (
    <div
      ref={blockRef}
      onPointerEnter={() => setHovered(clip.id)}
      onPointerLeave={() => setHovered(undefined)}
      className="absolute top-1 h-10 cursor-pointer rounded-2xl border px-3 py-1 text-left text-xs font-semibold text-white shadow-lg shadow-black/40 transition"
      style={{
        left,
        width,
        borderColor: isActive ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.15)',
        background: `linear-gradient(130deg, ${color}, ${color}cc)`,
      }}
      onPointerDown={(event) => bindDrag(event, 'move')}
    >
      <div className="flex items-center justify-between">
        <span>{clip.label}</span>
        <span className="text-[10px] text-white/60">
          {clip.duration.toFixed(2)}s
        </span>
      </div>
      <button
        type="button"
        aria-label="Delete clip"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onDelete(layerId, clip.id);
        }}
        className="absolute right-2 top-1 rounded-full border border-white/20 px-1 text-[10px] uppercase tracking-[0.2em] text-white/70 transition hover:border-white/60 hover:text-white"
      >
        ×
      </button>
      <div className="absolute inset-y-1 left-1 flex w-2 cursor-ew-resize items-center justify-center rounded-full bg-white/20">
        <span
          onPointerDown={(event) => bindDrag(event, 'left')}
          className="h-6 w-1 rounded-full bg-white/70"
        />
      </div>
      <div className="absolute inset-y-1 right-1 flex w-2 cursor-ew-resize items-center justify-center rounded-full bg-white/20">
        <span
          onPointerDown={(event) => bindDrag(event, 'right')}
          className="h-6 w-1 rounded-full bg-white/70"
        />
      </div>
    </div>
  );
};

const TRACK_LEFT = 160;

const Timeline = () => {
  const layers = useTimelineStore((state) => state.layers);
  const totalDuration = useTimelineStore((state) => state.totalDuration);
  const currentTime = useTimelineStore((state) => state.currentTime);
  const setCurrentTime = useTimelineStore((state) => state.setCurrentTime);
  const zoom = useTimelineStore((state) => state.zoom);
  const moveClip = useTimelineStore((state) => state.moveClip);
  const updateClipDuration = useTimelineStore(
    (state) => state.updateClipDuration,
  );
  const selectClip = useTimelineStore((state) => state.selectClip);
  const selectedLayerId = useTimelineStore((state) => state.selectedLayerId);
  const selectedClipId = useTimelineStore((state) => state.selectedClipId);
  const setHoveredClip = useTimelineStore((state) => state.setHoveredClip);
  const isScrubbing = useTimelineStore((state) => state.isScrubbing);
  const setScrubbing = useTimelineStore((state) => state.setScrubbing);
  const addClip = useTimelineStore((state) => state.addClip);
  const removeClip = useTimelineStore((state) => state.removeClip);

  const pxPerSecond = zoom;
  const gridWidth = totalDuration * pxPerSecond;
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const ticks = useMemo(
    () =>
      Array.from({ length: Math.ceil(totalDuration) + 1 }, (_, index) => ({
        label: `${index}s`,
        left: index * pxPerSecond,
      })),
    [pxPerSecond, totalDuration],
  );

  const scrubTo = useCallback(
    (clientX: number) => {
      if (!timelineRef.current) return;
      const rect = timelineRef.current.getBoundingClientRect();
      const relative = clamp(
        clientX - (rect.left + TRACK_LEFT),
        0,
        gridWidth,
      );
      const nextTime = Number((relative / pxPerSecond).toFixed(2));
      setCurrentTime(nextTime, 'user');
    },
    [gridWidth, pxPerSecond, setCurrentTime],
  );

  const handleScrubStart = (event: React.PointerEvent) => {
    setScrubbing(true);
    scrubTo(event.clientX);
    const handleMove = (moveEvent: PointerEvent) => scrubTo(moveEvent.clientX);
    const handleUp = () => {
      setScrubbing(false);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const playheadLeft = currentTime * pxPerSecond;

  return (
    <section className="rounded-3xl border border-white/5 bg-[#080b14]/95 p-4 shadow-2xl shadow-black/50 backdrop-blur">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-white/40">
            Timeline
          </p>
          <p className="text-sm text-white/70">
            Drag clips, scrub the ruler, or drop new segments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-white/60">
          <span className="rounded-full border border-white/10 px-3 py-1">
            {isScrubbing ? "Scrubbing" : "Idle"} · {currentTime.toFixed(2)}s
          </span>
          <button
            type="button"
            disabled={!selectedLayerId}
            onClick={() => selectedLayerId && addClip(selectedLayerId)}
            className="rounded-full border border-white/15 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-white transition hover:border-white/50 disabled:opacity-40"
          >
            + Clip to Layer
          </button>
        </div>
      </header>
      <div className="max-h-[520px] overflow-y-auto pr-2">
        <div className="overflow-x-auto">
          <div
            className="relative border-y border-white/5"
            ref={timelineRef}
            style={{ minWidth: `${gridWidth + TRACK_LEFT + 60}px` }}
            onPointerDown={handleScrubStart}
          >
            <div className="relative h-12 select-none border-b border-white/5 bg-white/5">
              <div className="absolute inset-y-0 left-0 flex w-[160px] items-center justify-center border-r border-white/10 text-[11px] uppercase tracking-[0.3em] text-white/40">
                Time
              </div>
              <div className="ml-[160px] relative h-full">
                {ticks.map((tick) => (
                  <div
                    key={tick.left}
                    className="absolute top-0 flex h-full w-px flex-col items-center text-xs text-white/40"
                    style={{ left: tick.left }}
                  >
                    <span className="h-3 w-px bg-white/30" />
                    <span className="mt-auto mb-1">{tick.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  className="grid grid-cols-[160px_1fr] border-b border-white/5 py-4 last:border-b-0"
                >
                  <div className="flex items-center pl-3 text-xs text-white/50">
                    {layer.name}
                  </div>
                  <div className="relative min-h-[3.5rem]">
                    {layer.clips.map((clip) => (
                      <ClipBlock
                        key={clip.id}
                        layerId={layer.id}
                        clip={clip}
                        color={layer.color}
                        pxPerSecond={pxPerSecond}
                        onMove={moveClip}
                        onResize={updateClipDuration}
                        onSelect={selectClip}
                        onDelete={removeClip}
                        isActive={clip.id === selectedClipId}
                        setHovered={setHoveredClip}
                        totalDuration={totalDuration}
                      />
                    ))}
                    {layer.clips.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => addClip(layer.id)}
                        className="absolute inset-0 flex items-center justify-center rounded-2xl border border-dashed border-white/30 text-xs text-white/60 hover:text-white"
                      >
                        + Add first clip
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
              <div
                className="pointer-events-none absolute inset-y-0 w-px bg-gradient-to-b from-transparent via-white to-transparent"
                style={{ left: TRACK_LEFT + playheadLeft }}
              >
                <div
                  className="pointer-events-auto absolute -left-2 top-0 h-4 w-4 cursor-ew-resize rounded-full border border-white/40 bg-white/80"
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    handleScrubStart(event);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Timeline;

