import { addDays, subWeeks } from "date-fns";
import type { DiaryEntry, Flashcard, Note, Phase, Topic } from "@/types";
import { REVIEW_INTERVALS } from "./constants";
import { toDateKey, todayKey, weekStart } from "./date";

/* ------------------------------ Roadmap --------------------------- */

export interface Progress {
  total: number;
  completed: number;
  percent: number;
}

export function computeProgress(topics: Topic[]): Progress {
  const total = topics.length;
  const completed = topics.filter((topic) => topic.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, percent };
}

export function groupTopicsByPhase(topics: Topic[]): Map<string, Topic[]> {
  const map = new Map<string, Topic[]>();
  for (const topic of topics) {
    const list = map.get(topic.phase_id) ?? [];
    list.push(topic);
    map.set(topic.phase_id, list);
  }
  for (const list of map.values()) list.sort((a, b) => a.position - b.position);
  return map;
}

export function sortPhases(phases: Phase[]): Phase[] {
  return [...phases].sort((a, b) => a.position - b.position);
}

/** Proximos topicos nao concluidos, respeitando a ordem das fases. */
export function upcomingTopics(
  phases: Phase[],
  topics: Topic[],
  limit = 5,
): Array<{ topic: Topic; phase: Phase }> {
  const byPhase = groupTopicsByPhase(topics);
  const result: Array<{ topic: Topic; phase: Phase }> = [];

  for (const phase of sortPhases(phases)) {
    for (const topic of byPhase.get(phase.id) ?? []) {
      if (!topic.completed) {
        result.push({ topic, phase });
        if (result.length >= limit) return result;
      }
    }
  }
  return result;
}

/* ------------------------------- Diario ---------------------------- */

export function diaryMinutesByDay(diary: DiaryEntry[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const entry of diary) {
    map.set(entry.entry_date, (map.get(entry.entry_date) ?? 0) + entry.minutes);
  }
  return map;
}

export function totalMinutes(diary: DiaryEntry[]): number {
  return diary.reduce((sum, entry) => sum + entry.minutes, 0);
}

/** Minutos estudados na semana atual (segunda a domingo). */
export function weekMinutes(diary: DiaryEntry[], date: Date = new Date()): number {
  const start = toDateKey(weekStart(date));
  const end = toDateKey(addDays(weekStart(date), 6));
  return diary
    .filter((entry) => entry.entry_date >= start && entry.entry_date <= end)
    .reduce((sum, entry) => sum + entry.minutes, 0);
}

/** Minutos por dia da semana atual, de segunda a domingo. */
export function weekMinutesByDay(
  diary: DiaryEntry[],
  date: Date = new Date(),
): Array<{ day: string; minutes: number; hours: number }> {
  const labels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sab", "Dom"];
  const minutesByDay = diaryMinutesByDay(diary);
  const start = weekStart(date);
  return labels.map((label, index) => {
    const minutes = minutesByDay.get(toDateKey(addDays(start, index))) ?? 0;
    return { day: label, minutes, hours: Math.round((minutes / 60) * 10) / 10 };
  });
}

/* ----------------------------- Calendario -------------------------- */

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatCell {
  date: string;
  minutes: number;
  level: HeatLevel;
}

export interface HeatWeek {
  days: HeatCell[];
}

function heatLevel(minutes: number, max: number): HeatLevel {
  if (minutes <= 0) return 0;
  if (max <= 0) return 1;
  const ratio = minutes / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

/** Monta a grade do calendario de atividade (estilo GitHub). */
export function buildHeatmap(
  diary: DiaryEntry[],
  weeks = 20,
  date: Date = new Date(),
): HeatWeek[] {
  const minutesByDay = diaryMinutesByDay(diary);
  const max = Math.max(0, ...minutesByDay.values());
  const startWeek = subWeeks(weekStart(date), weeks - 1);

  return Array.from({ length: weeks }, (_, weekIndex) => {
    const weekStartDate = addDays(startWeek, weekIndex * 7);
    const days: HeatCell[] = Array.from({ length: 7 }, (_, dayIndex) => {
      const key = toDateKey(addDays(weekStartDate, dayIndex));
      const minutes = minutesByDay.get(key) ?? 0;
      return { date: key, minutes, level: heatLevel(minutes, max) };
    });
    return { days };
  });
}

/* ------------------------------ Anotacoes -------------------------- */

export function recentNotes(notes: Note[], limit = 5): Note[] {
  return [...notes].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, limit);
}

/* --------------------------- Revisao espaçada ---------------------- */

export function isCardDue(card: Flashcard, date: Date = new Date()): boolean {
  return toDateKey(card.next_review_at) <= toDateKey(date);
}

export function dueCards(flashcards: Flashcard[], date: Date = new Date()): Flashcard[] {
  return flashcards
    .filter((card) => isCardDue(card, date))
    .sort((a, b) => a.next_review_at.localeCompare(b.next_review_at));
}

/**
 * Calcula o proximo agendamento de um card apos a revisao.
 * Acerto avanca para o proximo intervalo (1, 3, 7, 14 dias); erro volta ao inicio (1 dia).
 */
export function scheduleReview(
  card: Flashcard,
  correct: boolean,
  date: Date = new Date(),
): Pick<Flashcard, "interval_index" | "next_review_at" | "last_reviewed_at"> {
  if (correct) {
    const gap = REVIEW_INTERVALS[Math.min(card.interval_index, REVIEW_INTERVALS.length - 1)];
    return {
      interval_index: Math.min(card.interval_index + 1, REVIEW_INTERVALS.length - 1),
      last_reviewed_at: date.toISOString(),
      next_review_at: addDays(date, gap).toISOString(),
    };
  }
  return {
    interval_index: 0,
    last_reviewed_at: date.toISOString(),
    next_review_at: addDays(date, REVIEW_INTERVALS[0]).toISOString(),
  };
}

export { todayKey };
