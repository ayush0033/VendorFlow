/**
 * Neutralizes CSV formula injection (CWE-1236) by prefixing cells beginning with
 * =, +, -, @, tab, or carriage return with a single quote, then RFC-4180 quoting.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const formulaRisk = /^[=+\-@\t\r]/;
  const neutralized = formulaRisk.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildSafeCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(",");
  const bodyLines = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(","));
  return [headerLine, ...bodyLines].join("\r\n");
}
