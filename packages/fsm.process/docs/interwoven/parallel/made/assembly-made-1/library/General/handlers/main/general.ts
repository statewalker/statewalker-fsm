import { change, listen } from "../../lib/facts.ts";

export async function Hear(ctx) {
  await listen(
    ctx,
    // One numbered line for each thing heard. Writing it again changes nothing.
    ({ type, payload, at }, n) => change(ctx, "said-log", String(n), (old) => old ?? { t: type, p: payload, at }),
    ({ type, payload }) => [
      ["Assembly", {}],
      ...(type === "member.joined" ? [["Member", { member: payload.member }]] : []),
      ...(payload.motion ? [["Motion", { motion: payload.motion }]] : []),
    ],
  );
}
