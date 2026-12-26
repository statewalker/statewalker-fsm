/** The text of the mail about an order. `at` is the stored time, an ISO date in UTC. */
export const render = (order, user, at) => `Hello ${user.name},\n\norder ${order.number} was placed at ${at.slice(11, 16)}.\n`;
