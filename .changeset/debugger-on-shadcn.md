---
"@statewalker/fsm-process.view.react": minor
---

The debugger's panels draw with shadcn/ui and lucide icons: the toolbar's commands, the Start
form on Field, the run tree, history, data, watches, breakpoints, held events and console, the
flame chart in the theme's tokens. A panel's surface draws flat (no card in a card); requests show
"Nothing asked." when there are none; a busy button shows its spinner after 150 ms. The state
charts take their colours from the shadcn tokens, so they follow light and dark (and a host's own
tokens). `@statewalker/fsm-process.view.react/ui` exports the shadcn components the apps use.
