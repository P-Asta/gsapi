"use client";

import { useState } from "react";

import { useTimelineStore } from "@/store/useTimelineStore";

const formatTime = (value: number) => {
  const minutes = Math.floor(value / 60);
  const seconds = (value % 60).toFixed(2).padStart(5, "0");
  return `${minutes}:${seconds}`;
};

type IconButtonProps = {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  variant: "default" | "compact";
};

const IconButton = ({ label, onClick, children, variant }: IconButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center gap-1 rounded-full border border-white/10 bg-white/5 font-medium text-white transition hover:bg-white/10 ${
      variant === "compact" ? "px-2.5 py-1 text-[11px]" : "px-3 py-1 text-sm"
    }`}
  >
    {children}
    <span>{label}</span>
  </button>
);

const PlayIcon = ({ playing }: { playing: boolean }) => (
  <span className="inline-flex h-4 w-4 items-center justify-center">
    {playing ? (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-white">
        <rect x="6" y="6" width="4" height="12" rx="1" />
        <rect x="14" y="6" width="4" height="12" rx="1" />
      </svg>
    ) : (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white">
        <path d="M7 6.5v11l9.5-5.5L7 6.5Z" />
      </svg>
    )}
  </span>
);

const RestartIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white">
    <path d="M12 5a7 7 0 1 1-6 9.86.75.75 0 0 1 1.32-.68A5.5 5.5 0 1 0 12 6.5H9.46a.75.75 0 0 1-.64-1.16l1.54-2.3a.5.5 0 0 1 .82 0l1.54 2.3a.75.75 0 0 1-.64 1.16Z" />
  </svg>
);

type TransportBarProps = {
  variant?: "default" | "compact";
};

const TransportBar = ({ variant = "default" }: TransportBarProps) => {
  const currentTime = useTimelineStore((state) => state.currentTime);
  const totalDuration = useTimelineStore((state) => state.totalDuration);
  const isPlaying = useTimelineStore((state) => state.isPlaying);
  const togglePlay = useTimelineStore((state) => state.togglePlay);
  const setCurrentTime = useTimelineStore((state) => state.setCurrentTime);
  const zoom = useTimelineStore((state) => state.zoom);
  const setZoom = useTimelineStore((state) => state.setZoom);
  const selectedLayerId = useTimelineStore((state) => state.selectedLayerId);
  const addClip = useTimelineStore((state) => state.addClip);

  const CLIP_LABEL_PRESETS = [
    "xy",
    "scale",
    "rotate",
    "opacity",
    "blur",
  ] as const;
  const [showAddMenu, setShowAddMenu] = useState(false);

  return (
    <div
      className={`flex flex-wrap relative z-50 items-center justify-between gap-3 border border-white/5 bg-gradient-to-r from-[#050814] via-[#050814]/95 to-[#050814] shadow-2xl shadow-black/40 backdrop-blur ${
        variant === "compact"
          ? "rounded-2xl px-3 py-1.5 text-xs"
          : "rounded-full px-4 py-1.5"
      }`}
    >
      <div className="flex items-center gap-2">
        <IconButton
          variant={variant}
          label={isPlaying ? "Pause" : "Play"}
          onClick={togglePlay}
        >
          <PlayIcon playing={isPlaying} />
        </IconButton>
        <IconButton
          variant={variant}
          label="Restart"
          onClick={() => {
            setCurrentTime(0);
          }}
        >
          <RestartIcon />
        </IconButton>
      </div>
      <div
        className={`flex items-center gap-2 rounded-full bg-black/20 px-3 py-1 text-white/80 ${
          variant === "compact" ? "text-[11px]" : "text-sm"
        }`}
      >
        <span className="tabular-nums">{formatTime(currentTime)}</span>
        <span className="text-white/40">/</span>
        <span className="tabular-nums">{formatTime(totalDuration)}</span>
      </div>
      <div className="flex items-center gap-3">
        <label
          className={`flex items-center gap-2 uppercase tracking-[0.2em] text-white/50 ${
            variant === "compact" ? "text-[10px]" : "text-xs"
          }`}
        >
          Zoom
          <input
            type="range"
            min={60}
            max={260}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="h-1 w-24 accent-[#6d5dfc]"
          />
        </label>
        <div className="relative">
          <button
            type="button"
            disabled={!selectedLayerId}
            onClick={() => setShowAddMenu((open) => !open)}
            className="flex items-center gap-1 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-white transition hover:border-white/60 disabled:opacity-30"
          >
            <span className="text-xs">＋</span>
            <span>Clip</span>
          </button>
          {showAddMenu && (
            <div
              className="absolute right-0 mt-2 w-44 rounded-2xl border border-white/15 bg-[#050814]/98 p-1 text-xs shadow-xl shadow-black/60"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="px-2 pb-1 pt-1 text-[10px] uppercase tracking-[0.2em] text-white/40">
                Segment Type
              </div>
              {CLIP_LABEL_PRESETS.map((label) => (
                <button
                  key={label}
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-[11px] text-white/80 hover:bg-white/10"
                  onClick={() => {
                    if (!selectedLayerId) return;
                    addClip(selectedLayerId, label);
                  }}
                >
                  <span className="uppercase tracking-[0.18em]">{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TransportBar;
