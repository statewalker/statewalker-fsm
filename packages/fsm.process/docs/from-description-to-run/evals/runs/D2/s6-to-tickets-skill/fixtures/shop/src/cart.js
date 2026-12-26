export const cartTotal = (lines) => lines.reduce((sum, l) => sum + l.cents * l.count, 0);
