import { addCalendarDays, differenceInCalendarDays } from "../utils/dateUtils";
import { quantityFromIncrementUnits, toIncrementUnits } from "./quantityMath";
import { validateScheduleInput } from "./scheduleValidator";
import type {
  ScheduleCalculationResult,
  ScheduleDay,
  ScheduleInput,
  ScheduleOptions,
  ScheduleResult,
} from "./scheduleTypes";

function buildResult(
  days: ScheduleDay[],
  startQuantity: number,
  endQuantity: number,
  startDate: string,
  endDate: string,
): ScheduleResult {
  return { days, startQuantity, endQuantity, startDate, endDate };
}

function calculateFixedDailyChange(input: Extract<ScheduleInput, { mode: "fixed-daily-change" }>): ScheduleResult {
  const startUnits = toIncrementUnits(input.startQuantity, input.quantityIncrement);
  const endUnits = toIncrementUnits(input.endQuantity, input.quantityIncrement);
  const changeUnits = toIncrementUnits(input.dailyChange, input.quantityIncrement);

  if (startUnits === null || endUnits === null || changeUnits === null) {
    throw new Error("Validated quantity parameters could not be converted to increment units.");
  }

  const signedChange = input.direction === "increase" ? changeUnits : -changeUnits;
  const days: ScheduleDay[] = [];
  const stepCount = Number((endUnits - startUnits) / signedChange);

  for (let step = 0; step <= stepCount; step += 1) {
    const quantity = quantityFromIncrementUnits(startUnits + BigInt(step) * signedChange, input.quantityIncrement);
    if (quantity === null) {
      throw new Error("Calculated quantity cannot be represented as a finite number.");
    }
    const date = addCalendarDays(input.startDate, step);
    days.push({
      date,
      quantity,
      isStartDay: step === 0,
      isTargetDay: step === stepCount,
    });
  }

  return buildResult(days, input.startQuantity, input.endQuantity, input.startDate, days.at(-1)!.date);
}

function calculateTargetDate(input: Extract<ScheduleInput, { mode: "target-date" }>): ScheduleResult {
  const startUnits = toIncrementUnits(input.startQuantity, input.quantityIncrement);
  const targetUnits = toIncrementUnits(input.targetQuantity, input.quantityIncrement);
  const dayCount = differenceInCalendarDays(input.startDate, input.targetDate);

  if (startUnits === null || targetUnits === null) {
    throw new Error("Validated quantity parameters could not be converted to increment units.");
  }

  const unitChangePerDay = (targetUnits - startUnits) / BigInt(dayCount);
  const days: ScheduleDay[] = [];

  for (let offset = 0; offset <= dayCount; offset += 1) {
    const units = startUnits + BigInt(offset) * unitChangePerDay;
    const quantity = quantityFromIncrementUnits(units, input.quantityIncrement);
    if (quantity === null) {
      throw new Error("Calculated quantity cannot be represented as a finite number.");
    }
    days.push({
      date: addCalendarDays(input.startDate, offset),
      quantity,
      isStartDay: offset === 0,
      isTargetDay: offset === dayCount,
    });
  }

  return buildResult(days, input.startQuantity, input.targetQuantity, input.startDate, input.targetDate);
}

export function calculateSchedule(
  input: unknown,
  options: ScheduleOptions = {},
): ScheduleCalculationResult {
  const errors = validateScheduleInput(input, options);
  if (errors.length > 0) return { ok: false, errors };

  const scheduleInput = input as ScheduleInput;
  const schedule = scheduleInput.mode === "fixed-daily-change"
    ? calculateFixedDailyChange(scheduleInput)
    : calculateTargetDate(scheduleInput);

  return { ok: true, schedule };
}
