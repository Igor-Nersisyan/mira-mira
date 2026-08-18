import { useState, useRef, useEffect, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { useMiraConversation } from '@/hooks/use-mira-conversation';
import { Send, RotateCcw, Sparkles } from 'lucide-react';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { HeroBlock } from '@/components/content/HeroBlock';
import { HtmlPanelSkeleton } from '@/components/content/HtmlPanelSkeleton';
import { cn } from '@/lib/utils';

// Defense-in-depth: the server already sanitizes generated HTML to a
// strict allowlist before it's ever sent over the wire (see
// artifacts/api-server/src/lib/sanitizeHtml.ts). This second pass runs
// client-side, right before the only `dangerouslySetInnerHTML` in this
// panel, so a bug in the server sanitizer alone can't lead to script
// execution here.
const SANITIZE_CONFIG = {
  ALLOWED_TAGS: [
    'div', 'span', 'p', 'br', 'hr', 'ul', 'ol', 'li',
    'strong', 'b', 'em', 'i', 'small',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th',
  ],
  ALLOWED_ATTR: ['style'],
  ALLOW_DATA_ATTR: false,
};

export default function HomePage() {
  const {
    messages,
    streamingReply,
    isSending,
    chatError,
    html,
    isGeneratingHtml,
    sendMessage,
    reset,
  } = useMiraConversation();

  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const safeHtml = useMemo(
    () => (html ? DOMPurify.sanitize(html, SANITIZE_CONFIG) : ''),
    [html],
  );

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, streamingReply, isSending]);

  // Focus input on load
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isSending) return;
    sendMessage(input);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-[100dvh] w-full bg-background text-foreground overflow-hidden">
      
      {/* Left Pane - Chat Area */}
      <div className="w-full lg:w-[45%] xl:w-[40%] flex flex-col h-[50dvh] lg:h-full border-b lg:border-b-0 lg:border-r border-border bg-card relative shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10 shrink-0">
        
        {/* Chat Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 bg-card/95 backdrop-blur z-10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base leading-tight text-foreground tracking-tight">AIR Mira</h2>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium mt-0.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                В сети
              </p>
            </div>
          </div>
          <button 
            onClick={reset} 
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-ring" 
            title="Сбросить диалог" 
            data-testid="button-reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Chat Messages */}
        <div 
          className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-5 custom-scrollbar bg-card relative" 
          ref={scrollRef}
        >
          {messages.length === 0 && !isSending && (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-60 pointer-events-none px-4">
              <Sparkles className="w-8 h-8 text-primary mb-3 opacity-50" />
              <p className="text-sm font-medium text-foreground">Отправьте сообщение, чтобы начать</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-[250px]">Например: «Мне нужен сеньор фронтенд разработчик с опытом React»</p>
            </div>
          )}
          
          {messages.map((m, i) => (
            <MessageBubble key={i} message={m} />
          ))}
          
          {streamingReply && (
            <MessageBubble message={{ role: 'assistant', content: streamingReply }} isStreaming />
          )}
          
          {isSending && !streamingReply && <TypingIndicator />}
          
          {chatError && (
            <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-xl border border-destructive/20 text-center mx-4 my-2 animate-in fade-in">
              {chatError}
            </div>
          )}
        </div>

        {/* Chat Input */}
        <div className="p-4 sm:p-5 bg-card border-t border-border/60 shrink-0">
          <form 
            onSubmit={handleSend} 
            className={cn(
              "relative flex items-end gap-2 bg-secondary/40 p-1.5 rounded-2xl border border-border/60 transition-all duration-200 shadow-sm",
              "focus-within:border-primary/50 focus-within:bg-card focus-within:shadow-md"
            )}
          >
            <textarea 
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Опишите вакансию или задайте вопрос..."
              className="w-full max-h-32 min-h-[44px] bg-transparent resize-none outline-none text-[15px] p-3 placeholder:text-muted-foreground custom-scrollbar"
              onKeyDown={handleKeyDown}
              disabled={isSending}
              rows={1}
            />
            <button 
              type="submit" 
              disabled={!input.trim() || isSending}
              className={cn(
                "h-[44px] w-[44px] flex-shrink-0 flex items-center justify-center rounded-xl transition-all duration-200",
                input.trim() && !isSending 
                  ? "bg-primary text-primary-foreground shadow-md hover:shadow-lg hover:scale-105 active:scale-95" 
                  : "bg-muted text-muted-foreground opacity-70"
              )}
              data-testid="button-send"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </form>
          <div className="text-center mt-3">
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest opacity-80">
              AIR Mira Powered
            </span>
          </div>
        </div>
      </div>

      {/* Right Pane - Content Area */}
      <div className="w-full lg:flex-1 h-[50dvh] lg:h-full bg-secondary/30 relative overflow-y-auto custom-scrollbar">
        {safeHtml ? (
          <div 
            className="w-full max-w-5xl mx-auto p-4 sm:p-8 lg:p-12 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out"
            dangerouslySetInnerHTML={{ __html: safeHtml }} 
          />
        ) : isGeneratingHtml ? (
          // First generation for this conversation is in flight and no
          // snapshot has arrived yet — show a live "building" skeleton
          // instead of leaving the static hero block up, so the panel
          // never looks idle while Mira is working.
          <HtmlPanelSkeleton />
        ) : (
          <HeroBlock />
        )}
        
        {isGeneratingHtml && (
          <div className="absolute top-4 right-4 bg-card/90 backdrop-blur-md shadow-lg rounded-full px-4 py-2 border border-border flex items-center gap-3 animate-in fade-in slide-in-from-top-2 z-20">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs font-medium text-foreground tracking-wide">Генерация интерфейса...</span>
          </div>
        )}
      </div>
      
    </div>
  );
}
