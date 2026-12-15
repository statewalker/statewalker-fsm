---
"@statewalker/fsm-process.core": patch
---

The Node run store replaces a small file without renaming over it (statewalker/statewalker-fsm#206).
On ext4 a rename over an existing file forces a writeback, which took most of a long run's time.
The store now parks the old file under a hidden `.webrun-old-<name>`, renames the new one in, and
removes the parked one. While a file is parked and missing (another host reading meanwhile, or a
crash between the two renames), the store's readers take the parked file for it. A crash leaves the
old content or the new one, as before. After a power loss, a file just replaced can come back empty.
The scale scenario's 30,000-entry run takes 3.1–3.2 s instead of 7.2–8.6 s.
