// Stand-ins for the Report agents (Outline, Frame), played offline.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try {
    for await (const c of chunks) s += d.decode(c, { stream: true });
  } catch {
    return undefined;
  }
  return s;
};

// Judgments keyed by the brief's subject: how many sections the outline drops on a first try.
// "Edge caching": one section missing once (the check sends it back); "Cold storage tiers": always.
const DROPS: Record<string, "once" | "always"> = {
  "Edge caching": "once",
  "Cold storage tiers": "always",
};

type Plan = { title: string; sections: { heading: string; bullets: string[] }[] };

function render(plan: Plan) {
  const lines = [`# ${plan.title}`, ""];
  plan.sections.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.heading}`);
    for (const b of s.bullets) lines.push(`   - ${b}`);
  });
  return lines.join("\n") + "\n";
}

function parse(md: string): Plan {
  const title = /^# (.*)$/m.exec(md)?.[1] ?? "";
  const sections: Plan["sections"] = [];
  for (const line of md.split("\n")) {
    const h = /^\d+\. (.*)$/.exec(line);
    if (h) sections.push({ heading: h[1], bullets: [] });
    const b = /^\s+- (.*)$/.exec(line);
    if (b && sections.length) sections[sections.length - 1].bullets.push(b[1]);
  }
  return { title, sections };
}

export async function Outline(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  const previous = await text(call.files.read("/outline.md"));
  let plan: Plan;
  if (previous && /sent the outline back/.test(reason)) {
    // Revise the previous outline as the comments ask.
    plan = parse(previous);
    const comments = String(call.inputs.outlineComments ?? reason);
    if (/shorter/i.test(comments)) {
      const words = plan.title.split(" ");
      plan.title = words.length > 1 ? words.slice(0, -1).join(" ") : plan.title;
    } else {
      const first = plan.sections[0];
      first.bullets = [...first.bullets.slice(0, 2), `Also: ${comments}`];
    }
  } else {
    plan = {
      title: `A report on ${brief.subject} for ${brief.audience}`,
      sections: brief.questions.map((q) => {
        const heading = q.replace(/\?\s*$/, "").trim();
        return {
          heading,
          bullets: [`What ${heading.toLowerCase()} means for ${brief.audience}`, "The evidence, with one example"],
        };
      }),
    };
    const drop = DROPS[brief.subject];
    const told = /one section per question/.test(reason);
    if (drop === "always" || (drop === "once" && !told)) plan.sections = plan.sections.slice(0, -1);
  }
  await call.files.write("/outline.md", enc(render(plan)));
  return { outputs: { outline: plan }, summary: `Outline: ${plan.sections.length} sections.` };
}

export async function Frame(call: Call) {
  const brief = call.inputs.brief as { subject: string; audience: string; questions: string[] };
  const sections = call.inputs.sections as { heading: string; text: string }[];
  const changed = sections.filter((s) => /Changed on request/.test(s.text)).map((s) => s.heading);
  const intro =
    `This report answers ${brief.questions.length} questions on ${brief.subject} for ${brief.audience}. ` +
    `It covers, in order: ${sections.map((s) => s.heading).join("; ")}.` +
    (changed.length ? ` Revised on request: ${changed.join("; ")}.` : "");
  const conclusion = `Taken together, the sections on ${sections.map((s) => s.heading).join(", ")} answer the brief.`;
  await call.files.write("/intro.md", enc(intro + "\n"));
  await call.files.write("/conclusion.md", enc(conclusion + "\n"));
  return { outputs: { summary: `Introduction and conclusion for ${sections.length} sections.` }, summary: "framed" };
}
