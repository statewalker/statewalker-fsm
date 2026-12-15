# Hallmark audit: explorer and debugger panels (#363)

Scope: component and app panels, not a landing page. Genre: modern-minimal (developer tool).
Locked system: the platform renderer's shadcn tokens (no catalog theme, no macrostructure pick:
the app's information architecture stays). Screens: `screenshots/363/pr3`, `pr4` at 1280 px and
390 px, light and dark.

## Critical

1. **Card-in-card.** Each engine surface's root is an A2UI `Card`, inside a titled region
   (debugger: title, then Card, then the chart's own frame; explorer: the Run card holds
   instance Cards and request Cards). Fix: a surface shown as a panel draws its root Card flat
   (one containment layer); request surfaces stay one card each.
2. **Chromatic flood in the flame chart, hue flips between themes.** Bars use `--chart-2/4`:
   yellow and teal in light, purple and green in dark. Fix: monochrome: finished visits
   `secondary`, active visits `primary` with `primary-foreground` labels, the pick ringed.

## Major

3. **Spinners that flash.** A busy button shows its Spinner at once; most runs finish in
   milliseconds. Fix: show it after 150 ms.
4. **Empty noise.** The debugger's and explorer's Requests section shows "No views yet" when
   nothing is asked. Fix: the requests list says "Nothing asked." (or nothing in the debugger).
5. **Orphaned separators on wrap.** At 390 px the toolbar's vertical separators end lines.
   Fix: hide them below 768 px.
6. **Tabular data without tabular-nums.** History times, run dates, hits, flame labels. Fix:
   `tabular-nums` on numeric columns.
7. **Root overflow.** No `overflow-x: clip` on `html`/`body` (gate 62). Fix: add it.

## Minor

8. **Narrow panel picker** is content-width at 390 px. Fix: full width.
9. **Timeline band** reserves 40 % of the height when the run is short. Fix: size to content,
   capped at 40 %.

2 critical · 5 major · 2 minor
