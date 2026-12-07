---
title: Process generation prompt
description: "A prompt for language models that finds processes in a text and writes them as hierarchical state machines."
---

This prompt instructs a language model to find the processes a text describes and to write
each one as a hierarchical finite state machine: its states, events and transitions, in the
[configuration format](/documentation/concepts/fsm-state-schema/). Give it to the model as a
system prompt, then the text to analyse.

**See the [formatted prompt](/documentation/concepts/fsm-process-prompt-source/).**

```ts cell
import prompt from "@site/content/documentation/concepts/fsm-process-prompt-source.md?raw";
import { downloadLink } from "@site/lib/demos.ts";

display(html`<p>${downloadLink(prompt, "fsm-process-prompt.source.md", "Download the prompt (Markdown)", { type: "text/markdown", invalidation })}</p>`);
```

```md src="site/content/documentation/concepts/fsm-process-prompt-source.md"
```

The validator package also ships its own instructions for agents that write configurations:
`prompts`, its sections (`dataModel`, `outputFormat`, `namingConventions`, ...) and the rule texts of [`@statewalker/fsm-validator`](/packages/fsm-validator/).
