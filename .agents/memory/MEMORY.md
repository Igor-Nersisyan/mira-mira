# Memory Index

- [gpt-oss-120b reasoning tokens](neuraldeep-gpt-oss-reasoning.md) — reasoning-effort model streams "thinking" under `delta.reasoning_content`; long system prompts can burn the whole token budget there before any real output.
- [Runtime-injected HTML can't use Tailwind](runtime-html-styling.md) — HTML built at runtime (e.g. AI-generated, `dangerouslySetInnerHTML`) needs inline styles, not Tailwind classes; use CSS theme vars to stay palette-agnostic.
