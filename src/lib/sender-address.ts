const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function isResendSenderAddress(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 320) return false;

  const displayMatch = trimmed.match(/^([^<>]{1,120})<([^<>]+)>$/);
  if (displayMatch) {
    if (!displayMatch[1].trim()) return false;
    return EMAIL_PATTERN.test(displayMatch[2].trim());
  }

  return EMAIL_PATTERN.test(trimmed);
}
