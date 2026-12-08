// PROTOTYPE - throwaway. The other subscribers' panels: the CLI renderer's text, the agent (its
// reading of the surfaces and its log) and the inspector (raw A2UI frames of every client here).

import { useEffect, useState } from "react";
import {
  type AgentReport,
  answerFrom,
  completeForm,
  describeSurface,
  type SurfaceDescription,
} from "../../agent/agent.ts";
import type { A2uiClient } from "../../client/index.ts";
import { clientText } from "../cli/text-renderer.ts";

function useChanges(client: A2uiClient) {
  const [n, setN] = useState(0);
  useEffect(() => client.onChange(() => setN((x) => x + 1)), [client]);
  return n;
}

export function CliPanel({ client }: { client: A2uiClient }) {
  useChanges(client);
  return <pre className="cli">{clientText(client) || "(no surfaces)"}</pre>;
}

export const AGENT_FACTS = {
  Name: "Eiffel Tower",
  Description: "Wrought-iron lattice tower on the Champ de Mars",
  Latitude: 48.8584,
  Longitude: 2.2945,
};

export function AgentPanel({ client }: { client: A2uiClient }) {
  const n = useChanges(client);
  const [described, setDescribed] = useState<SurfaceDescription[]>([]);
  const [log, setLog] = useState<Array<{ n: number; line: string }>>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    void Promise.all(client.surfaceIds().map((id) => describeSurface(client, id))).then((ds) => {
      if (live && n >= 0)
        setDescribed(ds.filter((d): d is SurfaceDescription => !!d?.inputs.length));
    });
    return () => {
      live = false;
    };
  }, [client, n]);
  const add = (line: string) =>
    setLog((x) => [...x, { n: (x.at(-1)?.n ?? 0) + 1, line }].slice(-14));
  const run = async () => {
    setBusy(true);
    const report: AgentReport | undefined = await completeForm(
      client,
      answerFrom(AGENT_FACTS),
      add,
    );
    if (!report) add("nothing to complete");
    setBusy(false);
  };
  const tryPan = async () => {
    const out = await client.write("map", "/view", { center: { lat: 0, lng: 0 }, zoom: 2 });
    add(out.accepted ? "moved the map" : `map /view refused: ${out.refusal} (only I see this)`);
  };
  return (
    <div className="agent">
      <div className="caption">
        Reads only A2UI: labels, TextField variants and <code>checks</code>, Buttons and their
        events. Knows:
      </div>
      <pre className="facts">{JSON.stringify(AGENT_FACTS, null, 1)}</pre>
      <div className="row">
        <button type="button" className="primary" disabled={busy} onClick={() => void run()}>
          Run agent
        </button>
        <button type="button" className="secondary" onClick={() => void tryPan()}>
          Try to move the map
        </button>
      </div>
      {described.map((d) => (
        <div key={d.surfaceId} className="described">
          <b>
            {d.surfaceId} · {d.title}
          </b>
          {d.inputs.map((i) => (
            <div key={i.path} className="mono">
              {i.path} {i.kind}
              {i.required ? " required" : ""}
              {i.min !== undefined ? ` ${i.min}..${i.max}` : ""}
              {i.maxLength !== undefined ? ` ≤${i.maxLength} chars` : ""} ={" "}
              {JSON.stringify(i.value)}
            </div>
          ))}
          <div className="mono">
            actions: {d.actions.map((a) => `${a.event}${a.primary ? " (primary)" : ""}`).join(", ")}
          </div>
        </div>
      ))}
      <div className="log">
        {log.length ? log.map((l) => <div key={l.n}>{l.line}</div>) : <div>idle</div>}
      </div>
    </div>
  );
}

interface Frame {
  n: number;
  dir: string;
  clientId: string;
  text: string;
}

/** The frames of a page's clients, collected from the start (before React mounts). */
export class FrameLog {
  frames: Frame[] = [];
  private n = 0;
  private readonly listeners = new Set<() => void>();
  constructor(clients: A2uiClient[]) {
    for (const c of clients) {
      c.onFrame((dir, frame, clientId) => {
        this.frames = [{ n: ++this.n, dir, clientId, text: JSON.stringify(frame) }, ...this.frames];
        this.frames.length = Math.min(this.frames.length, 150);
        for (const l of this.listeners) l();
      });
    }
  }
  subscribe(l: () => void) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }
}

export function Inspector({ log }: { log: FrameLog }) {
  const [frames, setFrames] = useState(log.frames);
  useEffect(() => {
    setFrames(log.frames);
    return log.subscribe(() => setFrames(log.frames));
  }, [log]);
  return (
    <div className="inspector">
      <div className="caption">
        Every A2UI frame of this page's clients, newest first (▼ server → client, ▲ client →
        server).
      </div>
      <div className="frames">
        {frames.map((f) => (
          <div key={f.n} className={`frame ${f.dir}`}>
            <span className="who">
              {f.dir === "in" ? "▼" : "▲"} {f.clientId}
            </span>{" "}
            {f.text.length > 320 ? `${f.text.slice(0, 320)} …(${f.text.length} chars)` : f.text}
          </div>
        ))}
      </div>
    </div>
  );
}
