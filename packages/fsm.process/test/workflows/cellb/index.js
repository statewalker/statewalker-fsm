// A Workflow whose run() is the scenario the test put on globalThis (CellB runs it in this
// process), and routes to drive its instances: create, status, an event, and its events.
import { WorkflowEntrypoint } from "cloudflare:workers";

export class Scenario extends WorkflowEntrypoint {
  async run(event, step) {
    return globalThis.__fsmConformanceScenario.run(event, step);
  }
}

export default {
  async fetch(request, env) {
    try {
      return await route(request, env);
    } catch (e) {
      // What the caller sees of the binding's error.
      return Response.json(
        { error: { name: e?.name, message: e?.message, type: e?.constructor?.name } },
        { status: 500 },
      );
    }
  },
};

async function route(request, env) {
  {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (url.pathname === "/create") {
      const params = await request.json();
      const instance = await env.FLOW.create({ id, params });
      return Response.json({ id: instance.id });
    }
    const instance = await env.FLOW.get(id);
    if (url.pathname === "/status") return Response.json(await instance.status());
    if (url.pathname === "/resume") {
      await instance.resume();
      return Response.json({});
    }
    if (url.pathname === "/terminate") {
      await instance.terminate();
      return Response.json({});
    }
    if (url.pathname === "/event") {
      await instance.sendEvent(await request.json());
      return Response.json({});
    }
    if (url.pathname === "/events") {
      // The instance has finished: its feed ends at its final event.
      const events = [];
      const subscription = await instance.subscribe();
      for (;;) {
        const { done, value } = await subscription.next();
        if (done) break;
        events.push(value);
      }
      return Response.json(events);
    }
    return new Response("not found", { status: 404 });
  }
}
