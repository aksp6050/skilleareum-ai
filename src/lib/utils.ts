import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function weekOfDay(day: number): number {
  if (day <= 7) return 1;
  if (day <= 14) return 2;
  if (day <= 21) return 3;
  if (day <= 28) return 4;
  return 5;
}

/** The day numbers that belong to a week (week 5 runs 29-37). */
export function daysOfWeek(week: number): number[] {
  const start = (week - 1) * 7 + 1;
  const end = week === 5 ? 37 : week * 7;
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}
