const KOLKATA_TIME_ZONE = "Asia/Kolkata";

export type KolkataTimeParts = {
  hours: number;
  minutes: number;
  seconds: number;
  hourAngle: number;
  minuteAngle: number;
  secondAngle: number;
  timeLabel: string;
  isoLabel: string;
};

export function getKolkataTimeParts(date: Date): KolkataTimeParts {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: KOLKATA_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  const hours = read("hour") % 24;
  const minutes = read("minute");
  const seconds = read("second");
  return {
    hours,
    minutes,
    seconds,
    hourAngle: ((hours % 12) + minutes / 60) * 30,
    minuteAngle: (minutes + seconds / 60) * 6,
    secondAngle: seconds * 6,
    timeLabel: `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`,
    isoLabel: date.toISOString(),
  };
}

export function getKolkataTimeZone() {
  return KOLKATA_TIME_ZONE;
}
