export const ADMIN_ID_EMAIL_DOMAIN = "admin.portfolio.local";

const ADMIN_ID_PATTERN = /^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidAdminLoginIdentifier(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 254) return false;
  if (trimmed.includes("@")) return EMAIL_PATTERN.test(trimmed);
  return ADMIN_ID_PATTERN.test(trimmed) && !trimmed.includes("..");
}

export function normalizeAdminLoginEmail(identifier: string) {
  const trimmed = identifier.trim().toLowerCase();
  if (!trimmed) return "";
  return trimmed.includes("@") ? trimmed : `${trimmed}@${ADMIN_ID_EMAIL_DOMAIN}`;
}

export function formatAdminLoginIdentifier(email: string) {
  const trimmed = email.trim();
  const suffix = `@${ADMIN_ID_EMAIL_DOMAIN}`;
  return trimmed.toLowerCase().endsWith(suffix) ? trimmed.slice(0, -suffix.length) : trimmed;
}
