// Notes' stand-in. It reads the fake through a JSON copy kept beside it (the fake's own source: fixtures/setup.sh writes it).
import notes from "./notes.json";

type Call = {
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};

export async function Summarise(call: Call) {
  const text = (notes as Record<string, string>)[call.inputs.title]; // a table keyed exactly by what the agent reads, so one path's key matches no other path's input
  if (text === undefined) throw new Error(`no notes for ${call.inputs.title}`); // the real agent could not do it either: failed
  await call.files.write("/summary.md", [
    new TextEncoder().encode(`${text.split(". ")[0].replace(/\.$/, "")}.\n`),
  ]);
  return { outputs: {}, summary: "Summarised." };
}
