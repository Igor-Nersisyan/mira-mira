---
name: gpt-oss-120b reasoning latency and streaming quirks (neuraldeep.ru)
description: Non-obvious latency/streaming behavior of the neuraldeep.ru gpt-oss-120b endpoint — read before tuning perceived "liveness" or timeouts for AI-streaming features on this provider.
---

## Reasoning tokens are not incrementally streamed by this provider/gateway
`gpt-oss-120b` via neuraldeep.ru streams hidden "thinking" under `delta.reasoning_content`
before any `delta.content`. In principle a reasoning model can stream those tokens
live, but empirically **this provider/gateway holds the SSE connection open with
zero bytes for the entire reasoning phase** and only starts emitting frames once
real `content` begins. Observed: ~4s silence for a short chat system prompt, ~15-20s+
silence for a longer system prompt (e.g. one with a large knowledge-base block
embedded). This is a property of the provider/gateway, not a bug in the app's own
SSE relay — don't assume it can be fixed by touching client-side stream-consumption
code.

**Why this matters:** a UI that shows nothing during this window (e.g. a static
placeholder with just a small spinner badge) reads to users as "it generated
everything, then dumped it at the end" even though token-by-token delivery is
completely genuine once it starts. Fix perceived liveness by giving the *waiting*
state its own continuous visual activity (e.g. a pulsing skeleton in the actual
content area), not by trying to coax the provider into streaming reasoning tokens.

## Idle-timeout streaming connections to this provider needs real headroom
A raw `fetch` to this endpoint can occasionally hang far longer than any normal
generation (observed once: ~233s vs. a normal ~7-37s) with no data and no error —
worth guarding with a client-side **idle** timeout (reset per byte received, not a
flat deadline, since the legitimate silent reasoning phase above must fit inside
it). Calibrate the idle threshold well above the largest legitimate silent phase
you've measured for that specific prompt/endpoint — 20s was too aggressive and
fired false positives during normal (if slow) operation; ~45s cleared it. Retrying
after a stall restarts the whole generation from scratch (no resume), so being
too aggressive here actively makes latency worse, not better.

**How to apply:** any new streaming call to this provider (or a similarly-shaped
gateway) should default to a generous idle timeout and measure actual worst-case
silent-phase duration empirically (via timestamped curl, not assumption) before
picking a threshold.
