// [model:neuraldeep] The only module allowed to call out to the neuraldeep.ru
// provider. Both the chat persona and the HTML generator go through the two
// functions exported here. Each function makes exactly one HTTP attempt —
// retry policy lives in the services layer.
import { getNeuraldeepApiKey, getNeuraldeepBaseUrl } from "../config/env";
import {
  NEURALDEEP_MODEL,
  NEURALDEEP_REASONING_EFFORT,
  NON_STREAMING_TIMEOUT_MS,
  STREAM_IDLE_TIMEOUT_MS,
} from "../config/constants";

export type ProviderMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type CompletionParams = {
  messages: ProviderMessage[];
  temperature: number;
  maxTokens: number;
};

function buildRequestBody(params: CompletionParams, stream: boolean) {
  return JSON.stringify({
    model: NEURALDEEP_MODEL,
    messages: params.messages,
    temperature: params.temperature,
    max_tokens: params.maxTokens,
    reasoning_effort: NEURALDEEP_REASONING_EFFORT,
    stream,
  });
}

function isAbortError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.name === "AbortError" || err.name === "TimeoutError")
  );
}

async function readErrorBody(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text.slice(0, 300);
  } catch {
    return "";
  }
}

/** Single non-streaming chat-completion attempt. Throws on any failure. */
export async function createChatCompletion(
  params: CompletionParams,
): Promise<string> {
  const apiKey = getNeuraldeepApiKey();
  const baseUrl = getNeuraldeepBaseUrl();

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: buildRequestBody(params, false),
      signal: AbortSignal.timeout(NON_STREAMING_TIMEOUT_MS),
    });
  } catch (err) {
    throw isAbortError(err)
      ? new Error(
          `[model:neuraldeep] Провайдер ИИ не ответил за ${NON_STREAMING_TIMEOUT_MS / 1000} секунд (таймаут)`,
        )
      : err;
  }

  if (!response.ok) {
    const detail = await readErrorBody(response);
    throw new Error(
      `[model:neuraldeep] Провайдер ИИ ответил ошибкой (HTTP ${response.status}): ${detail}`,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.length === 0) {
    throw new Error("[model:neuraldeep] Провайдер ИИ вернул пустой ответ");
  }
  return content;
}

/**
 * Single streaming chat-completion attempt. Opens the connection and yields
 * text deltas as they arrive. Throws before yielding anything if the
 * connection/auth itself fails; once streaming has started, a mid-stream
 * failure propagates as a thrown error from the generator (no retry — the
 * caller decides how to react).
 */
export async function* streamChatCompletion(
  params: CompletionParams,
): AsyncGenerator<string> {
  const apiKey = getNeuraldeepApiKey();
  const baseUrl = getNeuraldeepBaseUrl();

  // Idle (not flat) timeout: reasoning models stay silent for a while
  // before the first visible token, so we can't use a short flat deadline.
  // Instead the clock resets on every byte received (including hidden
  // reasoning deltas) and only fires if the connection truly stalls —
  // observed in production as `fetch` hanging for minutes with no data.
  const controller = new AbortController();
  let idleTimer: ReturnType<typeof setTimeout> = setTimeout(() => {}, 0);
  const armIdleTimer = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      controller.abort(
        new Error(
          `[model:neuraldeep] Провайдер ИИ не прислал данных за ${STREAM_IDLE_TIMEOUT_MS / 1000} секунд (соединение зависло)`,
        ),
      );
    }, STREAM_IDLE_TIMEOUT_MS);
  };
  armIdleTimer();

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: buildRequestBody(params, true),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(idleTimer);
    throw controller.signal.aborted && controller.signal.reason instanceof Error
      ? controller.signal.reason
      : err;
  }

  if (!response.ok || !response.body) {
    clearTimeout(idleTimer);
    const detail = await readErrorBody(response);
    throw new Error(
      `[model:neuraldeep] Провайдер ИИ ответил ошибкой (HTTP ${response.status}): ${detail}`,
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      let read: { done: boolean; value: Uint8Array | undefined };
      try {
        read = await reader.read();
      } catch (err) {
        throw controller.signal.aborted &&
          controller.signal.reason instanceof Error
          ? controller.signal.reason
          : err;
      }
      armIdleTimer();
      const { done, value } = read;
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") return;
        if (payload.length === 0) continue;

        try {
          const parsed = JSON.parse(payload) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) yield delta;
        } catch {
          // Ignore malformed/keep-alive lines rather than aborting the stream.
        }
      }
    }
  } finally {
    clearTimeout(idleTimer);
    reader.releaseLock();
  }
}
