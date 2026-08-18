// [route:validation] Shared request-body validation for the chat/html
// routes. Kept dependency-free (no zod schema exists for these yet since the
// endpoints are hand-rolled SSE, not part of the generated OpenAPI client).
import type { ChatMessage } from "../services/chatService";

export class ValidationError extends Error {}

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.content === "string" &&
    candidate.content.trim().length > 0
  );
}

/** Validates and narrows `body.messages` into a ChatMessage[]. */
export function parseChatMessages(body: unknown): ChatMessage[] {
  if (typeof body !== "object" || body === null || !("messages" in body)) {
    throw new ValidationError(
      "[route] Поле messages обязательно и должно быть непустым списком сообщений",
    );
  }
  const { messages } = body as { messages: unknown };
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new ValidationError(
      "[route] Поле messages обязательно и должно быть непустым списком сообщений",
    );
  }
  if (!messages.every(isChatMessage)) {
    throw new ValidationError(
      "[route] Каждое сообщение должно содержать role (user или assistant) и непустой content",
    );
  }
  return messages;
}

/** Validates and narrows `body.currentHtml` into a string (defaults to ""). */
export function parseCurrentHtml(body: unknown): string {
  if (typeof body !== "object" || body === null || !("currentHtml" in body)) {
    return "";
  }
  const { currentHtml } = body as { currentHtml: unknown };
  if (typeof currentHtml !== "string") {
    throw new ValidationError(
      "[route] Поле currentHtml должно быть строкой, если оно передано",
    );
  }
  return currentHtml;
}
