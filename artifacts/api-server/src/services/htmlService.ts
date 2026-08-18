// [service:html] Orchestrates the dynamic content-panel HTML generation:
// assembles the system prompt + conversation context + truncated current
// HTML, applies retry-on-failure, sanitizes generated output to a strict
// allowlist (the model's output is steered by public/untrusted user input,
// so prompt instructions alone are not a security boundary), and returns
// data or throws a domain error. No HTTP concerns here — the route layer
// only forwards what this module yields.
import sanitizeHtmlLib from "sanitize-html";
import { logger } from "../config/logger";
import { ConfigError } from "../config/env";
import {
  HTML_MAX_TOKENS,
  HTML_TEMPERATURE,
  MAX_CURRENT_HTML_CONTEXT_CHARS,
  MAX_RETRIES,
  RETRY_DELAY_MS,
} from "../config/constants";
import { streamChatCompletion, type ProviderMessage } from "../models/neuraldeep";
import { HTML_SYSTEM_PROMPT } from "./prompts";
import type { ChatMessage } from "./chatService";

const GENERIC_FAILURE_MESSAGE =
  "[service:html] Не удалось обновить панель с материалами — сервис ИИ временно недоступен.";

// How often (ms) to run the sanitizer and hand a fresh snapshot to the
// route while the model is still streaming — keeps the "typing" effect
// without re-sanitizing on every single provider token.
const SNAPSHOT_THROTTLE_MS = 300;

// Structural / text formatting only — nothing interactive, nothing that can
// load a resource (no <a>, <img>, <svg>, <form>, <iframe>, <object>, ...).
const ALLOWED_TAGS = [
  "div", "span", "p", "br", "hr", "ul", "ol", "li",
  "strong", "b", "em", "i", "small",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "table", "thead", "tbody", "tfoot", "tr", "td", "th",
];

// Only `style` is allowed, and only as inline CSS text (see
// scrubStyleAttributes below) — no `href`, `src`, `on*` event handlers,
// `id`, or any other attribute ever passes through.
const ALLOWED_ATTRIBUTES: sanitizeHtmlLib.IOptions["allowedAttributes"] = {
  "*": ["style"],
};

// CSS values that can trigger network loads or (in legacy engines) script
// execution via the style attribute. Rejecting the whole `style` attribute
// on a match is deliberately strict — better to lose styling on one element
// than to allow a bypass.
const DANGEROUS_STYLE_PATTERN =
  /url\s*\(|expression\s*\(|@import|behavior\s*:|javascript\s*:|-moz-binding/i;

function scrubStyleAttributes(html: string): string {
  return html.replace(
    /\sstyle\s*=\s*"([^"]*)"/gi,
    (match, styleValue: string) =>
      DANGEROUS_STYLE_PATTERN.test(styleValue) ? "" : match,
  );
}

/**
 * Sanitizes AI-generated HTML down to a strict structural+inline-style
 * allowlist. Safe to call repeatedly on a growing buffer (used for
 * streaming snapshots below) as well as once on the final content.
 * Exported only so the adversarial checks in scripts/ can exercise it
 * directly — routes never call this themselves.
 */
export function sanitizeGeneratedHtml(rawHtml: string): string {
  const sanitized = sanitizeHtmlLib(rawHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    allowedSchemes: [],
    allowedSchemesByTag: {},
    allowProtocolRelative: false,
    allowVulnerableTags: false,
    disallowedTagsMode: "discard",
  });
  return scrubStyleAttributes(sanitized);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function truncateHtml(html: string): string {
  if (html.length <= MAX_CURRENT_HTML_CONTEXT_CHARS) return html;
  return html.slice(0, MAX_CURRENT_HTML_CONTEXT_CHARS) + "\n<!-- ...обрезано... -->";
}

function buildProviderMessages(
  history: ChatMessage[],
  currentHtml: string,
): ProviderMessage[] {
  const contextMessage: ProviderMessage = {
    role: "user",
    content:
      `Текущий HTML, показанный в панели сейчас (используй как контекст, при необходимости эволюционируй его):\n` +
      "```\n" +
      (currentHtml.trim().length > 0
        ? truncateHtml(currentHtml)
        : "(панель сейчас пуста — показывается блок по умолчанию)") +
      "\n```",
  };

  return [
    { role: "system", content: HTML_SYSTEM_PROMPT },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    contextMessage,
  ];
}

/**
 * Streaming HTML generation. Retries apply only to establishing the stream;
 * once streaming has begun, a mid-stream failure is thrown from the
 * generator as-is so the route can surface it as an `error` SSE event.
 *
 * Yields already-sanitized full-content snapshots (not raw deltas) — the
 * route layer does no computation of its own, it only forwards whatever
 * this generator produces. Snapshots are throttled to `SNAPSHOT_THROTTLE_MS`
 * while streaming; the very last raw chunk always gets one final,
 * unthrottled sanitize-and-yield so nothing is silently dropped.
 */
export async function* streamHtmlUpdate(
  history: ChatMessage[],
  currentHtml: string,
): AsyncGenerator<string> {
  const messages = buildProviderMessages(history, currentHtml);
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const generator = streamChatCompletion({
        messages,
        temperature: HTML_TEMPERATURE,
        maxTokens: HTML_MAX_TOKENS,
      });
      const first = await generator.next();
      if (first.done) return;

      let rawHtml = first.value;
      let lastSnapshotAt = 0;
      const maybeYield = function* (force: boolean) {
        const now = Date.now();
        if (force || now - lastSnapshotAt >= SNAPSHOT_THROTTLE_MS) {
          lastSnapshotAt = now;
          yield sanitizeGeneratedHtml(rawHtml);
        }
      };

      yield* maybeYield(true);
      for await (const delta of generator) {
        rawHtml += delta;
        yield* maybeYield(false);
      }
      // Guarantee the final state is always sent, even if the last delta
      // arrived inside the throttle window.
      yield sanitizeGeneratedHtml(rawHtml);
      return;
    } catch (error) {
      if (error instanceof ConfigError) throw error;
      lastError = error;
      logger.error(
        { err: error, attempt },
        "[service:html] попытка открыть поток генерации HTML завершилась ошибкой",
      );
      if (attempt < MAX_RETRIES) await sleep(RETRY_DELAY_MS);
    }
  }

  logger.error(
    { err: lastError },
    "[service:html] исчерпаны все попытки открыть поток генерации HTML",
  );
  throw new Error(GENERIC_FAILURE_MESSAGE);
}
