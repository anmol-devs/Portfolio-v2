const KOLKATA_TIME_ZONE = "Asia/Kolkata";
const KOLKATA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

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

export type KolkataHandAngles = {
  hourAngle: number;
  minuteAngle: number;
  secondAngle: number;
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

export function getKolkataHandAngles(date: Date): KolkataHandAngles {
  const kolkata = new Date(date.getTime() + KOLKATA_OFFSET_MS);
  const hours = kolkata.getUTCHours() % 12;
  const minutes = kolkata.getUTCMinutes();
  const seconds = kolkata.getUTCSeconds() + kolkata.getUTCMilliseconds() / 1000;
  return {
    hourAngle: (hours + minutes / 60 + seconds / 3600) * 30,
    minuteAngle: (minutes + seconds / 60) * 6,
    secondAngle: seconds * 6,
  };
}
