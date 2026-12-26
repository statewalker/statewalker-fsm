/** The order list, by number. */
export const list = (orders) => [...orders].sort((a, b) => a.number - b.number);
