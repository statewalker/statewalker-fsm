---
"@statewalker/fsm-process.core": patch
---

Instances can nest past the file name limit (statewalker/statewalker-fsm#216, the human's option B1). An instance folder keeps its instance path as its name up to 254 characters (`INSTANCE_FOLDER_LIMIT`). A longer path, nested past about 126 levels, names its folder `~<40 hex of its SHA-256>`, and an `instance.id` file in that folder holds the path. Every run stored before is unchanged, so no migration is needed. All of this stays behind `core/layout.ts`: `instanceFolderName`, `instanceIdPath`, `encodeInstanceId`, `instanceOfFolder`.
