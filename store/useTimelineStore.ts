"use client";

import { create } from "zustand";

import {
  DEFAULT_SELECTED_CLIP,
  DEFAULT_SELECTED_LAYER,
  INITIAL_LAYERS,
  TOTAL_DURATION,
} from "@/lib/initialTimeline";
import { Clip, Layer } from "@/lib/timeline-types";

type PlayheadSource = "user" | "timeline";

type EditorState = {
  layers: Layer[];
  totalDuration: number;
  currentTime: number;
  isPlaying: boolean;
  isScrubbing: boolean;
  zoom: number;
  selectedLayerId?: string;
  selectedClipId?: string;
  hoveredClipId?: string;
  playheadSource: PlayheadSource;
  setCurrentTime: (time: number, source?: PlayheadSource) => void;
  setScrubbing: (value: boolean) => void;
  togglePlay: () => void;
  setPlaying: (value: boolean) => void;
  selectClip: (layerId: string, clipId: string) => void;
  selectLayer: (layerId: string) => void;
  addLayer: () => void;
  addClip: (layerId: string) => void;
  removeClip: (layerId: string, clipId: string) => void;
  moveClip: (layerId: string, clipId: string, start: number) => void;
  updateClipDuration: (
    layerId: string,
    clipId: string,
    duration: number
  ) => void;
  updateClipProps: (
    layerId: string,
    clipId: string,
    props: Partial<Clip["props"]>
  ) => void;
  updateEaseHandle: (
    layerId: string,
    clipId: string,
    handleIndex: number,
    point: [number, number]
  ) => void;
  setZoom: (value: number) => void;
  setHoveredClip: (clipId?: string) => void;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const mutateClip = (
  layer: Layer,
  clipId: string,
  mutate: (clip: Clip) => Clip
): Layer => ({
  ...layer,
  clips: layer.clips.map((clip) => (clip.id === clipId ? mutate(clip) : clip)),
});

const DEFAULT_EASE: [number, number][] = [
  [0.25, 0.1],
  [0.25, 1],
];

const LAYER_COLORS = [
  "#c084fc",
  "#38bdf8",
  "#f97316",
  "#f472b6",
  "#22d3ee",
  "#a3e635",
];

const getId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2, 10);

const createClip = ({
  label,
  start,
  duration = 1.2,
  props,
}: {
  label: string;
  start: number;
  duration?: number;
  props?: Clip["props"];
}): Clip => {
  const id = `clip-${getId()}`;
  return {
    id,
    label,
    start,
    duration,
    easing: {
      id: `ease-${id}`,
      type: "cubic-bezier",
      handles: DEFAULT_EASE.map((point) => [...point]) as [number, number][],
    },
    props: {
      opacity: 1,
      ...props,
    },
  };
};

const createLayer = (index: number): Layer => {
  const id = `layer-${getId()}`;
  return {
    id,
    name: `Layer ${index}`,
    color: LAYER_COLORS[index % LAYER_COLORS.length],
    targetId: id,
    icon: "shape",
    clips: [
      createClip({
        label: "Clip 1",
        start: 0,
      }),
    ],
  };
};

