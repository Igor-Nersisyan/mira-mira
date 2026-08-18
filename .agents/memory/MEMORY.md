# Memory Index

- [gpt-oss-120b reasoning latency](neuraldeep-gpt-oss-reasoning.md) — neuraldeep.ru sends zero bytes during the whole "thinking" phase (up to 20s+); design loading UI and idle-timeouts around that.
- [Runtime-injected HTML can't use Tailwind](runtime-html-styling.md) — HTML built at runtime (e.g. AI-generated, `dangerouslySetInnerHTML`) needs inline styles, not Tailwind classes; use CSS theme vars to stay palette-agnostic.
