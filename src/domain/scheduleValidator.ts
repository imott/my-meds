import {
  addCalendarDays,
  differenceInCalendarDays,
  isIsoCalendarDate,
} from "../utils/dateUtils";
import { getActiveMeals, isDoseFrequency, isMeal } from "./mealUtils";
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
type PhaseDirection = "increase" | "decrease";

interface PhaseValidation {
  steps: bigint | null;
  everyDays: number | null;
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
  increment: number | null,
  activeMeals: Meal[],
  addError: (field: string, code: string, message: string) => void,
  requiresTarget = true,
): PhaseValidation {
  const phase = input[phaseName];
  if (!isRecord(phase)) {
    addError(phaseName, "invalid-phase", `Enter the ${phaseName} phase parameters.`);
    return { steps: null, everyDays: null, valid: false };
  }

  const everyDays = phase.everyDays;
  const amount = phase.amount;
  const targetTotal = phase.targetTotal;
  const startMeal = phase.startMeal;
  const everyDaysValid = Number.isSafeInteger(everyDays) && (everyDays as number) > 0;
  const amountValid = isFiniteNumber(amount) && amount > 0;
  const targetValid =
    !requiresTarget || (isFiniteNumber(targetTotal) && targetTotal >= 0);
  let localErrors = 0;
  const phaseError = (field: string, code: string, message: string) => {
    localErrors += 1;
    addError(field, code, message);
  };

  if (!everyDaysValid) {
    phaseError(
      `${phaseName}EveryDays`,
      "invalid-interval",
      `${phaseName === "increase" ? "Increase" : "Decrease"} interval must be a positive whole number of days.`,
    );
  }
  if (!amountValid) {
    phaseError(
      `${phaseName}Amount`,
      "invalid-change-amount",
      `Enter a positive ${phaseName} amount.`,
    );
  }
  if (requiresTarget && !targetValid) {
    phaseError(
      `${phaseName}TargetTotal`,
      "invalid-target-total",
      `Enter a finite ${phaseName} target total greater than or equal to zero.`,
    );
  }
  if (!isMeal(startMeal) || !activeMeals.includes(startMeal)) {
    phaseError(
      `${phaseName}StartMeal`,
      "invalid-start-meal",
      `Choose an active meal to start the ${phaseName} sequence.`,
    );
  }

  const amountUnits =
    amountValid && increment !== null
      ? alignedUnits(amount, increment)
      : null;
  if (amountValid && increment !== null && amountUnits === null) {
    phaseError(
      `${phaseName}Amount`,
      "quantity-not-aligned",
      `${phaseName === "increase" ? "Increase" : "Decrease"} amount must be an exact multiple of the pill increment.`,
    );
  }

  const targetUnits =
    requiresTarget && targetValid && increment !== null
      ? alignedUnits(targetTotal, increment)
      : null;
  if (
    requiresTarget &&
    targetValid &&
    increment !== null &&
    targetUnits === null
  ) {
    phaseError(
      `${phaseName}TargetTotal`,
      "quantity-not-aligned",
      `${phaseName === "increase" ? "Increase" : "Decrease"} target must be an exact multiple of the pill increment.`,
    );
  }

  let steps: bigint | null = null;
  if (
    requiresTarget &&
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
        `${phaseName}TargetTotal`,
        "target-not-in-direction",
        direction === "increase"
          ? "Increase target must be greater than the dose before this phase."
          : "Decrease target must be lower than the dose before this phase.",
      );
    } else {
      const distance =
        direction === "increase"
          ? targetUnits - currentTotalUnits
          : currentTotalUnits - targetUnits;
      if (distance % amountUnits !== 0n) {
        phaseError(
          `${phaseName}TargetTotal`,
          "unreachable-target",
          `The ${phaseName} target cannot be reached with the entered change amount; no final adjustment is applied.`,
        );
      } else {
        steps = distance / amountUnits;
      }
    }
  }

  return {
    steps: localErrors > 0 ? null : steps,
    everyDays: everyDaysValid ? (everyDays as number) : null,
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
  const dosesPerDay = input.dosesPerDay;
  const frequencyValid = isDoseFrequency(dosesPerDay);
  const singleDailyMeal = input.singleDailyMeal;
  const singleMealValid = isMeal(singleDailyMeal);
  const activeMeals =
    frequencyValid && singleMealValid
      ? getActiveMeals(dosesPerDay, singleDailyMeal)
      : [];

  if (!startDateValid) {
    addError("startDate", "invalid-date", "Enter a valid start date in YYYY-MM-DD format.");
  }
  if (!incrementValid) {
    addError(
      "quantityIncrement",
      "invalid-increment",
      "Pill increment must be a finite number greater than zero.",
    );
  }
  if (!frequencyValid) {
    addError("dosesPerDay", "invalid-frequency", "Choose one, two, or three dose times per day.");
  }
  if (!singleMealValid) {
    addError("singleDailyMeal", "invalid-meal", "Choose a valid meal time.");
  }

  const startingDoses = input.startingDoses;
  let startTotalUnits: bigint | null = 0n;
  if (!isRecord(startingDoses)) {
    addError("startingDoses", "invalid-starting-doses", "Enter starting doses for the selected meal times.");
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
            `${capitalize(meal)} starting dose must be an exact multiple of the pill increment.`,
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
          `${capitalize(meal)} dose is not used with the selected number of dose times.`,
        );
      }
    }
    if (!incrementValid) startTotalUnits = null;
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

  const plan = input.plan;
  if (
    plan !== "increase" &&
    plan !== "increase-until-date" &&
    plan !== "decrease" &&
    plan !== "increase-hold-decrease"
  ) {
    addError("plan", "invalid-plan", "Choose a supported schedule plan.");
  }

  let increase: PhaseValidation | undefined;
  let decrease: PhaseValidation | undefined;
  let increaseTargetUnits: bigint | null = null;
  let dateIncreaseOffset: bigint | null = null;
  if (
    plan === "increase" ||
    plan === "increase-until-date" ||
    plan === "increase-hold-decrease"
  ) {
    increase = validatePhase(
      input,
      "increase",
      "increase",
      plan === "increase-until-date" ? null : startTotalUnits,
      incrementValid ? increment : null,
      activeMeals,
      addError,
      plan !== "increase-until-date",
    );
    if (plan !== "increase-until-date") {
      const phase = input.increase;
      if (isRecord(phase) && incrementValid && isFiniteNumber(phase.targetTotal)) {
        increaseTargetUnits = alignedUnits(phase.targetTotal, increment);
      }
    } else {
      const increaseEndDate = input.increaseEndDate;
      const increaseEndDateValid =
        typeof increaseEndDate === "string" &&
        isIsoCalendarDate(increaseEndDate);
      if (!increaseEndDateValid) {
        addError(
          "increaseEndDate",
          "invalid-date",
          "Enter a valid increase end date in YYYY-MM-DD format.",
        );
      } else if (startDateValid) {
        const offset = differenceInCalendarDays(startDate, increaseEndDate);
        if (offset <= 0) {
          addError(
            "increaseEndDate",
            "target-date-not-after-start",
            "Increase end date must be after the schedule start date.",
          );
        } else if (
          increase.everyDays !== null &&
          offset < increase.everyDays
        ) {
          addError(
            "increaseEndDate",
            "date-before-first-increase",
            "Increase end date must allow at least one scheduled increase.",
          );
        } else if (increase.valid && increase.everyDays !== null) {
          const phase = input.increase;
          const amountUnits =
            isRecord(phase) && incrementValid
              ? alignedUnits(phase.amount, increment)
              : null;
          if (startTotalUnits !== null && amountUnits !== null) {
            const changeCount = BigInt(
              Math.floor(offset / increase.everyDays),
            );
            const endUnits = startTotalUnits + amountUnits * changeCount;
            if (
              !isFiniteNumber(increment) ||
              increment <= 0 ||
              quantityFromIncrementUnits(endUnits, increment) === null
            ) {
              addError(
                "increaseEndDate",
                "daily-total-not-representable",
                "The increase through this date would make the daily total too large to represent.",
              );
            } else {
              dateIncreaseOffset = BigInt(offset);
            }
          }
        }
      }
    }
  }

  if (plan === "decrease") {
    decrease = validatePhase(
      input,
      "decrease",
      "decrease",
      startTotalUnits,
      incrementValid ? increment : null,
      activeMeals,
      addError,
    );
  }

  let holdDays: number | null = null;
  if (plan === "increase-hold-decrease") {
    const value = input.holdDays;
    if (!Number.isSafeInteger(value) || (value as number) < 1) {
      addError(
        "holdDays",
        "invalid-hold-days",
        "Days at the increase target must be a positive whole number and include the day the target is reached.",
      );
    } else {
      holdDays = value as number;
    }
    if (increaseTargetUnits !== null) {
      decrease = validatePhase(
        input,
        "decrease",
        "decrease",
        increaseTargetUnits,
        incrementValid ? increment : null,
        activeMeals,
        addError,
      );
    } else {
      decrease = validatePhase(
        input,
        "decrease",
        "decrease",
        null,
        incrementValid ? increment : null,
        activeMeals,
        addError,
      );
    }
  }

  let endOffset: bigint | null = null;
  if (plan === "increase-until-date" && dateIncreaseOffset !== null) {
    endOffset = dateIncreaseOffset;
  } else if (
    plan === "increase" &&
    increase?.steps !== null &&
    increase?.steps !== undefined &&
    increase.everyDays !== null
  ) {
    endOffset = increase.steps * BigInt(increase.everyDays);
  } else if (
    plan === "decrease" &&
    decrease?.steps !== null &&
    decrease?.steps !== undefined &&
    decrease.everyDays !== null
  ) {
    endOffset = decrease.steps * BigInt(decrease.everyDays);
  } else if (
    plan === "increase-hold-decrease" &&
    increase?.steps !== null &&
    increase?.steps !== undefined &&
    increase.everyDays !== null &&
    decrease?.steps !== null &&
    decrease?.steps !== undefined &&
    decrease.everyDays !== null &&
    holdDays !== null
  ) {
    endOffset =
      increase.steps * BigInt(increase.everyDays) +
      BigInt(holdDays) +
      (decrease.steps - 1n) * BigInt(decrease.everyDays);
  }

  if (endOffset !== null) {
    const scheduleDays = endOffset + 1n;
    if (scheduleDays > BigInt(maxDays)) {
      addError(
        plan === "increase"
          ? "increaseTargetTotal"
          : plan === "increase-until-date"
            ? "increaseEndDate"
            : "decreaseTargetTotal",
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
