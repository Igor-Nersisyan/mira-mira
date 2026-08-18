// [config] Tunable constants for the neuraldeep.ru integration. No env vars
// are read here — this file only holds fixed defaults. Env var access lives
// exclusively in ./env.ts.

/** Default neuraldeep.ru base URL, overridable via NEURALDEEP_BASE_URL. */
export const NEURALDEEP_DEFAULT_BASE_URL = "https://api.neuraldeep.tech/v1";

/** Chat-completions model used for both the chat persona and HTML generation. */
export const NEURALDEEP_MODEL = "gpt-oss-120b";

/** Retry policy for neuraldeep.ru requests that fail before any data streams back. */
export const MAX_RETRIES = 3;
export const RETRY_DELAY_MS = 1200;

/**
 * Non-streaming requests can hang far longer than any real generation
 * should take (observed: minutes, not seconds) if the provider stalls
 * mid-response. A flat deadline bounds the whole request.
 */
export const NON_STREAMING_TIMEOUT_MS = 60_000;

/**
 * Streaming requests use an IDLE timeout instead of a flat deadline: the
 * clock resets on every byte received. Note the provider does NOT stream
 * reasoning tokens incrementally for this model/gateway in practice — it
 * holds the connection open with zero bytes for the entire "thinking"
 * phase (observed: up to ~20s+ on the HTML endpoint) before the first SSE
 * frame arrives. The threshold must clear that legitimate silent phase
 * with margin, or it fires false positives and makes latency worse by
 * restarting a slow-but-healthy generation from scratch.
 */
export const STREAM_IDLE_TIMEOUT_MS = 45_000;

/**
 * gpt-oss-120b is a reasoning model: it streams "thinking" tokens under
 * delta.reasoning_content before any delta.content appears. Keeping
 * reasoning effort low avoids burning the whole max_tokens budget on
 * reasoning before real output starts (this happened in practice with the
 * long knowledge-base system prompt at the default effort level).
 */
export const NEURALDEEP_REASONING_EFFORT = "low";

/** Generation parameters for Mira's sales-chat replies. */
export const CHAT_TEMPERATURE = 0.7;
export const CHAT_MAX_TOKENS = 1200;

/** Generation parameters for the dynamic HTML content panel. */
export const HTML_TEMPERATURE = 0.6;
export const HTML_MAX_TOKENS = 3500;

/** Cap on how much of the current panel HTML we resend as context. */
export const MAX_CURRENT_HTML_CONTEXT_CHARS = 6000;
