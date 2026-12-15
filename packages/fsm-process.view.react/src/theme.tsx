// The apps' theme: light or dark as the `.dark` class on <html> (the platform renderer's
// convention), following the system's colour scheme unless the person picked one. The pick is
// remembered in this browser only.
import { useEffect, useState } from "react";
import { NativeSelect, NativeSelectOption } from "./ui/native-select.tsx";

export type ThemeChoice = "system" | "light" | "dark";

const KEY = "statewalker.theme";
const CHOICES: ThemeChoice[] = ["system", "light", "dark"];

/** The remembered pick ("system" without one, or where storage is unavailable). */
export function readTheme(): ThemeChoice {
  try {
    const v = globalThis.localStorage?.getItem(KEY);
    return CHOICES.includes(v as ThemeChoice) ? (v as ThemeChoice) : "system";
  } catch {
    return "system";
  }
}

const systemDark = () => globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches === true;

/** Sets `.dark` on the document's root for a pick. */
export function applyTheme(choice: ThemeChoice, root = globalThis.document?.documentElement) {
  root?.classList.toggle("dark", choice === "dark" || (choice === "system" && systemDark()));
}

/** The current pick and its setter; applies it, and follows the system while it is "system". */
export function useTheme(): [ThemeChoice, (choice: ThemeChoice) => void] {
  const [choice, setChoice] = useState<ThemeChoice>(readTheme);
  useEffect(() => {
    applyTheme(choice);
    if (choice !== "system") return;
    const media = globalThis.matchMedia?.("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media?.addEventListener("change", onChange);
    return () => media?.removeEventListener("change", onChange);
  }, [choice]);
  const set = (next: ThemeChoice) => {
    try {
      globalThis.localStorage?.setItem(KEY, next);
    } catch {}
    setChoice(next);
  };
  return [choice, set];
}

/** A labelled pick of the theme: System, Light or Dark. */
export function ThemeSelect() {
  const [choice, setChoice] = useTheme();
  return (
    <NativeSelect
      aria-label="Theme"
      value={choice}
      onChange={(e) => setChoice(e.target.value as ThemeChoice)}
    >
      <NativeSelectOption value="system">System theme</NativeSelectOption>
      <NativeSelectOption value="light">Light</NativeSelectOption>
      <NativeSelectOption value="dark">Dark</NativeSelectOption>
    </NativeSelect>
  );
}
