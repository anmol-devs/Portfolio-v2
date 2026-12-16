const INDIA_TIMEZONE = "Asia/Kolkata";

function parseDateString(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) throw new Error("Invalid date string");
  return { year, month, day };
}

export function getIndiaDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: INDIA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "1970";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getIndiaTimeSlotIndex(date = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: INDIA_TIMEZONE,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(date),
  );
  return Math.min(3, Math.max(0, Math.floor(hour / 6)));
}

export function getIndiaHour(date = new Date()) {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: INDIA_TIMEZONE,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(date),
  );
}

export function addDateStringDays(value: string, days: number) {
  const { year, month, day } = parseDateString(value);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function dateStringToUtcDay(value: string) {
  const { year, month, day } = parseDateString(value);
  return Date.UTC(year, month - 1, day);
}

export function differenceInDateDays(later: string, earlier: string) {
  return Math.round((dateStringToUtcDay(later) - dateStringToUtcDay(earlier)) / 86_400_000);
}

export function isWeekendDateString(value: string) {
  const weekday = new Date(dateStringToUtcDay(value)).getUTCDay();
  return weekday === 0 || weekday === 6;
}

export function getIndiaMonthBounds(date = new Date()) {
  const today = getIndiaDateString(date);
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const nextMonth = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`;
  return { start, end: addDateStringDays(nextMonth, -1), year, month };
}

export function istStartOfDayUtc(value: string) {
  return new Date(`${value}T00:00:00.000+05:30`);
}

export function enumerateDateStrings(start: string, end: string) {
  const dates: string[] = [];
  const total = Math.max(0, differenceInDateDays(end, start));
  for (let index = 0; index <= total; index += 1) dates.push(addDateStringDays(start, index));
  return dates;
}

export const INDIA_TIMEZONE_NAME = "Asia/Kolkata";
