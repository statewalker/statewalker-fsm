import { key, WarehouseError } from "./rules.mjs";

function records(text, sep) {
  const out = [];
  let fields = [];
  let field = "";
  let quoted = false;
  let was = false;
  let line = 1;
  let first = 1;
  const end = () => {
    fields.push(field);
    if (fields.length > 1 || field !== "" || was) out.push({ line: first, fields });
    fields = [];
    field = "";
    was = false;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\n") line++;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field.trim() === "") {
      quoted = was = true;
      field = "";
    } else if (c === sep) {
      fields.push(field);
      field = "";
    } else if (c === "\n") {
      if (field.endsWith("\r")) field = field.slice(0, -1);
      end();
      first = line;
    } else field += c;
  }
  end();
  return out;
}

export function importDeliveries(warehouse, text, { dryRun = false } = {}) {
  const body = text.replace(/^\ufeff/, "");
  const sep = body.split("\n")[0].includes(";") ? ";" : ",";
  const [head, ...rows] = records(body, sep);
  const names = (head?.fields ?? []).map((f) => f.trim().toLowerCase());
  const at = Object.fromEntries(["sku", "quantity", "cost"].map((n) => [n, names.indexOf(n)]));
  if (Object.values(at).includes(-1))
    throw new WarehouseError("columns", "sku, quantity and cost are needed");
  const wrong = [];
  const good = [];
  for (const { line, fields } of rows) {
    if (fields.every((f) => f.trim() === "") && fields.length === 1) continue;
    const get = (n) => (fields[at[n]] ?? "").trim();
    const cost = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(get("cost"));
    const problem = !get("sku")
      ? "sku"
      : !/^\d+$/.test(get("quantity")) || Number(get("quantity")) <= 0
        ? "quantity"
        : !cost
          ? "cost"
          : undefined;
    if (problem) wrong.push({ line, problem });
    else
      good.push({
        sku: key(get("sku")),
        quantity: Number(get("quantity")),
        cents: Number(cost[1]) * 100 + Number((cost[2] ?? "").padEnd(2, "0")),
      });
  }
  if (wrong.length)
    throw Object.assign(new WarehouseError("lines", "some lines are wrong"), { lines: wrong });
  if (!dryRun) for (const g of good) warehouse.receive(g.sku, g.quantity, g.cents);
  return {
    received: good.length,
    products: new Set(good.map((g) => g.sku)).size,
    cents: good.reduce((s, g) => s + g.quantity * g.cents, 0),
  };
}
