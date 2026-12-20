import {
  addCalendarDays,
  differenceInCalendarDays,
} from "../utils/dateUtils";
import { getActiveMeals } from "./mealUtils";
import {
  quantityFromIncrementUnits,
  toIncrementUnits,
} from "./quantityMath";
import { validateScheduleInput } from "./scheduleValidator";
import type {
  Meal,
  MealDoses,
  ScheduleCalculationResult,
  ScheduleDay,
  ScheduleInput,
  ScheduleOptions,
  SchedulePhase,
  SchedulePhaseInput,
  ScheduleResult,
} from "./scheduleTypes";

type MealDoseUnits = Record<Meal, bigint>;

interface PhaseSteps {
  amountUnits: bigint;
  steps: bigint;
}

function cloneUnits(doses: MealDoseUnits): MealDoseUnits {
  return { ...doses };
}

function getTotalUnits(doses: MealDoseUnits): bigint {
  return doses.breakfast + doses.lunch + doses.dinner;
}

function toDoseAmounts(doses: MealDoseUnits, increment: number): MealDoses {
  const amounts = {
    breakfast: quantityFromIncrementUnits(doses.breakfast, increment),
    lunch: quantityFromIncrementUnits(doses.lunch, increment),
    dinner: quantityFromIncrementUnits(doses.dinner, increment),
  };
  if (
    amounts.breakfast === null ||
    amounts.lunch === null ||
    amounts.dinner === null
  ) {
    throw new Error("Validated dose values could not be represented.");
  }
  return {
    breakfast: amounts.breakfast,
    lunch: amounts.lunch,
    dinner: amounts.dinner,
  };
}

function getPhaseSteps(
  currentTotalUnits: bigint,
  phase: SchedulePhaseInput,
  increment: number,
  direction: "increase" | "decrease",
): PhaseSteps {
  const amountUnits = toIncrementUnits(phase.amount, increment);
  const targetUnits = toIncrementUnits(phase.targetTotal, increment);
  if (amountUnits === null || targetUnits === null) {
    throw new Error("Validated phase values could not be converted to increment units.");
  }
  const distance =
    direction === "increase"
      ? targetUnits - currentTotalUnits
      : currentTotalUnits - targetUnits;
  if (distance <= 0n || distance % amountUnits !== 0n) {
    throw new Error("Validated phase target is not exactly reachable.");
  }
  return {
    amountUnits,
    steps: distance / amountUnits,
  };
}

function applyChangeUnits(
  doses: MealDoseUnits,
  amountUnits: bigint,
  activeMeals: Meal[],
  cursor: number,
  direction: "increase" | "decrease",
): number {
  if (direction === "increase") {
    const mealCount = BigInt(activeMeals.length);
    const fullRounds = amountUnits / mealCount;
    const remainder = Number(amountUnits % mealCount);
    for (const meal of activeMeals) doses[meal] += fullRounds;
    for (let unit = 0; unit < remainder; unit += 1) {
      const meal = activeMeals[cursor];
      doses[meal] += 1n;
      cursor = (cursor + 1) % activeMeals.length;
    }
    return cursor;
  }

  let remaining = amountUnits;
  while (remaining > 0n) {
    const orderedMeals = activeMeals
      .map((_, offset) => (cursor + offset) % activeMeals.length)
      .map((index) => ({ index, meal: activeMeals[index] }))
      .filter(({ meal }) => doses[meal] > 0n);
    if (orderedMeals.length === 0) {
      throw new Error("Validated decrease would remove more pills than the active meals contain.");
    }

    const mealCount = BigInt(orderedMeals.length);
    const fullRounds = remaining / mealCount;
    if (fullRounds > 0n) {
      const smallestDose = orderedMeals.reduce(
        (smallest, { meal }) =>
          doses[meal] < smallest ? doses[meal] : smallest,
        doses[orderedMeals[0].meal],
      );
      const roundsToApply =
        fullRounds < smallestDose ? fullRounds : smallestDose;
      for (const { meal } of orderedMeals) {
        doses[meal] -= roundsToApply;
      }
      remaining -= roundsToApply * mealCount;
      cursor = orderedMeals[0].index;
      continue;
    }

    const unitsToApply = Number(remaining);
    for (let unit = 0; unit < unitsToApply; unit += 1) {
      const { index, meal } = orderedMeals[unit];
      doses[meal] -= 1n;
      cursor = (index + 1) % activeMeals.length;
    }
    remaining = 0n;
  }
  return cursor;
}

