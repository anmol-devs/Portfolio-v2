import { LIKED_MUSIC_STORAGE_KEY } from "@/config/music";

const EMPTY_LIKED_IDS: readonly string[] = [];
let cachedRaw: string | null | undefined;
let cachedIds: readonly string[] = EMPTY_LIKED_IDS;
const listeners = new Set<() => void>();

function readLikedIds() {
  if (typeof window === "undefined") return EMPTY_LIKED_IDS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(LIKED_MUSIC_STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cachedIds;
  cachedRaw = raw;
  try {
    const parsed = JSON.parse(raw ?? "[]") as unknown;
    cachedIds = Array.isArray(parsed)
      ? Object.freeze(parsed.filter((value): value is string => typeof value === "string"))
      : EMPTY_LIKED_IDS;
  } catch {
    cachedIds = EMPTY_LIKED_IDS;
  }
  return cachedIds;
}

function notify() {
  for (const listener of listeners) listener();
}

export function subscribeLikedMusic(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === LIKED_MUSIC_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getLikedMusicSnapshot() {
  return readLikedIds();
}

export function getLikedMusicServerSnapshot() {
  return EMPTY_LIKED_IDS;
}

export function writeLikedMusic(ids: readonly string[]) {
  const unique = [...new Set(ids)];
  try {
    window.localStorage.setItem(LIKED_MUSIC_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // Private browsing can block localStorage; state still refreshes for this page session.
  }
  cachedRaw = undefined;
  notify();
}
