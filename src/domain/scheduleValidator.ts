import {
  addCalendarDays,
  differenceInCalendarDays,
  isIsoCalendarDate,
} from "../utils/dateUtils";
import { toIncrementUnits } from "./quantityMath";
import type {
  ScheduleOptions,
  ScheduleValidationError,
} from "./scheduleTypes";

export const DEFAULT_MAX_SCHEDULE_DAYS = 365;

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
  if (!isFiniteNumber(quantity) || !isFiniteNumber(increment) || increment <= 0) return null;
  return toIncrementUnits(quantity, increment);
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
    addError("maxScheduleDays", "invalid-limit", "The maximum schedule length must be a positive whole number.");
  }

  if (!isRecord(input)) {
    addError("input", "invalid-input", "Enter valid schedule parameters.");
    return errors;
  }

  const mode = input.mode;
  const direction = input.direction;
  const startDate = input.startDate;
  const startQuantity = input.startQuantity;
  const increment = input.quantityIncrement;
  const startDateValid = typeof startDate === "string" && isIsoCalendarDate(startDate);
  const startQuantityValid = isFiniteNumber(startQuantity) && startQuantity >= 0;
  const incrementValid = isFiniteNumber(increment) && increment > 0;

  if (mode !== "fixed-daily-change" && mode !== "target-date") {
    addError("mode", "invalid-mode", "Choose a supported calculation mode.");
  }
  if (direction !== "increase" && direction !== "decrease") {
    addError("direction", "invalid-direction", "Choose increase or decrease.");
  }
  if (!startDateValid) {
    addError("startDate", "invalid-date", "Enter a valid start date in YYYY-MM-DD format.");
  }
  if (!startQuantityValid) {
    addError("startQuantity", "invalid-quantity", "Starting quantity must be a finite number greater than or equal to zero.");
  }
  if (!incrementValid) {
    addError("quantityIncrement", "invalid-increment", "Permitted quantity increment must be a finite number greater than zero.");
  }
  if (input.clinicianApproved !== true) {
    addError("clinicianApproved", "approval-required", "Confirm that a healthcare professional prescribed or approved these parameters.");
  }

  const startUnits = startQuantityValid && incrementValid
    ? alignedUnits(startQuantity, increment)
    : null;
  if (startQuantityValid && incrementValid && startUnits === null) {
    addError("startQuantity", "quantity-not-aligned", "Starting quantity must be an exact multiple of the permitted increment.");
  }

  if (mode === "fixed-daily-change") {
    const dailyChange = input.dailyChange;
    const endQuantity = input.endQuantity;
    const dailyChangeValid = isFiniteNumber(dailyChange) && dailyChange > 0;
    const endQuantityValid = isFiniteNumber(endQuantity) && endQuantity >= 0;

    if (!dailyChangeValid) {
      addError("dailyChange", "invalid-daily-change", "Daily change must be a finite number greater than zero.");
    }
    if (!endQuantityValid) {
      addError("endQuantity", "invalid-end-quantity", "Enter an explicit finite end quantity greater than or equal to zero.");
    }

    const dailyChangeUnits = dailyChangeValid && incrementValid
      ? alignedUnits(dailyChange, increment)
      : null;
    if (dailyChangeValid && incrementValid && dailyChangeUnits === null) {
      addError("dailyChange", "quantity-not-aligned", "Daily change must be an exact multiple of the permitted increment.");
    }

    const endUnits = endQuantityValid && incrementValid
      ? alignedUnits(endQuantity, increment)
      : null;
    if (endQuantityValid && incrementValid && endUnits === null) {
      addError("endQuantity", "quantity-not-aligned", "End quantity must be an exact multiple of the permitted increment.");
    }

    if (direction === "increase" && startQuantityValid && endQuantityValid && endQuantity < startQuantity) {
      addError("endQuantity", "direction-mismatch", "For an increase, end quantity must be greater than or equal to starting quantity.");
    }
    if (direction === "decrease" && startQuantityValid && endQuantityValid && endQuantity > startQuantity) {
      addError("endQuantity", "direction-mismatch", "For a decrease, end quantity must be less than or equal to starting quantity.");
    }

    if (startUnits !== null && endUnits !== null && dailyChangeUnits !== null) {
      const distance = endUnits >= startUnits ? endUnits - startUnits : startUnits - endUnits;
      if (distance % dailyChangeUnits !== 0n) {
        if (direction === "decrease" && endUnits === 0n) {
          addError("endQuantity", "would-cross-below-zero", "Repeated equal daily changes would pass below zero without reaching zero; correct the clinician-approved inputs.");
        } else {
          addError("endQuantity", "unreachable-end-quantity", "End quantity cannot be reached using repeated equal daily changes; no final adjustment is applied.");
        }
      } else {
        const scheduleDays = distance / dailyChangeUnits + 1n;
        if (scheduleDays > BigInt(maxDays)) {
          addError("endQuantity", "schedule-too-long", `Schedule exceeds the maximum length of ${maxDays} days.`);
        } else if (startDateValid) {
          const endDate = addCalendarDays(startDate, Number(scheduleDays - 1n));
          if (!isIsoCalendarDate(endDate)) {
            addError("endQuantity", "date-range-overflow", "The schedule would extend beyond the supported YYYY-MM-DD calendar dates.");
          }
        }
      }
    }
  }

  if (mode === "target-date") {
    const targetDate = input.targetDate;
    const targetQuantity = input.targetQuantity;
    const targetDateValid = typeof targetDate === "string" && isIsoCalendarDate(targetDate);
    const targetQuantityValid = isFiniteNumber(targetQuantity) && targetQuantity >= 0;

    if (!targetDateValid) {
      addError("targetDate", "invalid-date", "Enter a valid target date in YYYY-MM-DD format.");
    }
    if (!targetQuantityValid) {
      addError("targetQuantity", "invalid-quantity", "Target quantity must be a finite number greater than or equal to zero.");
    }

    const targetUnits = targetQuantityValid && incrementValid
      ? alignedUnits(targetQuantity, increment)
      : null;
    if (targetQuantityValid && incrementValid && targetUnits === null) {
      addError("targetQuantity", "quantity-not-aligned", "Target quantity must be an exact multiple of the permitted increment.");
    }

    if (startDateValid && targetDateValid) {
      const dayCount = differenceInCalendarDays(startDate, targetDate);
      if (dayCount <= 0) {
        addError("targetDate", "target-date-not-after-start", "Target date must be after the start date.");
      } else {
        const scheduleDays = BigInt(dayCount) + 1n;
        if (scheduleDays > BigInt(maxDays)) {
          addError("targetDate", "schedule-too-long", `Schedule exceeds the maximum length of ${maxDays} days.`);
        }

        if (startUnits !== null && targetUnits !== null && direction === "increase" && targetQuantityValid && startQuantityValid && targetQuantity < startQuantity) {
          addError("targetQuantity", "direction-mismatch", "For an increase, target quantity must be greater than or equal to starting quantity.");
        }
        if (startUnits !== null && targetUnits !== null && direction === "decrease" && targetQuantityValid && startQuantityValid && targetQuantity > startQuantity) {
          addError("targetQuantity", "direction-mismatch", "For a decrease, target quantity must be less than or equal to starting quantity.");
        }

        if (startUnits !== null && targetUnits !== null && dayCount > 0) {
          const unitDistance = targetUnits >= startUnits ? targetUnits - startUnits : startUnits - targetUnits;
          if (unitDistance % BigInt(dayCount) !== 0n) {
            addError("targetQuantity", "inexact-progression", "The endpoints cannot form an exact linear progression in the permitted increment; no rounding is applied.");
          }
        }
      }
    }
  }

  return errors;
}
