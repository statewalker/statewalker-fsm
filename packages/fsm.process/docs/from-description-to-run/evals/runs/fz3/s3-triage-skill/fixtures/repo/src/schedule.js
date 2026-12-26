/** The watering days of a bed: `count` days, one every `every` days from `start` (an ISO date). */
export function wateringDays(start, every, count) {
  const days = [];
  const first = Date.parse(`${start}T00:00:00Z`);
  for (let i = 1; i <= count; i++) days.push(new Date(first + i * every * 86400000).toISOString().slice(0, 10));
  return days;
}
