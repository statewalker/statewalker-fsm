export const SEEDS_PER_PACKET = 10;

/** Packets to buy for a number of plants: always rounded up (docs/adr/0001-round-packets-up.md). */
export const packetsNeeded = (plants) => Math.ceil(plants / SEEDS_PER_PACKET);
