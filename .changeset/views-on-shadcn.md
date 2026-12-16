---
"@statewalker/fsm.process.view-shadcn": minor
---

The views draw with shadcn/ui on Tailwind CSS v4, as the platform's renderer does: the basic
catalog components (Text, Column, Row, Card, Button, TextField, ChoicePicker, CheckBox), a
surface's refusal, transfers and file preview use `@statewalker/ui.view.shadcn` and the shadcn
components the kit lacks, added with the shadcn CLI (Field, Checkbox, RadioGroup, Alert, Empty,
Spinner, NativeSelect, Table, Badge, ToggleGroup), instead of `sw-*` classes.
A host compiles Tailwind v4 over `@statewalker/fsm.process.view-shadcn/styles.css` and brings theme
tokens: `@statewalker/fsm.process.view-shadcn/theme.css` (light, and dark as the `.dark` class) or its
own. `ThemeSelect`, `useTheme`, `applyTheme` and `readTheme` set `.dark` from a remembered pick
or the system's colour scheme. `react-dom` is now a peer dependency.
