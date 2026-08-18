// [route:chat] Thin endpoints for Mira's chat: validate input, call the
// chat service, set up SSE for the streaming variant, and turn thrown
// (already user-facing, tagged) errors into clear responses.
import { Router, type IRouter } from "express";
import { getChatReply, streamChatReply } from "../services/chatService";
import { parseChatMessages, ValidationError } from "./validation";

const router: IRouter = Router();

router.post("/chat", async (req, res) => {
  try {
    const messages = parseChatMessages(req.body);
    const content = await getChatReply(messages);
    res.json({ content });
  } catch (error) {
    if (error instanceof ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    req.log.error({ err: error }, "[route:chat] запрос /chat завершился ошибкой");
    res.status(502).json({ error: message });
  }
});

router.post("/chat/stream", async (req, res) => {
  let messages;
  try {
    messages = parseChatMessages(req.body);
  } catch (error) {
    if (error instanceof ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    throw error;
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  send("start", {});
  let fullContent = "";
  try {
    for await (const delta of streamChatReply(messages)) {
      fullContent += delta;
      send("chunk", { delta });
    }
    send("end", { content: fullContent });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    req.log.error(
      { err: error },
      "[route:chat] поток /chat/stream завершился ошибкой",
    );
    send("error", { message });
  } finally {
    res.end();
  }
});

export default router;
