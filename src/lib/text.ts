export const LIST_NAME_MAX = 80;
export const TASK_TITLE_MAX = 300;

/** Trims and collapses whitespace; returns null when the result is empty or longer than max. */
export function cleanText(value: string, max: number): string | null {
  const cleaned = value.replace(/\s+/g, " ").trim();
  if (cleaned.length === 0 || cleaned.length > max) return null;
  return cleaned;
}
