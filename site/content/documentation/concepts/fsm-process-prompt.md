---
title: Process generation prompt
description: "A prompt for language models that finds processes in a text and writes them as hierarchical state machines."
---

This prompt instructs a language model to find the processes a text describes and to write
each one as a hierarchical finite state machine: its states, events and transitions, in the
[configuration format](/documentation/concepts/fsm-state-schema/). Give it to the model as a
system prompt, then the text to analyse. The configurations it asks for use the fields
[`@statewalker/fsm-validator`](/packages/fsm-validator/) reads (`events` as a record of event
names and when they occur, `roles`, `object`), so [Validate a configuration](/validate/) can
check what the model writes.

```ts cell
import prompt from "@site/prompts/fsm-process-prompt.md?raw";
import { downloadLink } from "@site/lib/demos.ts";

display(html`<p>${downloadLink(prompt, "fsm-process-prompt.md", "Download the prompt (Markdown)", { type: "text/markdown", invalidation })}</p>`);
```

```md wrap src="site/prompts/fsm-process-prompt.md"
```

The validator package also ships its own instructions for agents that write configurations,
kept in step with its rules: `prompts`, its sections (`dataModel`, `outputFormat`,
`namingConventions`, ...) and the rule texts of
[`@statewalker/fsm-validator`](/packages/fsm-validator/).
