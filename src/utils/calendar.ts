import type { DailyStat } from '@/types';
import { todayKey } from './date';

export type CalendarDay = {
  key: string;
  day: number;
  currentMonth: boolean;
  today: boolean;
  future: boolean;
  studied: boolean;
};

function localDate(year: number, month: number, day: number): Date {
  return new Date(year, month, day);
}

function addDays(date: Date, amount: number): Date {
  return localDate(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function mondayOfWeek(date: Date): Date {
  const mondayOffset = (date.getDay() + 6) % 7;
  return addDays(localDate(date.getFullYear(), date.getMonth(), date.getDate()), -mondayOffset);
}

function makeDay(
  date: Date,
  month: number,
  studiedDays: Set<string>,
  today: Date,
): CalendarDay {
  const key = todayKey(date);
  const todayValue = todayKey(today);
  return {
    key,
    day: date.getDate(),
    currentMonth: date.getMonth() === month,
    today: key === todayValue,
    future: key > todayValue,
    studied: studiedDays.has(key),
  };
}

export function buildWeekDays(
  reference: Date,
  records: DailyStat[],
  today = new Date(),
): CalendarDay[] {
  const studiedDays = new Set(records.filter((row) => row.done > 0).map((row) => row.day));
  const monday = mondayOfWeek(reference);
  return Array.from({ length: 7 }, (_, index) =>
    makeDay(addDays(monday, index), reference.getMonth(), studiedDays, today),
  );
}

export function buildMonthDays(
  month: Date,
  records: DailyStat[],
  today = new Date(),
): CalendarDay[] {
  const first = localDate(month.getFullYear(), month.getMonth(), 1);
  const monday = mondayOfWeek(first);
  const studiedDays = new Set(records.filter((row) => row.done > 0).map((row) => row.day));
  return Array.from({ length: 42 }, (_, index) =>
    makeDay(addDays(monday, index), month.getMonth(), studiedDays, today),
  );
}

export function shiftMonth(month: Date, amount: number): Date {
  return localDate(month.getFullYear(), month.getMonth() + amount, 1);
}

export function countMonthStudyDays(month: Date, records: DailyStat[]): number {
  const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  return records.filter((row) => row.done > 0 && row.day.startsWith(prefix)).length;
}
