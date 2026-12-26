var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// process:scripted/index.ts
var scripted_exports = {};
__export(scripted_exports, {
  ChangeSection: () => ChangeSection,
  DraftSection: () => DraftSection,
  ReviewSection: () => ReviewSection,
  ReviseSection: () => ReviseSection
});

// process:scripted/standins.json
var standins_default = {
  DraftSection: [
    {
      when: {
        question: {
          contains: "[draft incomplete until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "sectionDrafted",
        draftedText: "Drafted for {{inputs.brief.audience}}. {{inputs.question}} In short: {{inputs.bulletPoints.0}}; {{inputs.bulletPoints.1}}."
      }
    },
    {
      when: {
        question: {
          contains: "[draft crashes until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "sectionDrafted",
        draftedText: "Drafted for {{inputs.brief.audience}}. {{inputs.question}} In short: {{inputs.bulletPoints.0}}; {{inputs.bulletPoints.1}}."
      }
    },
    {
      attempt: 9,
      when: {
        question: {
          contains: "[draft crashes until helped twice]"
        }
      },
      outputs: {
        event: "sectionDrafted",
        draftedText: "Drafted for {{inputs.brief.audience}}. {{inputs.question}} In short: {{inputs.bulletPoints.0}}; {{inputs.bulletPoints.1}}."
      }
    },
    {
      when: {
        question: {
          contains: "[draft incomplete once]"
        },
        retriesUsed: 0
      },
      outputs: {
        event: "sectionDrafted",
        draftedText: ""
      }
    },
    {
      when: {
        question: {
          contains: "[draft incomplete until helped]"
        }
      },
      outputs: {
        event: "sectionDrafted",
        draftedText: ""
      }
    },
    {
      when: {
        question: {
          contains: "[draft crashes once]"
        },
        retriesUsed: 0
      },
      fail: "The draft could not be done: the service it needs did not answer."
    },
    {
      when: {
        question: {
          contains: "[draft crashes until helped]"
        }
      },
      fail: "The draft could not be done: the service it needs did not answer."
    },
    {
      when: {
        question: {
          contains: "[draft crashes until helped twice]"
        }
      },
      fail: "The draft could not be done: the service it needs did not answer."
    },
    {
      outputs: {
        event: "sectionDrafted",
        draftedText: "Drafted for {{inputs.brief.audience}}. {{inputs.question}} In short: {{inputs.bulletPoints.0}}; {{inputs.bulletPoints.1}}."
      }
    }
  ],
  ChangeSection: [
    {
      when: {
        requestedChange: {
          contains: "[change incomplete until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "sectionChanged",
        changedText: "{{inputs.existingText}}\n\nChanged as the requester asked: {{inputs.requestedChange}}"
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[change crashes until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "sectionChanged",
        changedText: "{{inputs.existingText}}\n\nChanged as the requester asked: {{inputs.requestedChange}}"
      }
    },
    {
      attempt: 9,
      when: {
        requestedChange: {
          contains: "[change crashes until helped twice]"
        }
      },
      outputs: {
        event: "sectionChanged",
        changedText: "{{inputs.existingText}}\n\nChanged as the requester asked: {{inputs.requestedChange}}"
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[change incomplete once]"
        },
        retriesUsed: 0
      },
      outputs: {
        event: "sectionChanged",
        changedText: ""
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[change incomplete until helped]"
        }
      },
      outputs: {
        event: "sectionChanged",
        changedText: ""
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[change crashes once]"
        },
        retriesUsed: 0
      },
      fail: "The change could not be done: the service it needs did not answer."
    },
    {
      when: {
        requestedChange: {
          contains: "[change crashes until helped]"
        }
      },
      fail: "The change could not be done: the service it needs did not answer."
    },
    {
      when: {
        requestedChange: {
          contains: "[change crashes until helped twice]"
        }
      },
      fail: "The change could not be done: the service it needs did not answer."
    },
    {
      outputs: {
        event: "sectionChanged",
        changedText: "{{inputs.existingText}}\n\nChanged as the requester asked: {{inputs.requestedChange}}"
      }
    }
  ],
  ReviewSection: [
    {
      when: {
        question: {
          contains: "[review incomplete until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "reviewerAccepted",
        listedFixes: []
      }
    },
    {
      when: {
        question: {
          contains: "[review crashes until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "reviewerAccepted",
        listedFixes: []
      }
    },
    {
      attempt: 9,
      when: {
        question: {
          contains: "[review crashes until helped twice]"
        }
      },
      outputs: {
        event: "reviewerAccepted",
        listedFixes: []
      }
    },
    {
      when: {
        question: {
          contains: "[review incomplete once]"
        },
        retriesUsed: 0
      },
      outputs: {
        event: "fixesListed",
        listedFixes: []
      }
    },
    {
      when: {
        question: {
          contains: "[review incomplete until helped]"
        }
      },
      outputs: {
        event: "fixesListed",
        listedFixes: []
      }
    },
    {
      when: {
        question: {
          contains: "[review crashes once]"
        },
        retriesUsed: 0
      },
      fail: "The review could not be done: the service it needs did not answer."
    },
    {
      when: {
        question: {
          contains: "[review crashes until helped]"
        }
      },
      fail: "The review could not be done: the service it needs did not answer."
    },
    {
      when: {
        question: {
          contains: "[review crashes until helped twice]"
        }
      },
      fail: "The review could not be done: the service it needs did not answer."
    },
    {
      when: {
        requestedChange: {
          contains: "[review accepts]"
        }
      },
      outputs: {
        event: "reviewerAccepted",
        listedFixes: []
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[review lists fixes once]"
        },
        fixRoundsUsed: 0
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 1: say what the short answer rests on."
        ]
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[review lists fixes twice]"
        },
        fixRoundsUsed: 0
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 1: say what the short answer rests on."
        ]
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[review lists fixes twice]"
        },
        fixRoundsUsed: 1
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 2: explain the terms the audience does not know."
        ]
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[review lists fixes always]"
        },
        fixRoundsUsed: 0
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 1: say what the short answer rests on."
        ]
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[review lists fixes always]"
        },
        fixRoundsUsed: 1
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 2: explain the terms the audience does not know."
        ]
      }
    },
    {
      when: {
        requestedChange: {
          contains: "[review lists fixes always]"
        },
        fixRoundsUsed: 2
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 3: the example still needs a figure."
        ]
      }
    },
    {
      when: {
        question: {
          contains: "[review lists fixes once]"
        },
        fixRoundsUsed: 0
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 1: say what the short answer rests on."
        ]
      }
    },
    {
      when: {
        question: {
          contains: "[review lists fixes twice]"
        },
        fixRoundsUsed: 0
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 1: say what the short answer rests on."
        ]
      }
    },
    {
      when: {
        question: {
          contains: "[review lists fixes twice]"
        },
        fixRoundsUsed: 1
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 2: explain the terms the audience does not know."
        ]
      }
    },
    {
      when: {
        question: {
          contains: "[review lists fixes always]"
        },
        fixRoundsUsed: 0
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 1: say what the short answer rests on."
        ]
      }
    },
    {
      when: {
        question: {
          contains: "[review lists fixes always]"
        },
        fixRoundsUsed: 1
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 2: explain the terms the audience does not know."
        ]
      }
    },
    {
      when: {
        question: {
          contains: "[review lists fixes always]"
        },
        fixRoundsUsed: 2
      },
      outputs: {
        event: "fixesListed",
        listedFixes: [
          "Check 3: the example still needs a figure."
        ]
      }
    },
    {
      outputs: {
        event: "reviewerAccepted",
        listedFixes: []
      }
    }
  ],
  ReviseSection: [
    {
      when: {
        question: {
          contains: "[fix incomplete until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "sectionRevised",
        revisedText: "{{inputs.text}}\n\nFixed: {{inputs.fixes.0}}"
      }
    },
    {
      when: {
        question: {
          contains: "[fix crashes until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "sectionRevised",
        revisedText: "{{inputs.text}}\n\nFixed: {{inputs.fixes.0}}"
      }
    },
    {
      attempt: 9,
      when: {
        question: {
          contains: "[fix crashes until helped twice]"
        }
      },
      outputs: {
        event: "sectionRevised",
        revisedText: "{{inputs.text}}\n\nFixed: {{inputs.fixes.0}}"
      }
    },
    {
      when: {
        question: {
          contains: "[fix incomplete once]"
        },
        retriesUsed: 0
      },
      outputs: {
        event: "sectionRevised",
        revisedText: ""
      }
    },
    {
      when: {
        question: {
          contains: "[fix incomplete until helped]"
        }
      },
      outputs: {
        event: "sectionRevised",
        revisedText: ""
      }
    },
    {
      when: {
        question: {
          contains: "[fix crashes once]"
        },
        retriesUsed: 0
      },
      fail: "The fix could not be done: the service it needs did not answer."
    },
    {
      when: {
        question: {
          contains: "[fix crashes until helped]"
        }
      },
      fail: "The fix could not be done: the service it needs did not answer."
    },
    {
      when: {
        question: {
          contains: "[fix crashes until helped twice]"
        }
      },
      fail: "The fix could not be done: the service it needs did not answer."
    },
    {
      outputs: {
        event: "sectionRevised",
        revisedText: "{{inputs.text}}\n\nFixed: {{inputs.fixes.0}}"
      }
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
    if (!row) throw new Error(`standins.json has no row for ${state} (visit ${visit}, reason "${reason.slice(0, 80)}")`);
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
var DraftSection = play("DraftSection");
var ChangeSection = play("ChangeSection");
var ReviewSection = play("ReviewSection");
var ReviseSection = play("ReviseSection");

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
