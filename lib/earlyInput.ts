type Early = HTMLInputElement | HTMLSelectElement | HTMLButtonElement;

declare global {
  interface Window {
    /** What was changed or pressed before the page could react, with the value it got. */
    __early?: Map<Early, string | boolean>;
  }
}

/**
 * Inline script for the top of the page. On a slow connection visitors reach the fields before
 * React has started, and React then puts its own values back. This notes what they did.
 */
export const EARLY_INPUT_SCRIPT = `(function(){var m=window.__early=new Map();
function note(e){if(!window.__early)return;
var t=e.target,c=e.type==="click",n=c?t.closest&&t.closest("button"):t;
if(!n||!("value" in n))return;
m.set(n,c||(n.type==="checkbox"||n.type==="radio"?n.checked:n.value))}
["input","change","click"].forEach(function(x){window.addEventListener(x,note,true)})})()`;

/** Writes past React's own record of the value, so that the event below counts as a change. */
function setNative(node: HTMLInputElement | HTMLSelectElement, value: string) {
  const proto = node instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(proto.prototype, "value")?.set?.call(node, value);
}

/** Ends the noting. To be called in the commit in which React takes over the page. */
export function takeEarlyInput(): () => Promise<void> {
  const early = window.__early;
  window.__early = undefined;
  // A press can make React take over at once and then handle that press itself. It does so for
  // fields too, but only after putting its own value back, so those still have to be replayed.
  const pressed = window.event?.target;
  for (const node of early?.keys() ?? []) {
    if (node instanceof HTMLButtonElement && pressed instanceof Node && node.contains(pressed)) {
      early?.delete(node);
    }
  }
  return () => replay(early);
}

/** Does what the visitor did before the page had started once more, now that it can react. */
async function replay(early: Window["__early"]) {
  const active = document.activeElement;
  for (const [node, value] of early ?? []) {
    if (!node.isConnected || node.disabled) continue;
    if (node instanceof HTMLButtonElement) {
      node.click();
    } else if (typeof value === "boolean") {
      if (node instanceof HTMLSelectElement) continue;
      node.checked = !value;
      node.click();
    } else {
      if (node instanceof HTMLInputElement) node.value = `${value} `;
      setNative(node, value);
      node.dispatchEvent(
        new Event(node instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }),
      );
    }
    // Lets the page settle, as one choice can decide what the next one means.
    await new Promise((resolve) => setTimeout(resolve));
  }
  if (active instanceof HTMLInputElement && active === document.activeElement) {
    // The field did not hear that it has the focus. The press tells it to leave the caret alone.
    active.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    active.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  }
}
