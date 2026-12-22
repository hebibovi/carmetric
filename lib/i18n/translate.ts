// Types only: client code must not pull the dictionaries into its bundle.
import type { az } from "./messages/az";

/**
 * The English text is the message key, so English needs no dictionary. `az` defines the
 * set of keys and `ru` must have the same ones: a missing translation is a type error.
 */
export type MsgKey = keyof typeof az;
export type Dictionary = Readonly<Record<MsgKey, string>>;

/** A message with values. Nested messages are translated too. */
export interface Msg {
  key: MsgKey;
  params?: MsgParams;
}
export type MsgParams = Readonly<Record<string, string | number | Msg>>;

export function translate(
  dictionary: Dictionary | null,
  message: MsgKey | Msg,
  params?: MsgParams,
): string {
  const { key, params: own } = typeof message === "string" ? { key: message } : (message as Msg);
  const values = params ?? own;
  const template: string = dictionary?.[key] ?? key;
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name];
    if (value === undefined) return whole;
    return typeof value === "object" ? translate(dictionary, value) : String(value);
  });
}

export interface Translate {
  (message: MsgKey | Msg, params?: MsgParams): string;
  /** Translates the labels of a list of select or radio options. */
  options<T extends string>(
    options: readonly { value: T; label: MsgKey }[],
  ): { value: T; label: string }[];
}

export function createTranslate(dictionary: Dictionary | null): Translate {
  const t = ((message, params) => translate(dictionary, message, params)) as Translate;
  t.options = (options) => options.map((o) => ({ value: o.value, label: t(o.label) }));
  return t;
}
