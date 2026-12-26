// The coming waterings as an iCalendar file, one all-day event per watering.
export function toIcs(plant, dates) {
  const events = dates.flatMap((date) => [
    "BEGIN:VEVENT",
    `UID:${plant}-${date}@sprout`,
    `DTSTART;VALUE=DATE:${date.replaceAll("-", "")}`,
    `SUMMARY:Water the ${plant}`,
    "END:VEVENT",
  ]);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//sprout//EN", ...events, "END:VCALENDAR"].join("\r\n");
}
