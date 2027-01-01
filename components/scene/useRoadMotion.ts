"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Speed of the road and the wheels. The movement itself is CSS animation; this only
 * changes its rate, so the car pulls away and slows down instead of jumping.
 */
export function useRoadMotion(stage: RefObject<HTMLElement | null>, nudge: string | undefined) {
  const [paused, setPaused] = useState(false);
  const rate = useRef(0);
  const frame = useRef(0);

  const ramp = useRef((from: number, to: number, ms: number) => {
    const el = stage.current;
    if (!el || reduced()) return;
    cancelAnimationFrame(frame.current);
    const moving = el
      .getAnimations({ subtree: true })
      .filter((a) => a.effect?.getTiming().iterations === Infinity);
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, Math.max(0, now - start) / ms);
      rate.current = from + (to - from) * p * (2 - p);
      for (const a of moving) a.playbackRate = rate.current;
      if (p < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  });

  useEffect(() => {
    ramp.current(rate.current, paused ? 0 : 1, paused ? 700 : 1400);
    return () => cancelAnimationFrame(frame.current);
  }, [paused]);

  // A new result: a short press on the pedal.
  const last = useRef(nudge);
  useEffect(() => {
    if (last.current !== undefined && nudge !== undefined && last.current !== nudge && !paused)
      ramp.current(1.8, 1, 1000);
    last.current = nudge;
  }, [nudge, paused]);

  // Nothing moves while the scene is scrolled out of sight.
  useEffect(() => {
    const el = stage.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(([entry]) =>
      el.toggleAttribute("data-away", !entry.isIntersecting),
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [stage]);

  return { paused, toggle: () => setPaused((p) => !p) };
}
