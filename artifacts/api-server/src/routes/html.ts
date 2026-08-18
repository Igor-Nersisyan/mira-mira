// [route:html] Thin endpoint for the dynamic content-panel HTML stream:
// validate input, call the html service, set up SSE, and turn thrown
// (already user-facing, tagged) errors into an `error` SSE event. No
// computation of its own — the service already yields sanitized,
// ready-to-send HTML snapshots.
import { Router, type IRouter } from "express";
import { streamHtmlUpdate } from "../services/htmlService";
import {
  parseChatMessages,
  parseCurrentHtml,
  ValidationError,
} from "./validation";

const router: IRouter = Router();

router.post("/html/stream", async (req, res) => {
  let messages;
  let currentHtml;
  try {
    messages = parseChatMessages(req.body);
    currentHtml = parseCurrentHtml(req.body);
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
  let lastHtml = "";
  try {
    for await (const html of streamHtmlUpdate(messages, currentHtml)) {
      lastHtml = html;
      send("chunk", { html });
    }
    send("end", { html: lastHtml });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    req.log.error(
      { err: error },
      "[route:html] поток /html/stream завершился ошибкой",
    );
    send("error", { message });
  } finally {
    res.end();
  }
});

export default router;
