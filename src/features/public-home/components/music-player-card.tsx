"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  ListMusic,
  MoreHorizontal,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { formatMusicDuration, formatMusicTimeLabel } from "@/lib/music-duration";
import {
  getAdjacentTrackIndex,
  getDefaultPlaylistIndex,
  getEndedAction,
  getQueueEntries,
  getTimeProgress,
  nextRepeatMode,
  type RepeatMode,
} from "@/features/public-home/music-player-logic";
import type { MusicPlaylistView, MusicTrackView } from "@/features/public-home/types";
import type { MusicLyricLine } from "@/features/public-home/types";
import { MusicLyricsPreview } from "@/features/public-home/components/music-lyrics-preview";
import {
  getLikedMusicServerSnapshot,
  getLikedMusicSnapshot,
  subscribeLikedMusic,
  writeLikedMusic,
} from "@/features/public-home/liked-music-store";

type MotionProfile = { kind: "track" | "language"; direction: 1 | -1 };

const iconButton = "inline-flex size-11 items-center justify-center rounded-full border border-transparent text-ink-muted transition-[color,background-color,transform] hover:bg-white/[0.055] hover:text-ink active:scale-90 disabled:pointer-events-none disabled:opacity-30";
const pressedButton = "bg-white/[0.07] text-ink";
const EMPTY_TRACKS: readonly MusicTrackView[] = [];
const QUEUE_PAGE_SIZE = 3;
const SPECTRUM_BARS = 7;
const SPECTRUM_BAND_EDGES = [1, 2, 3, 5, 8, 13, 21, 34] as const;

