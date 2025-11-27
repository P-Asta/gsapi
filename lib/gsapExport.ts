import type { Layer } from "@/lib/timeline-types";

const formatNumber = (value: number) =>
  Number.isInteger(value) ? value.toString() : value.toFixed(3).replace(/0+$/u, "").replace(/\.$/u, "");

export const generateGsapCode = (layers: Layer[]) => {
  const lines: string[] = [];

  lines.push(`import { gsap } from "gsap";`);
  lines.push(`import { CustomEase } from "gsap/CustomEase";`);
  lines.push("");
  lines.push(`gsap.registerPlugin(CustomEase);`);
  lines.push("");
  lines.push(`const tl = gsap.timeline({ paused: true });`);
  lines.push("");

  const easeMap = new Map<string, [number, number][]>();

  layers.forEach((layer) => {
    layer.clips.forEach((clip) => {
      const { easing } = clip;
      if (!easing || easeMap.has(easing.id)) return;
      easeMap.set(easing.id, easing.handles);
    });
  });

  if (easeMap.size > 0) {
    lines.push("// easing curves");
    easeMap.forEach((handles, id) => {
      if (handles.length < 2) return;
      const [h1, h2] = handles;
      const path = `M0,0 C${formatNumber(h1[0])},${formatNumber(
        h1[1],
      )} ${formatNumber(h2[0])},${formatNumber(h2[1])} 1,1`;
      lines.push(`CustomEase.create("${id}", "${path}");`);
    });
    lines.push("");
  }

  lines.push("// timeline clips");
  layers.forEach((layer) => {
    layer.clips.forEach((clip) => {
      const propsEntries = Object.entries(clip.props ?? {}).filter(
        ([, v]) => typeof v === "number" || typeof v === "string",
      );

      const propLines: string[] = [];
      propsEntries.forEach(([key, value]) => {
        if (typeof value === "number") {
          propLines.push(`    ${key}: ${formatNumber(value)},`);
        } else {
          propLines.push(`    ${key}: "${value}",`);
        }
      });

      const easeId = clip.easing?.id;
      if (easeId) {
        propLines.push(`    ease: "${easeId}",`);
      }

      lines.push(
        `tl.to("#${layer.targetId}", {`,
      );
      lines.push(`    duration: ${formatNumber(clip.duration)},`);
      if (propLines.length > 0) {
        lines.push(...propLines);
      }
      lines.push(`  }, ${formatNumber(clip.start)});`);
    });
  });

  lines.push("");
  lines.push("// play or control the timeline as needed");
  lines.push("// tl.play();");

  return lines.join("\n");
};


