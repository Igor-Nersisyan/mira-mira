export function TypingIndicator() {
  return (
    <div className="flex w-full justify-start animate-in fade-in zoom-in-95 duration-200">
      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 mr-3 mt-auto mb-1 border border-primary/20 shadow-sm">
        <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
      <div className="bg-card border border-border rounded-2xl rounded-bl-sm px-5 py-4 shadow-sm flex items-center gap-1.5 w-fit">
        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  );
}
