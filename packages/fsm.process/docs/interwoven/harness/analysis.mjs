// The analysis of design C as text: roles, storylines and scenes, without the machines (states, moves, conditions, clocks).
export function analysis(p) {
  const end = (t) => (/[.!?]$/.test(t ?? "") ? t : `${t}.`);
  return `# An analysis of the process

${p.goal ?? ""}

## Who takes part

${p.roles.map((r) => `- **${r.id}** (${r.kind}). Wants: ${end(r.goal)} ${end(r.behaviour)}`).join("\n")}

## The storylines: each aspect that has a life of its own

${Object.entries(p.storylines)
  .map(
    ([id, l]) =>
      `- **${id}**: ${end(l.about)} There is one for each ${l.key}. What can be true of it in its life: ${Object.values(
        l.states,
      )
        .map((s) => String(s).replace(/\.$/, ""))
        .join("; ")}.`,
  )
  .join("\n")}

## The scenes: the moments in which storylines meet

${Object.entries(p.scenes)
  .map(
    ([id, s]) =>
      `### ${id}\n\nWhat happens: ${end(s.says)} On stage: ${s.on.join(", ")}. Goal: ${end(s.goal)}\n\nIt can end so:\n${s.outcomes.map((o) => `- ${end(o.says)}`).join("\n")}\n\nWhen it is over:\n${s.acceptance.map((a) => `- ${end(a.says ?? a)}`).join("\n")}`,
  )
  .join("\n\n")}
${p.questions?.length ? `\n## Open in the source, and taken so\n\n${p.questions.map((q) => `- ${q.question} ${end(q.default)}`).join("\n")}\n` : ""}`;
}
