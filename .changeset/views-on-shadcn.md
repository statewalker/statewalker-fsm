---
"@statewalker/fsm-process.view.react": minor
---

The views draw with shadcn/ui on Tailwind CSS v4, as the platform's renderer does: the basic
catalog components (Text, Column, Row, Card, Button, TextField, ChoicePicker, CheckBox), a
surface's refusal, transfers and file preview use `@statewalker/ui.view.shadcn` and this
package's shadcn copies (Checkbox, Radio, NativeSelect, Table, Badge) instead of `sw-*` classes.
A host compiles Tailwind v4 over `@statewalker/fsm-process.view.react/styles` and brings theme
tokens: `@statewalker/fsm-process.view.react/theme` (light, and dark as the `.dark` class) or its
own. `ThemeSelect`, `useTheme`, `applyTheme` and `readTheme` set `.dark` from a remembered pick
or the system's colour scheme. `react-dom` is now a peer dependency.
