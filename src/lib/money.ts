import type { CurrencyCode, Locale } from "@/types/database";

const MINOR_SCALE = BigInt(100);

/**
 * Parses a decimal string or number (from PostgreSQL NUMERIC or JS) into exact
 * integer minor units (1/100 of the base currency unit) using BigInt.
 */
export function parseDecimalToMinor(value: string | number | bigint): bigint {
  if (typeof value === "bigint") {
    return value;
  }

  const raw = typeof value === "number" ? value.toFixed(2) : String(value).trim();
  if (!raw) return BigInt(0);

  const normalized = raw.replace(/\s+/g, "");
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(normalized);
  if (!match) {
    throw new Error(`Invalid decimal money string: "${raw}"`);
  }

  const sign = match[1] === "-" ? BigInt(-1) : BigInt(1);
  const wholePart = BigInt(match[2]);
  const fracRaw = (match[3] ?? "").slice(0, 3); // inspect up to 3rd digit for half-up rounding
  const fracPadded = fracRaw.padEnd(3, "0");
  const twoDigits = BigInt(fracPadded.slice(0, 2));
  const thirdDigit = Number(fracPadded[2]);
  const roundedFrac = thirdDigit >= 5 ? twoDigits + BigInt(1) : twoDigits;

  return sign * (wholePart * MINOR_SCALE + roundedFrac);
}

/**
 * Parses user-typed localized currency input (e.g. "1.250.000", "1.250.000,50",
 * "1,250,000.50", or "Rp 50.000") into exact BigInt minor units.
 */
export function parseLocalizedMoneyInput(input: string, locale: Locale = "id"): bigint | null {
  const cleaned = input.replace(/[^\d.,-]/g, "").trim();
  if (!cleaned || cleaned === "-") return null;

  const isNegative = cleaned.startsWith("-");
  const unsigned = cleaned.replace(/-/g, "");
  if (!unsigned) return null;

  const lastDot = unsigned.lastIndexOf(".");
  const lastComma = unsigned.lastIndexOf(",");

  let decimalStr: string;

  if (lastDot !== -1 && lastComma !== -1) {
    // Whichever separator appears last is the decimal separator
    if (lastComma > lastDot) {
      decimalStr = unsigned.replace(/\./g, "").replace(",", ".");
    } else {
      decimalStr = unsigned.replace(/,/g, "");
    }
  } else if (lastComma !== -1) {
    const afterComma = unsigned.slice(lastComma + 1);
    if (locale === "id" || afterComma.length <= 2) {
      decimalStr = unsigned.replace(",", ".");
    } else {
      decimalStr = unsigned.replace(/,/g, "");
    }
  } else if (lastDot !== -1) {
    const dots = (unsigned.match(/\./g) ?? []).length;
    const afterDot = unsigned.slice(lastDot + 1);
    if (dots > 1 || (locale === "id" && afterDot.length === 3)) {
      decimalStr = unsigned.replace(/\./g, "");
    } else if (afterDot.length <= 2) {
      decimalStr = unsigned;
    } else {
      decimalStr = unsigned.replace(/\./g, "");
    }
  } else {
    decimalStr = unsigned;
  }

  try {
    const minor = parseDecimalToMinor((isNegative ? "-" : "") + decimalStr);
    return minor;
  } catch {
    return null;
  }
}

/**
 * Converts BigInt minor units into an exact canonical decimal string ("1250000.50")
 * suitable for PostgreSQL NUMERIC(18, 2) without precision loss.
 */
export function minorToDecimalString(minor: bigint): string {
  const isNegative = minor < BigInt(0);
  const abs = isNegative ? -minor : minor;
  const whole = abs / MINOR_SCALE;
  const frac = (abs % MINOR_SCALE).toString().padStart(2, "0");
  return `${isNegative ? "-" : ""}${whole.toString()}.${frac}`;
}

/**
 * Converts BigInt minor units to a JS number (intended for charting libraries only).
 */
export function minorToNumber(minor: bigint): number {
  return Number(minor) / 100;
}

export function sumMinor(values: readonly bigint[]): bigint {
  let total = BigInt(0);
  for (const v of values) {
    total += v;
  }
  return total;
}

/**
 * Computes percentage (numerator / denominator * 100) rounded to 1 decimal place.
 */
export function calculatePercent(numerator: bigint, denominator: bigint): number {
  if (denominator === BigInt(0)) return 0;
  const scaled = (numerator * BigInt(1000)) / denominator;
  return Number(scaled) / 10;
}

const CURRENCY_PREFIX: Record<CurrencyCode, string> = {
  IDR: "Rp",
  USD: "$",
  SGD: "S$",
  EUR: "€",
};

/**
 * Formats exact BigInt minor units cleanly without floating-point precision loss,
 * supporting very large IDR balances (trillions/quadrillions).
 */
export function formatMoney(
  minor: bigint,
  currency: CurrencyCode = "IDR",
  locale: Locale = "id",
  options?: { showSign?: boolean }
): string {
  const isNegative = minor < BigInt(0);
  const abs = isNegative ? -minor : minor;
  const whole = abs / MINOR_SCALE;
  const frac = Number(abs % MINOR_SCALE);

  const thousandSep = locale === "id" ? "." : ",";
  const decimalSep = locale === "id" ? "," : ".";

  const wholeFormatted = whole
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, thousandSep);

  const shouldShowDecimals = currency !== "IDR" || frac !== 0;
  const fracFormatted = shouldShowDecimals
    ? `${decimalSep}${frac.toString().padStart(2, "0")}`
    : "";

  const prefix = CURRENCY_PREFIX[currency] ?? currency;
  const space = currency === "IDR" || currency === "SGD" ? " " : "";
  const sign = isNegative ? "-" : options?.showSign && minor > BigInt(0) ? "+" : "";

  return `${sign}${prefix}${space}${wholeFormatted}${fracFormatted}`;
}

/**
 * Formats raw numeric digits for live Rupiah/currency text input while typing.
 */
export function formatInputAmount(rawDigits: string, locale: Locale = "id"): string {
  const thousandSep = locale === "id" ? "." : ",";
  const decimalSep = locale === "id" ? "," : ".";

  const allowed = rawDigits.replace(locale === "id" ? /[^\d,]/g : /[^\d.]/g, "");
  if (!allowed) return "";

  const parts = allowed.split(decimalSep);
  const wholeRaw = parts[0].replace(/^0+(?=\d)/, "");
  const wholeFormatted = wholeRaw.replace(/\B(?=(\d{3})+(?!\d))/g, thousandSep);

  if (parts.length > 1) {
    const frac = parts[1].slice(0, 2);
    return `${wholeFormatted || "0"}${decimalSep}${frac}`;
  }
  return wholeFormatted;
}
