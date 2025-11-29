"use client";

import GraphEditor from "@/components/editor/GraphEditor";
import { Clip } from "@/lib/timeline-types";
import { useTimelineStore } from "@/store/useTimelineStore";

const getAllowedPropsForClip = (clip: Clip): Array<keyof Clip["props"]> => {
  const label = clip.label.toLowerCase();
  if (label === "xy") return ["x", "y"];
  if (label === "scale") return ["scale"];
  if (label === "rotate") return ["rotate"];
  if (label === "opacity") return ["opacity"];
  if (label === "blur") return ["blur"];
  // 기본은 xy처럼 좌표만 허용
  return ["x", "y"];
};

const PropertyInput = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | undefined;
  onChange: (value: number) => void;
}) => (
  <label className="flex flex-col gap-1 text-xs uppercase tracking-[0.2em] text-white/40">
    {label}
    <input
      type="number"
      value={value ?? 0}
      onChange={(event) => onChange(Number(event.target.value))}
      className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-base text-white outline-none focus:border-white/40"
    />
  </label>
);

const InspectorPanel = () => {
  const layers = useTimelineStore((state) => state.layers);
  const selectedLayerId = useTimelineStore((state) => state.selectedLayerId);
  const selectedClipId = useTimelineStore((state) => state.selectedClipId);
  const updateClipProps = useTimelineStore((state) => state.updateClipProps);
  const updateEaseHandle = useTimelineStore((state) => state.updateEaseHandle);

  const selectedLayer = layers.find((layer) => layer.id === selectedLayerId);
  const selectedClip = selectedLayer?.clips.find(
    (clip) => clip.id === selectedClipId
  );

  if (!selectedLayer || !selectedClip) {
    return (
      <section className="rounded-3xl border border-white/5 bg-[#060910]/80 p-4 text-white/50 shadow-2xl shadow-black/50">
        Select a clip to edit easing and properties.
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-white/5 bg-[#060910]/80 p-4 shadow-2xl shadow-black/60 backdrop-blur">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-[0.3em] text-white/40">
          Inspector
        </p>
        <div className="text-sm text-white/70">
          {selectedLayer.name} · {selectedClip.label}
        </div>
      </header>
      <div className="rounded-2xl border border-white/5 bg-white/5 p-4">
        <div className="grid grid-cols-2 gap-3">
          {getAllowedPropsForClip(selectedClip).map((propKey) => (
            <PropertyInput
              key={propKey}
              label={propKey}
              value={
                typeof selectedClip.props[propKey] === "number"
                  ? (selectedClip.props[propKey] as number)
                  : undefined
              }
              onChange={(value) =>
                updateClipProps(selectedLayer.id, selectedClip.id, {
                  [propKey]: value,
                })
              }
            />
          ))}
        </div>
      </div>
      <GraphEditor
        curve={selectedClip.easing}
        color={selectedLayer.color}
        onHandleChange={(index, point) =>
          updateEaseHandle(selectedLayer.id, selectedClip.id, index, point)
        }
      />
      <div className="rounded-2xl border border-dashed border-white/10 p-3 text-xs text-white/60">
        Tip: drag the bezier handles to shape easing, or type numbers for exact
        values above.
      </div>
    </section>
  );
};

export default InspectorPanel;
