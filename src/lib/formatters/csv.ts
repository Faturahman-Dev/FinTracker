const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Escapes a CSV cell safely and mitigates spreadsheet formula injection.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  const safe = FORMULA_PREFIX_RE.test(str) ? `'${str}` : str;
  if (safe.includes(",") || safe.includes('"') || safe.includes("\n") || safe.includes("\r")) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvDocument(
  headers: readonly string[],
  rows: readonly (readonly (string | number | null | undefined)[])[]
): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(",");
  const dataLines = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(","));
  // UTF-8 BOM ensures Excel opens Indonesian/Unicode characters accurately
  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}\r\n`;
}
