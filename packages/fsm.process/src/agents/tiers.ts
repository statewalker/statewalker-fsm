// Model tiers and effort: which concrete model and effort an agent call runs with. A chart asks for
// a kind of model (`agent.tier`: edge, small, normal, big) and an effort (`agent.effort`: low,
// medium, high) without naming a vendor's model; the host maps tiers to models (`createAgents`'
// `tiers`, over the adapter's own defaults, such as the claude preset's). A concrete `agent.model`
// pins a model and wins over a tier. Whatever is not as asked is recorded as a note.
import {
  type AgentEffort,
  type AgentTier,
  isAgentEffort,
  isAgentTier,
  type TierModels,
} from "../core/index.ts";

export type ModelResolution = {
  /** The concrete model, after aliases and tiers; undefined: the adapter's default model. */
  model?: string;
  /** The tier asked for, when the model came from it (not when a model pinned one). */
  tier?: AgentTier;
  /** The effort asked for, when the chart sets a known one. */
  effort?: AgentEffort;
  /** How the resolution departs from what the chart asked. */
  notes: string[];
};

/**
 * Resolves a state's model and effort. `choice` is `agentModelChoiceOf`'s (the nearest block that
 * sets a model or a tier), `effort` the state's `agent.effort`.
 *
 * - A model wins: resolved through `aliases`.
 * - A tier is resolved through the host's `tiers`, then the adapter's, then `aliases` (a tier may
 *   name an alias). `edge` (a small local or on-device model) with no model of its own falls back
 *   to the small tier's, with a note. A tier no one maps leaves the model to the adapter, with a
 *   note.
 * - An effort reaches the adapter; one that does not support effort ignores it (a note).
 */
export function resolveAgentModel(
  choice: { model?: unknown; tier?: unknown; both?: true },
  effort: unknown,
  options: {
    aliases?: Record<string, string>;
    tiers?: TierModels;
    adapterTiers?: TierModels;
    /** Whether the adapter passes an effort on to its agent. */
    adapterEffort?: boolean;
    adapterName: string;
  },
): ModelResolution {
  const notes: string[] = [];
  const out: ModelResolution = { notes };
  const alias = (name: string) => options.aliases?.[name] ?? name;
  if (typeof choice.model === "string" && choice.model) {
    out.model = alias(choice.model);
    if (choice.both)
      notes.push(`the model ${choice.model} wins over the tier ${String(choice.tier)}`);
  } else if (isAgentTier(choice.tier)) {
    const tier = choice.tier;
    out.tier = tier;
    const map: TierModels = { ...options.adapterTiers, ...options.tiers };
    const mapped = map[tier];
    if (mapped) out.model = alias(mapped);
    else if (tier === "edge" && map.small) {
      out.model = alias(map.small);
      notes.push("no edge model: the small tier's model is used");
    } else {
      notes.push(`no model for the tier ${tier}: the adapter's default model is used`);
    }
  } else if (choice.tier !== undefined) {
    notes.push(`unknown tier ${JSON.stringify(choice.tier)}: the adapter's default model is used`);
  }
  if (isAgentEffort(effort)) {
    out.effort = effort;
    if (!options.adapterEffort) {
      notes.push(
        `the adapter "${options.adapterName}" does not support effort: ${effort} is ignored`,
      );
    }
  } else if (effort !== undefined) {
    notes.push(`unknown effort ${JSON.stringify(effort)}: ignored`);
  }
  return out;
}

/**
 * Parses tier overrides as a host's command line gives them: `small=claude-haiku-5-5`, one each.
 * Throws on an unknown tier or a missing model.
 */
export function parseTierOverrides(items: readonly string[]): TierModels {
  const out: TierModels = {};
  for (const item of items) {
    const eq = item.indexOf("=");
    const tier = eq < 0 ? item : item.slice(0, eq);
    const model = eq < 0 ? "" : item.slice(eq + 1).trim();
    if (!isAgentTier(tier)) {
      throw new Error(`--tier ${item}: "${tier}" is not a tier (edge, small, normal, big)`);
    }
    if (!model) throw new Error(`--tier ${item}: give the model, as ${tier}=<model>`);
    out[tier] = model;
  }
  return out;
}
