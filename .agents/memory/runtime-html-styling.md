---
name: Styling HTML injected at runtime
description: Tailwind (and other build-time atomic CSS) cannot style class names that only appear in HTML generated/inserted at runtime — relevant any time AI-generated or otherwise dynamic HTML is rendered via dangerouslySetInnerHTML or similar.
---

Tailwind (and similar build-time utility-CSS tools) only emits CSS for class names its build-time scanner sees in your source files. HTML that is generated at runtime — e.g. AI-generated content rendered via `dangerouslySetInnerHTML`, or any other string of markup assembled outside the build — can reference Tailwind class names, but they will produce **zero styling** in production, because the scanner never saw them at build time. This is easy to miss in dev if a class happens to already exist elsewhere in the bundle (coincidental purge-safelist hit), then breaks unexpectedly.

**How to apply:** any HTML that will be inserted at runtime rather than written as JSX/template source must carry its own complete inline `style="..."` attributes (plain CSS), not classes. If the source of that HTML is an LLM prompt, put this constraint directly in the system prompt as a hard rule.

**Bonus technique — staying palette-agnostic:** when the runtime HTML's styling can't be pre-coordinated with a not-yet-decided app color palette (e.g. one another agent/designer will pick later), instruct the HTML generator to reference the app's own CSS custom properties via `var()` (e.g. `color: hsl(var(--primary))` for an app whose theme vars are space-separated HSL components) instead of hardcoded hex colors. The generated content then automatically matches whatever theme is set later, with no coordination needed.
