import { Badge } from "@/components/ui/badge";
import { Clock3 } from "lucide-react";

type AppHeaderProps = {
  title: string;
  description: string;
};

export function AppHeader({
  title,
  description,
}: AppHeaderProps) {
  return ( 
    <header className="flex flex-wrap items-center justify-between gap-4"> 
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
          {description}
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <Badge
          variant="outline"
          className="border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          Counter 01
        </Badge>

        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
          <Clock3 size={15} className="text-[#FF7A00]" />
          <span>Billing Counter · Active</span>
        </div>
      </div>
    </header>
  );
}
