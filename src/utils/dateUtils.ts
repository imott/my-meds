import { addDays, differenceInCalendarDays as dateFnsDifferenceInCalendarDays, format, isValid, parseISO } from "date-fns";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const parsed = parseISO(value);
  return isValid(parsed) && format(parsed, "yyyy-MM-dd") === value;
}

function parseIsoDate(value: string): Date {
  if (!isIsoCalendarDate(value)) {
    throw new RangeError(`Invalid calendar date: ${value}`);
  }
  return parseISO(value);
}

export function differenceInCalendarDays(startDate: string, endDate: string): number {
  return dateFnsDifferenceInCalendarDays(parseIsoDate(endDate), parseIsoDate(startDate));
}

export function addCalendarDays(date: string, days: number): string {
  if (!Number.isSafeInteger(days)) {
    throw new RangeError("Calendar day offset must be a safe integer.");
  }
  return format(addDays(parseIsoDate(date), days), "yyyy-MM-dd");
}
