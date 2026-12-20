import {
  addCalendarDays,
  differenceInCalendarDays,
  isIsoCalendarDate,
} from "../utils/dateUtils";
import { getActiveMeals, isMeal } from "./mealUtils";
import {
  quantityFromIncrementUnits,
  toIncrementUnits,
} from "./quantityMath";
import type {
  Meal,
  ScheduleOptions,
  ScheduleValidationError,
} from "./scheduleTypes";

export const DEFAULT_MAX_SCHEDULE_DAYS = 365;

type PhaseName = "increase" | "decrease";
type PhaseDirection = PhaseName;

interface PhaseValidation {
  amountUnits: bigint | null;
  steps: bigint | null;
  endUnits: bigint | null;
  endOffset: bigint | null;
  valid: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidMaxDays(options: ScheduleOptions): boolean {
  const maxDays = options.maxScheduleDays ?? DEFAULT_MAX_SCHEDULE_DAYS;
  return Number.isSafeInteger(maxDays) && maxDays > 0;
}

function alignedUnits(quantity: unknown, increment: unknown): bigint | null {
  if (!isFiniteNumber(quantity) || !isFiniteNumber(increment) || increment <= 0) {
    return null;
  }
  return toIncrementUnits(quantity, increment);
}

function validatePhase(
  input: Record<string, unknown>,
  phaseName: PhaseName,
  direction: PhaseDirection,
  currentTotalUnits: bigint | null,
  phaseStartOffset: bigint | null,
  increment: number | null,
  activeMeals: Meal[],
  startDate: unknown,
  addError: (field: string, code: string, message: string) => void,
): PhaseValidation {
  const phase = input[phaseName];
  if (!isRecord(phase)) {
    addError(phaseName, "invalid-phase", `Enter the ${phaseName} phase parameters.`);
    return {
      amountUnits: null,
      steps: null,
      endUnits: null,
      endOffset: null,
      valid: false,
    };
  }

  const field = (name: string) =>
    `${phaseName}${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  const everyDays = phase.everyDays;
  const amount = phase.amount;
  const startMeal = phase.startMeal;
  const endpoint = phase.endpoint;
  const everyDaysValid =
    Number.isSafeInteger(everyDays) && (everyDays as number) > 0;
  const amountValid = isFiniteNumber(amount) && amount > 0;
  let localErrors = 0;
  const phaseError = (errorField: string, code: string, message: string) => {
    localErrors += 1;
    addError(errorField, code, message);
  };

  if (!everyDaysValid) {
    phaseError(
      field("everyDays"),
      "invalid-interval",
      `${phaseName === "increase" ? "Increase" : "Decrease"} interval must be a positive whole number of days.`,
    );
  }
  if (!amountValid) {
    phaseError(
      field("amount"),
      "invalid-change-amount",
      `Enter a positive ${phaseName} amount.`,
    );
  }
  if (!isMeal(startMeal) || !activeMeals.includes(startMeal)) {
    phaseError(
      field("startMeal"),
      "invalid-start-meal",
      `Choose an active meal to start the ${phaseName} sequence.`,
    );
  }
  if (endpoint !== "target" && endpoint !== "date") {
    phaseError(
      field("endpoint"),
      "invalid-endpoint",
      `Choose a daily total or end date for the ${phaseName} phase.`,
    );
  }

  const amountUnits =
    amountValid && increment !== null
      ? alignedUnits(amount, increment)
      : null;
  if (amountValid && increment !== null && amountUnits === null) {
    phaseError(
      field("amount"),
      "quantity-not-aligned",
      `${phaseName === "increase" ? "Increase" : "Decrease"} amount must be an exact multiple of the dose step.`,
    );
  }

  let targetUnits: bigint | null = null;
  let endOffset: bigint | null = null;
  let steps: bigint | null = null;

  if (endpoint === "target") {
    const targetTotal = phase.targetTotal;
    if (!isFiniteNumber(targetTotal) || targetTotal < 0) {
      phaseError(
        field("targetTotal"),
        "invalid-target-total",
        `Enter a finite ${phaseName} daily total greater than or equal to zero.`,
      );
    } else if (increment !== null) {
      targetUnits = alignedUnits(targetTotal, increment);
      if (targetUnits === null) {
        phaseError(
          field("targetTotal"),
          "quantity-not-aligned",
          `${phaseName === "increase" ? "Increase" : "Decrease"} daily total must be an exact multiple of the dose step.`,
        );
      }
    }

    if (
      currentTotalUnits !== null &&
      targetUnits !== null &&
      amountUnits !== null
    ) {
      const targetIsAhead =
        direction === "increase"
          ? targetUnits > currentTotalUnits
          : targetUnits < currentTotalUnits;
      if (!targetIsAhead) {
        phaseError(
          field("targetTotal"),
          "target-not-in-direction",
          direction === "increase"
            ? "Increase daily total must be greater than the dose before this phase."
            : "Decrease daily total must be lower than the dose before this phase.",
        );
      } else {
        const distance =
          direction === "increase"
            ? targetUnits - currentTotalUnits
            : currentTotalUnits - targetUnits;
        if (distance % amountUnits !== 0n) {
          phaseError(
            field("targetTotal"),
            "unreachable-target",
            `The ${phaseName} daily total cannot be reached with the entered change amount.`,
          );
        } else {
          steps = distance / amountUnits;
        }
      }
    }
  } else if (endpoint === "date") {
    const endDate = phase.endDate;
    if (typeof endDate !== "string" || !isIsoCalendarDate(endDate)) {
      phaseError(
        field("endDate"),
        "invalid-date",
        `Enter a valid ${phaseName} end date in YYYY-MM-DD format.`,
      );
    } else if (
      typeof startDate === "string" &&
      isIsoCalendarDate(startDate) &&
      phaseStartOffset !== null &&
      everyDaysValid
    ) {
      const dateOffset = BigInt(
        differenceInCalendarDays(startDate, endDate),
      );
      if (dateOffset <= phaseStartOffset) {
        phaseError(
          field("endDate"),
          "end-date-not-after-phase",
          `${phaseName === "increase" ? "Increase" : "Decrease"} end date must be after the phase begins.`,
        );
      } else {
        const elapsed = dateOffset - phaseStartOffset;
        const interval = BigInt(everyDays as number);
        if (elapsed < interval) {
          phaseError(
            field("endDate"),
            "date-before-first-change",
            `${phaseName === "increase" ? "Increase" : "Decrease"} end date must allow at least one scheduled change.`,
          );
        } else {
          steps = elapsed / interval;
          endOffset = dateOffset;
        }
      }
    }
  }

  let endUnits: bigint | null = null;
  if (currentTotalUnits !== null && amountUnits !== null && steps !== null) {
    const change = amountUnits * steps;
    if (direction === "increase") {
      endUnits =
        endpoint === "target" && targetUnits !== null
          ? targetUnits
          : currentTotalUnits + change;
    } else {
      endUnits =
        endpoint === "target" && targetUnits !== null
          ? targetUnits
          : change >= currentTotalUnits
            ? 0n
            : currentTotalUnits - change;
    }
    if (
      direction === "increase" &&
      increment !== null &&
      quantityFromIncrementUnits(endUnits, increment) === null
    ) {
      phaseError(
        endpoint === "date" ? field("endDate") : field("targetTotal"),
        "daily-total-not-representable",
        "The increase would make the daily total too large to represent.",
      );
    }
  }

  if (
    endpoint === "target" &&
    steps !== null &&
    everyDaysValid &&
    phaseStartOffset !== null
  ) {
    endOffset = phaseStartOffset + steps * BigInt(everyDays as number);
  }

  return {
    amountUnits,
    steps: localErrors === 0 ? steps : null,
    endUnits: localErrors === 0 ? endUnits : null,
    endOffset: localErrors === 0 ? endOffset : null,
    valid: localErrors === 0,
  };
}

export function validateScheduleInput(
  input: unknown,
  options: ScheduleOptions = {},
): ScheduleValidationError[] {
  const errors: ScheduleValidationError[] = [];
  const maxDaysValid = isValidMaxDays(options);
  const maxDays = maxDaysValid
    ? options.maxScheduleDays ?? DEFAULT_MAX_SCHEDULE_DAYS
    : DEFAULT_MAX_SCHEDULE_DAYS;
  const addError = (field: string, code: string, message: string) => {
    errors.push({ field, code, message });
  };

  if (!maxDaysValid) {
    addError(
      "maxScheduleDays",
      "invalid-limit",
      "The maximum schedule length must be a positive whole number.",
    );
  }
  if (!isRecord(input)) {
    addError("input", "invalid-input", "Enter valid schedule parameters.");
    return errors;
  }

  const startDate = input.startDate;
  const startDateValid =
    typeof startDate === "string" && isIsoCalendarDate(startDate);
  const increment = input.quantityIncrement;
  const incrementValid = isFiniteNumber(increment) && increment > 0;
  const rawMeals = input.meals;
  const mealsValid =
    Array.isArray(rawMeals) &&
    rawMeals.length > 0 &&
    rawMeals.every(isMeal) &&
    new Set(rawMeals).size === rawMeals.length;
  const activeMeals = mealsValid ? getActiveMeals(rawMeals) : [];

  if (!startDateValid) {
    addError("startDate", "invalid-date", "Enter a valid start date in YYYY-MM-DD format.");
  }
  if (!incrementValid) {
    addError(
      "quantityIncrement",
      "invalid-increment",
      "Dose step must be a finite number greater than zero.",
    );
  }
  if (!mealsValid) {
    addError("meals", "invalid-meals", "Select at least one valid meal time.");
  }

  const startingDoses = input.startingDoses;
  let startTotalUnits: bigint | null = 0n;
  if (!isRecord(startingDoses)) {
    addError("startingDoses", "invalid-starting-doses", "Enter starting doses for selected meal times.");
    startTotalUnits = null;
  } else {
    for (const meal of ["breakfast", "lunch", "dinner"] as const) {
      const dose = startingDoses[meal];
      if (activeMeals.includes(meal)) {
        if (!isFiniteNumber(dose) || dose < 0) {
          addError(
            `startingDose${capitalize(meal)}`,
            "invalid-starting-dose",
            `${capitalize(meal)} starting dose must be a finite number greater than or equal to zero.`,
          );
          startTotalUnits = null;
          continue;
        }
        const units =
          incrementValid ? alignedUnits(dose, increment) : null;
        if (incrementValid && units === null) {
          addError(
            `startingDose${capitalize(meal)}`,
            "quantity-not-aligned",
            `${capitalize(meal)} starting dose must be an exact multiple of the dose step.`,
          );
          startTotalUnits = null;
          continue;
        }
        if (startTotalUnits !== null && units !== null) {
          startTotalUnits += units;
        } else if (!incrementValid) {
          startTotalUnits = null;
        }
      } else if (isFiniteNumber(dose) && dose !== 0) {
        addError(
          `startingDose${capitalize(meal)}`,
          "inactive-meal-dose",
          `${capitalize(meal)} is not selected as a dose time.`,
        );
      }
    }
    if (!incrementValid) startTotalUnits = null;
  }

  if (startTotalUnits === 0n) {
    addError(
      "startingDoses",
      "starting-dose-required",
      "Enter a starting dose greater than zero for at least one selected meal.",
    );
  }
  if (
    startTotalUnits !== null &&
    incrementValid &&
    quantityFromIncrementUnits(startTotalUnits, increment) === null
  ) {
    addError(
      "startingDoses",
      "daily-total-not-representable",
      "Starting daily total is too large to represent.",
    );
    startTotalUnits = null;
  }

  const increaseEnabled = input.increase !== undefined;
  const decreaseEnabled = input.decrease !== undefined;
  if (!increaseEnabled && !decreaseEnabled) {
    addError("phases", "phase-required", "Select Increase, Decrease, or both.");
  }

  let holdDays: number | null = 0;
  if (increaseEnabled && decreaseEnabled) {
    const value = input.holdDays ?? 0;
    if (!Number.isSafeInteger(value) || (value as number) < 0) {
      addError(
        "holdDays",
        "invalid-hold-days",
        "Additional days at the increase target must be a whole number greater than or equal to zero.",
      );
      holdDays = null;
    } else {
      holdDays = value as number;
    }
  }

  const increase = increaseEnabled
    ? validatePhase(
        input,
        "increase",
        "increase",
        startTotalUnits,
        0n,
        incrementValid ? increment : null,
        activeMeals,
        startDate,
        addError,
      )
    : undefined;

  const increaseEndOffset = increase?.endOffset ?? (increaseEnabled ? null : 0n);
  const decreaseStartOffset =
    increaseEnabled && increaseEndOffset !== null && holdDays !== null
      ? increaseEndOffset + BigInt(holdDays)
      : increaseEnabled
        ? null
        : 0n;
  const decreaseStartUnits = increaseEnabled
    ? (increase?.endUnits ?? null)
    : startTotalUnits;

  const decrease = decreaseEnabled
    ? validatePhase(
        input,
        "decrease",
        "decrease",
        decreaseStartUnits,
        decreaseStartOffset,
        incrementValid ? increment : null,
        activeMeals,
        startDate,
        addError,
      )
    : undefined;

  const endOffset = decrease
    ? decrease.endOffset
    : increase?.endOffset;
  if (endOffset !== null && endOffset !== undefined) {
    const scheduleDays = endOffset + 1n;
    if (scheduleDays > BigInt(maxDays)) {
      addError(
        decrease
          ? isRecord(input.decrease) && input.decrease.endpoint === "date"
            ? "decreaseEndDate"
            : "decreaseTargetTotal"
          : isRecord(input.increase) && input.increase.endpoint === "date"
            ? "increaseEndDate"
            : "increaseTargetTotal",
        "schedule-too-long",
        `Schedule exceeds the maximum length of ${maxDays} days.`,
      );
    } else if (startDateValid) {
      const endDate = addCalendarDays(startDate, Number(endOffset));
      if (!isIsoCalendarDate(endDate)) {
        addError(
          "startDate",
          "date-range-overflow",
          "The schedule would extend beyond the supported YYYY-MM-DD calendar dates.",
        );
      }
    }
  }

  return errors;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
