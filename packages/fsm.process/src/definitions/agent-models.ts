// An agent state's kind of model and effort, independent of any vendor's model names: `agent.tier`
// (edge, small, normal, big) and `agent.effort` (low, medium, high). A host maps tiers to concrete
// models (agents/tiers.ts); a concrete `agent.model` pins one and wins over a tier. Like every
// agent option they apply along the state's path, so a process or a composite sets the default
// for the states inside it.
import type { ProcessState } from "./types.ts";

/** The kinds of model, from the smallest (a local or on-device model) to the biggest. */
export const AGENT_TIERS = ["edge", "small", "normal", "big"] as const;
export type AgentTier = (typeof AGENT_TIERS)[number];

/** How hard the agent thinks. */
export const AGENT_EFFORTS = ["low", "medium", "high"] as const;
export type AgentEffort = (typeof AGENT_EFFORTS)[number];

/** A host's concrete model for each tier it serves. */
export type TierModels = Partial<Record<AgentTier, string>>;

export const isAgentTier = (value: unknown): value is AgentTier =>
  (AGENT_TIERS as readonly unknown[]).includes(value);

export const isAgentEffort = (value: unknown): value is AgentEffort =>
  (AGENT_EFFORTS as readonly unknown[]).includes(value);

/**
 * The model a state's agent asks for, by the nearest `agent` along its chain (the root first) that
 * sets `model` or `tier`: a leaf's `tier` overrides a model its process pins, and a leaf's `model`
 * a tier its process sets. When that block sets both, `model` wins (a pinned concrete model) and
 * `both` says so.
 */
export function agentModelChoiceOf(chain: readonly ProcessState[]): {
  model?: unknown;
  tier?: unknown;
  both?: true;
} {
  for (let i = chain.length - 1; i >= 0; i--) {
    const agent = chain[i].agent as Record<string, unknown> | undefined;
    if (!agent || typeof agent !== "object") continue;
    const model = agent.model;
    const tier = agent.tier;
    if (model !== undefined && tier !== undefined) return { model, tier, both: true };
    if (model !== undefined) return { model };
    if (tier !== undefined) return { tier };
  }
  return {};
}

/**
 * What is wrong with an `agent` block's `tier`, `effort` and `model` (rule A6): errors for unknown
 * values, a warning when the block sets both `model` and `tier`.
 */
export function agentModelProblems(agent: unknown): { message: string; warning?: true }[] {
  if (!agent || typeof agent !== "object") return [];
  const { model, tier, effort } = agent as Record<string, unknown>;
  const out: { message: string; warning?: true }[] = [];
  if (tier !== undefined && !isAgentTier(tier)) {
    out.push({
      message: `agent.tier: ${JSON.stringify(tier)} is not a tier (${AGENT_TIERS.join(", ")})`,
    });
  }
  if (effort !== undefined && !isAgentEffort(effort)) {
    out.push({
      message: `agent.effort: ${JSON.stringify(effort)} is not an effort (${AGENT_EFFORTS.join(", ")})`,
    });
  }
  if (model !== undefined && (typeof model !== "string" || !model)) {
    out.push({ message: `agent.model: ${JSON.stringify(model)} is not a model name` });
  }
  if (model !== undefined && tier !== undefined) {
    out.push({
      message: `agent sets both model ${JSON.stringify(model)} and tier ${JSON.stringify(tier)}: the model wins (a pinned concrete model), the tier is ignored`,
      warning: true,
    });
  }
  return out;
}
