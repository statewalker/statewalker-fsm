#!/usr/bin/env node
// The `fsm-process-lsp` executable: the server on stdio (`--stdio` is accepted and implied).
import { listenOnStdio } from "./index.ts";

listenOnStdio();
