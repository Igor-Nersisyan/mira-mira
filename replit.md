# AIR Mira — recruiting chat demo

A demo split-screen sales chat for "AIR Mira", a Russian B2B SaaS AI-recruiter: visitors chat with an AI persona ("Мира") on the left while a right-hand panel streams AI-generated HTML content (pricing cards, feature breakdowns, comparisons) that reacts live to the conversation.

## Архитектура проекта (обязательные правила слоёв)

Соблюдай эти правила при любых последующих правках `artifacts/api-server`. Если задача противоречит этому разделу, выполняй задачу, но слои не смешивай.

### 1. Принцип

Приложение делится на слои, у каждого слоя одна работа. Зависимости идут только в одну сторону:

route → service → model

Обратно нельзя. Model ничего не знает о service, service ничего не знает о route.

### 2. Структура (`artifacts/api-server/src/`)

- `index.ts`, `app.ts` — точка входа: поднимают сервер, подключают роуты и config. Логики нет.
- `config/` — переменные окружения и константы (единственное место, где читается `process.env`; логгер тоже живёт здесь, так как его настройка зависит от env).
- `routes/` — HTTP-эндпоинты.
- `services/` — бизнес-логика.
- `models/` — доступ к данным (внешние API).

Расширения файлов зависят от стека, структура одинаковая. Папка создаётся только если она нужна. Новые папки верхнего уровня не добавляй.

**Отличие от общего шаблона:** это pnpm-монорепо с раздельными артефактами (см. `pnpm-workspace` skill) — фронтенд не лежит в `views/`/`static/` внутри `api-server`, а является собственным артефактом `artifacts/air-mira` (свой Vite/React-проект со своими `pages/`, `components/`, `hooks/`, `lib/`). Это структурное требование окружения Replit, а не нарушение слоёв: фронтенд по-прежнему обращается только к своим `/api/...` роутам и не хранит секретов.

### 3. Границы слоёв

**main** (`index.ts`/`app.ts`) — поднимает сервер, подключает роуты и config. Логики нет.

**config** — единственное место, где читаются переменные окружения. Больше нигде.

**routes** — принять запрос, проверить входные данные, вызвать один сервис, вернуть ответ. Ориентир: до 20 строк на обработчик. Никаких SQL, fetch и вычислений.

**services** — вся бизнес-логика. Про HTTP не знает: не читает request, не формирует response, не выставляет статус-коды. Возвращает данные или бросает ошибку.

**models** — единственное место, где есть SQL, запросы к базе и вызовы внешних API. Логики нет, только получить и сохранить.

**views/static** (в этом проекте — фронтенд-артефакт `artifacts/air-mira`) — только отображение переданных данных. Ничего не считает и не ходит в базу. Фронтовый js обращается только к роутам своего приложения (`/api/...`). Ключей и секретов в нём нет.

### 4. Именование

Один домен — одно имя во всех слоях: `chat` → `routes/chat.ts`, `services/chatService.ts`, разделяемые инфраструктурные клиенты (например `models/neuraldeep.ts`, используемый и chat, и html) — исключение, это правило относится к бизнес-доменам, а не к общим API-клиентам. Файл длиннее 200 строк дели по домену, а не пополам.

### 5. Логи и ошибки

Помечай каждый лог и каждую ошибку слоем и доменом: `[route:chat]` `[service:chat]` `[model:neuraldeep]` `[service:html]` `[config]`. Ошибки не глушатся: сервис бросает, роут ловит и превращает в понятный ответ на русском; тег сохраняется в тексте ошибки, которую видит пользователь.

### 6. Диагностика

| Симптом | Слой |
| :---- | :---- |
| приложение не стартует, «переменная не найдена» | `config/` |
| 404, 500 на входе, страница не открывается | `main.*`, `routes/` |
| данные не приходят от провайдера, тег `[model:*]` | `models/` |
| ответ есть, но собран/отфильтрован неправильно, тег `[service:*]` | `services/` |
| страница открывается, но отображается неправильно | фронтенд-артефакт `air-mira` |

### 7. Порядок добавления функциональности

Снизу вверх: `model` → `service` → `route` → `view`. Существующие слои не переписывай, если задача этого не требует.

### 8. Ограничения

- никаких дополнительных паттернов: DI, репозитории, фабрики, абстрактные классы
- никаких сборщиков и фреймворков, если задача решается без них
- не больше 3 уровней вложенности папок
- не разноси один домен по пяти файлам
- не добавляй тесты, линтеры и CI, если этого не просили (кроме точечных adversarial-проверок безопасности, если того явно требует ревью — см. `scripts/verify-html-sanitizer.mjs`)

### 9. Проверка перед сдачей

