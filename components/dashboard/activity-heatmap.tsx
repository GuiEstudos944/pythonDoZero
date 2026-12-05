import { cn, formatDateBR, formatMinutes } from "@/lib/utils";
import type { HeatLevel, HeatWeek } from "@/lib/stats";

const LEVEL_CLASSES: Record<HeatLevel, string> = {
  0: "bg-muted",
  1: "bg-primary/25",
  2: "bg-primary/45",
  3: "bg-primary/70",
  4: "bg-primary",
};

const WEEKDAY_ROWS = ["Seg", "", "Qua", "", "Sex", "", "Dom"];

/** Calendario de atividade no estilo GitHub. */
export function ActivityHeatmap({ weeks }: { weeks: HeatWeek[] }) {
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex gap-2">
        <div className="flex flex-col gap-[3px] pt-0 text-[10px] leading-none text-muted-foreground">
          {WEEKDAY_ROWS.map((label, index) => (
            <span key={index} className="flex h-3 items-center">
              {label}
            </span>
          ))}
        </div>
        <div className="flex gap-[3px]">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-[3px]">
              {week.days.map((day) => (
                <span
                  key={day.date}
                  title={`${formatDateBR(day.date)} — ${
                    day.minutes > 0 ? formatMinutes(day.minutes) : "sem estudo"
                  }`}
                  className={cn("h-3 w-3 rounded-[3px]", LEVEL_CLASSES[day.level])}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <span>Menos</span>
        {(Object.keys(LEVEL_CLASSES) as unknown as HeatLevel[]).map((level) => (
          <span key={level} className={cn("h-3 w-3 rounded-[3px]", LEVEL_CLASSES[level])} />
        ))}
        <span>Mais</span>
      </div>
    </div>
  );
}
