"use client";

import type { StaticImageData } from "next/image";
import { type CSSProperties, useEffect, useRef } from "react";
import bmw from "@/assets/cars/bmw.webp";
import bmwFast from "@/assets/cars/bmw-fast.webp";
import bmwRim from "@/assets/cars/bmw-rim.webp";
import eclass from "@/assets/cars/eclass.webp";
import eclassFast from "@/assets/cars/eclass-fast.webp";
import eclassRim from "@/assets/cars/eclass-rim.webp";
import outlander from "@/assets/cars/outlander.webp";
import sportage from "@/assets/cars/sportage.webp";
import sportagePrimer from "@/assets/cars/sportage-primer.webp";
import pack from "@/assets/cars/pack.webp";
import sclass from "@/assets/cars/sclass.webp";
import sclassFast from "@/assets/cars/sclass-fast.webp";
import sclassRim from "@/assets/cars/sclass-rim.webp";
import tesla from "@/assets/cars/tesla.webp";
import teslaFast from "@/assets/cars/tesla-fast.webp";
import teslaRim from "@/assets/cars/tesla-rim.webp";
import workshop from "@/assets/cars/workshop.webp";
import xray from "@/assets/cars/xray.webp";
import { CalculatorTabs } from "@/components/layout/CalculatorTabs";
import type { CalculatorId } from "@/lib/constants/calculators";
import { useT } from "@/lib/i18n/client";
import { type RoadCar, useScene } from "@/lib/scene";
import { useRoadMotion } from "./useRoadMotion";

/** Left, top and width of each wheel rim, in % of the picture. */
type Rim = readonly [left: number, top: number, width: number];
interface Driving {
  body: StaticImageData;
  rim: StaticImageData;
  /** The same rim blurred by speed. */
  fast: StaticImageData;
  rims: readonly [Rim, Rim];
}

const DRIVING: Record<RoadCar | "sclass", Driving> = {
  bmw: {
    body: bmw,
    rim: bmwRim,
    fast: bmwFast,
    rims: [
      [20.899, 69.343, 8.712],
      [75.192, 69.726, 8.712],
    ],
  },
  eclass: {
    body: eclass,
    rim: eclassRim,
    fast: eclassFast,
    rims: [
      [21.189, 67.032, 9.645],
      [74.351, 67.02, 9.645],
    ],
  },
  tesla: {
    body: tesla,
    rim: teslaRim,
    fast: teslaFast,
    rims: [
      [19.833, 64.697, 10.333],
      [74.833, 65, 10.333],
    ],
  },
  sclass: {
    body: sclass,
    rim: sclassRim,
    fast: sclassFast,
    rims: [
      [20.769, 66.437, 10],
      [74.231, 66.437, 10],
    ],
  },
};

function Pic({ src, className }: { src: StaticImageData; className?: string }) {
  return (
    // A static export has no image optimiser; the files are already compressed.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src.src} width={src.width} height={src.height} alt="" className={className} />
  );
}

