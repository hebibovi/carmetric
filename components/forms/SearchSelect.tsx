"use client";

import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { useT } from "@/lib/i18n/client";
import { sameText, searchOptions } from "@/lib/search";
import type { Option } from "./fields";

/** A select for long lists: typing narrows the list down. */
export function SearchSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  disabled,
  className = "",
}: {
  label: string;
  value: string;
  options: readonly Option<string>[];
  onChange: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
  className?: string;
}) {
  const t = useT();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [above, setAbove] = useState(false);
  /** What is being typed; null while the field just shows the chosen option. */
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const found = useMemo(() => searchOptions(options, query ?? ""), [options, query]);
  const chosen = options.find((o) => o.value === value);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, found]);

  function show() {
    if (open || disabled) return;
    const box = input.current!.getBoundingClientRect();
    setAbove(window.innerHeight - box.bottom < 220 && box.top > window.innerHeight - box.bottom);
    setActive(Math.max(0, options.indexOf(chosen!)));
    setOpen(true);
  }
  function close() {
    setOpen(false);
    setQuery(null);
  }
  function choose(option: Option<string> | undefined) {
    if (!option) return;
    close();
    if (option.value !== value) onChange(option.value);
  }
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return show();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => Math.min(found.length - 1, Math.max(0, i + step)));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      choose(found[active]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close();
    }
  }

  return (
    <div className={`field flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[0.95rem] font-medium text-ink">
        {label}
      </label>
      <div className="relative min-w-0">
        <input
          ref={input}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? `${id}-list` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={open && found[active] ? `${id}-${active}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          placeholder={placeholder}
          value={query ?? chosen?.label ?? ""}
          onClick={() => {
            if (open) return;
            input.current?.select();
            show();
          }}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            show();
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => {
            // A name typed in full counts as chosen; anything else is undone.
            const typed = query && found.find((o) => sameText(o.label, query));
            if (typed) choose(typed);
            else close();
          }}
          className="select-arrow h-12 w-full min-w-0 cursor-pointer truncate rounded-[var(--radius-control)] border border-control bg-surface pr-9 pl-3 text-ink outline-none placeholder:text-ink focus:border-focus focus:ring-1 focus:ring-focus disabled:cursor-not-allowed disabled:border-line-strong disabled:text-muted disabled:placeholder:text-muted"
        />
        {open && (
          <ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-label={`${label}: ${placeholder}`}
            // Keeps the focus, and with it the list, while an option is being clicked.
            onMouseDown={(e) => e.preventDefault()}
            className={`absolute left-0 z-30 max-h-64 w-max max-w-[calc(100vw-4.5rem)] min-w-full overflow-y-auto overscroll-contain rounded-[var(--radius-control)] border border-control bg-surface p-1 shadow-[0_8px_24px_rgb(0_0_0/0.16)] ${
              above ? "bottom-full mb-1" : "top-full mt-1"
            }`}
          >
            {found.map((o, i) => (
              <li
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={o.value === value}
                onClick={(e) => {
                  choose(o);
                  // Puts the on-screen keyboard away.
                  if ((e.nativeEvent as PointerEvent).pointerType === "touch")
                    input.current?.blur();
                }}
                className={`cursor-pointer rounded-[4px] px-2.5 py-2 aria-selected:bg-accent aria-selected:font-semibold aria-selected:text-on-accent ${
                  i === active
                    ? "bg-raised outline-2 -outline-offset-2 outline-focus"
                    : "hover:bg-raised"
                }`}
              >
                {o.label}
              </li>
            ))}
            {found.length === 0 && (
              <li
                role="option"
                aria-selected={false}
                aria-disabled
                className="px-2.5 py-2 text-muted"
              >
                {t("Nothing found")}
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
