import { RpcTarget, DurableObject } from "cloudflare:workers";
const LOADED = `
import { WorkerEntrypoint, RpcTarget } from "cloudflare:workers";
globalThis.boots ??= 0; globalThis.boots++;
const parked = new Map();
const results = new Map();
class Resumer extends RpcTarget { constructor(t){ super(); this.t = t; } resume(v){ parked.get(this.t)?.resolve(v); return "ok"; } }
export default class extends WorkerEntrypoint {
  ping(){ globalThis.pings = (globalThis.pings ?? 0) + 1; return { boots: globalThis.boots, pings: globalThis.pings, parked: [...parked.keys()], results: Object.fromEntries(results) }; }
  hold(){ return new Promise(() => {}); }
  keep(host){ globalThis.kept = host.dup(); return "kept"; }
  inbound(host){ const h = host.dup(); h.wait().then((v) => results.set("p3", v), (e) => results.set("p3", "ERR " + e)); return "called"; }
  park(token){ let r; const p = new Promise((res) => { r = res; }); parked.set(token, { resolve: r }); p.then((v) => { results.set(token, "continued with " + v); }); return new Resumer(token); }
  park2(token){ let r; const p = new Promise((res) => { r = res; }); parked.set(token, { resolve: r }); p.then((v) => { results.set(token, "continued with " + v); }); return "parked"; }
  park3(token){ let r; const p = new Promise((res) => { r = res; }); parked.set(token, { resolve: r }); this.ctx.waitUntil(p.then((v) => { results.set(token, "continued with " + v); })); return "parked+waitUntil"; }
  fnstub(){ return () => "fn called"; }
  async resume(token, v){ const e = parked.get(token); if (!e) return { found: false }; e.resolve(v); await new Promise((r) => setTimeout(r, 10)); return { found: true, result: results.get(token) }; }
}
`;
let doBoots = 0;
class Host extends RpcTarget {
  constructor(obj) { super(); this.obj = obj; }
  wait() { return new Promise((r) => { this.obj.release = r; }); }
}
export class Probe extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.boot = ++doBoots; }
  entry() { return this.env.LOADER.get("probe-v1", () => ({ compatibilityDate: "2025-09-01", mainModule: "m.js", modules: { "m.js": LOADED }, globalOutbound: null })).getEntrypoint(); }
  async fetch(request) {
    const op = new URL(request.url).pathname.split("/").pop();
    const e = this.entry();
    let out;
    switch (op) {
      case "boot": out = this.boot; break;
      case "ping": out = await e.ping(); break;
      case "p1": this.pending = e.hold(); this.pending.catch(() => {}); out = "holding"; break;
      case "p2": out = await e.keep(new Host(this)); break;
      case "p3": out = await e.inbound(new Host(this)); break;
      case "p3release": this.release?.("released"); out = !!this.release; break;
      case "p4": this.stub = await e.park("t4"); out = "parked with stub"; break;
      case "p4resume": out = this.stub ? await this.stub.resume("A") : "no stub (new instance)"; break;
      case "p5": out = await e.park2("t5"); break;
      case "p5resume": out = await e.resume("t5", "B"); break;
      case "p4viaentry": out = await e.resume("t4", "C"); break;
      case "p6": { const s = await e.park("t6"); s[Symbol.dispose](); out = "parked, stub disposed"; break; }
      case "p7": out = await e.park3("t7"); break;
      case "p7resume": out = await e.resume("t7", "E"); break;
      case "p8": { const f = await e.fnstub(); this.fn = f.dup ? f.dup() : f; out = "holding fn stub"; break; }
      case "p8call": out = this.fn ? await this.fn() : "no fn"; break;
      case "p9": out = await e.park2("t9"); break;
      case "p9resume": out = await e.resume("t9", "F"); break;
      case "p6resume": out = await e.resume("t6", "D"); break;
    }
    return Response.json({ op, boot: this.boot, out });
  }
}
export default {
  fetch(request, env) {
    const name = new URL(request.url).pathname.split("/")[1];
    return env.PROBE.get(env.PROBE.idFromName(name)).fetch(request);
  },
};
