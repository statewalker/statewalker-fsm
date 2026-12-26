export const byName = (a, b) => a.name.localeCompare(b.name);

/** Earliest sowing date first. */
export const bySowingDate = (a, b) => a.sow.localeCompare(b.sow);
