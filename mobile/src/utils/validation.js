/**
 * Lightweight client-side input validation helpers for NutriTrack AI forms.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Return true if the trimmed string is a plausible email address.
 */
export const isValidEmail = (email) => EMAIL_REGEX.test(String(email || '').trim());

/**
 * Validate a YYYY-MM-DD date string represents a real calendar date not in the future.
 * Returns an error message string, or null when valid.
 */
export const validatePastOrTodayDate = (dateStr, label = 'Date') => {
  const trimmed = String(dateStr || '').trim();
  if (!DATE_REGEX.test(trimmed)) {
    return `${label} must be in YYYY-MM-DD format.`;
  }

  const [year, month, day] = trimmed.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return `${label} is not a valid calendar date.`;
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (parsed.getTime() > todayUtc) {
    return `${label} cannot be in the future.`;
  }

  return null;
};

/**
 * Parse a numeric input within optional bounds.
 * Returns { value, error }.
 */
export const parsePositiveNumber = (raw, label, { min = 0.01, max = Infinity } = {}) => {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    return { value: null, error: `${label} is required.` };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < min || num > max) {
    const rangeHint = Number.isFinite(max) ? `between ${min} and ${max}` : `at least ${min}`;
    return { value: null, error: `Please enter a valid ${label.toLowerCase()} (${rangeHint}).` };
  }
  return { value: num, error: null };
};
