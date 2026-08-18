---
name: gpt-oss-120b reasoning tokens via neuraldeep.ru
description: gpt-oss-120b (served via neuraldeep.ru's OpenAI-compatible API) streams internal reasoning under a separate field before real output — relevant to any future streaming integration with this model/provider.
---

When streaming chat completions from `gpt-oss-120b` (neuraldeep.ru, `https://api.neuraldeep.tech/v1/chat/completions`), each SSE chunk's `delta` can contain a `reasoning_content` field (the model's internal "thinking") that is populated *before* `delta.content` (the real output) starts appearing. A naive stream consumer that only reads `delta.content` will see nothing for a while, then real text.

**Why this matters:** with a long system prompt (e.g. one containing a large embedded knowledge base) and a low `max_tokens` budget, the model can spend its *entire* token budget on `reasoning_content` and never emit any `delta.content` at all — the stream completes successfully but the visible output is empty. This looks like a silent failure, not an error, so it's easy to miss in testing with short prompts (which don't trigger it) and only surface in production with real prompts.

**How to apply:** when integrating this model (or checking why a stream is inexplicably producing no output with a large prompt), (1) set `reasoning_effort: "low"` in the request body to cap reasoning length, and (2) size `max_tokens` generously (at least ~1.5-3x the target output length) so reasoning doesn't crowd out the actual answer. Only yield/forward `delta.content`, ignore `delta.reasoning_content`.
