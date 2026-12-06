// PROTOTYPE floating bar (not part of the designs): switch layout (← → keys too), theme and dark
// mode, and drive the run (start, autopilot, pace). Layout and theme live in the URL
// (?variant=&theme=&dark=1) so a view is shareable and reload-stable.
import { ChevronLeft, ChevronRight, Moon, Play, RotateCcw, Sun } from "lucide-react";
import { useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { store, useProcess } from "@/process/store";

export const THEMES = ["zinc", "blue", "violet", "rose", "green", "orange"];

export type View = { variant: string; theme: string; dark: boolean };

export function readView(variants: string[]): View {
  const q = new URLSearchParams(location.search);
  const variant = q.get("variant") ?? variants[0];
  return {
    variant: variants.includes(variant) ? variant : variants[0],
    theme: THEMES.includes(q.get("theme") ?? "") ? (q.get("theme") as string) : "zinc",
    dark: q.get("dark") === "1",
  };
}

export function applyView(v: View) {
  const html = document.documentElement;
  html.dataset.theme = v.theme;
  html.classList.toggle("dark", v.dark);
  const q = new URLSearchParams(location.search);
  q.set("variant", v.variant);
  q.set("theme", v.theme);
  if (v.dark) q.set("dark", "1");
  else q.delete("dark");
  history.replaceState(null, "", `?${q}`);
}

export function PrototypeSwitcher({
  variants,
  view,
  setView,
}: {
  variants: { key: string; name: string }[];
  view: View;
  setView: (v: View) => void;
}) {
  const s = useProcess();
  const i = variants.findIndex((v) => v.key === view.variant);
  const go = (d: number) =>
    setView({ ...view, variant: variants[(i + d + variants.length) % variants.length].key });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable=true], [role=combobox], [role=listbox]"))
        return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const btn = "flex size-7 items-center justify-center rounded-full hover:bg-white/15";
  return (
    <div className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-zinc-900 px-2 py-1.5 text-xs text-zinc-100 shadow-xl ring-1 ring-white/10">
      <button type="button" className={btn} onClick={() => go(-1)} title="Previous layout (←)">
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-36 text-center font-medium">
        {String.fromCharCode(65 + i)} · {variants[i].name}
      </span>
      <button type="button" className={btn} onClick={() => go(1)} title="Next layout (→)">
        <ChevronRight className="size-4" />
      </button>
      <span className="mx-1 h-4 w-px bg-white/20" />
      <Select value={view.theme} onValueChange={(theme) => setView({ ...view, theme })}>
        <SelectTrigger
          size="sm"
          className="h-7 w-24 rounded-full border-white/20 bg-transparent text-xs text-zinc-100 dark:bg-transparent"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {THEMES.map((t) => (
            <SelectItem key={t} value={t}>
              {t}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <button
        type="button"
        className={btn}
        onClick={() => setView({ ...view, dark: !view.dark })}
        title="Dark mode"
      >
        {view.dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </button>
      <span className="mx-1 h-4 w-px bg-white/20" />
      <button
        type="button"
        className="flex h-7 items-center gap-1 rounded-full bg-white px-3 font-medium text-zinc-900 hover:bg-zinc-200"
        onClick={() => store.start()}
      >
        {s.status === "idle" ? <Play className="size-3.5" /> : <RotateCcw className="size-3.5" />}{" "}
        {s.status === "idle" ? "Start" : "Restart"}
      </button>
      <label className="flex items-center gap-1.5 px-2" title="A scripted user answers the stops">
        <Switch checked={s.autopilot} onCheckedChange={(on) => store.setAutopilot(on)} /> Autopilot
      </label>
      <Select value={String(s.pace)} onValueChange={(v) => store.setPace(Number(v))}>
        <SelectTrigger
          size="sm"
          className="h-7 w-24 rounded-full border-white/20 bg-transparent text-xs text-zinc-100 dark:bg-transparent"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {[0, 50, 150, 400].map((p) => (
            <SelectItem key={p} value={String(p)}>
              {p} ms
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
