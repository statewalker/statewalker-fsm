// The reminders past their due date and not done, oldest first.
export function overdue(reminders, today) {
  return reminders.filter((r) => !r.done && r.due <= today).sort((a, b) => a.due.localeCompare(b.due));
}
