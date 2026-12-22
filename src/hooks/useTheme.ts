import { useCallback, useState } from "react";
import { flushSync } from "react-dom";
import { STORAGE_KEYS } from "../config.ts";

// the switch that is fading now, so a quick second click does not end the newer one early
let current = 0;

// the browser gives every press during a fade to the html element.
// the press ends the fade, and its click goes to what is under the pointer
function passPressOn(fade: ViewTransition) {
  const root = document.documentElement;
  // the html element keeps getting the presses until the page is drawn again
  const afterFade = (next: () => void) => {
    const wait = () => requestAnimationFrame(() => requestAnimationFrame(next));
    fade.finished.then(wait, wait);
  };
  const onPress = () => {
    fade.skipTransition();
    const onClick = (event: MouseEvent) => {
      if (event.target !== root) return;
      // or it would count as a click outside of what it opens
      event.stopPropagation();
      const send = () => {
        const target = document.elementFromPoint(event.clientX, event.clientY);
        if (!target || target === root) return;
        target.closest<HTMLElement>("input, select")?.focus();
        target.dispatchEvent(new MouseEvent("click", event));
      };
      afterFade(send);
    };
    root.addEventListener("click", onClick, { capture: true, once: true });
  };
  root.addEventListener("pointerdown", onPress, { capture: true, once: true });
  afterFade(() => root.removeEventListener("pointerdown", onPress, { capture: true }));
}

// change the whole page at once, faded by the browser where it can and motion is welcome
function switchPage(change: () => void) {
  const root = document.documentElement;
  const mine = (current += 1);
  const finish = () => {
    if (mine === current) root.classList.remove("theme-switch");
  };
  root.classList.add("theme-switch");
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    change();
    // the new colours are drawn first, or every element would start its own fade after all
    requestAnimationFrame(() => requestAnimationFrame(finish));
    return;
  }
  const fade = document.startViewTransition(change);
  // a skipped fade is fine, the theme has changed either way
  fade.ready.catch(() => {});
  fade.finished.then(finish, finish);
  passPressOn(fade);
}

function readTheme(): "light" | "dark" {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

// the first theme is set by a small script in index.html (no flash before react loads)
export function useTheme() {
  const [theme, setTheme] = useState(readTheme);

  const toggle = useCallback(() => {
    switchPage(() => {
      // read in here, because a quick second click comes before the first change
      const next = readTheme() === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      // stored as a plain string, like the original version
      try {
        window.localStorage.setItem(STORAGE_KEYS.theme, next);
      } catch {
        // the theme still works for this visit
      }
      flushSync(() => setTheme(next));
    });
  }, []);

  return { theme, toggle };
}
