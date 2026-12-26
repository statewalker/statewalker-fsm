var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// process:scripted/index.ts
var scripted_exports = {};
__export(scripted_exports, {
  ReviewText: () => ReviewText,
  WriteText: () => WriteText
});

// process:scripted/standins.json
var standins_default = {
  WriteText: [
    {
      when: {
        heading: {
          contains: "noise twice"
        }
      },
      attempt: 4,
      outputs: {
        event: "failed",
        writerProblem: "The writer has no measurements to write from."
      },
      summary: "The writer says why it cannot write the text."
    },
    {
      when: {
        heading: {
          contains: "noise twice"
        }
      },
      attempt: 5,
      outputs: {
        event: "failed",
        writerProblem: "The writer has no measurements to write from."
      },
      summary: "The writer says why it cannot write the text."
    },
    {
      when: {
        heading: {
          contains: "noise twice"
        }
      },
      attempt: 6,
      outputs: {
        event: "failed",
        writerProblem: "The writer has no measurements to write from."
      },
      summary: "The writer says why it cannot write the text."
    },
    {
      when: {
        heading: {
          contains: "noise"
        }
      },
      attempt: 1,
      outputs: {
        event: "failed",
        writerProblem: "The writer has no measurements to write from."
      },
      summary: "The writer says why it cannot write the text."
    },
    {
      when: {
        heading: {
          contains: "noise"
        }
      },
      attempt: 2,
      outputs: {
        event: "failed",
        writerProblem: "The writer has no measurements to write from."
      },
      summary: "The writer says why it cannot write the text."
    },
    {
      when: {
        heading: {
          contains: "noise"
        }
      },
      attempt: 3,
      outputs: {
        event: "failed",
        writerProblem: "The writer has no measurements to write from."
      },
      summary: "The writer says why it cannot write the text."
    },
    {
      when: {
        heading: {
          contains: "lifetime"
        }
      },
      attempt: 1,
      outputs: {
        event: "written",
        draft: " "
      },
      summary: "A blank text: a failed attempt."
    },
    {
      when: {
        reviewNotes: {
          absent: false
        }
      },
      outputs: {
        event: "written",
        draft: "{{inputs.sectionText}}\n\nFixed on visit {{visit}}: {{inputs.reviewNotes.0}}"
      },
      summary: "The text revised from the review notes."
    },
    {
      when: {
        requestedChange: {
          absent: false
        }
      },
      outputs: {
        event: "written",
        draft: "{{inputs.sectionText}}\n\nChanged as asked: {{inputs.requestedChange}}"
      },
      summary: "The text revised from the requested change."
    },
    {
      outputs: {
        event: "written",
        draft: "{{inputs.points.0}} {{inputs.points.1}} Written for {{inputs.audience}}."
      },
      summary: "A first draft from the bullet points."
    }
  ],
  ReviewText: [
    {
      when: {
        heading: {
          contains: "warranty twice"
        }
      },
      attempt: 4,
      fail: "The reviewer returned no verdict."
    },
    {
      when: {
        heading: {
          contains: "warranty twice"
        }
      },
      attempt: 5,
      fail: "The reviewer returned no verdict."
    },
    {
      when: {
        heading: {
          contains: "warranty twice"
        }
      },
      attempt: 6,
      fail: "The reviewer returned no verdict."
    },
    {
      when: {
        heading: {
          contains: "warranty"
        }
      },
      attempt: 1,
      fail: "The reviewer returned no verdict."
    },
    {
      when: {
        heading: {
          contains: "warranty"
        }
      },
      attempt: 2,
      fail: "The reviewer returned no verdict."
    },
    {
      when: {
        heading: {
          contains: "warranty"
        }
      },
      attempt: 3,
      fail: "The reviewer returned no verdict."
    },
    {
      when: {
        heading: {
          contains: "supplier"
        }
      },
      attempt: 1,
      outputs: {
        event: "fixesListed",
        fixes: []
      },
      summary: "No verdict that holds: fixes announced, none listed."
    },
    {
      when: {
        requestedChange: {
          contains: "plain words"
        }
      },
      outputs: {
        event: "fixesListed",
        fixes: [
          "Say it in plainer words (check {{visit}})."
        ]
      },
      summary: "Always one more fix, on a section redone."
    },
    {
      when: {
        requestedChange: {
          absent: false
        }
      },
      outputs: {
        event: "accepted",
        fixes: []
      },
      summary: "The requested change is made."
    },
    {
      when: {
        heading: {
          contains: "safe"
        }
      },
      outputs: {
        event: "fixesListed",
        fixes: [
          "Name the fire standard (check {{visit}})."
        ]
      },
      summary: "Always one more fix: accepted as it is after two rounds."
    },
    {
      when: {
        heading: {
          contains: "cost"
        },
        sectionText: {
          matches: "^(?![\\s\\S]*Fixed on visit)"
        }
      },
      outputs: {
        event: "fixesListed",
        fixes: [
          "Give the price per kilowatt-hour."
        ]
      },
      summary: "One fix, on a text not revised yet."
    },
    {
      outputs: {
        event: "accepted",
        fixes: []
      },
      summary: "The text says its points."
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
var WriteText = play("WriteText");
var ReviewText = play("ReviewText");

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
