const DAY = 24 * 60;

/** "HH:MM" as minutes of the day. */
export function minutes(text) {
  const [h, m] = text.split(":").map(Number);
  return h * 60 + m;
}

/** The minute a watering ends. */
export function endOf(watering) {
  return Math.min(minutes(watering.start) + watering.length, DAY);
}

/** How long the valve is open, in minutes. */
export function openFor(watering) {
  return endOf(watering) - minutes(watering.start);
}
