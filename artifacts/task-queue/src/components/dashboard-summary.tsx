import { Card, CardContent } from "@/components/ui/card";
import { DashboardSummary } from "@workspace/api-client-react";
import { Activity, AlertCircle, CheckCircle2, Clock, Inbox, Archive } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardSummaryCardsProps {
  summary?: DashboardSummary;
  isLoading: boolean;
}

export function DashboardSummaryCards({ summary, isLoading }: DashboardSummaryCardsProps) {
  if (isLoading || !summary) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4 h-[88px]" />
          </Card>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: "Total Open",
      value: summary.open,
      icon: Inbox,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-100 dark:bg-blue-500/20",
    },
    {
      title: "Priority",
      value: summary.priority,
      icon: Activity,
      color: "text-red-600 dark:text-red-400",
      bgColor: "bg-red-100 dark:bg-red-500/20",
    },
    {
      title: "Urgent",
      value: summary.urgent,
      icon: AlertCircle,
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-100 dark:bg-amber-500/20",
    },
    {
      title: "Ready",
      value: summary.ready,
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-100 dark:bg-emerald-500/20",
    },
    {
      title: "Overdue",
      value: summary.overdue,
      icon: Clock,
      color: "text-rose-600 dark:text-rose-400",
      bgColor: "bg-rose-100 dark:bg-rose-500/20",
    },
    {
      title: "Due Today",
      value: summary.dueToday,
      icon: Clock,
      color: "text-orange-600 dark:text-orange-400",
      bgColor: "bg-orange-100 dark:bg-orange-500/20",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
      {cards.map((card, i) => (
        <Card key={i} className="border-gray-200 dark:border-zinc-800 shadow-sm transition-shadow hover:shadow-md">
          <CardContent className="p-4 flex flex-col items-center justify-center text-center">
            <div className={cn("p-2 rounded-full mb-2", card.bgColor)}>
              <card.icon className={cn("h-4 w-4", card.color)} />
            </div>
            <div className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white leading-none mb-1">
              {card.value}
            </div>
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {card.title}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
