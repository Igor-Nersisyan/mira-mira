import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-background">
      <div className="max-w-md w-full p-8 bg-card rounded-2xl border border-border shadow-sm text-center">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-8 h-8 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-3">404 - Страница не найдена</h1>
        <p className="text-muted-foreground mb-8">
          Запрашиваемая вами страница не существует или была перемещена.
        </p>
        <a 
          href="/"
          className="inline-flex items-center justify-center px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-colors shadow-sm"
        >
          Вернуться на главную
        </a>
      </div>
    </div>
  );
}