function getInitialDoseUnits(
  input: ScheduleInput,
  activeMeals: Meal[],
): MealDoseUnits {
  const units: MealDoseUnits = {
    breakfast: 0n,
    lunch: 0n,
    dinner: 0n,
  };
  for (const meal of activeMeals) {
    const mealUnits = toIncrementUnits(
      input.startingDoses[meal],
      input.quantityIncrement,
    );
    if (mealUnits === null) {
      throw new Error("Validated starting dose could not be converted to increment units.");
    }
    units[meal] = mealUnits;
  }
  return units;
}

function buildSchedule(input: ScheduleInput): ScheduleResult {
  const activeMeals = getActiveMeals(
    input.dosesPerDay,
    input.singleDailyMeal,
  );
  const startUnits = getInitialDoseUnits(input, activeMeals);
  const startTotalUnits = getTotalUnits(startUnits);
  const startQuantity = quantityFromIncrementUnits(
    startTotalUnits,
    input.quantityIncrement,
  );
  if (startQuantity === null) {
    throw new Error("Validated starting total could not be represented.");
  }

  const days: ScheduleDay[] = [];
  let currentUnits = cloneUnits(startUnits);
  let currentOffset = 0;

  function pushDay(
    offset: number,
    phase: SchedulePhase,
    flags: Partial<Pick<ScheduleDay, "isStartDay" | "isPeakDay" | "isEndDay">> = {},
  ) {
    const total = quantityFromIncrementUnits(
      getTotalUnits(currentUnits),
      input.quantityIncrement,
    );
    if (total === null) {
      throw new Error("Calculated daily total could not be represented.");
    }
    days.push({
      date: addCalendarDays(input.startDate, offset),
      doses: toDoseAmounts(currentUnits, input.quantityIncrement),
      totalQuantity: total,
      phase,
      isStartDay: flags.isStartDay ?? false,
      isPeakDay: flags.isPeakDay ?? false,
      isEndDay: flags.isEndDay ?? false,
    });
  }

  function appendChange(
    offset: number,
    nextUnits: MealDoseUnits,
    phase: SchedulePhase,
    flags: Partial<Pick<ScheduleDay, "isPeakDay" | "isEndDay">> = {},
  ) {
    for (let holdOffset = currentOffset + 1; holdOffset < offset; holdOffset += 1) {
      pushDay(holdOffset, "hold");
    }
    currentUnits = cloneUnits(nextUnits);
    currentOffset = offset;
    pushDay(offset, phase, flags);
  }

  pushDay(0, "start", { isStartDay: true });

  let peakDate: string | undefined;
  let peakDoses: MealDoses | undefined;
  let peakQuantity: number | undefined;

  if (input.plan === "increase-until-date") {
    const amountUnits = toIncrementUnits(
      input.increase.amount,
      input.quantityIncrement,
    );
    if (amountUnits === null) {
      throw new Error("Validated increase amount could not be converted to increment units.");
    }
    let cursor = activeMeals.indexOf(input.increase.startMeal);
    if (cursor < 0) {
      throw new Error("Validated increase meal is not active.");
    }
    const endOffset = differenceInCalendarDays(
      input.startDate,
      input.increaseEndDate,
    );
    const steps = BigInt(
      Math.floor(endOffset / input.increase.everyDays),
    );
    for (let step = 1n; step <= steps; step += 1n) {
      const nextUnits = cloneUnits(currentUnits);
      cursor = applyChangeUnits(
        nextUnits,
        amountUnits,
        activeMeals,
        cursor,
        "increase",
      );
      const offset = Number(step) * input.increase.everyDays;
      appendChange(offset, nextUnits, "increase");
    }

    for (let holdOffset = currentOffset + 1; holdOffset < endOffset; holdOffset += 1) {
      pushDay(holdOffset, "hold");
    }
    if (currentOffset < endOffset) {
      currentOffset = endOffset;
      pushDay(endOffset, "hold", { isEndDay: true });
    } else {
      days[days.length - 1].isEndDay = true;
    }
  } else if (
    input.plan === "increase" ||
    input.plan === "increase-hold-decrease"
  ) {
    const increase = getPhaseSteps(
      startTotalUnits,
      input.increase,
      input.quantityIncrement,
      "increase",
    );
    let cursor = activeMeals.indexOf(input.increase.startMeal);
    if (cursor < 0) {
      throw new Error("Validated increase meal is not active.");
    }
    for (let step = 1n; step <= increase.steps; step += 1n) {
      const nextUnits = cloneUnits(currentUnits);
      cursor = applyChangeUnits(
        nextUnits,
        increase.amountUnits,
        activeMeals,
        cursor,
        "increase",
      );
      const isPeak = step === increase.steps;
      const offset = Number(step) * input.increase.everyDays;
      appendChange(
        offset,
        nextUnits,
        "increase",
        isPeak ? { isPeakDay: true } : {},
      );
      if (isPeak) {
        peakDate = days.at(-1)!.date;
        peakDoses = toDoseAmounts(currentUnits, input.quantityIncrement);
        peakQuantity = quantityFromIncrementUnits(
          getTotalUnits(currentUnits),
          input.quantityIncrement,
        )!;
      }
    }
  }

  if (input.plan === "decrease" || input.plan === "increase-hold-decrease") {
    const baseUnits =
      input.plan === "decrease" ? startTotalUnits : getTotalUnits(currentUnits);
    const decrease = getPhaseSteps(
      baseUnits,
      input.decrease,
      input.quantityIncrement,
      "decrease",
    );
    let cursor = activeMeals.indexOf(input.decrease.startMeal);
    if (cursor < 0) {
      throw new Error("Validated decrease meal is not active.");
    }

    let changeOffset =
      input.plan === "decrease"
        ? input.decrease.everyDays
        : currentOffset + input.holdDays;
    for (let step = 1n; step <= decrease.steps; step += 1n) {
      const nextUnits = cloneUnits(currentUnits);
      cursor = applyChangeUnits(
        nextUnits,
        decrease.amountUnits,
        activeMeals,
        cursor,
        "decrease",
      );
      const isEnd = step === decrease.steps;
      appendChange(
        changeOffset,
        nextUnits,
        "decrease",
        isEnd ? { isEndDay: true } : {},
      );
      changeOffset += input.decrease.everyDays;
    }
  }

  if (input.plan === "increase" && days.length > 0) {
    days[days.length - 1].isEndDay = true;
  }

  const startDay = days[0];
  const endDay = days.at(-1);
  if (!startDay || !endDay) {
    throw new Error("Validated schedule produced no dates.");
  }

  return {
    days,
    startDate: startDay.date,
    endDate: endDay.date,
    startingDoses: startDay.doses,
    endingDoses: endDay.doses,
    startQuantity: startDay.totalQuantity,
    endQuantity: endDay.totalQuantity,
    ...(peakDate && peakDoses && peakQuantity !== undefined
      ? { peakDate, peakDoses, peakQuantity }
      : {}),
  };
}

export function calculateSchedule(
  input: unknown,
  options: ScheduleOptions = {},
): ScheduleCalculationResult {
  const errors = validateScheduleInput(input, options);
  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    schedule: buildSchedule(input as ScheduleInput),
  };
}
