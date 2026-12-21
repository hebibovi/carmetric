"use client";

import Link from "next/link";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-16 sm:px-6" role="alert">
      <h1 className="font-display text-[clamp(2.2rem,5vw,3.2rem)] leading-tight font-semibold">
        Something went wrong on this page
      </h1>
      <p className="mt-3 max-w-[60ch] text-[1.1rem] text-muted">
        The calculator hit an unexpected error. Your inputs were not sent anywhere. Try again, or
        reload the page to start fresh.
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="h-11 rounded-[var(--radius-control)] bg-accent px-5 font-semibold text-on-accent"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-[var(--radius-control)] border border-line-strong px-5 font-medium text-ink"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