/** Mountains, road and a car driving past them. */
function Road({ car, nudge }: { car: RoadCar | "sclass"; nudge: string | undefined }) {
  const t = useT();
  const stage = useRef<HTMLDivElement>(null);
  const { paused, toggle } = useRoadMotion(stage, nudge);
  const { body, rim, fast, rims } = DRIVING[car];
  return (
    <>
      <div
        ref={stage}
        aria-hidden="true"
        data-paused={paused ? "" : undefined}
        className="scene-stage scene-sky"
      >
        <div className="scene-world">
          <div className="scene-cloud" />
          <div className="scene-hills" />
          <div className="scene-field" />
          <div className="scene-road" />
          <div className="scene-rail" />
        </div>
        <div key={car} className="scene-car scene-appear">
          <Pic src={body} className="scene-body" />
          {rims.map(([left, top, width]) => (
            <div
              key={left}
              className="scene-rim"
              style={{ left: `${left}%`, top: `${top}%`, width: `${width}%` }}
            >
              <Pic src={rim} className="scene-slow" />
              <Pic src={fast} className="scene-fast" />
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-label={t(paused ? "Play the animation" : "Pause the animation")}
        className="scene-pause print-hide"
      >
        <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
          <path fill="currentColor" d={paused ? "M4 2v14l12-7z" : "M3 2h4v14H3zM11 2h4v14h-4z"} />
        </svg>
      </button>
    </>
  );
}

/** The part of the car that the down payment already covers is painted; the bank owns the rest. */
function Paint({ share }: { share: number | undefined }) {
  const t = useT();
  // The car fills the picture from 4.8% to 95.2%.
  const part = Math.min(1, Math.max(0, share ?? 0));
  const edge = 4.8 + part * 90.4;
  const paid = Math.round(part * 100);
  return (
    <div aria-hidden="true" className="scene-stage scene-studio">
      <div
        className="scene-car scene-loan"
        style={{ "--edge": `${edge}%`, "--part": part } as CSSProperties}
      >
        <Pic src={sportagePrimer} className="scene-body" />
        <div className="scene-paint">
          <Pic src={sportage} className="scene-body" />
        </div>
        {share !== undefined && (
          <>
            <div className="scene-mark" />
            <div className="scene-split">
              <p>
                {t("Down payment")} <b>{paid} %</b>
              </p>
              <p>
                {t("On credit")} <b>{100 - paid} %</b>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** The body turns transparent and the battery fills; it fills again with every new result. */
function Battery({ nudge }: { nudge: string | undefined }) {
  const cells = useRef<HTMLDivElement>(null);
  const last = useRef(nudge);
  useEffect(() => {
    const changed = last.current !== undefined && nudge !== undefined && last.current !== nudge;
    last.current = nudge;
    if (!changed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fill = cells.current?.animate(
      [{ clipPath: "inset(0 70% 0 0)" }, { clipPath: "inset(0 29.6% 0 0)" }],
      { duration: 1300, easing: "ease-in-out" },
    );
    return () => fill?.cancel();
  }, [nudge]);
  return (
    <div aria-hidden="true" className="scene-stage scene-night">
      <div className="scene-car">
        <Pic src={xray} className="scene-body scene-xray" />
        <Pic src={tesla} className="scene-body scene-shell" />
        <div ref={cells} className="scene-pack">
          <Pic src={pack} className="scene-body" />
        </div>
      </div>
    </div>
  );
}

/** The car goes up on a scissor lift in a workshop. */
function Lift() {
  return (
    <div aria-hidden="true" className="scene-stage scene-garage">
      <div className="scene-car">
        <Pic src={workshop} className="scene-workshop" />
        <div className="scene-floor" />
        <svg className="scene-scissor" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M4 100 48 0M4 0 48 100M52 100 96 0M52 0 96 100" />
        </svg>
        <div className="scene-base" />
        <div className="scene-lift">
          <Pic src={outlander} className="scene-body" />
          <div className="scene-deck" />
        </div>
      </div>
    </div>
  );
}

/** Top of every calculator: its tabs, the result so far and a car that reacts to it. */
export function CarScene({ id, title }: { id: CalculatorId; title: string }) {
  const { label, value, share, car = "bmw" } = useScene();
  return (
    <div className="scene" data-dark={id === "ev" ? "" : undefined}>
      {id === "fuel" && <Road car={car} nudge={value} />}
      {id === "yearly" && <Road car="eclass" nudge={value} />}
      {id === "customs" && <Road car="sclass" nudge={value} />}
      {id === "loan" && <Paint share={share} />}
      {id === "ev" && <Battery nudge={value} />}
      {id === "maintenance" && <Lift />}
      <div className="scene-text mx-auto max-w-[1200px] px-4 sm:px-6">
        <CalculatorTabs active={id} />
        <h1 className="mt-3 max-w-[22ch] text-[1.25rem] leading-tight font-semibold sm:mt-5 sm:max-w-[34ch] sm:text-[1.5rem]">
          {title}
        </h1>
        {/* The result panel below says the same to screen readers. */}
        {value !== undefined && (
          <div aria-hidden="true" data-testid="scene-figure" className="print-hide">
            <p className="tabular mt-1 text-[clamp(2.5rem,6.5vw,5rem)] leading-[1.1] font-bold tracking-[-0.03em] whitespace-nowrap">
              {value}
            </p>
            <p className="font-medium sm:text-[1.125rem]">{label}</p>
          </div>
        )}
      </div>
    </div>
  );
}
