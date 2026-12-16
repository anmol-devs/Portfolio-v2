import { differenceInDateDays, getIndiaDateString, isWeekendDateString } from "@/lib/ist-date";

export const BOOKING_WINDOW_DAYS = 40;
export const BOOKING_TIME_SLOTS = ["9:00 AM", "9:30 AM", "11:00 AM", "1:00 PM", "3:00 PM", "4:30 PM"] as const;
export type BookingTimeSlot = (typeof BOOKING_TIME_SLOTS)[number];

export function isBookableDateString(value: string, today = getIndiaDateString()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const offset = differenceInDateDays(value, today);
  return offset >= 1 && offset <= BOOKING_WINDOW_DAYS - 1 && !isWeekendDateString(value);
}

export function isBookingTimeSlot(value: string): value is BookingTimeSlot {
  return (BOOKING_TIME_SLOTS as readonly string[]).includes(value);
}

export function getIndiaCalendarDate(now = new Date()) {
  const value = getIndiaDateString(now);
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function dateToInputString(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}
