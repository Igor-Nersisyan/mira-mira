import { useCallback, useEffect, useRef, useState } from 'react';
import { consumeSse } from '@/lib/sse';

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type ChatChunkData = { delta: string };
type ChatEndData = { content: string };
type ErrorData = { message: string };

/**
 * Orchestrates the AIR Mira split-screen demo: sends the user's message to
 * `/api/chat/stream` (Mira's reply) and, in parallel, to `/api/html/stream`
 * (the dynamic content panel), and exposes the combined state a two-pane
 * UI needs.
 *
 * Contract for consumers:
 * - `messages`: committed chat history (user + assistant turns).
 * - `streamingReply`: partial assistant text while a reply is streaming in
 *   (append after `messages` in the transcript; empty when not streaming).
 * - `isSending`: true from the moment a message is sent until the chat
 *   reply finishes streaming (or errors).
 * - `chatError`: last user-facing chat error message (already Russian,
 *   already tagged by layer) — show inline and let the user retry.
 * - `html`: current content-panel HTML (empty string ⇒ show the default
 *   hero block). Updated at most every ~300ms while generation streams.
 * - `isGeneratingHtml`: true while a content-panel generation is in flight.
 * - `sendMessage(text)`: send a new user turn; ignored while `isSending`.
 * - `reset()`: clears the conversation, panel content, and cancels any
 *   in-flight requests.
 */
export function useMiraConversation() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streamingReply, setStreamingReply] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [html, setHtml] = useState('');
  const [isGeneratingHtml, setIsGeneratingHtml] = useState(false);

  const chatAbortRef = useRef<AbortController | null>(null);
  const htmlAbortRef = useRef<AbortController | null>(null);

  const runChatStream = useCallback(async (history: ChatMessage[]) => {
    const controller = new AbortController();
    chatAbortRef.current = controller;
    setIsSending(true);
    setChatError(null);
    setStreamingReply('');

    let accumulated = '';
    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(
          `[frontend] Не удалось связаться с сервером (HTTP ${response.status})`,
        );
      }

      let sawError: string | null = null;
      await consumeSse(response, (event, data) => {
        if (event === 'chunk') {
          accumulated += (data as ChatChunkData).delta;
          setStreamingReply(accumulated);
        } else if (event === 'error') {
          sawError = (data as ErrorData).message;
        } else if (event === 'end') {
          accumulated = (data as ChatEndData).content || accumulated;
        }
      });

      if (sawError) {
        setChatError(sawError);
        setStreamingReply('');
        return;
      }

      if (accumulated.trim().length > 0) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: accumulated },
        ]);
      }
      setStreamingReply('');
    } catch (error) {
      if (controller.signal.aborted) return;
      const message =
        error instanceof Error
          ? error.message
          : '[frontend] Не удалось получить ответ от Миры';
      setChatError(message);
      setStreamingReply('');
    } finally {
      if (chatAbortRef.current === controller) {
        setIsSending(false);
        chatAbortRef.current = null;
      }
    }
  }, []);

  const runHtmlStream = useCallback(
    async (history: ChatMessage[], currentHtml: string) => {
      const controller = new AbortController();
      htmlAbortRef.current = controller;
      setIsGeneratingHtml(true);

      // The server sends full, pre-sanitized HTML snapshots (already
      // throttled server-side), not raw deltas — never assemble or render
      // raw provider output here.
      try {
        const response = await fetch('/api/html/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: history, currentHtml }),
          signal: controller.signal,
        });
        if (!response.ok) return;

        await consumeSse(response, (event, data) => {
          if (event === 'chunk' || event === 'end') {
            setHtml((data as { html: string }).html);
          }
          // A content-panel error is non-fatal to the conversation: keep
          // whatever was last shown (or the hero block) rather than
          // surfacing a second error message alongside the chat one.
        });
      } catch {
        if (controller.signal.aborted) return;
      } finally {
        if (htmlAbortRef.current === controller) {
          setIsGeneratingHtml(false);
          htmlAbortRef.current = null;
        }
      }
    },
    [],
  );

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isSending) return;

      const nextHistory: ChatMessage[] = [
        ...messages,
        { role: 'user', content: trimmed },
      ];
      setMessages(nextHistory);

      void runChatStream(nextHistory);
      void runHtmlStream(nextHistory, html);
    },
    [messages, html, isSending, runChatStream, runHtmlStream],
  );

  const reset = useCallback(() => {
    chatAbortRef.current?.abort();
    htmlAbortRef.current?.abort();
    setMessages([]);
    setStreamingReply('');
    setChatError(null);
    setHtml('');
    setIsSending(false);
    setIsGeneratingHtml(false);
  }, []);

  useEffect(() => {
    return () => {
      chatAbortRef.current?.abort();
      htmlAbortRef.current?.abort();
    };
  }, []);

  return {
    messages,
    streamingReply,
    isSending,
    chatError,
    html,
    isGeneratingHtml,
    sendMessage,
    reset,
  };
}
