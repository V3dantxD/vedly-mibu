/**
 * Escaping helpers for the three places user input leaves our control:
 * MongoDB regex queries, HTML emails, and CSV exports.
 */

/**
 * Escapes regex metacharacters so user input is matched literally.
 *
 * Without this, a search for `(a+)+$` is compiled by MongoDB as a pattern with
 * catastrophic backtracking, stalling the query thread (ReDoS).
 */
export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a safe case-insensitive "contains" filter for a Mongo field.
 * Returns `null` when the term is empty so callers can skip the clause.
 */
export function containsFilter(term: string | undefined | null) {
  const trimmed = term?.trim();
  if (!trimmed) return null;
  return { $regex: escapeRegex(trimmed), $options: 'i' as const };
}

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapes a value for interpolation into HTML email bodies.
 *
 * Group names and display names are fully attacker-controlled and our invite
 * flow mails them to arbitrary addresses, so unescaped interpolation turns the
 * app into a phishing relay.
 */
export function escapeHtml(input: unknown): string {
  return String(input ?? '').replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);
}

/**
 * Escapes a single CSV field.
 *
 * Beyond quote-doubling, this neutralises spreadsheet formula injection: a cell
 * beginning with `=`, `+`, `-`, `@`, tab, or CR is executed as a formula by
 * Excel and Sheets. Prefixing with a single quote renders it as text.
 */
export function escapeCsvField(value: unknown): string {
  if (value === null || value === undefined) return '';

  let text = String(value);

  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}
