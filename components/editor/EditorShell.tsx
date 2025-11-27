"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import InspectorPanel from "@/components/editor/InspectorPanel";
import StagePreview from "@/components/editor/StagePreview";
import Timeline from "@/components/editor/Timeline";
import TransportBar from "@/components/editor/TransportBar";
import { generateGsapCode } from "@/lib/gsapExport";
import { useTimelineStore } from "@/store/useTimelineStore";

const EditorShell = () => {
  const selectedLayerId = useTimelineStore((state) => state.selectedLayerId);
  const selectedClipId = useTimelineStore((state) => state.selectedClipId);
  const addLayer = useTimelineStore((state) => state.addLayer);
  const addClip = useTimelineStore((state) => state.addClip);
  const layers = useTimelineStore((state) => state.layers);

  const selectedLayer = useMemo(
    () => layers.find((layer) => layer.id === selectedLayerId),
    [layers, selectedLayerId]
  );

  const selectedClip = useMemo(
    () => selectedLayer?.clips.find((clip) => clip.id === selectedClipId),
    [selectedLayer, selectedClipId]
  );

  const [previewHeight, setPreviewHeight] = useState(420);
  const [previewRatio, setPreviewRatio] = useState(0.65);
  const layoutRef = useRef<HTMLDivElement | null>(null);
  const [showCode, setShowCode] = useState(false);

  const startVerticalResize = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      const startY = event.clientY;
      const startHeight = previewHeight;

      const handleMove = (moveEvent: PointerEvent) => {
        const delta = moveEvent.clientY - startY;
        const next = Math.min(Math.max(startHeight + delta, 280), 720);
        setPreviewHeight(next);
      };

      const handleUp = () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
      };

      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp);
    },
    [previewHeight]
  );

  const startHorizontalResize = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      const container = layoutRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const MIN_RATIO = 0.1;
      const MAX_RATIO = 0.99;

      const handleMove = (moveEvent: PointerEvent) => {
        const rawRatio = (moveEvent.clientX - rect.left) / rect.width;
        const nextRatio = Math.min(Math.max(rawRatio, MIN_RATIO), MAX_RATIO);
        setPreviewRatio(nextRatio);
      };

      const handleUp = () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
      };

      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp);
    },
    []
  );

  return (
    <div className="min-h-screen bg-[#05060a] text-white">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-8 px-8 pb-16 pt-6">
        <div className="sticky top-4 z-40 space-y-4">
          <header className="border border-white/10 bg-[#050509]/90 px-5 py-4 shadow-[0_25px_80px_rgba(0,0,0,0.45)] backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.4em] text-white/50">
                  Timeline Studio
                </p>
                <p className="mt-1 text-sm text-white/60">
                  {selectedLayer
                    ? `${selectedLayer.name}${
                        selectedClip ? ` · ${selectedClip.label}` : ""
                      }`
                    : "레이어를 선택해 편집을 시작하세요."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={addLayer}
                  className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:border-white/50"
                >
                  + Layer
                </button>
                <button
                  type="button"
                  disabled={!selectedLayerId}
                  onClick={() => selectedLayerId && addClip(selectedLayerId)}
                  className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:border-white/50 disabled:opacity-40"
                >
                  + Clip
                </button>
                <button
                  type="button"
                  onClick={() => setShowCode((prev) => !prev)}
                  className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:border-white/50"
                >
                  {showCode ? "Hide GSAP" : "Export GSAP"}
                </button>
              </div>
            </div>
          </header>
          {showCode ? (
            <div className="max-h-72 overflow-y-auto rounded-[20px] border border-white/10 bg-[#04050d] p-3 text-xs text-white/80">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.35em] text-white/40">
                  GSAP Timeline Code
                </span>
                <button
                  type="button"
                  className="rounded-full border border-white/20 px-2 py-0.5 text-[11px] uppercase tracking-[0.2em] text-white/70 transition hover:border-white/60"
                  onClick={() => {
                    const code = generateGsapCode(layers);
                    void navigator.clipboard?.writeText(code);
                  }}
                >
                  Copy
                </button>
              </div>
              <pre className="whitespace-pre text-[11px] leading-relaxed">
                {generateGsapCode(layers)}
              </pre>
            </div>
          ) : null}
          <div
            ref={layoutRef}
            className="flex gap-3 rounded-[26px] border border-white/8 bg-[#04050d]/90 p-4 shadow-[0_25px_80px_rgba(0,0,0,0.45)]"
            style={{ height: previewHeight }}
          >
            <div
              className="overflow-hidden rounded-[20px] border border-white/12 bg-[#080a13] shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
              style={{
                flex: `${1 - previewRatio} 1 0%`,
                minWidth: "0px",
              }}
            >
              <div className="h-full overflow-y-auto p-4 pr-2">
                {selectedClipId ? (
                  <InspectorPanel />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-white/50">
                    타임라인 클립을 선택하면 속성을 편집할 수 있어요.
                  </div>
                )}
              </div>
            </div>
            <div
              className="hidden h-full w-[6px] cursor-col-resize self-stretch rounded-full bg-white/12 xl:flex"
              onPointerDown={startHorizontalResize}
            />
            <div
              className="flex flex-1 flex-col gap-3"
              style={{ flex: `${previewRatio} 1 0%` }}
            >
              <StagePreview height={previewHeight} />
            </div>
          </div>

          <TransportBar variant="compact" />
          <div
            id="size-resizer"
            className="h-2 w-full cursor-row-resize rounded-full bg-white/12"
            onPointerDown={startVerticalResize}
          />
        </div>

        <div className="rounded-[28px] border border-white/8 bg-[#04050d]/90 p-4 shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
          <Timeline />
        </div>
      </div>
    </div>
  );
};

export default EditorShell;
