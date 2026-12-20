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
  const negative = product < 0n;
  const digits = (negative ? -product : product).toString().padStart(incrementParts.scale + 1, "0");

  let decimal: string;
  if (incrementParts.scale === 0) {
    decimal = digits;
  } else {
    const splitAt = digits.length - incrementParts.scale;
    const whole = digits.slice(0, splitAt);
    const fraction = digits.slice(splitAt).replace(/0+$/, "");
    decimal = fraction ? `${whole}.${fraction}` : whole;
  }

  const result = Number(`${negative ? "-" : ""}${decimal}`);
  return Number.isFinite(result) ? result : null;
}
