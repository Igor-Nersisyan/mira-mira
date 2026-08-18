import { Clock, DollarSign, Zap } from 'lucide-react';

export function HeroBlock() {
  return (
    <div className="h-full w-full flex items-center justify-center p-6 lg:p-12 animate-in fade-in duration-700 ease-out">
      <div className="max-w-2xl w-full space-y-12">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold tracking-wide uppercase mb-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            Live Demo
          </div>
          <h1 className="text-4xl lg:text-5xl xl:text-6xl font-display font-bold text-foreground leading-[1.1] tracking-tight">
            Знакомьтесь, <span className="text-primary">Мира.</span><br />
            Рекрутер, который никогда не спит.
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-xl font-medium">
            AIR Mira берет на себя рутину: ищет кандидатов, звонит, проводит первичные интервью 24/7. Хватит тратить время на просмотр резюме — общайтесь только с готовыми к работе специалистами.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { 
              icon: Clock, 
              title: "Работает 24/7", 
              desc: "Непрерывный поиск, звонки и отбор кандидатов без выходных." 
            },
            { 
              icon: DollarSign, 
              title: "Дешевле в 10 раз", 
              desc: "Снижает стоимость найма по сравнению с агентствами." 
            },
            { 
              icon: Zap, 
              title: "Быстрый старт", 
              desc: "Ежедневный поток проверенных кандидатов прямо в Telegram." 
            },
          ].map((stat, i) => (
            <div key={i} className="bg-card p-5 rounded-2xl border border-border shadow-sm hover:shadow-md transition-all duration-300 hover:border-primary/40 group flex flex-col gap-3">
              <div className="h-10 w-10 rounded-xl bg-secondary flex items-center justify-center text-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                <stat.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1 tracking-tight">{stat.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{stat.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
