import { EaseCurve, Layer } from '@/lib/timeline-types';

const bezier = (
  id: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): EaseCurve => ({
  id,
  type: 'cubic-bezier',
  handles: [
    [Number(x1.toFixed(3)), Number(y1.toFixed(3))],
    [Number(x2.toFixed(3)), Number(y2.toFixed(3))],
  ],
});

export const TOTAL_DURATION = 8;

export const INITIAL_LAYERS: Layer[] = [
  {
    id: 'layer-orb',
    name: 'Hero Orb',
    color: '#8B5CF6',
    targetId: 'layer-orb',
    icon: 'shape',
    clips: [
      {
        id: 'clip-orb-intro',
        label: 'Float In',
        start: 0,
        duration: 2.4,
        easing: bezier('ease-orb-intro', 0.27, 0.05, 0.32, 1),
        props: { x: 160, y: -120, scale: 1.25, opacity: 1 },
      },
      {
        id: 'clip-orb-wiggle',
        label: 'Drift',
        start: 2.5,
        duration: 3,
        easing: bezier('ease-orb-wiggle', 0.37, 0.01, 0.2, 0.99),
        props: { x: 190, y: -80, rotate: -25 },
      },
    ],
  },
  {
    id: 'layer-square',
    name: 'Accent Square',
    color: '#F97316',
    targetId: 'layer-square',
    icon: 'shape',
    clips: [
      {
        id: 'clip-square-pop',
        label: 'Pop',
        start: 0.6,
        duration: 1.2,
        easing: bezier('ease-square-pop', 0.55, 0.09, 0.68, 0.53),
        props: { scale: 1.35, opacity: 1 },
      },
      {
        id: 'clip-square-slide',
        label: 'Slide',
        start: 1.9,
        duration: 2.6,
        easing: bezier('ease-square-slide', 0.18, 0.69, 0.29, 0.99),
        props: { x: -140, y: 60, rotate: 18 },
      },
    ],
  },
  {
    id: 'layer-title',
    name: 'Headline',
    color: '#22D3EE',
    targetId: 'layer-title',
    icon: 'text',
    clips: [
      {
        id: 'clip-title-rise',
        label: 'Rise',
        start: 0.2,
        duration: 1.4,
        easing: bezier('ease-title', 0.17, 0.67, 0.38, 0.96),
        props: { y: -20, opacity: 1, blur: 0 },
      },
      {
        id: 'clip-title-shift',
        label: 'Drift',
        start: 2.1,
        duration: 2.8,
        easing: bezier('ease-title-shift', 0.4, 0.15, 0.05, 1),
        props: { x: 40 },
      },
    ],
  },
];

export const DEFAULT_SELECTED_LAYER = INITIAL_LAYERS[0].id;
export const DEFAULT_SELECTED_CLIP = INITIAL_LAYERS[0].clips[0].id;

