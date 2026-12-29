---
"@statewalker/fsm.process": patch
---

A child instance is no longer unloaded while the end of its job is being stored (statewalker/statewalker-fsm#535). With a slow run store the hot set could drop it between the job's end and its trigger being told: it then went on twice, and its next spawn failed with "out of the hot set". A job's end now counts as work under way until it is stored and told, also when a person decides an interrupted job.
