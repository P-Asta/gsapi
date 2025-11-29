"use client";

import type React from "react";
import { useEffect, useLayoutEffect, useRef } from "react";

import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { CSSPlugin } from "gsap/CSSPlugin";

import { useTimelineStore } from "@/store/useTimelineStore";

gsap.registerPlugin(CustomEase, CSSPlugin);

const ensureEase = (
  curve: { id: string; handles: [number, number][] },
  memo: Map<string, string>
) => {
  if (memo.has(curve.id)) return memo.get(curve.id)!;
  const [h1, h2] = curve.handles;
  const path = `M0,0 C${h1[0]},${h1[1]} ${h2[0]},${h2[1]} 1,1`;
  CustomEase.create(curve.id, path);
  memo.set(curve.id, curve.id);
  return curve.id;
};

const CORE_TARGETS = new Set(["layer-orb", "layer-square", "layer-title"]);

type StagePreviewProps = {
  height?: number;
};

const StagePreview = ({ height = 420 }: StagePreviewProps) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const skipSeekRef = useRef(false);
  const dragStateRef = useRef<{
    targetId: string;
    element: HTMLElement;
    startX: number;
    startY: number;
    startTx: number;
    startTy: number;
  } | null>(null);

  const layers = useTimelineStore((state) => state.layers);
  const currentTime = useTimelineStore((state) => state.currentTime);
  const isPlaying = useTimelineStore((state) => state.isPlaying);
  const totalDuration = useTimelineStore((state) => state.totalDuration);
  const setCurrentTime = useTimelineStore((state) => state.setCurrentTime);
  const setPlaying = useTimelineStore((state) => state.setPlaying);
  const selectedLayerId = useTimelineStore((state) => state.selectedLayerId);
  const upsertPropsFromStage = useTimelineStore(
    (state) => state.upsertPropsFromStage
  );

  useLayoutEffect(() => {
    if (!stageRef.current) return;
    const easeCache = new Map<string, string>();
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "power1.out" },
      });

      layers.forEach((layer) => {
        layer.clips.forEach((clip) => {
          tl.to(
            `#${layer.targetId}`,
            {
              duration: clip.duration,
              ease: ensureEase(clip.easing, easeCache),
              ...clip.props,
            },
            clip.start
          );
        });
      });

      timelineRef.current = tl;
    }, stageRef);

    return () => {
      ctx.revert();
      timelineRef.current?.kill();
      timelineRef.current = null;
    };
  }, [layers]);

  useEffect(() => {
    const tl = timelineRef.current;
    if (!tl) return;
    if (isPlaying) {
      tl.play();
    } else {
      tl.pause();
      if (!skipSeekRef.current) {
        tl.seek(currentTime);
      }
    }
  }, [isPlaying, currentTime, layers]);

  useEffect(() => {
    const tl = timelineRef.current;
    if (!tl) return;
    if (!isPlaying) return;
    let raf: number;
    const tick = () => {
      skipSeekRef.current = true;
      setCurrentTime(tl.time(), "timeline");
      skipSeekRef.current = false;
      if (tl.time() >= totalDuration) {
        setPlaying(false);
      } else {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, setCurrentTime, setPlaying, totalDuration]);

  const handleDragStart = (
    event: React.PointerEvent<HTMLDivElement>,
    targetId: string
  ) => {
    // 선택된 레이어만 드래그 가능하게 제한
    const layer = layers.find((l) => l.targetId === targetId);
    if (!layer || (selectedLayerId && layer.id !== selectedLayerId)) {
      return;
    }

    if (event.button !== 0) return; // 좌클릭만 허용

    event.preventDefault();
    event.stopPropagation();

    const element = event.currentTarget;

    // 드래그 중에는 재생을 멈춰두고 정적인 상태에서 편집
    setPlaying(false);

    // 편집 중에는 항상 보이도록 강제로 opacity를 올려줌
    gsap.set(element, { opacity: 1 });

    const startX = event.clientX;
    const startY = event.clientY;
    const startTx = Number(gsap.getProperty(element, "x")) || 0;
    const startTy = Number(gsap.getProperty(element, "y")) || 0;

    dragStateRef.current = {
      targetId,
      element,
      startX,
      startY,
      startTx,
      startTy,
    };

    const handleMove = (moveEvent: PointerEvent) => {
      if (!dragStateRef.current) return;
      const { element, startX, startY, startTx, startTy } = dragStateRef.current;
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const nextX = startTx + dx;
      const nextY = startTy + dy;

      // 즉시 화면 반영 (스토어는 pointerup 시점에만 업데이트)
      gsap.set(element, { x: nextX, y: nextY });
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);

      if (!dragStateRef.current) return;
      const { targetId: draggedTargetId, element } = dragStateRef.current;
      dragStateRef.current = null;

      const finalX = Number(gsap.getProperty(element, "x")) || 0;
      const finalY = Number(gsap.getProperty(element, "y")) || 0;

      // 타임라인 바(현재 시간) 기준으로 해당 레이어의 xy 클립을
      // 수정하거나, 없다면 새 클립을 추가
      upsertPropsFromStage(draggedTargetId, currentTime, {
        x: finalX,
        y: finalY,
      });
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const dynamicLayers = layers.filter(
    (layer) => !CORE_TARGETS.has(layer.targetId)
  );

  return (
    <section
      className="relative overflow-hidden rounded-[32px] border border-white/12 bg-[#01010a] shadow-[0_30px_120px_rgba(0,0,0,0.65)]"
      style={{ height }}
    >
      <div className="absolute inset-0 opacity-30">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(99,102,241,0.45),transparent_55%),radial-gradient(circle_at_90%_15%,rgba(34,211,238,0.35),transparent_50%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.07)_0%,rgba(255,255,255,0)_40%)]" />
      </div>
      <div
        ref={stageRef}
        className="relative z-10 h-full w-full overflow-hidden bg-gradient-to-br from-[#04050d] via-[#03030a] to-[#05020c]"
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-64 w-64 rounded-full bg-gradient-to-br from-[#1b1f33] to-transparent blur-3xl opacity-60" />
        </div>
        <div className="absolute inset-0">
          <div
            id="layer-orb"
            className="absolute left-16 top-20 h-40 w-40 cursor-move rounded-full bg-gradient-to-br from-[#8b5cf6] via-[#6d5dfc] to-[#22d3ee] opacity-0"
            style={{ filter: "drop-shadow(0 20px 40px rgba(109,93,252,0.35))" }}
            onPointerDown={(event) => handleDragStart(event, "layer-orb")}
          />
          <div
            id="layer-square"
            className="absolute right-20 top-12 h-32 w-32 cursor-move rounded-3xl border border-white/15 bg-[#f97316]/80 opacity-0"
            onPointerDown={(event) => handleDragStart(event, "layer-square")}
          />
          <div
            id="layer-title"
            className="absolute left-16 bottom-14 h-12 w-[320px] cursor-move rounded-2xl bg-white/10 opacity-0"
            style={{ filter: "blur(10px)" }}
            onPointerDown={(event) => handleDragStart(event, "layer-title")}
          />
          {dynamicLayers.map((layer, index) => (
            <div
              key={layer.id}
              id={layer.targetId}
              className="absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 cursor-move rounded-[18px] opacity-0"
              style={{
                left: `calc(48% + ${(index % 4) * 70 - 90}px)`,
                top: `calc(50% + ${Math.floor(index / 4) * 70 - 20}px)`,
                background: `${layer.color}30`,
                border: `1px solid ${layer.color}80`,
              }}
              onPointerDown={(event) => handleDragStart(event, layer.targetId)}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default StagePreview;