export const useTimelineStore = create<EditorState>((set) => ({
  layers: INITIAL_LAYERS,
  totalDuration: TOTAL_DURATION,
  currentTime: 0,
  isPlaying: false,
  isScrubbing: false,
  zoom: 120,
  selectedLayerId: DEFAULT_SELECTED_LAYER,
  selectedClipId: DEFAULT_SELECTED_CLIP,
  hoveredClipId: undefined,
  playheadSource: "user",
  setCurrentTime: (time, source = "user") =>
    set((state) => {
      const nextTime = clamp(time, 0, state.totalDuration);
      return {
        currentTime: nextTime,
        playheadSource: source,
        isPlaying: source === "user" ? false : state.isPlaying,
      };
    }),
  setScrubbing: (value) => set({ isScrubbing: value }),
  togglePlay: () =>
    set((state) => ({
      isPlaying: !state.isPlaying,
      playheadSource: !state.isPlaying ? "timeline" : state.playheadSource,
    })),
  setPlaying: (value) =>
    set({
      isPlaying: value,
      playheadSource: value ? "timeline" : "user",
    }),
  selectClip: (layerId, clipId) =>
    set({
      selectedLayerId: layerId,
      selectedClipId: clipId,
    }),
  selectLayer: (layerId) =>
    set((state) => {
      if (state.selectedLayerId === layerId) return state;
      const targetLayer = state.layers.find((layer) => layer.id === layerId);
      return {
        selectedLayerId: layerId,
        selectedClipId: targetLayer?.clips[0]?.id ?? state.selectedClipId,
      };
    }),
  addLayer: () =>
    set((state) => {
      const nextIndex = state.layers.length + 1;
      const newLayer = createLayer(nextIndex);
      return {
        layers: [...state.layers, newLayer],
        selectedLayerId: newLayer.id,
        selectedClipId: newLayer.clips[0]?.id,
      };
    }),
  addClip: (layerId) =>
    set((state) => {
      let newClipId: string | undefined;
      const layers = state.layers.map((layer) => {
        if (layer.id !== layerId) return layer;
        const lastClip = layer.clips[layer.clips.length - 1];
        const suggestedStart = lastClip
          ? lastClip.start + lastClip.duration + 0.05
          : state.currentTime;
        const start = clamp(
          suggestedStart,
          0,
          Math.max(state.totalDuration - 0.3, 0)
        );
        const clip = createClip({
          label: `Clip ${layer.clips.length + 1}`,
          start,
          duration: Math.max(Math.min(1.2, state.totalDuration - start), 0.25),
        });
        newClipId = clip.id;
        return {
          ...layer,
          clips: [...layer.clips, clip],
        };
      });
      return {
        layers,
        selectedLayerId: layerId,
        selectedClipId: newClipId ?? state.selectedClipId,
      };
    }),
  removeClip: (layerId, clipId) =>
    set((state) => ({
      layers: state.layers.map((layer) =>
        layer.id === layerId
          ? {
              ...layer,
              clips: layer.clips.filter((clip) => clip.id !== clipId),
            }
          : layer
      ),
      selectedClipId:
        state.selectedClipId === clipId ? undefined : state.selectedClipId,
    })),
  moveClip: (layerId, clipId, start) =>
    set((state) => ({
      layers: state.layers.map((layer) =>
        layer.id === layerId
          ? mutateClip(layer, clipId, (clip) => ({
              ...clip,
              start: clamp(start, 0, state.totalDuration - clip.duration),
            }))
          : layer
      ),
    })),
  updateClipDuration: (layerId, clipId, duration) =>
    set((state) => ({
      layers: state.layers.map((layer) =>
        layer.id === layerId
          ? mutateClip(layer, clipId, (clip) => ({
              ...clip,
              duration: clamp(duration, 0.2, state.totalDuration - clip.start),
            }))
          : layer
      ),
    })),
  updateClipProps: (layerId, clipId, props) =>
    set((state) => ({
      layers: state.layers.map((layer) =>
        layer.id === layerId
          ? mutateClip(layer, clipId, (clip) => ({
              ...clip,
              props: { ...clip.props, ...props },
            }))
          : layer
      ),
    })),
  updateEaseHandle: (layerId, clipId, handleIndex, point) =>
    set((state) => ({
      layers: state.layers.map((layer) =>
        layer.id === layerId
          ? mutateClip(layer, clipId, (clip) => {
              const handles = [...clip.easing.handles] as [number, number][];
              handles[handleIndex] = [
                Number(clamp(point[0], 0, 1).toFixed(3)),
                Number(clamp(point[1], 0, 1).toFixed(3)),
              ];
              // ensure order for cubic bezier
              if (handles[0][0] > handles[1][0]) {
                handles.sort((a, b) => a[0] - b[0]);
              }
              return {
                ...clip,
                easing: { ...clip.easing, handles },
              };
            })
          : layer
      ),
    })),
  setZoom: (value) => set({ zoom: clamp(value, 60, 260) }),
  setHoveredClip: (clipId) => set({ hoveredClipId: clipId }),
}));
