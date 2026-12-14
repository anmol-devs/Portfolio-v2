export type BottomScrollFadeInput = {
  scrollY: number;
  viewportHeight: number;
  scrollHeight: number;
  bandHeight: number;
};

export function bottomScrollFade({ scrollY, viewportHeight, scrollHeight, bandHeight }: BottomScrollFadeInput) {
  if (bandHeight <= 0) return 0;
  const maxScroll = Math.max(0, scrollHeight - viewportHeight);
  if (maxScroll <= 1) return 0;
  const remaining = maxScroll - Math.min(maxScroll, Math.max(0, scrollY));
  const ramp = bandHeight / 2;
  if (ramp <= 0) return remaining > 0.5 ? 1 : 0;
  return Math.min(1, Math.max(0, remaining / ramp));
}
