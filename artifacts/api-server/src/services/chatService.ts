// [service:chat] Orchestrates Mira's chat replies: assembles the system
// prompt + conversation history, applies retry-on-failure, and returns
// data or throws a domain error. No HTTP concerns here.
import { logger } from "../config/logger";
import { ConfigError } from "../config/env";
import {
  CHAT_MAX_TOKENS,
  CHAT_TEMPERATURE,
  MAX_RETRIES,
  RETRY_DELAY_MS,
} from "../config/constants";
import {
  createChatCompletion,
  streamChatCompletion,
  type ProviderMessage,
} from "../models/neuraldeep";
import { CHAT_SYSTEM_PROMPT } from "./prompts";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const GENERIC_FAILURE_MESSAGE =
  "[service:chat] Мире сейчас не удаётся ответить — сервис ИИ временно недоступен. Попробуйте отправить сообщение ещё раз через минуту.";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildProviderMessages(history: ChatMessage[]): ProviderMessage[] {
  return [
    { role: "system", content: CHAT_SYSTEM_PROMPT },
    ...history.map((m) => ({ role: m.role, content: m.content })),
  ];
}

/** Non-streaming chat reply, retried a few times on transient failure. */
export async function getChatReply(history: ChatMessage[]): Promise<string> {
  const messages = buildProviderMessages(history);
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await createChatCompletion({
        messages,
        temperature: CHAT_TEMPERATURE,
        maxTokens: CHAT_MAX_TOKENS,
      });
    } catch (error) {
      if (error instanceof ConfigError) throw error;
      lastError = error;
      logger.error(
        { err: error, attempt },
        "[service:chat] попытка получить ответ от провайдера завершилась ошибкой",
      );
      if (attempt < MAX_RETRIES) await sleep(RETRY_DELAY_MS);
    }
  }

  logger.error(
    { err: lastError },
    "[service:chat] исчерпаны все попытки получить ответ от провайдера",
  );
  throw new Error(GENERIC_FAILURE_MESSAGE);
}

/**
 * Streaming chat reply. Retries apply only to establishing the stream (the
 * first chunk); once streaming has begun, a mid-stream failure is thrown
 * from the generator as-is so the route can surface it as an `error` SSE
 * event instead of silently restarting.
 */
export async function* streamChatReply(
  history: ChatMessage[],
): AsyncGenerator<string> {
  const messages = buildProviderMessages(history);
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const generator = streamChatCompletion({
        messages,
        temperature: CHAT_TEMPERATURE,
        maxTokens: CHAT_MAX_TOKENS,
      });
      const first = await generator.next();
      if (!first.done) yield first.value;
      if (!first.done) {
        yield* generator;
      }
      return;
    } catch (error) {
      if (error instanceof ConfigError) throw error;
      lastError = error;
      logger.error(
        { err: error, attempt },
        "[service:chat] попытка открыть поток ответа завершилась ошибкой",
      );
      if (attempt < MAX_RETRIES) await sleep(RETRY_DELAY_MS);
    }
  }

  logger.error(
    { err: lastError },
    "[service:chat] исчерпаны все попытки открыть поток ответа",
  );
  throw new Error(GENERIC_FAILURE_MESSAGE);
}
