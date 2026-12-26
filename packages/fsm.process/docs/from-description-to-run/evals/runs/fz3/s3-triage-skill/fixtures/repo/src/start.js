import { readFileSync } from "node:fs";

/** Starts the app: reads the settings from disk, then opens the window. */
export function start(settingsFile, openWindow) {
  const settings = JSON.parse(readFileSync(settingsFile, "utf8"));
  return openWindow(settings);
}
