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
