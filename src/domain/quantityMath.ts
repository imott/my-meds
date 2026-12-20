interface DecimalParts {
  coefficient: bigint;
  scale: number;
}

function decimalParts(value: number): DecimalParts | null {
  if (!Number.isFinite(value)) return null;

  const match = String(value).match(/^([+-]?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
  if (!match) return null;

  const sign = match[1] === "-" ? -1n : 1n;
  const fraction = match[3] ?? "";
  const exponent = Number(match[4] ?? 0);
  let coefficient = BigInt(`${match[2]}${fraction}`) * sign;
  let scale = fraction.length - exponent;

  if (scale < 0) {
    coefficient *= 10n ** BigInt(-scale);
    scale = 0;
  }

  return { coefficient, scale };
}

function scaledInteger(parts: DecimalParts, scale: number): bigint {
  return parts.coefficient * 10n ** BigInt(scale - parts.scale);
}

function numberFromScaledInteger(value: bigint, scale: number): number | null {
  const negative = value < 0n;
  const digits = (negative ? -value : value)
    .toString()
    .padStart(scale + 1, "0");

  let decimal: string;
  if (scale === 0) {
    decimal = digits;
  } else {
    const splitAt = digits.length - scale;
    const whole = digits.slice(0, splitAt);
    const fraction = digits.slice(splitAt).replace(/0+$/, "");
    decimal = fraction ? `${whole}.${fraction}` : whole;
  }

  const result = Number(`${negative ? "-" : ""}${decimal}`);
  return Number.isFinite(result) ? result : null;
}

function greatestCommonDivisor(left: bigint, right: bigint): bigint {
  let a = left < 0n ? -left : left;
  let b = right < 0n ? -right : right;
  while (b !== 0n) {
    [a, b] = [b, a % b];
  }
  return a;
}

export function getCommonIncrement(quantities: number[]): number | null {
  const validParts: DecimalParts[] = [];
  for (const quantity of quantities) {
    const part = decimalParts(quantity);
    if (!part) return null;
    validParts.push(part);
  }
  if (validParts.length === 0) return null;

  const scale = Math.max(...validParts.map((part) => part.scale));
  const nonZeroValues = validParts
    .map((part) => scaledInteger(part, scale))
    .filter((value) => value !== 0n);
  if (nonZeroValues.length === 0) return null;

  const divisor = nonZeroValues.reduce(greatestCommonDivisor);
  const increment = numberFromScaledInteger(divisor, scale);
  return increment !== null && increment > 0 ? increment : null;
}

export function toIncrementUnits(quantity: number, increment: number): bigint | null {
  const quantityParts = decimalParts(quantity);
  const incrementParts = decimalParts(increment);
  if (!quantityParts || !incrementParts || incrementParts.coefficient <= 0n) return null;

  const scale = Math.max(quantityParts.scale, incrementParts.scale);
  const quantityInteger = scaledInteger(quantityParts, scale);
  const incrementInteger = scaledInteger(incrementParts, scale);

  if (quantityInteger % incrementInteger !== 0n) return null;
  return quantityInteger / incrementInteger;
}

export function quantityFromIncrementUnits(units: bigint, increment: number): number | null {
  const incrementParts = decimalParts(increment);
  if (!incrementParts) return null;

  const product = units * incrementParts.coefficient;
  return numberFromScaledInteger(product, incrementParts.scale);
}
