import {
  eachDayOfInterval,
  endOfWeek,
  format,
  startOfDay,
  startOfWeek,
  subDays,
} from "date-fns";

/** Chave local no formato YYYY-MM-DD. */
export function toDateKey(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return format(date, "yyyy-MM-dd");
}

export function todayKey(): string {
  return toDateKey(new Date());
}

/** Segunda-feira da semana atual. */
export function weekStart(date: Date = new Date()): Date {
  return startOfWeek(date, { weekStartsOn: 1 });
}

export function weekEnd(date: Date = new Date()): Date {
  return endOfWeek(date, { weekStartsOn: 1 });
}

/** Lista de dias (Date) da semana atual, de segunda a domingo. */
export function currentWeekDays(date: Date = new Date()): Date[] {
  return eachDayOfInterval({ start: weekStart(date), end: weekEnd(date) });
}

/** Ultimos N dias (incluindo hoje), em ordem cronologica. */
export function lastNDays(n: number, date: Date = new Date()): Date[] {
  const end = startOfDay(date);
  return Array.from({ length: n }, (_, i) => subDays(end, n - 1 - i));
}

/**
 * Streak atual (dias consecutivos estudados).
 * Quando o dia de hoje ainda nao foi registrado, o streak e contado
 * ate ontem para nao "zerar" no inicio do dia.
 */
export function computeStreak(dayKeys: Iterable<string>): number {
  const set = new Set(dayKeys);
  if (set.size === 0) return 0;

  let cursor = startOfDay(new Date());
  if (!set.has(toDateKey(cursor))) {
    cursor = subDays(cursor, 1);
    if (!set.has(toDateKey(cursor))) return 0;
  }

  let streak = 0;
  while (set.has(toDateKey(cursor))) {
    streak += 1;
    cursor = subDays(cursor, 1);
  }
  return streak;
}

/** Maior sequencia de dias consecutivos em toda a serie. */
export function computeLongestStreak(dayKeys: Iterable<string>): number {
  const days = Array.from(new Set(dayKeys)).sort();
  if (days.length === 0) return 0;

  let longest = 1;
  let current = 1;
  for (let i = 1; i < days.length; i += 1) {
    const prev = new Date(days[i - 1]);
    const curr = new Date(days[i]);
    const diff = Math.round((curr.getTime() - prev.getTime()) / 86_400_000);
    if (diff === 1) {
      current += 1;
      longest = Math.max(longest, current);
    } else {
      current = 1;
    }
  }
  return longest;
}

/** Rotulos curtos dos dias da semana em pt-BR (Seg..Dom). */
export const WEEKDAY_LABELS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sab", "Dom"];
