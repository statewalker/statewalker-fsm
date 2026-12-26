// The scripted stand-in of Draft, for runtimes where no agent CLI runs and for offline runs. Its
// first proposal has no risks section, so the table's check sends it back (rounds) with its
// message; its second has one. Once a reviewer asks for the delivery cost, it adds it.
type Call = {
  prompt: string;
  files: { write(path: string, content: Iterable<Uint8Array>): Promise<void> };
};

export async function Draft(call: Call) {
  const sentBack = /## How the previous visit ended/.test(call.prompt);
  const delivery = /delivery/i.test(call.prompt);
  const amount = delivery ? 1240 : 1150;
  const lines = [
    "# Proposal: two 27-inch monitors",
    "",
    "The design team reviews layouts side by side; two monitors replace the shared one.",
    "",
    `Cost: ${amount} EUR${delivery ? ", delivery included" : ""}.`,
  ];
  if (sentBack) {
    lines.push("", "## Risks", "", "- The monitors may arrive after the review cycle starts.");
  }
  await call.files.write("/proposal.md", [new TextEncoder().encode(`${lines.join("\n")}\n`)]);
  return {
    outputs: {
      event: "drafted",
      amount,
      risks: sentBack ? ["The monitors may arrive after the review cycle starts."] : [],
    },
    summary: sentBack ? "A proposal with its risks." : "A first proposal.",
  };
}
