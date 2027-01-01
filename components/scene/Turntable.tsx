"use client";

import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import first from "@/assets/cars/turn-first.webp";
import sheet from "@/assets/cars/turn.webp";
import { useT } from "@/lib/i18n/client";

/** The sheet has 60 views, 6° apart, in 6 columns and 10 rows. */
const VIEWS = 60;
const COLUMNS = 6;
const ROWS = 10;
const FRONT = 9;
const KEYS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

const wrap = (n: number) => ((Math.round(n) % VIEWS) + VIEWS) % VIEWS;

/** A car the visitor can turn around. It also turns a little with every new result. */
export function Turntable({ nudge }: { nudge: string | undefined }) {
  const t = useT();
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState(0);
  const at = useRef(0);
  const goal = useRef(0);
  const frame = useRef(0);
  const drag = useRef<{ x: number; from: number } | null>(null);

  const turnTo = useRef((target: number) => {
    goal.current = target;
    cancelAnimationFrame(frame.current);
    const jump = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = performance.now();
    const step = (now: number) => {
      const left = goal.current - at.current;
      at.current += left * Math.min(1, (Math.max(0, now - last) / 1000) * 3.2);
      last = now;
      if (jump || Math.abs(left) < 0.3) at.current = goal.current;
      else frame.current = requestAnimationFrame(step);
      setView(wrap(at.current));
    };
    frame.current = requestAnimationFrame(step);
  });

  useEffect(() => {
    let here = true;
    const image = new Image();
    image.src = sheet.src;
    image.decode().then(
      () => {
        if (!here) return;
        setLoaded(true);
        turnTo.current(FRONT);
      },
      () => {},
    );
    return () => {
      here = false;
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const last = useRef(nudge);
  useEffect(() => {
    if (loaded && last.current !== undefined && nudge !== undefined && last.current !== nudge)
      turnTo.current(Math.round(goal.current) + 5);
    last.current = nudge;
  }, [nudge, loaded]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    cancelAnimationFrame(frame.current);
    drag.current = { x: e.clientX, from: at.current };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    at.current = goal.current = drag.current.from + (e.clientX - drag.current.x) / 12;
    setView(wrap(at.current));
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const by = KEYS[e.key];
    if (!by) return;
    e.preventDefault();
    turnTo.current(Math.round(goal.current) + by);
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={t("Turn the car")}
      aria-valuemin={0}
      aria-valuemax={360 - 360 / VIEWS}
      aria-valuenow={(view * 360) / VIEWS}
      aria-valuetext={`${(view * 360) / VIEWS}°`}
      className="scene-turn"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      style={
        loaded
          ? {
              backgroundImage: `url(${sheet.src})`,
              backgroundSize: `${COLUMNS * 100}% ${ROWS * 100}%`,
              backgroundPosition: `${((view % COLUMNS) * 100) / (COLUMNS - 1)}% ${
                (Math.floor(view / COLUMNS) * 100) / (ROWS - 1)
              }%`,
            }
          : { backgroundImage: `url(${first.src})`, backgroundSize: "100% 100%" }
      }
    />
  );
}
