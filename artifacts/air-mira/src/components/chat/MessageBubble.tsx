import { cn } from '@/lib/utils';
import { type ChatMessage } from '@/hooks/use-mira-conversation';
import { Sparkles } from 'lucide-react';

interface MessageBubbleProps {
  message: ChatMessage;
  isStreaming?: boolean;
}

export function MessageBubble({ message, isStreaming }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  
  return (
    <div className={cn(
      "flex w-full animate-in fade-in slide-in-from-bottom-2 duration-300", 
      isUser ? "justify-end" : "justify-start"
    )}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 mr-3 mt-auto mb-1 border border-primary/20 shadow-sm">
          <Sparkles className="w-4 h-4" />
        </div>
      )}
      <div className={cn(
        "max-w-[85%] sm:max-w-[75%] rounded-2xl px-5 py-3.5 text-[15px] leading-relaxed shadow-sm transition-all",
        isUser 
          ? "bg-foreground text-background rounded-br-sm ml-11" 
          : "bg-card border border-border text-foreground rounded-bl-sm",
      )}>
        <div className={cn(
          "whitespace-pre-wrap", 
          isStreaming && "animate-pulse"
        )}>
          {message.content}
          {isStreaming && (
            <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-primary animate-pulse" />
          )}
        </div>
      </div>
    </div>
  );
}
