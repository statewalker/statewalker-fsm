var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// process:scripted/index.ts
var scripted_exports = {};
__export(scripted_exports, {
  ProposeOutline: () => ProposeOutline,
  WriteIntroductionAndConclusion: () => WriteIntroductionAndConclusion
});

// process:scripted/standins.json
var standins_default = {
  ProposeOutline: [
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 1,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 2,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 3,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 4,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 5,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 6,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 7,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 8,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 9,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 10,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 11,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Fusion heating"
        }
      },
      attempt: 12,
      fail: "The assistant found no source on this subject."
    },
    {
      when: {
        subject: {
          contains: "Quantum batteries"
        }
      },
      attempt: 1,
      fail: "The assistant found nothing to outline on this subject."
    },
    {
      when: {
        subject: {
          contains: "Quantum batteries"
        }
      },
      attempt: 2,
      fail: "The assistant found nothing to outline on this subject."
    },
    {
      when: {
        subject: {
          contains: "Quantum batteries"
        }
      },
      attempt: 3,
      fail: "The assistant found nothing to outline on this subject."
    },
    {
      when: {
        subject: {
          contains: "Heat pumps"
        }
      },
      attempt: 1,
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "",
          sections: [
            {
              question: 1,
              heading: "{{inputs.questions.0}}",
              points: [
                "Only one point."
              ]
            }
          ]
        }
      },
      summary: "A malformed outline: no title, one section, one bullet point."
    },
    {
      when: {
        comments: {
          absent: false
        }
      },
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "{{inputs.title}} (revised: {{inputs.comments}})",
          sections: "{{inputs.sections}}"
        }
      },
      summary: "The last outline shown, its title revised from the comments."
    },
    {
      when: {
        subject: {
          contains: "(1 question)"
        }
      },
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "{{inputs.subject}}",
          sections: [
            {
              question: 1,
              heading: "{{inputs.questions.0}}",
              points: [
                "The short answer to question 1.",
                "What it means for {{inputs.audience}}."
              ]
            }
          ]
        }
      },
      summary: "An outline for 1 question, each heading the question itself."
    },
    {
      when: {
        subject: {
          contains: "(3 questions)"
        }
      },
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "{{inputs.subject}}",
          sections: [
            {
              question: 1,
              heading: "{{inputs.questions.0}}",
              points: [
                "The short answer to question 1.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 2,
              heading: "{{inputs.questions.1}}",
              points: [
                "The short answer to question 2.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 3,
              heading: "{{inputs.questions.2}}",
              points: [
                "The short answer to question 3.",
                "What it means for {{inputs.audience}}."
              ]
            }
          ]
        }
      },
      summary: "An outline for 3 questions, each heading the question itself."
    },
    {
      when: {
        subject: {
          contains: "(4 questions)"
        }
      },
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "{{inputs.subject}}",
          sections: [
            {
              question: 1,
              heading: "{{inputs.questions.0}}",
              points: [
                "The short answer to question 1.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 2,
              heading: "{{inputs.questions.1}}",
              points: [
                "The short answer to question 2.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 3,
              heading: "{{inputs.questions.2}}",
              points: [
                "The short answer to question 3.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 4,
              heading: "{{inputs.questions.3}}",
              points: [
                "The short answer to question 4.",
                "What it means for {{inputs.audience}}."
              ]
            }
          ]
        }
      },
      summary: "An outline for 4 questions, each heading the question itself."
    },
    {
      when: {
        subject: {
          contains: "(5 questions)"
        }
      },
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "{{inputs.subject}}",
          sections: [
            {
              question: 1,
              heading: "{{inputs.questions.0}}",
              points: [
                "The short answer to question 1.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 2,
              heading: "{{inputs.questions.1}}",
              points: [
                "The short answer to question 2.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 3,
              heading: "{{inputs.questions.2}}",
              points: [
                "The short answer to question 3.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 4,
              heading: "{{inputs.questions.3}}",
              points: [
                "The short answer to question 4.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 5,
              heading: "{{inputs.questions.4}}",
              points: [
                "The short answer to question 5.",
                "What it means for {{inputs.audience}}."
              ]
            }
          ]
        }
      },
      summary: "An outline for 5 questions, each heading the question itself."
    },
    {
      when: {
        subject: {
          contains: "(6 questions)"
        }
      },
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "{{inputs.subject}}",
          sections: [
            {
              question: 1,
              heading: "{{inputs.questions.0}}",
              points: [
                "The short answer to question 1.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 2,
              heading: "{{inputs.questions.1}}",
              points: [
                "The short answer to question 2.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 3,
              heading: "{{inputs.questions.2}}",
              points: [
                "The short answer to question 3.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 4,
              heading: "{{inputs.questions.3}}",
              points: [
                "The short answer to question 4.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 5,
              heading: "{{inputs.questions.4}}",
              points: [
                "The short answer to question 5.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 6,
              heading: "{{inputs.questions.5}}",
              points: [
                "The short answer to question 6.",
                "What it means for {{inputs.audience}}."
              ]
            }
          ]
        }
      },
      summary: "An outline for 6 questions, each heading the question itself."
    },
    {
      when: {
        subject: {
          contains: "(7 questions)"
        }
      },
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "{{inputs.subject}}",
          sections: [
            {
              question: 1,
              heading: "{{inputs.questions.0}}",
              points: [
                "The short answer to question 1.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 2,
              heading: "{{inputs.questions.1}}",
              points: [
                "The short answer to question 2.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 3,
              heading: "{{inputs.questions.2}}",
              points: [
                "The short answer to question 3.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 4,
              heading: "{{inputs.questions.3}}",
              points: [
                "The short answer to question 4.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 5,
              heading: "{{inputs.questions.4}}",
              points: [
                "The short answer to question 5.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 6,
              heading: "{{inputs.questions.5}}",
              points: [
                "The short answer to question 6.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 7,
              heading: "{{inputs.questions.6}}",
              points: [
                "The short answer to question 7.",
                "What it means for {{inputs.audience}}."
              ]
            }
          ]
        }
      },
      summary: "An outline for 7 questions, each heading the question itself."
    },
    {
      when: {
        subject: {
          contains: "(8 questions)"
        }
      },
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "{{inputs.subject}}",
          sections: [
            {
              question: 1,
              heading: "{{inputs.questions.0}}",
              points: [
                "The short answer to question 1.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 2,
              heading: "{{inputs.questions.1}}",
              points: [
                "The short answer to question 2.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 3,
              heading: "{{inputs.questions.2}}",
              points: [
                "The short answer to question 3.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 4,
              heading: "{{inputs.questions.3}}",
              points: [
                "The short answer to question 4.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 5,
              heading: "{{inputs.questions.4}}",
              points: [
                "The short answer to question 5.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 6,
              heading: "{{inputs.questions.5}}",
              points: [
                "The short answer to question 6.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 7,
              heading: "{{inputs.questions.6}}",
              points: [
                "The short answer to question 7.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 8,
              heading: "{{inputs.questions.7}}",
              points: [
                "The short answer to question 8.",
                "What it means for {{inputs.audience}}."
              ]
            }
          ]
        }
      },
      summary: "An outline for 8 questions, each heading the question itself."
    },
    {
      outputs: {
        event: "proposed",
        proposedOutline: {
          title: "{{inputs.subject}}",
          sections: [
            {
              question: 1,
              heading: "{{inputs.questions.0}}",
              points: [
                "The short answer to question 1.",
                "What it means for {{inputs.audience}}."
              ]
            },
            {
              question: 2,
              heading: "{{inputs.questions.1}}",
              points: [
                "The short answer to question 2.",
                "What it means for {{inputs.audience}}."
              ]
            }
          ]
        }
      },
      summary: "An outline for two questions, each heading the question itself."
    }
  ],
  WriteIntroductionAndConclusion: [
    {
      when: {
        title: {
          contains: "Geothermal twice"
        }
      },
      attempt: 4,
      fail: "The assistant could not write the introduction and the conclusion."
    },
    {
      when: {
        title: {
          contains: "Geothermal twice"
        }
      },
      attempt: 5,
      fail: "The assistant could not write the introduction and the conclusion."
    },
    {
      when: {
        title: {
          contains: "Geothermal twice"
        }
      },
      attempt: 6,
      fail: "The assistant could not write the introduction and the conclusion."
    },
    {
      when: {
        title: {
          contains: "Geothermal"
        }
      },
      attempt: 1,
      fail: "The assistant could not write the introduction and the conclusion."
    },
    {
      when: {
        title: {
          contains: "Geothermal"
        }
      },
      attempt: 2,
      fail: "The assistant could not write the introduction and the conclusion."
    },
    {
      when: {
        title: {
          contains: "Geothermal"
        }
      },
      attempt: 3,
      fail: "The assistant could not write the introduction and the conclusion."
    },
    {
      when: {
        title: {
          contains: "Tidal"
        }
      },
      attempt: 1,
      outputs: {
        event: "written",
        introduction: "This report covers {{inputs.title}}.",
        conclusion: ""
      },
      summary: "An introduction without a conclusion."
    },
    {
      outputs: {
        event: "written",
        introduction: 'This report covers {{inputs.title}}. Its first section is "{{inputs.sections.0.heading}}".',
        conclusion: "The sections above answer every question asked about {{inputs.title}}."
      },
      summary: "The introduction and the conclusion."
    }
  ]
};

// process:lib/standins.ts
var table = standins_default;
async function readText(call, path) {
  const dec = new TextDecoder();
  let out = "";
  let any = false;
  try {
    for await (const chunk of call.files.read(path.startsWith("/") ? path : `/${path}`)) {
      out += dec.decode(chunk, { stream: true });
      any = true;
    }
  } catch {
    return void 0;
  }
  return any ? out : void 0;
}
function holds(matcher, value) {
  if (matcher && typeof matcher === "object" && !Array.isArray(matcher)) {
    const m = matcher;
    const keys = Object.keys(m);
    if (keys.length === 1 && keys[0] === "absent") return (value === void 0 || value === null || value === "") === Boolean(m.absent);
    if (keys.length === 1 && keys[0] === "contains") return typeof value === "string" && value.includes(String(m.contains));
    if (keys.length === 1 && keys[0] === "matches") return typeof value === "string" && new RegExp(String(m.matches)).test(value);
  }
  return JSON.stringify(matcher) === JSON.stringify(value);
}
function lookup(scope, path) {
  let v = scope;
  for (const part of path.split(".")) v = v && typeof v === "object" ? v[part] : void 0;
  return v;
}
function fill(v, scope) {
  if (typeof v === "string") {
    const whole = /^\{\{\s*([\w.]+)\s*\}\}$/.exec(v);
    if (whole) return lookup(scope, whole[1]);
    return v.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p) => {
      const x = lookup(scope, p);
      return x === void 0 ? "" : typeof x === "string" ? x : JSON.stringify(x);
    });
  }
  if (Array.isArray(v)) return v.map((x) => fill(x, scope));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, scope)]));
  return v;
}
function ancestorInputs(prompt) {
  const out = {};
  const section = /## Where this state sits\n([\s\S]*?)(?:\n## |$)/.exec(prompt ?? "")?.[1] ?? "";
  for (const line of section.split("\n")) {
    const m = /^ {2}- variable `([^`]+)` = (.*)$/.exec(line);
    if (!m) continue;
    const rest = m[2];
    const ends = [...rest.matchAll(/ — /g)].map((x) => x.index).concat(rest.length);
    for (const at of ends)
      try {
        out[m[1]] = JSON.parse(rest.slice(0, at));
        break;
      } catch {
      }
  }
  return out;
}
function play(state) {
  return async (call, options = { signal: new AbortController().signal }) => {
    const reason = call.previousReason ?? call.enteredReason ?? "";
    const visit = Number(call.source?.visit ?? 1);
    const inputs = { ...ancestorInputs(call.prompt), ...call.inputs };
    let row;
    for (const r of table[state] ?? []) {
      if (r.attempt !== void 0 && r.attempt !== visit) continue;
      let ok = true;
      for (const [key, matcher] of Object.entries(r.when ?? {})) {
        const value = key === "reason" ? reason : key === "path" ? globalThis.process?.env?.CHECK_PATH : key.startsWith("file:") ? await readText(call, key.slice(5)) : inputs[key];
        if (!holds(matcher, value)) {
          ok = false;
          break;
        }
      }
      if (ok) {
        row = r;
        break;
      }
    }
    if (!row) {
      const shown = Object.entries(inputs).map(([k, v]) => `${k}=${JSON.stringify(v)?.slice(0, 40)}`).join(", ").slice(0, 240);
      throw new Error(`standins.json has no row for ${state} (visit ${visit}, reason "${reason.slice(0, 80)}"; inputs ${shown || "none"})`);
    }
    const scope = { inputs, reason, visit, ask: [] };
    if (row.fail) throw new Error(String(fill(row.fail, scope)));
    const ask = call.tools.find((t) => t.name === "ask");
    for (const q of row.ask ?? []) {
      if (!ask) throw new Error(`${state} has no ask tool`);
      scope.ask.push(await ask.run(fill(q, scope), options));
    }
    for (const [path, text] of Object.entries(row.files ?? {}))
      await call.files.write(path.startsWith("/") ? path : `/${path}`, [new TextEncoder().encode(String(fill(text, scope)))]);
    return { outputs: fill(row.outputs ?? {}, scope), summary: row.summary ?? `${state}: standins.json row played.` };
  };
}

// process:scripted/index.ts
var ProposeOutline = play("ProposeOutline");
var WriteIntroductionAndConclusion = play("WriteIntroductionAndConclusion");

// process:__entry__.ts
var triggers = {};
var handlers = {};
var exits = {};
var cleanups = {};
var scripted = { ...scripted_exports };
export {
  cleanups,
  exits,
  handlers,
  scripted,
  triggers
};
