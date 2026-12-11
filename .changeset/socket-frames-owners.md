---
"@statewalker/fsm-process.core": patch
---

The Durable Object's hibernating WebSockets go through each shape's owner (statewalker/statewalker-fsm#180):
mux envelopes through `adapters/wire/channels.ts` (`encodeEnvelope`, `decodeEnvelope`,
`openEnvelope`, `messageEnvelope`, `openedChannelOf`, `closedChannelOf`), the A2UI hello and
surface frames through the new `hitl/a2ui-frames.ts`, and the socket attachment through the new
`durable-object/attachment.ts` (a codec with its reader and writer, and a format entry). The format
guard fails on any of them built by hand elsewhere. No behaviour or stored format changes.
