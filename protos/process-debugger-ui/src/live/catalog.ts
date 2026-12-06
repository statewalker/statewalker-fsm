// PROTOTYPE the process packages of process-explorer-a2ui, the ones a description can be executed
// with, and their HFSM levels as debugger descriptions (runs with no steps, see hfsm.ts).

import { definitionRun, type HfsmLevel } from "@/multi/hfsm";
import type { Run } from "@/multi/model";
import { PACKAGES } from "../../../process-explorer-a2ui/src-processes/packages.ts";

const TITLES: Record<string, string> = { "product-report": "Product report" };

export const DEFINITIONS: Run[] = Object.entries(PACKAGES).flatMap(([key, pkg]) =>
  pkg.levels.map((l) =>
    definitionRun(
      `def:${key}:${l.id}`,
      `${TITLES[key] ?? pkg.title} · ${l.name}`,
      l as unknown as HfsmLevel,
    ),
  ),
);

/** The package and level a description (`def:<package>:<level id>`) stands for. */
export function packageOf(descriptionId: string) {
  const [, pkgKey, levelId] = descriptionId.split(":");
  const pkg = PACKAGES[pkgKey];
  const level = pkg ? pkg.levels.findIndex((l) => l.id === levelId) : -1;
  return pkg && level >= 0 ? { pkgKey, pkg, level } : undefined;
}
