export type TimedLyricLine = {
  timeSeconds: number;
  text: string;
};

const TIME_TAG = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const OFFSET_TAG = /\[offset:([+-]?\d+)\]/i;
const INLINE_WORD_TIME = /<\d{1,3}:\d{2}(?:[.:]\d{1,3})?>/g;

function parseOffset(content: string) {
  const match = OFFSET_TAG.exec(content);
  return match ? Number(match[1]) : 0;
}

function parseFraction(value?: string) {
  if (!value) return 0;
  return Number(`0.${value.padEnd(3, "0").slice(0, 3)}`);
}

export function parseLrc(content: string): TimedLyricLine[] {
  const offsetSeconds = parseOffset(content) / 1000;
  const lines = new Map<number, string>();

  for (const rawLine of content.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(TIME_TAG)];
    if (matches.length === 0) continue;
    const text = rawLine.replace(TIME_TAG, "").replace(INLINE_WORD_TIME, "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    for (const match of matches) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const timeSeconds = minutes * 60 + seconds + parseFraction(match[3]) - offsetSeconds;
      if (!Number.isFinite(timeSeconds) || timeSeconds < 0) continue;
      const rounded = Math.round(timeSeconds * 1000) / 1000;
      const existing = lines.get(rounded);
      lines.set(rounded, existing && existing !== text ? `${existing} / ${text}` : text);
    }
  }

  return [...lines.entries()]
    .sort(([left], [right]) => left - right)
    .map(([timeSeconds, text]) => ({ timeSeconds, text }));
}

export function filterLyricsForDuration(lines: readonly TimedLyricLine[], durationSeconds?: number) {
  const sorted = [...lines].sort((left, right) => left.timeSeconds - right.timeSeconds);
  if (!durationSeconds || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return { lines: sorted, omitted: 0 };
  }
  const maximum = durationSeconds + 1;
  const kept = sorted.filter((line) => line.timeSeconds <= maximum);
  return { lines: kept, omitted: sorted.length - kept.length };
}
