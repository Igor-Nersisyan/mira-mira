// Minimal client-side SSE (Server-Sent Events) consumer for POST-based
// streaming endpoints, since the browser's built-in EventSource only
// supports GET. Parses `event: <name>\ndata: <json>\n\n` frames emitted by
// the api-server's /api/chat/stream and /api/html/stream endpoints.

export type SseHandler = (event: string, data: unknown) => void;

/**
 * Reads an SSE response body and invokes `onEvent` for each frame.
 * Resolves when the stream ends (server closes the connection) or the
 * given AbortSignal fires.
 */
export async function consumeSse(
  response: Response,
  onEvent: SseHandler,
): Promise<void> {
  if (!response.body) {
    throw new Error('Ответ сервера не содержит потока данных');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split('\n\n');
      buffer = frames.pop() ?? '';

      for (const frame of frames) {
        if (!frame.trim()) continue;
        let eventName = 'message';
        let dataLine = '';
        for (const line of frame.split('\n')) {
          if (line.startsWith('event:')) {
            eventName = line.slice('event:'.length).trim();
          } else if (line.startsWith('data:')) {
            dataLine += line.slice('data:'.length).trim();
          }
        }
        if (!dataLine) continue;
        try {
          onEvent(eventName, JSON.parse(dataLine));
        } catch {
          // Ignore malformed frames rather than aborting the whole stream.
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