Перед ответом «готово» пройти по списку:
1. Есть ли SQL/fetch к внешним API вне `models/`? — Нет: единственный внешний вызов — `models/neuraldeep.ts`.
2. Есть ли бизнес-логика в `routes/` или на фронтенде? — Нет: роуты только валидируют, вызывают сервис и пишут SSE-события; санитизация и троттлинг HTML живут в `services/htmlService.ts`.
3. Читаются ли env-переменные вне `config/`? — Нет: `config/env.ts` (ключ/URL провайдера) и `config/logger.ts` (уровень логов/режим) — единственные читатели `process.env`.
4. У всех логов/ошибок проставлен тег слоя? — Да: `[config]`, `[model:neuraldeep]`, `[service:chat]`/`[service:html]`, `[route:chat]`/`[route:html]`.
5. Совпадают ли имена файлов одного домена во всех слоях? — Да: `chat`/`html` присутствуют согласованно в `routes/`, `services/`.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, mounted at `/api`)
- `pnpm --filter @workspace/air-mira run dev` — run the AIR Mira frontend (mounted at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- Required secret: `NEURALDEEP_API_KEY` — API key for neuraldeep.ru's OpenAI-compatible chat-completions endpoint (`https://api.neuraldeep.tech/v1`). Without it, chat/HTML requests fail immediately with a clear Russian `[config]`-tagged error instead of crashing.
- Optional env: `NEURALDEEP_BASE_URL` — overrides the provider base URL if it ever changes.
- No database is used by this app.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (`artifacts/api-server`)
- Frontend: React + Vite + Tailwind v4 + shadcn (`artifacts/air-mira`)
- AI provider: neuraldeep.ru OpenAI-compatible chat completions (`gpt-oss-120b`), used for both the chat persona and HTML generation

## Where things live

- `artifacts/api-server/src/config/` — `env.ts` (the *only* place reading `process.env` for the provider key/URL; throws `ConfigError` if the key is missing), `logger.ts` (the *only* place reading `process.env` for log level/`NODE_ENV`), and `constants.ts` (model name, retry policy, temperature/token limits).
- `artifacts/api-server/src/models/neuraldeep.ts` — the only module that calls out to neuraldeep.ru (non-streaming and streaming chat completions).
- `artifacts/api-server/src/models/knowledgeBase.ts` — the verbatim AIR Mira product knowledge base (Russian), the single source of truth both prompts draw from.
- `artifacts/api-server/src/services/prompts.ts` — the Mira chat-persona system prompt and the HTML-generation system prompt.
- `artifacts/api-server/src/services/chatService.ts` — orchestration + retry logic for chat replies.
- `artifacts/api-server/src/services/htmlService.ts` — orchestration + retry logic for content-panel HTML, plus `sanitizeGeneratedHtml` (strict tag/attribute allowlist over AI-generated output) and the streaming snapshot throttle; `streamHtmlUpdate` yields already-sanitized HTML, never raw provider output.
- `artifacts/api-server/src/routes/{chat,html}.ts` — `POST /api/chat`, `POST /api/chat/stream` (SSE), `POST /api/html/stream` (SSE). Pure forwarding: validate input, call one service, stream its output as SSE events — no computation of their own.
- `artifacts/air-mira/src/hooks/use-mira-conversation.ts` — the hand-written frontend hook that drives both SSE streams in parallel per user turn (see its doc comment for the full state/method contract).
- `artifacts/air-mira/src/lib/sse.ts` — a small client-side SSE frame parser (the browser's built-in `EventSource` only supports GET, and these endpoints are POST).

## Architecture decisions

- **Route → service → model layering, no OpenAPI codegen for these endpoints.** The monorepo's usual convention is Orval-generated React Query hooks from an OpenAPI spec, but both `/api/chat/stream` and `/api/html/stream` are SSE streams that don't fit generated hooks well. The frontend hand-rolls `fetch` + `ReadableStream` consumption instead (`use-mira-conversation.ts` + `lib/sse.ts`). The existing `/healthz` OpenAPI spec/route is untouched.
- **Every layer tags its errors/logs by layer+domain** (`[config]`, `[model:neuraldeep]`, `[service:chat]`/`[service:html]`, `[route:chat]`/`[route:html]`) so a Russian, user-facing error string always identifies where it came from without leaking implementation detail beyond that tag.
- **Retry scope for streaming calls**: retries (`MAX_RETRIES`/`RETRY_DELAY_MS` in `config/constants.ts`) only cover establishing the stream / getting the first chunk. Once a stream has actually started emitting content, a failure is surfaced as an `error` SSE event rather than silently restarted, to avoid mixing partial output from two attempts.
- **gpt-oss-120b is a reasoning model.** It streams "thinking" tokens under `delta.reasoning_content` before any real output appears in `delta.content`. `NEURALDEEP_REASONING_EFFORT` is set to `"low"` and `HTML_MAX_TOKENS`/`CHAT_MAX_TOKENS` are sized generously — with the long knowledge-base system prompt, a low token budget or unrestricted reasoning effort can burn the whole budget on reasoning and produce empty output.
- **AI-generated HTML must use inline styles only, referencing this app's CSS theme variables** (e.g. `hsl(var(--primary))`) instead of hex colors or Tailwind classes. The panel content is injected via `dangerouslySetInnerHTML` at runtime, and Tailwind only generates CSS for class names it sees at build time — dynamically-inserted class names produce zero styling. Keeping colors on theme variables also means the generated content automatically matches whatever palette the frontend uses, without the backend needing to know it in advance.

## Product

- Left pane: chat with "Мира", the AI recruiter persona — message history, text input, typing indicator while a reply streams, and a reset action.
- Right pane: a default hero block about AIR Mira, replaced by AI-generated HTML (pricing tables, feature cards, comparisons) once the conversation produces content; the frontend throttles panel re-renders to roughly every 300ms while a generation streams in.
- Voice input is explicitly out of scope for this version.
- No accounts, persistence, or database — conversation state lives only in the browser tab and resets on reload or the reset action.

## User preferences

_None recorded yet._

## Gotchas

- If chat/HTML requests fail immediately with a `[config]`-prefixed message, `NEURALDEEP_API_KEY` is missing or empty in this environment — request it via the environment-secrets flow, don't hardcode it.
- The content-panel HTML is model output rendered via `dangerouslySetInnerHTML`, so it is **not** trusted as-is: `services/htmlService.ts` runs it through `sanitizeGeneratedHtml` (strict tag/attribute allowlist, no scripts/handlers/URLs, CSS scrubbed for `url()`/`expression()`/`javascript:`) before it ever reaches a route. Adversarial cases are checked in `scripts/verify-html-sanitizer.mjs` — re-run it after touching the sanitizer or the HTML system prompt.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
