// Shown in the content panel while the very first HTML generation for a
// conversation is in flight (no snapshot has arrived yet). The model
// "thinks" silently for several seconds before any content streams out;
// without this, the panel just sits on the static hero block the whole
// time, which reads as "nothing is happening" rather than "Mira is
// building this live". A pulsing skeleton keeps the panel visibly active
// for that whole window, then gets replaced the moment a real snapshot
// arrives.
export function HtmlPanelSkeleton() {
  return (
    <div className="w-full max-w-5xl mx-auto p-4 sm:p-8 lg:p-12 animate-in fade-in duration-500">
      <div
        className="rounded-2xl border border-border bg-card p-6 flex flex-col gap-4 max-w-[420px]"
        aria-label="Мира собирает материалы"
        role="status"
      >
        <div className="h-5 w-1/2 rounded-md bg-secondary animate-pulse" />
        <div className="flex flex-wrap gap-3">
          <div className="h-4 w-2/5 rounded-md bg-secondary/80 animate-pulse [animation-delay:150ms]" />
          <div className="h-4 w-1/3 rounded-md bg-secondary/80 animate-pulse [animation-delay:300ms]" />
          <div className="h-4 w-1/4 rounded-md bg-secondary/80 animate-pulse [animation-delay:450ms]" />
        </div>
        <div className="h-px w-full bg-border" />
        <div className="flex flex-col gap-2">
          <div className="h-3.5 w-full rounded-md bg-secondary/70 animate-pulse [animation-delay:200ms]" />
          <div className="h-3.5 w-5/6 rounded-md bg-secondary/70 animate-pulse [animation-delay:350ms]" />
          <div className="h-3.5 w-2/3 rounded-md bg-secondary/70 animate-pulse [animation-delay:500ms]" />
        </div>
      </div>
    </div>
  );
}
