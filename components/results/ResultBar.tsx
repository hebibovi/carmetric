"use client";

import { type RefObject, useEffect, useState } from "react";

/** On phones, keeps the result in sight at the bottom while the form is being filled in. */
export function ResultBar({
  label,
  value,
  target,
}: {
  label: string;
  value: string;
  /** The result itself. The bar goes away once the reader has scrolled to it. */
  target: RefObject<HTMLElement | null>;
}) {
  const [below, setBelow] = useState(false);
  useEffect(() => {
    if (!target.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setBelow(!entry.isIntersecting && entry.boundingClientRect.top > 0),
      // The bar's own height does not count as visible space.
      { rootMargin: "0px 0px -96px 0px" },
    );
    observer.observe(target.current);
    return () => observer.disconnect();
  }, [target]);

  if (!below) return null;
  return (
    <button
      type="button"
      data-testid="result-bar"
      onClick={() => target.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
      className="band fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-left text-ink shadow-[0_-4px_16px_rgb(0_0_0/0.18)] outline-offset-[-4px] lg:hidden print:hidden"
    >
      <span className="text-[0.95rem] text-muted">{label}</span>
      <span className="flex shrink-0 items-center gap-3">
        <span className="tabular text-[1.375rem] font-bold">{value}</span>
        <svg aria-hidden="true" width="12" height="8" fill="none" stroke="currentColor">
          <path d="m1.5 1.5 4.5 4.5 4.5-4.5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
    </button>
  );
}
