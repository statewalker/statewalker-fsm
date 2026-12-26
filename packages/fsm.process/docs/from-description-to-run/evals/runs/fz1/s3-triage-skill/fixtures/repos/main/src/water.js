/** One reminder line per crop of a bed. */
export const reminders = (day, crops) => crops.map(({ bed }) => `${day}  water ${bed}`);
