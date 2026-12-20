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

function getTargetSteps(
  currentTotalUnits: bigint,
  phase: SchedulePhaseInput & { endpoint: "target" },
  increment: number,
  direction: "increase" | "decrease",
): PhaseSteps {
  const amountUnits = toIncrementUnits(phase.amount, increment);
  const targetUnits = toIncrementUnits(phase.targetTotal, increment);
  if (amountUnits === null || targetUnits === null) {
    throw new Error("Validated phase values could not be converted to dose units.");
  }
  const distance =
    direction === "increase"
      ? targetUnits - currentTotalUnits
      : currentTotalUnits - targetUnits;
  if (distance <= 0n || distance % amountUnits !== 0n) {
    throw new Error("Validated phase target is not exactly reachable.");
  }
  return { amountUnits, steps: distance / amountUnits };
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
    if (orderedMeals.length === 0) return cursor;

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
      throw new Error("Validated starting dose could not be converted to dose units.");
    }
    units[meal] = mealUnits;
  }
  return units;
}

function getDateOffset(startDate: string, endDate: string): number {
  return differenceInCalendarDays(startDate, endDate);
}

function buildSchedule(input: ScheduleInput): ScheduleResult {
  const activeMeals = getActiveMeals(input.meals);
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

  function runPhase(
    phase: SchedulePhaseInput,
    direction: "increase" | "decrease",
    phaseStartOffset: number,
    isPeakPhase: boolean,
    isFinalPhase: boolean,
  ): number {
    const cursorStart = activeMeals.indexOf(phase.startMeal);
    if (cursorStart < 0) {
      throw new Error("Validated phase meal is not active.");
    }
    const currentTotalUnits = getTotalUnits(currentUnits);
    const targetSteps =
      phase.endpoint === "target"
        ? getTargetSteps(currentTotalUnits, phase, input.quantityIncrement, direction)
        : null;
    const amountUnits =
      targetSteps?.amountUnits ??
      toIncrementUnits(phase.amount, input.quantityIncrement);
    if (amountUnits === null) {
      throw new Error("Validated phase amount could not be converted to dose units.");
    }
    const endOffset =
      phase.endpoint === "target"
        ? phaseStartOffset + Number(targetSteps!.steps) * phase.everyDays
        : getDateOffset(input.startDate, phase.endDate);
    const changeCount =
      phase.endpoint === "target"
        ? targetSteps!.steps
        : BigInt(Math.floor((endOffset - phaseStartOffset) / phase.everyDays));
    let cursor = cursorStart;

    for (let step = 1n; step <= changeCount; step += 1n) {
      const nextUnits = cloneUnits(currentUnits);
      let stepAmount = amountUnits;
      if (direction === "decrease" && phase.endpoint === "date") {
        const remainingUnits = getTotalUnits(nextUnits);
        stepAmount = amountUnits < remainingUnits ? amountUnits : remainingUnits;
      }
      cursor = applyChangeUnits(
        nextUnits,
        stepAmount,
        activeMeals,
        cursor,
        direction,
      );
      const offset = phaseStartOffset + Number(step) * phase.everyDays;
      const isLastChange = step === changeCount;
      appendChange(
        offset,
        nextUnits,
        direction,
        {
          ...(isPeakPhase && isLastChange ? { isPeakDay: true } : {}),
          ...(isFinalPhase && phase.endpoint === "target" && isLastChange
            ? { isEndDay: true }
            : {}),
        },
      );
    }

    if (phase.endpoint === "date") {
      for (
        let holdOffset = currentOffset + 1;
        holdOffset < endOffset;
        holdOffset += 1
      ) {
        pushDay(holdOffset, "hold");
      }
      if (currentOffset < endOffset) {
        currentOffset = endOffset;
        pushDay(endOffset, "hold", {
          ...(isPeakPhase ? { isPeakDay: true } : {}),
          ...(isFinalPhase ? { isEndDay: true } : {}),
        });
      } else {
        const lastDay = days.at(-1);
        if (lastDay && isPeakPhase) lastDay.isPeakDay = true;
        if (lastDay && isFinalPhase) lastDay.isEndDay = true;
      }
      return endOffset;
    }

    return endOffset;
  }

  pushDay(0, "start", { isStartDay: true });

  let peakDate: string | undefined;
  let peakDoses: MealDoses | undefined;
  let peakQuantity: number | undefined;

  if (input.increase) {
    const increaseEndOffset = runPhase(
      input.increase,
      "increase",
      0,
      input.increase.endpoint === "target" || Boolean(input.decrease),
      !input.decrease,
    );
    if (input.increase.endpoint === "target" || input.decrease) {
      const peakDay = days.at(-1);
      if (peakDay) {
        peakDate = peakDay.date;
        peakDoses = peakDay.doses;
        peakQuantity = peakDay.totalQuantity;
      }
    }

    if (input.decrease) {
      const holdDays = input.holdDays ?? 0;
      const holdEndOffset = currentOffset + holdDays;
      for (
        let offset = currentOffset + 1;
        offset <= holdEndOffset;
        offset += 1
      ) {
        pushDay(offset, "hold");
        currentOffset = offset;
      }
      const decreaseStartOffset = increaseEndOffset + holdDays;
      runPhase(
        input.decrease,
        "decrease",
        decreaseStartOffset,
        false,
        true,
      );
    }
  } else if (input.decrease) {
    runPhase(input.decrease, "decrease", 0, false, true);
  }

  if (input.increase && !input.decrease && input.increase.endpoint === "date") {
    const lastDay = days.at(-1);
    if (lastDay) lastDay.isEndDay = true;
  }

  const startDay = days[0];
  const endDay = days.at(-1);
  if (!startDay || !endDay) {
    throw new Error("Validated schedule produced no dates.");
  }
  endDay.isEndDay = true;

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
