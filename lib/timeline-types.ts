export type EaseHandle = [number, number];

export type EaseCurve = {
  id: string;
  type: 'cubic-bezier';
  handles: [number, number][];
};

export type ClipProps = {
  x?: number;
  y?: number;
  scale?: number;
  rotate?: number;
  opacity?: number;
  blur?: number;
  [key: string]: number | string | undefined;
};

export type Clip = {
  id: string;
  label: string;
  start: number;
  duration: number;
  easing: EaseCurve;
  props: ClipProps;
};

export type Layer = {
  id: string;
  name: string;
  color: string;
  targetId: string;
  icon?: 'shape' | 'text' | 'media';
  clips: Clip[];
};

export type TimelineStateSnapshot = {
  id: string;
  label: string;
  layers: Layer[];
  savedAt: Date;
};

