// PROTOTYPE the real process descriptions of the process-explorer-a2ui prototype (its packages'
// HFSM levels), read in place so the debugger explores exactly what the packages declare.

import { definitionRun, type HfsmLevel } from "@/multi/hfsm";
import type { Run } from "@/multi/model";
import { LEVELS } from "../../../process-explorer-a2ui/src-processes/product-report/models.ts";

const of = (pkg: string, title: string, levels: HfsmLevel[]) => levels.map((l) => definitionRun(`def:${pkg}:${l.id}`, `${title} · ${l.name}`, l));

export const DEFINITIONS: Run[] = [...of("product-report", "Product report", LEVELS as HfsmLevel[])];
