"use client";

import { useTimelineStore } from "@/store/useTimelineStore";

const LayerList = () => {
  const layers = useTimelineStore((state) => state.layers);
  const selectedLayerId = useTimelineStore((state) => state.selectedLayerId);
  const selectLayer = useTimelineStore((state) => state.selectLayer);
  const totalDuration = useTimelineStore((state) => state.totalDuration);
  const addLayer = useTimelineStore((state) => state.addLayer);
  const addClip = useTimelineStore((state) => state.addClip);

  return (
    <section className="rounded-3xl border border-white/5 bg-[#060910]/90 p-4 shadow-2xl shadow-black/60 backdrop-blur">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-white/40">Layers</p>
          <p className="text-sm text-white/70">Manage scene objects & tracks</p>
        </div>
        <button
          type="button"
          onClick={addLayer}
          className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-white/40 hover:text-white"
        >
          + New Layer
        </button>
      </header>
      <div className="mt-4 space-y-3">
        {layers.map((layer, index) => {
          const clipCount = layer.clips.length;
          const isActive = layer.id === selectedLayerId;
          const iconLabel = (layer.icon ?? "shape").toUpperCase();
          return (
            <div
              key={layer.id}
              className={`rounded-2xl border px-3 py-3 text-left transition ${
                isActive ? "border-white/40 bg-white/10" : "border-white/5 bg-white/5 hover:border-white/20"
              }`}
            >
              <button
                type="button"
                onClick={() => selectLayer(layer.id)}
                className="flex w-full items-center justify-between text-sm font-medium"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: layer.color }}
                  />
                  <span>{layer.name}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-white/70">
                    {iconLabel}
                  </span>
                </div>
                <span className="text-xs text-white/50">
                  {clipCount} clip{clipCount === 1 ? "" : "s"}
                </span>
              </button>
              <div className="mt-3 h-2 rounded-full bg-white/10">
                <div className="relative h-full">
                  {layer.clips.map((clip) => {
                    const left = (clip.start / totalDuration) * 100;
                    const width = (clip.duration / totalDuration) * 100;
                    return (
                      <span
                        key={clip.id}
                        className="absolute top-0 h-full rounded-full"
                        style={{
                          left: `${left}%`,
                          width: `${width}%`,
                          backgroundColor: layer.color,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-white/50">
                <span>Track {index + 1}</span>
                <button
                  type="button"
                  onClick={() => addClip(layer.id)}
                  className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] uppercase tracking-[0.2em] text-white transition hover:border-white/40 hover:text-white"
                >
                  + Clip
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default LayerList;

