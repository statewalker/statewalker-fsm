import { intervalOf } from "./plants.js";

const two = (n) => String(n).padStart(2, "0");

// Adds days to a date written YYYY-MM-DD.
export function addDays(date, days) {
  let [year, month, day] = date.split("-").map(Number);
  day += days;
  while (day > 30) {
    day -= 30;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return `${year}-${two(month)}-${two(day)}`;
}

export function nextWatering(plant, last) {
  return addDays(last, intervalOf(plant));
}

export function plan(plant, last, count = 5) {
  const dates = [];
  for (let date = last; dates.length < count; ) {
    date = nextWatering(plant, date);
    dates.push(date);
  }
  return dates;
}
