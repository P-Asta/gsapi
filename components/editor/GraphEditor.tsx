"use client";

import { useRef } from "react";

import { EaseCurve } from "@/lib/timeline-types";

type GraphEditorProps = {
  curve: EaseCurve;
  color: string;
  onHandleChange: (index: number, point: [number, number]) => void;
};

const CANVAS = 220;

const toSvg = ([x, y]: [number, number]) => ({
  x: x * CANVAS,
  y: (1 - y) * CANVAS,
});

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const GraphEditor = ({ curve, color, onHandleChange }: GraphEditorProps) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handlePointerDown = (index: number) => (event: React.PointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const svgRect = svgRef.current?.getBoundingClientRect();
    if (!svgRect) return;
    const move = (moveEvent: PointerEvent) => {
      const x = clamp((moveEvent.clientX - svgRect.left) / svgRect.width, 0, 1);
      const y = clamp(
        1 - (moveEvent.clientY - svgRect.top) / svgRect.height,
        0,
        1
      );
      onHandleChange(index, [x, y]);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const [h1, h2] = curve.handles;
  const p1 = toSvg(h1);
  const p2 = toSvg(h2);

  const pathD = `M0 ${CANVAS} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${CANVAS} 0`;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center justify-between text-sm text-white/70">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-white/40">
            Graph Editor
          </p>
          <p className="font-medium">
            cubic-bezier(
            {curve.handles.map((handle, idx) => (
              <span key={idx} className="text-white">
                {handle[0].toFixed(2)},{handle[1].toFixed(2)}
                {idx === curve.handles.length - 1 ? "" : " · "}
              </span>
            ))}
            )
          </p>
        </div>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${CANVAS} ${CANVAS}`}
        className="mt-4 h-56 w-full bg-[#05070d]"
      >
        <defs>
          <pattern
            id={`grid-${curve.id}`}
            patternUnits="userSpaceOnUse"
            width="20"
            height="20"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width={CANVAS} height={CANVAS} fill={`url(#grid-${curve.id})`} />
        <path
          d={`M0 0 L0 ${CANVAS} ${CANVAS} ${CANVAS} ${CANVAS} 0`}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth={2}
        />
        <path d={pathD} fill="none" stroke={color} strokeWidth={4} />
        <line
          x1={0}
          y1={CANVAS}
          x2={p1.x}
          y2={p1.y}
          stroke={color}
          strokeDasharray="4"
          strokeOpacity={0.6}
        />
        <line
          x1={CANVAS}
          y1={0}
          x2={p2.x}
          y2={p2.y}
          stroke={color}
          strokeDasharray="4"
          strokeOpacity={0.6}
        />
        {[p1, p2].map((point, index) => (
          <g key={index}>
            <circle
              cx={point.x}
              cy={point.y}
              r={10}
              fill="#000"
              stroke="white"
              strokeWidth={2}
              className="cursor-pointer"
              onPointerDown={handlePointerDown(index)}
            />
          </g>
        ))}
      </svg>
    </div>
  );
};

export default GraphEditor;
