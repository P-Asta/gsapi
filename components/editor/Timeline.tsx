"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
  isActive: boolean;
  setHovered: (id?: string) => void;
  totalDuration: number;
  prevEnd?: number;
  nextStart?: number;
  rowIndex: number;
};

const ClipBlock = ({
  layerId,
  clip,
  color,
  pxPerSecond,
  onMove,
  onResize,
  onSelect,
  isActive,
  setHovered,
  totalDuration,
  prevEnd,
  nextStart,
  rowIndex,
}: ClipProps) => {
  const blockRef = useRef<HTMLDivElement | null>(null);

  const left = clip.start * pxPerSecond;
  const width = Math.max(clip.duration * pxPerSecond, 32);
  // vertical spacing between rows (label tracks)
  const top = 10 + rowIndex * 52;

  const bindDrag = useCallback(
    (event: React.PointerEvent, mode: "move" | "left" | "right") => {
      event.preventDefault();
      event.stopPropagation();
      onSelect(layerId, clip.id);
      const startX = event.clientX;
      const initialStart = clip.start;
      const initialDuration = clip.duration;

      const handleMove = (moveEvent: PointerEvent) => {
        const deltaSeconds = (moveEvent.clientX - startX) / pxPerSecond;
        if (mode === "move") {
          const minStart = prevEnd ?? 0;
          const maxStartFromTimeline = totalDuration - clip.duration;
          const maxStartFromNext =
            nextStart !== undefined
              ? nextStart - clip.duration
              : maxStartFromTimeline;
          const maxStart = Math.min(maxStartFromTimeline, maxStartFromNext);
          const clampedStart = clamp(
            initialStart + deltaSeconds,
            minStart,
            maxStart
          );
          onMove(layerId, clip.id, Number(clampedStart.toFixed(2)));
        }
        if (mode === "right") {
          const maxDurationFromTimeline = totalDuration - clip.start;
          const maxDurationFromNext =
            nextStart !== undefined
              ? nextStart - clip.start
              : maxDurationFromTimeline;
          const maxDuration = Math.min(
            maxDurationFromTimeline,
            maxDurationFromNext
          );
          const nextDuration = clamp(
            initialDuration + deltaSeconds,
            0.2,
            maxDuration
          );
          onResize(layerId, clip.id, Number(nextDuration.toFixed(2)));
        }
        if (mode === "left") {
          const minStart = prevEnd ?? 0;
          const clampedStart = clamp(
            initialStart + deltaSeconds,
            minStart,
            initialStart + initialDuration - 0.2
          );
          const deltaStart = clampedStart - initialStart;
          const nextDuration = clamp(
            initialDuration - deltaStart,
            0.2,
            totalDuration
          );
          onMove(layerId, clip.id, Number(clampedStart.toFixed(2)));
          onResize(layerId, clip.id, Number(nextDuration.toFixed(2)));
        }
      };

      const handleUp = () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
      };

      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp);
    },
    [
      clip.duration,
      clip.id,
      clip.start,
      layerId,
      nextStart,
      onMove,
      onResize,
      onSelect,
      pxPerSecond,
      prevEnd,
      totalDuration,
    ]
  );

  return (
    <div
      ref={blockRef}
      onPointerEnter={() => setHovered(clip.id)}
      onPointerLeave={() => setHovered(undefined)}
      className="absolute h-10 cursor-pointer rounded-2xl border px-3 py-1 text-left text-xs font-semibold text-white shadow-lg shadow-black/40 transition"
      style={{
        top,
        left,
        width,
        borderColor: isActive
          ? "rgba(255,255,255,0.6)"
          : "rgba(255,255,255,0.15)",
        background: `linear-gradient(130deg, ${color}, ${color}cc)`,
      }}
      onPointerDown={(event) => bindDrag(event, "move")}
    >
      <div className="flex items-center justify-between">
        <span>{clip.label}</span>
        <span className="text-[10px] text-white/60">
          {clip.duration.toFixed(2)}s
        </span>
      </div>
      <div className="absolute inset-y-1 left-1 flex w-2 cursor-ew-resize items-center justify-center rounded-full bg-white/20">
        <span
          onPointerDown={(event) => bindDrag(event, "left")}
          className="h-6 w-1 rounded-full bg-white/70"
        />
      </div>
      <div className="absolute inset-y-1 right-1 flex w-2 cursor-ew-resize items-center justify-center rounded-full bg-white/20">
        <span
          onPointerDown={(event) => bindDrag(event, "right")}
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
    (state) => state.updateClipDuration
  );
  const selectClip = useTimelineStore((state) => state.selectClip);
  const selectedLayerId = useTimelineStore((state) => state.selectedLayerId);
  const selectedClipId = useTimelineStore((state) => state.selectedClipId);
  const setHoveredClip = useTimelineStore((state) => state.setHoveredClip);
  const setScrubbing = useTimelineStore((state) => state.setScrubbing);
  const removeClip = useTimelineStore((state) => state.removeClip);

  const pxPerSecond = zoom;
  const gridWidth = totalDuration * pxPerSecond;
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const ticks = useMemo(
    () =>
      Array.from({ length: Math.ceil(totalDuration) + 1 }, (_, index) => ({
        label: `${index}s`,
        left: index * pxPerSecond,
      })),
    [pxPerSecond, totalDuration]
  );

  const scrubTo = useCallback(
    (clientX: number) => {
      if (!timelineRef.current) return;
      const rect = timelineRef.current.getBoundingClientRect();
      const relative = clamp(clientX - (rect.left + TRACK_LEFT), 0, gridWidth);
      const nextTime = Number((relative / pxPerSecond).toFixed(2));
      setCurrentTime(nextTime, "user");
    },
    [gridWidth, pxPerSecond, setCurrentTime]
  );

  const handleScrubStart = (event: React.PointerEvent) => {
    setScrubbing(true);
    scrubTo(event.clientX);
    const handleMove = (moveEvent: PointerEvent) => scrubTo(moveEvent.clientX);
    const handleUp = () => {
      setScrubbing(false);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const playheadLeft = currentTime * pxPerSecond;

  // delete selected clip with Backspace / Delete
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const activeElement = document.activeElement as HTMLElement | null;
      const tag = activeElement?.tagName.toLowerCase();
      const isTypingTarget =
        tag === "input" ||
        tag === "textarea" ||
        activeElement?.isContentEditable;
      const isDeleteKey = event.key === "Backspace" || event.key === "Delete";

      // delete
      if (isDeleteKey && selectedLayerId && selectedClipId && !isTypingTarget) {
        event.preventDefault();
        removeClip(selectedLayerId, selectedClipId);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [removeClip, selectedClipId, selectedLayerId]);

  // capture wheel inside timeline: always scroll only this area
  const handleTimelineWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const container = scrollRef.current;
    if (!container) return;

    // keep scroll inside timeline, don't bubble to page / layout
    event.preventDefault();
    event.stopPropagation();
    container.scrollTop += event.deltaY;
  };

  const [collapsedLayers, setCollapsedLayers] = useState<
    Record<string, boolean>
  >({});

  return (
    <section className="flex h-full flex-col rounded-3xl border border-white/5 bg-[#080b14]/95 p-4 shadow-2xl shadow-black/50 backdrop-blur">
      <div
        ref={scrollRef}
        className="h-full min-h-0 overflow-y-auto pr-2"
        onWheelCapture={handleTimelineWheel}
      >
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
              {layers.map((layer) => {
                const collapsed = collapsedLayers[layer.id];
                const groups = new Map<string, typeof layer.clips>();
                layer.clips.forEach((clip) => {
                  const key = clip.label || "Track";
                  const list = groups.get(key) ?? [];
                  list.push(clip);
                  groups.set(key, list);
                });
                const labels = Array.from(groups.keys());

                // vertical height per label row (track)
                const rowHeight = 52;

                return (
                  <div
                    key={layer.id}
                    className="grid grid-cols-[160px_1fr] border-b border-white/5 py-3 last:border-b-0"
                  >
                    <div className="flex items-start pl-3 text-xs text-white/50">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setCollapsedLayers((prev) => ({
                            ...prev,
                            [layer.id]: !collapsed,
                          }));
                        }}
                        className="mt-1 mr-2 flex h-4 w-4 items-center justify-center rounded border border-white/25 text-[9px] text-white/70"
                      >
                        {collapsed ? "›" : "˅"}
                      </button>
                      <span className="mt-0.5 text-[11px] font-semibold">
                        {layer.name}
                      </span>
                    </div>
                    {!collapsed && (
                      <div
                        className="relative"
                        style={{
                          minHeight: `${
                            Math.max(labels.length, 1) * rowHeight
                          }px`,
                        }}
                      >
                        {labels.map((label, rowIndex) => {
                          const clipsForLabel = [
                            ...(groups.get(label) ?? []),
                          ].sort((a, b) => a.start - b.start);
                          return clipsForLabel.map((clip, index) => {
                            const prev = clipsForLabel[index - 1];
                            const next = clipsForLabel[index + 1];
                            return (
                              <ClipBlock
                                key={`${label}-${clip.id}`}
                                layerId={layer.id}
                                clip={clip}
                                color={layer.color}
                                pxPerSecond={pxPerSecond}
                                onMove={moveClip}
                                onResize={updateClipDuration}
                                onSelect={selectClip}
                                isActive={clip.id === selectedClipId}
                                setHovered={setHoveredClip}
                                totalDuration={totalDuration}
                                prevEnd={
                                  prev ? prev.start + prev.duration : undefined
                                }
                                nextStart={next ? next.start : undefined}
                                rowIndex={rowIndex}
                              />
                            );
                          });
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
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
