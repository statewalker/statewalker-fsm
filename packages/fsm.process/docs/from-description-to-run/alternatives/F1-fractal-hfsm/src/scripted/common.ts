type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
export type { Call };
const dec = new TextDecoder();
export async function read(call: Call, p: string): Promise<string | undefined> {
  let out = "";
  let any = false;
  try {
    for await (const chunk of call.files.read(p)) {
      out += dec.decode(chunk, { stream: true });
      any = true;
    }
  } catch {
    return undefined;
  }
  return any ? out : undefined;
}
export const readJson = async (call: Call, p: string) => {
  const t = await read(call, p);
  try {
    return t ? JSON.parse(t) : undefined;
  } catch {
    return undefined;
  }
};
export const put = (call: Call, p: string, t: string) => call.files.write(p, [new TextEncoder().encode(t)]);
export const pretty = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
