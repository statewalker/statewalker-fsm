#!/usr/bin/env node
// A fake agent program for the CLI adapter's tests: no model. It reads its prompt from the file
// given as its last argument, or from stdin, finds the line `FAKE <json>` in it and plays the
// steps listed there, in order:
//   {"print": "text"}                     a line on stdout
//   {"stderr": "text"}                    a line on stderr
//   {"json": {...}}                       a JSON line on stdout (for the presets' parsers)
//   {"write": "path", "text": "..."}      a file in its working directory
//   {"remove": "path"}                    removes a file there
//   {"tool": "name", "input": {...}}      calls a tool over MCP; prints `tool <name>: <text>`
//   {"submit": {...}}                     calls submit_outputs with these outputs
//   {"sleep": ms}                         waits (`"forever"`: until killed)
//   {"pid": "path"}                       writes its pid to a file (outside its directory)
//   {"child": "path"}                     starts a sleeping grandchild, writes its pid there
//   {"echoArgs": true}                    prints its arguments as a JSON line `args <json>`
//   {"echoEnv": ["NAME"]}                 prints `env NAME=<value>` lines
//   {"exit": code}                        exits with that code
import { spawn } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const fromFile = args.length && args[args.length - 1].startsWith("/");
const prompt = fromFile ? readFileSync(args[args.length - 1], "utf8") : readFileSync(0, "utf8");
const line = prompt.split("\n").find((l) => l.startsWith("FAKE "));
const steps = line ? JSON.parse(line.slice(5)) : [];

let id = 0;
async function rpc(method, params) {
  const res = await fetch(process.env.FSM_MCP_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      authorization: `Bearer ${process.env.FSM_MCP_TOKEN}`,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
  });
  const body = await res.json();
  if (body.error) throw new Error(body.error.message);
  return body.result;
}

for (const step of steps) {
  if ("print" in step) console.log(step.print);
  else if ("stderr" in step) console.error(step.stderr);
  else if ("json" in step) console.log(JSON.stringify(step.json));
  else if ("write" in step) writeFileSync(step.write, step.text);
  else if ("remove" in step) rmSync(step.remove);
  else if ("tool" in step) {
    const result = await rpc("tools/call", { name: step.tool, arguments: step.input ?? {} });
    console.log(`tool ${step.tool}: ${result.content.map((c) => c.text).join("")}`);
  } else if ("submit" in step) {
    await rpc("tools/call", { name: "submit_outputs", arguments: step.submit });
  } else if ("sleep" in step) {
    await new Promise((resolve) => {
      if (step.sleep !== "forever") setTimeout(resolve, step.sleep);
      else setInterval(() => {}, 1000);
    });
  } else if ("pid" in step) writeFileSync(step.pid, String(process.pid));
  else if ("child" in step) {
    const child = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
      stdio: "ignore",
    });
    writeFileSync(step.child, String(child.pid));
  } else if ("echoArgs" in step) console.log(`args ${JSON.stringify(args)}`);
  else if ("echoEnv" in step) {
    for (const name of step.echoEnv) console.log(`env ${name}=${process.env[name] ?? ""}`);
  } else if ("exit" in step) process.exit(step.exit);
}
