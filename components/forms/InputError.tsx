"use client";

import { useT } from "@/lib/i18n/client";
import type { ReactNode } from "react";

export function InputError({ id, children }: { id: string; children: ReactNode }) {
  const t = useT();
  return (
    <p id={id} className="flex gap-1.5 text-sm text-danger">
      <span aria-hidden="true" className="font-bold">
        !
      </span>
      <span>
        <span className="sr-only">{t("Error:")} </span>
        {children}
      </span>
    </p>
  );
}

export function InputWarning({ id, children }: { id: string; children: ReactNode }) {
  const t = useT();
  return (
    <p id={id} className="flex gap-1.5 text-sm text-warning">
      <span aria-hidden="true" className="font-bold">
        ?
      </span>
      <span>
        <span className="sr-only">{t("Check:")} </span>
        {children}
      </span>
    </p>
  );
}
