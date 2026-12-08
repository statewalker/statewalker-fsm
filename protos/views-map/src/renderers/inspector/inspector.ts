// PROTOTYPE - throwaway. A CLI-like view: the objects as JSON and the change log, from the plain
// JSON stub (no A2UI, no classes).

import { formatEvent, type Json, type JsonViewClient } from "../../views/index.ts";

const short = (v: unknown) =>
  JSON.stringify(v, (_k, x) => (typeof x === "number" ? Math.round(x * 1e4) / 1e4 : x));

/** An object as a few CLI-like lines: header, data, fields (value @seq by writer), actions. */
function describe(o: Json): string {
  const lines = [`${o.id} (${o.type}) v${o.version}${o.title ? ` "${o.title}"` : ""}`];
  for (const [k, v] of Object.entries((o.data as Json) ?? {})) {
    lines.push(`  data.${k} = ${Array.isArray(v) ? `[${v.length} items]` : short(v)}`);
  }
  for (const [k, f] of Object.entries((o.fields as Record<string, Json>) ?? {})) {
    const meta = f.seq ? `  @${f.seq} by ${f.by}` : "";
    lines.push(`  ${k} = ${short(f.value)}${meta}${f.error ? `  ⚠ ${f.error}` : ""}`);
  }
  const actions = Object.entries((o.actions as Record<string, Json>) ?? {});
  if (actions.length) {
    lines.push(
      `  actions: ${actions.map(([k, a]) => `${k}${a.enabled ? "" : " (disabled)"}`).join(", ")}`,
    );
  }
  return lines.join("\n");
}

export function mountInspector(el: HTMLElement, client: JsonViewClient) {
  el.classList.add("inspector");
  const head = document.createElement("div");
  head.className = "caption";
  const objects = document.createElement("div");
  objects.className = "objects";
  const logHead = document.createElement("div");
  logHead.className = "caption";
  logHead.textContent = "change log (hub order):";
  const log = document.createElement("div");
  log.className = "log";
  el.append(head, objects, logHead, log);
  let shown = 0;
  const render = () => {
    head.textContent = `${client.objects.size} objects · seq ${client.seq}`;
    objects.replaceChildren(
      ...[...client.objects.values()].map((o) => {
        const pre = document.createElement("pre");
        pre.textContent = describe(o);
        return pre;
      }),
    );
    const lines = client.log.slice(-30);
    const fresh = client.log.length - shown;
    shown = client.log.length;
    log.replaceChildren(
      ...lines.map((e, i) => {
        const d = document.createElement("div");
        d.textContent = formatEvent(e);
        if (i >= lines.length - fresh) d.className = "new";
        return d;
      }),
    );
    log.scrollTop = log.scrollHeight;
  };
  client.onChange(render);
  render();
}