export function MusicPlayerCard({ playlists }: { playlists: readonly MusicPlaylistView[] }) {
  const [playlistIndex, setPlaylistIndex] = useState(() => getDefaultPlaylistIndex(playlists));
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playRequested, setPlayRequested] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const [shuffle, setShuffle] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [queuePage, setQueuePage] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [lyricsStatus, setLyricsStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [lyricsLines, setLyricsLines] = useState<MusicLyricLine[]>([]);
  const [audioSrc, setAudioSrc] = useState<string | undefined>(undefined);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState<number | undefined>(undefined);
  const [dragging, setDragging] = useState(false);
  const [failedTrackIds, setFailedTrackIds] = useState<string[]>([]);
  const [motionProfile, setMotionProfile] = useState<MotionProfile>({ kind: "track", direction: 1 });
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const spectrumRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const lyricsCacheRef = useRef(new Map<string, MusicLyricLine[]>());
  const lyricsAbortRef = useRef<AbortController | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activePlaylist = playlists[playlistIndex] ?? playlists[0];
  const tracks = useMemo(() => activePlaylist?.tracks ?? EMPTY_TRACKS, [activePlaylist]);
  const safeTrackIndex = Math.min(trackIndex, Math.max(0, tracks.length - 1));
  const currentTrack = tracks[safeTrackIndex] ?? tracks[0];
  const queueEntries = useMemo(() => getQueueEntries(tracks, safeTrackIndex), [tracks, safeTrackIndex]);
  const queuePageCount = Math.max(1, Math.ceil(queueEntries.length / QUEUE_PAGE_SIZE));
  const safeQueuePage = Math.min(queuePage, queuePageCount - 1);
  const visibleQueueEntries = queueEntries.slice(safeQueuePage * QUEUE_PAGE_SIZE, (safeQueuePage + 1) * QUEUE_PAGE_SIZE);
  const likedIds = useSyncExternalStore(subscribeLikedMusic, getLikedMusicSnapshot, getLikedMusicServerSnapshot);
  const likedSet = useMemo(() => new Set(likedIds), [likedIds]);
  const isLiked = currentTrack ? likedSet.has(currentTrack.id) : false;
  const hasLyrics = Boolean(currentTrack?.hasLyrics);
  const audioAvailable = Boolean(currentTrack?.audioUrl) && !failedTrackIds.includes(currentTrack?.id ?? "");
  const duration = currentTrack?.durationSeconds ?? audioDuration;
  const progress = getTimeProgress(currentTime, duration);
  const progressPercent = Math.round(progress * 1000) / 10;
  const elapsedLabel = currentTrack?.audioUrl ? formatMusicTimeLabel(currentTime) : "—:—";
  const remainingLabel = currentTrack?.audioUrl
    ? formatMusicTimeLabel(duration !== undefined ? Math.max(0, duration - currentTime) : undefined)
    : "—:—";

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playRequested || !audioAvailable || !currentTrack?.audioUrl || audioSrc !== currentTrack.audioUrl) return;
    const promise = audio.play();
    promise?.then(() => setIsPlaying(true)).catch(() => {
      setIsPlaying(false);
      setPlayRequested(false);
    });
  }, [audioAvailable, audioSrc, currentTrack?.audioUrl, currentTrack?.id, playRequested]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menuRef.current?.contains(target) || menuButtonRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [menuOpen]);

  useEffect(() => {
    const bars = spectrumRefs.current;
    const resetBars = () => {
      for (const bar of bars) if (bar) bar.style.height = "3px";
    };
    if (!isPlaying || !analyserRef.current) {
      resetBars();
      return;
    }

    const analyser = analyserRef.current;
    const data = new Uint8Array(analyser.frequencyBinCount);
    let frame: number | undefined;
    const draw = () => {
      analyser.getByteFrequencyData(data);
      const levels = Array.from({ length: SPECTRUM_BARS }, (_, index) => {
        const start = SPECTRUM_BAND_EDGES[index] ?? 1;
        const end = SPECTRUM_BAND_EDGES[index + 1] ?? data.length;
        let total = 0;
        for (let bin = start; bin < Math.min(end, data.length); bin += 1) total += data[bin] ?? 0;
        return total / Math.max(1, Math.min(end, data.length) - start);
      });
      const peak = Math.max(1, ...levels);
      for (let index = 0; index < bars.length; index += 1) {
        const bar = bars[index];
        if (!bar) continue;
        bar.style.height = `${3 + Math.round((levels[index] / peak) ** 0.8 * 15)}px`;
      }
      frame = window.requestAnimationFrame(draw);
    };
    draw();
    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      resetBars();
    };
  }, [isPlaying]);

  useEffect(() => () => {
    lyricsAbortRef.current?.abort();
    void audioContextRef.current?.close().catch(() => undefined);
    audioContextRef.current = null;
    analyserRef.current = null;
    mediaSourceRef.current = null;
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitemradio"]')?.focus();
  }, [menuOpen]);

  useEffect(() => {
    if (!lyricsOpen) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById("music-lyrics-panel")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [lyricsOpen]);

  const closeLanguageMenu = (restoreFocus = true) => {
    setMenuOpen(false);
    if (restoreFocus) requestAnimationFrame(() => menuButtonRef.current?.focus());
  };

  const selectTrack = (
    nextPlaylistIndex: number,
    nextTrackIndex: number,
    profile: MotionProfile,
    shouldPlay: boolean,
  ) => {
    const audio = audioRef.current;
    audio?.pause();
    lyricsAbortRef.current?.abort();
    lyricsAbortRef.current = null;
    setLyricsOpen(false);
    setLyricsStatus("idle");
    setLyricsLines([]);
    setIsPlaying(false);
    setCurrentTime(0);
    setAudioDuration(undefined);
    setMotionProfile(profile);
    setPlaylistIndex(nextPlaylistIndex);
    setTrackIndex(nextTrackIndex);
    setQueuePage(0);
    const nextTrack = playlists[nextPlaylistIndex]?.tracks[nextTrackIndex];
    const canPlay = Boolean(nextTrack?.audioUrl) && !failedTrackIds.includes(nextTrack?.id ?? "");
    setAudioSrc(canPlay && shouldPlay ? nextTrack?.audioUrl : undefined);
    setPlayRequested(canPlay && shouldPlay);
  };

  const toggleLike = () => {
    if (!currentTrack) return;
    const next = isLiked ? likedIds.filter((id) => id !== currentTrack.id) : [...likedIds, currentTrack.id];
    writeLikedMusic(next);
  };

  const toggleLyrics = () => {
    if (!currentTrack?.hasLyrics || lyricsOpen) return;

    setLyricsOpen(true);
    const trackId = currentTrack.id;
    const cached = lyricsCacheRef.current.get(trackId);
    if (cached) {
      setLyricsLines(cached);
      setLyricsStatus("ready");
      return;
    }

    lyricsAbortRef.current?.abort();
    const controller = new AbortController();
    lyricsAbortRef.current = controller;
    setLyricsLines([]);
    setLyricsStatus("loading");
    void fetch(`/api/music/${trackId}/lyrics`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Lyrics unavailable");
        const payload = await response.json() as { lines?: MusicLyricLine[] };
        if (!Array.isArray(payload.lines)) throw new Error("Lyrics unavailable");
        lyricsCacheRef.current.set(trackId, payload.lines);
        setLyricsLines(payload.lines);
        setLyricsStatus("ready");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLyricsStatus("error");
      })
      .finally(() => {
        if (lyricsAbortRef.current === controller) lyricsAbortRef.current = null;
      });
  };

  const ensureAudioAnalyser = () => {
    const audio = audioRef.current;
    if (!audio) return null;
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext
        ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return null;
      try {
        let context: AudioContext;
        try {
          context = new AudioContextClass({ latencyHint: "playback", sampleRate: 44100 });
        } catch {
          context = new AudioContextClass({ latencyHint: "playback" });
        }
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.82;
        const source = context.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(context.destination);
        audioContextRef.current = context;
        analyserRef.current = analyser;
        mediaSourceRef.current = source;
      } catch {
        return null;
      }
    }
    void audioContextRef.current.resume().catch(() => undefined);
    return analyserRef.current;
  };

  const togglePlayback = () => {
    if (!audioAvailable) return;
    const audio = audioRef.current;
    if (isPlaying) {
      audio?.pause();
      setIsPlaying(false);
      setPlayRequested(false);
      return;
    }
    if (audio && audio.duration && audio.currentTime >= audio.duration - 0.15) {
      audio.currentTime = 0;
      setCurrentTime(0);
    }
    setAudioSrc(currentTrack?.audioUrl);
    setPlayRequested(true);
    if (audio && currentTrack?.audioUrl) {
      if (audio.getAttribute("src") !== currentTrack.audioUrl) {
        audio.src = currentTrack.audioUrl;
        audio.load();
      }
      ensureAudioAnalyser();
      void audio.play().then(() => setIsPlaying(true)).catch(() => {
        setIsPlaying(false);
        setPlayRequested(false);
      });
    }
  };

  const goToAdjacentTrack = (direction: "next" | "previous") => {
    if (tracks.length < 2) return;
    const nextIndex = getAdjacentTrackIndex({ currentIndex: safeTrackIndex, length: tracks.length, direction, shuffle });
    selectTrack(playlistIndex, nextIndex, { kind: "track", direction: direction === "next" ? 1 : -1 }, isPlaying || playRequested);
  };

  const changeLanguage = (nextPlaylistIndex: number) => {
    if (nextPlaylistIndex === playlistIndex) {
      closeLanguageMenu();
      return;
    }
    const shouldPlay = isPlaying || playRequested;
    selectTrack(
      nextPlaylistIndex,
      0,
      { kind: "language", direction: nextPlaylistIndex > playlistIndex ? 1 : -1 },
      shouldPlay,
    );
    closeLanguageMenu();
  };

  const handleEnded = () => {
    const action = getEndedAction({
      currentIndex: safeTrackIndex,
      length: tracks.length,
      repeatMode,
      shuffle,
    });
    if (action.type === "restart") {
      const audio = audioRef.current;
      if (audio) audio.currentTime = 0;
      setCurrentTime(0);
      if (audio && audioAvailable) {
        void audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
      return;
    }
    if (action.type === "stop") {
      setPlayRequested(false);
      setIsPlaying(false);
      setCurrentTime(duration ?? 0);
      return;
    }
    selectTrack(playlistIndex, action.index, { kind: "track", direction: 1 }, true);
  };

  const seekToPercent = (nextPercent: number) => {
    if (!duration || duration <= 0 || !audioRef.current) return;
    const nextTime = (nextPercent / 1000) * duration;
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [...(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "Escape") {
      event.preventDefault();
      closeLanguageMenu();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const offset = event.key === "ArrowDown" ? 1 : -1;
    const nextIndex = (Math.max(0, currentIndex) + offset + items.length) % items.length;
    items[nextIndex]?.focus();
  };

  const toggleQueue = () => {
    const nextOpen = !queueOpen;
    if (nextOpen) setQueuePage(0);
    setQueueOpen(nextOpen);
  };

  const repeatLabel = repeatMode === "off" ? "Repeat off" : repeatMode === "all" ? "Repeat all" : "Repeat one";
  const playbackStatus = !currentTrack?.audioUrl || failedTrackIds.includes(currentTrack.id) ? "Unavailable" : isPlaying ? "Playing" : "Paused";
  const makeCoverMotion = (profile: MotionProfile) => ({
    initial: profile.kind === "language"
      ? { opacity: 0, x: profile.direction * 14, filter: "blur(6px)" }
      : { opacity: 0, x: profile.direction * 24, scale: 0.9 },
    animate: { opacity: 1, x: 0, scale: 1, filter: "blur(0px)" },
    exit: profile.kind === "language"
      ? { opacity: 0, x: profile.direction * -14, filter: "blur(6px)" }
      : { opacity: 0, x: profile.direction * -24, scale: 0.9 },
    transition: profile.kind === "language"
      ? { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const }
      : { type: "spring" as const, stiffness: 260, damping: 26 },
  });

  return (
    <div data-music-player className="relative mx-auto w-full max-w-[17.5rem] overflow-hidden rounded-[1.5rem] border border-line/80 bg-surface p-2.5 shadow-[0_24px_64px_-44px_rgba(0,0,0,0.95)] sm:max-w-[26rem] sm:rounded-[1.55rem] sm:p-4 lg:max-w-none">
      <audio
        ref={audioRef}
        src={audioSrc}
        crossOrigin="anonymous"
        preload="metadata"
        onLoadedMetadata={(event) => {
          const nextDuration = event.currentTarget.duration;
          if (Number.isFinite(nextDuration) && nextDuration > 0) setAudioDuration(nextDuration);
        }}
        onTimeUpdate={(event) => {
          if (!dragging) setCurrentTime(event.currentTarget.currentTime);
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
        onError={() => {
          if (!currentTrack) return;
          setIsPlaying(false);
          setPlayRequested(false);
          setFailedTrackIds((current) => current.includes(currentTrack.id) ? current : [...current, currentTrack.id]);
        }}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-5 shrink-0 items-center gap-[2px]" aria-hidden="true">
            {Array.from({ length: SPECTRUM_BARS }, (_, index) => (
              <span
                key={index}
                ref={(node) => { spectrumRefs.current[index] = node; }}
                data-spectrum-bar
                className="w-[2px] rounded-full bg-success transition-[height] duration-75 ease-out"
                style={{ height: "3px" }}
              />
            ))}
          </div>
          <p aria-hidden="true" className="truncate font-geist text-xs font-medium text-ink opacity-50">{playbackStatus}</p>
          <span className="sr-only" role="status" aria-live="polite">{playbackStatus}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={toggleLike}
            disabled={!currentTrack}
            aria-label={isLiked ? `Unlike ${currentTrack?.title ?? "track"}` : `Like ${currentTrack?.title ?? "track"}`}
            aria-pressed={isLiked}
            className={`inline-flex size-11 items-center justify-center border-0 bg-transparent p-0 transition-[color,transform] active:scale-90 disabled:opacity-30 ${isLiked ? "text-[#ff5261]" : "text-ink-muted hover:text-ink"}`}
          >
            <motion.span
              initial={false}
              animate={isLiked ? { scale: [1, 1.22, 0.96, 1.06, 1] } : { scale: 1 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="flex"
            >
              <Heart aria-hidden="true" className="size-[1.15rem] transition-[fill] duration-200" strokeWidth={1.7} fill={isLiked ? "currentColor" : "none"} />
            </motion.span>
          </button>
          <div className="relative">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Choose language playlist"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls="music-language-menu"
              className={`${iconButton} ${menuOpen ? pressedButton : ""}`}
            >
              <MoreHorizontal aria-hidden="true" className="size-5" />
            </button>
            <AnimatePresence>
              {menuOpen ? (
                <motion.div
                  ref={menuRef}
                  id="music-language-menu"
                  role="menu"
                  aria-label="Language playlist"
                  onKeyDown={handleMenuKeyDown}
                  initial={{ opacity: 0, y: -5, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 top-full z-30 mt-2 w-52 rounded-xl border border-line bg-surface p-1 shadow-[0_18px_50px_rgba(0,0,0,0.65)]"
                >
                  {playlists.map((playlist, index) => (
                    <button
                      key={playlist.language}
                      type="button"
                      role="menuitemradio"
                      aria-checked={index === playlistIndex}
                      onClick={() => changeLanguage(index)}
                      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm text-ink outline-none transition-colors hover:bg-white/[0.055] focus:bg-white/[0.055]"
                    >
                      <span>{playlist.label}</span>
                      {index === playlistIndex ? <Check aria-hidden="true" className="size-4 text-focus" /> : null}
                    </button>
                  ))}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className={`mt-3 flex gap-2.5 sm:mt-4 sm:gap-4 ${lyricsOpen ? "items-start sm:items-center" : "items-center"}`}>
        <div className="relative size-[4.5rem] shrink-0 sm:size-24">
          <motion.div
            aria-hidden="true"
            className="absolute inset-2 rounded-2xl bg-focus/20 blur-xl"
            animate={{ opacity: isPlaying ? 0.85 : 0.3, scale: isPlaying ? 1.06 : 0.94 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
          <AnimatePresence initial={false}>
            <motion.div
              key={currentTrack?.id ?? "empty-cover"}
              {...makeCoverMotion(motionProfile)}
              className="absolute inset-0 overflow-hidden rounded-[1.15rem] border border-white/10 bg-surface-raised"
            >
              {currentTrack?.cover ? (
                <motion.div
                  className="absolute inset-0"
                  animate={isPlaying ? { scale: 1.08, rotate: [0, 2, 0, -2, 0] } : { scale: 1, rotate: 0 }}
                  transition={isPlaying
                    ? { scale: { duration: 0.45, ease: [0.22, 1, 0.36, 1] }, rotate: { duration: 8, repeat: Infinity, ease: "easeInOut" } }
                    : { duration: 0.35 }}
                >
                  <Image
                    src={currentTrack.cover.src}
                    alt={currentTrack.cover.alt}
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                </motion.div>
              ) : (
                <div className="grid size-full place-items-center">
                  <Music2 aria-hidden="true" className="size-7 text-ink-muted/30 sm:size-8" strokeWidth={1.1} />
                </div>
              )}
              <div aria-hidden="true" className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/8" />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="min-w-0 flex-1">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 sm:grid-cols-[minmax(0,1fr)_9.5rem]">
            <div className="min-w-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${currentTrack?.id ?? "empty-meta"}-${motionProfile.kind}-${motionProfile.direction}`}
                  initial={motionProfile.kind === "language"
                    ? { opacity: 0, x: motionProfile.direction * 10, filter: "blur(5px)" }
                    : { opacity: 0, y: motionProfile.direction * 6 }}
                  animate={{ opacity: 1, x: 0, y: 0, filter: "blur(0px)" }}
                  exit={motionProfile.kind === "language"
                    ? { opacity: 0, x: motionProfile.direction * -10, filter: "blur(5px)" }
                    : { opacity: 0, y: motionProfile.direction * -6 }}
                  transition={{ duration: motionProfile.kind === "language" ? 0.35 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h3 className="truncate text-base font-semibold tracking-[-0.02em] text-ink sm:text-lg">{currentTrack?.title ?? "No track selected"}</h3>
                  <p className="mt-0.5 truncate text-xs text-ink-muted sm:text-sm">{currentTrack?.artist ?? "Add tracks in the admin"}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="col-start-2 row-start-1 min-w-0 justify-self-end">
              <AnimatePresence initial={false} mode="wait">
                {hasLyrics && !lyricsOpen ? (
                  <motion.button
                    key="lyrics-trigger"
                    type="button"
                    onClick={toggleLyrics}
                    aria-label="Show lyrics"
                    aria-expanded={false}
                    aria-controls="music-lyrics-panel"
                    initial={{ opacity: 0, scale: 0.94, y: 1 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.82, y: -1, filter: "blur(6px)" }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="metallic-button-trigger inline-flex min-h-11 min-w-[4.6rem] items-center justify-center rounded-full"
                  >
                    <span aria-hidden="true" className="metallic-button flex h-8 min-w-[4.6rem] items-center justify-center px-3">
                      <span className="metallic-button-sheen" />
                      <span className="relative z-[2]">Lyrics</span>
                    </span>
                  </motion.button>
                ) : null}
              </AnimatePresence>
            </div>

            {hasLyrics && lyricsOpen ? (
              <motion.div
                initial={{ opacity: 0, y: 5, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="col-span-2 row-start-2 mt-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:mt-0"
              >
                <MusicLyricsPreview
                  title={currentTrack?.title ?? "Current track"}
                  lines={lyricsLines}
                  currentTime={currentTime}
                  loading={lyricsStatus === "loading"}
                  error={lyricsStatus === "error"}
                />
              </motion.div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-3">
        <div
          className="music-progress group relative h-6 w-full"
          data-dragging={dragging}
          data-enabled={audioAvailable && Boolean(duration)}
          style={{ "--music-progress": `${progressPercent}%` } as React.CSSProperties}
        >
          <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 rounded-full bg-white/15" />
          <div aria-hidden="true" className="music-progress-fill absolute left-0 top-1/2 h-px -translate-y-1/2 rounded-full bg-focus" />
          <div aria-hidden="true" className="music-progress-thumb absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink shadow-[0_2px_8px_rgba(0,0,0,0.5)]" />
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={Math.round(progress * 1000)}
            disabled={!audioAvailable || !duration}
            onChange={(event) => seekToPercent(Number(event.target.value))}
            onPointerDown={() => setDragging(true)}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            onBlur={() => setDragging(false)}
            aria-label={currentTrack ? `Seek within ${currentTrack.title}` : "Track progress"}
            aria-valuetext={duration ? `${formatMusicTimeLabel(currentTime)} of ${formatMusicTimeLabel(duration)}` : "No audio attached"}
            className="absolute inset-0 z-10 h-full w-full cursor-pointer appearance-none bg-transparent disabled:cursor-not-allowed"
          />
        </div>
        <div className="-mt-1 flex items-center justify-between font-geist text-[0.68rem] tabular-nums text-ink-muted">
          <span>{elapsedLabel}</span>
          <span>-{remainingLabel}</span>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-center gap-1 sm:gap-2">
        <button
          type="button"
          aria-label={shuffle ? "Shuffle on" : "Shuffle off"}
          aria-pressed={shuffle}
          onClick={() => setShuffle((value) => !value)}
          className={iconButton}
          style={shuffle ? { color: "var(--success)", backgroundColor: "color-mix(in oklab, var(--success) 10%, transparent)" } : undefined}
        >
          <Shuffle aria-hidden="true" className="size-[1.05rem]" strokeWidth={1.8} />
        </button>
        <button type="button" aria-label="Previous track" onClick={() => goToAdjacentTrack("previous")} disabled={tracks.length < 2} className={iconButton}>
          <SkipBack aria-hidden="true" className="size-5" fill="currentColor" strokeWidth={1.4} />
        </button>
        <motion.button
          type="button"
          onClick={togglePlayback}
          disabled={!audioAvailable}
          aria-label={isPlaying ? "Pause" : "Play"}
          whileHover={audioAvailable ? { scale: 1.04 } : undefined}
          whileTap={audioAvailable ? { scale: 0.96 } : undefined}
          className="inline-flex size-11 items-center justify-center rounded-full bg-paper text-paper-ink disabled:cursor-not-allowed disabled:opacity-35 sm:size-12"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={isPlaying ? "pause" : "play"}
              initial={{ opacity: 0, scale: 0.4, rotate: -90 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.4, rotate: 90 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-center"
            >
              {isPlaying ? <Pause aria-hidden="true" className="size-6" fill="currentColor" strokeWidth={1.2} /> : <Play aria-hidden="true" className="ml-0.5 size-6" fill="currentColor" strokeWidth={1.2} />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <button type="button" aria-label="Next track" onClick={() => goToAdjacentTrack("next")} disabled={tracks.length < 2} className={iconButton}>
          <SkipForward aria-hidden="true" className="size-5" fill="currentColor" strokeWidth={1.4} />
        </button>
        <button
          type="button"
          aria-label={`${repeatLabel}. Activate to change.`}
          aria-pressed={repeatMode !== "off"}
          data-repeat={repeatMode}
          onClick={() => setRepeatMode((mode) => nextRepeatMode(mode))}
          className={iconButton}
          style={repeatMode !== "off" ? { color: "var(--success)", backgroundColor: "color-mix(in oklab, var(--success) 10%, transparent)" } : undefined}
        >
          {repeatMode === "one" ? <Repeat1 aria-hidden="true" className="size-[1.05rem]" strokeWidth={1.8} /> : <Repeat aria-hidden="true" className="size-[1.05rem]" strokeWidth={1.8} />}
        </button>
      </div>

      <button
        type="button"
        onClick={toggleQueue}
        aria-expanded={queueOpen}
        aria-controls="music-queue"
        className="mt-2.5 flex min-h-11 w-full items-center justify-between gap-3 border-t border-line/60 pt-3 text-left text-xs text-ink-muted transition-colors hover:text-ink sm:mt-3"
      >
        <span className="inline-flex items-center gap-2"><ListMusic aria-hidden="true" className="size-4" /> Queue <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[0.55rem]">{queueEntries.length}</span></span>
        <ChevronDown aria-hidden="true" className={`size-4 transition-transform duration-200 ${queueOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence initial={false}>
        {queueOpen ? (
          <motion.div
            id="music-queue"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <ul className="mt-1 divide-y divide-line/50" aria-label="Up next">
              {visibleQueueEntries.length ? visibleQueueEntries.map(({ index, track }, entryIndex) => {
                const available = Boolean(track.audioUrl) && !failedTrackIds.includes(track.id);
                return (
                  <motion.li
                    key={`${safeQueuePage}-${track.id}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: entryIndex * 0.04 }}
                  >
                    <button
                      type="button"
                      disabled={!available}
                      onClick={() => selectTrack(playlistIndex, index, { kind: "track", direction: 1 }, true)}
                      className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left disabled:cursor-not-allowed"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-medium text-ink">{track.title}</span>
                        <span className="mt-0.5 block truncate text-[0.68rem] text-ink/80">{track.artist}</span>
                      </span>
                      <span className="shrink-0 font-geist text-[0.62rem] text-ink/80">
                        {available ? formatMusicDuration(track.durationSeconds) ?? "—:—" : "Unavailable"}
                      </span>
                    </button>
                  </motion.li>
                );
              }) : (
                <li className="py-4 text-center text-xs text-ink-muted">No remaining tracks in this playlist.</li>
              )}
            </ul>
            {queuePageCount > 1 ? (
              <div className="flex items-center justify-between gap-2 border-t border-line/50 py-1">
                <button
                  type="button"
                  disabled={safeQueuePage === 0}
                  onClick={() => setQueuePage((page) => Math.max(0, page - 1))}
                  aria-label="Previous three songs"
                  className="inline-flex size-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white/[0.055] hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </button>
                <span data-queue-page={safeQueuePage + 1} className="font-mono text-[0.6rem] font-medium text-ink">
                  {safeQueuePage + 1}
                </span>
                <button
                  type="button"
                  disabled={safeQueuePage >= queuePageCount - 1}
                  onClick={() => setQueuePage((page) => Math.min(queuePageCount - 1, page + 1))}
                  aria-label="Next three songs"
                  className="inline-flex size-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white/[0.055] hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                >
                  <ChevronRight aria-hidden="true" className="size-5" />
                </button>
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
