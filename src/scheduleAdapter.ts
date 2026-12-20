import { getActiveMeals } from "./domain/mealUtils";
import type {
  DoseFrequency,
  Meal,
  MealDoses,
  ScheduleChangeInput,
  ScheduleInput,
  SchedulePhaseInput,
  ScheduleResult,
} from "./domain/scheduleTypes";
import type {
  DoseAtMeal,
  ScheduleDayPresentation,
  SchedulePhasePresentation,
  SchedulePresentation,
  ScheduleSetupValues,
} from "./components/schedule/types";

function parseQuantity(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

function formatQuantity(value: number): string {
  return String(value);
}

function toDoseFrequency(value: ScheduleSetupValues["dosesPerDay"]): DoseFrequency {
  if (value === "1") return 1;
  if (value === "2") return 2;
  return 3;
}

function toStartingDoses(
  values: ScheduleSetupValues,
  activeMeals: Meal[],
): MealDoses {
  const doses: MealDoses = { breakfast: 0, lunch: 0, dinner: 0 };
  for (const meal of activeMeals) {
    doses[meal] = parseQuantity(values.startingDoses[meal]);
  }
  return doses;
}

function toPhaseInput(
  everyDays: string,
  amount: string,
  targetTotal: string,
  startMeal: Meal,
): SchedulePhaseInput {
  return {
    everyDays: parseQuantity(everyDays),
    amount: parseQuantity(amount),
    targetTotal: parseQuantity(targetTotal),
    startMeal,
  };
}

function toChangeInput(
  everyDays: string,
  amount: string,
  startMeal: Meal,
): ScheduleChangeInput {
  return {
    everyDays: parseQuantity(everyDays),
    amount: parseQuantity(amount),
    startMeal,
  };
}

export function toScheduleInput(values: ScheduleSetupValues): ScheduleInput {
  const dosesPerDay = toDoseFrequency(values.dosesPerDay);
  const activeMeals = getActiveMeals(dosesPerDay, values.singleDailyMeal);
  const common = {
    startDate: values.startDate,
    dosesPerDay,
    singleDailyMeal: values.singleDailyMeal,
    startingDoses: toStartingDoses(values, activeMeals),
    quantityIncrement: parseQuantity(values.quantityIncrement),
  };

  if (values.plan === "increase-until-date") {
    return {
      ...common,
      plan: values.plan,
      increase: toChangeInput(
        values.increaseEveryDays,
        values.increaseAmount,
        values.increaseStartMeal,
      ),
      increaseEndDate: values.increaseEndDate,
    };
  }

  if (values.plan === "increase") {
    return {
      ...common,
      plan: values.plan,
      increase: toPhaseInput(
        values.increaseEveryDays,
        values.increaseAmount,
        values.increaseTargetTotal,
        values.increaseStartMeal,
      ),
    };
  }

  if (values.plan === "decrease") {
    return {
      ...common,
      plan: values.plan,
      decrease: toPhaseInput(
        values.decreaseEveryDays,
        values.decreaseAmount,
        values.decreaseTargetTotal,
        values.decreaseStartMeal,
      ),
    };
  }

  return {
    ...common,
    plan: values.plan,
    increase: toPhaseInput(
      values.increaseEveryDays,
      values.increaseAmount,
      values.increaseTargetTotal,
      values.increaseStartMeal,
    ),
    holdDays: parseQuantity(values.holdDays),
    decrease: toPhaseInput(
      values.decreaseEveryDays,
      values.decreaseAmount,
      values.decreaseTargetTotal,
      values.decreaseStartMeal,
    ),
  };
}

function toMealList(
  doses: MealDoses,
  activeMeals: Meal[],
): DoseAtMeal[] {
  return activeMeals
    .filter((meal) => doses[meal] > 0)
    .map((meal) => ({
      meal,
      quantity: formatQuantity(doses[meal]),
    }));
}

function toPhasePresentation(
  phase: SchedulePhaseInput,
): SchedulePhasePresentation {
  return {
    everyDays: String(phase.everyDays),
    amount: formatQuantity(phase.amount),
    targetTotal: formatQuantity(phase.targetTotal),
    startMeal: phase.startMeal,
  };
}

function toChangePresentation(
  phase: ScheduleChangeInput,
  endDate: string,
): SchedulePhasePresentation {
  return {
    everyDays: String(phase.everyDays),
    amount: formatQuantity(phase.amount),
    endDate,
    startMeal: phase.startMeal,
  };
}

function getPlanLabel(input: ScheduleInput): string {
  if (input.plan === "increase") return "Increase to target";
  if (input.plan === "increase-until-date") return "Increase through a date";
  if (input.plan === "decrease") return "Decrease to target";
  return "Increase, hold, then decrease";
}

export function toSchedulePresentation(
  input: ScheduleInput,
  result: ScheduleResult,
): SchedulePresentation {
  const activeMeals = getActiveMeals(
    input.dosesPerDay,
    input.singleDailyMeal,
  );
  const days: ScheduleDayPresentation[] = result.days.map((day) => ({
    date: day.date,
    doses: toMealList(day.doses, activeMeals),
    totalQuantity: formatQuantity(day.totalQuantity),
    phase: day.phase,
    isStartDay: day.isStartDay,
    isPeakDay: day.isPeakDay,
    isEndDay: day.isEndDay,
  }));
  const increase =
    input.plan === "increase-until-date"
      ? toChangePresentation(input.increase, input.increaseEndDate)
      : input.plan === "increase" || input.plan === "increase-hold-decrease"
        ? toPhasePresentation(input.increase)
        : undefined;
  const decrease =
    input.plan === "decrease" || input.plan === "increase-hold-decrease"
      ? toPhasePresentation(input.decrease)
      : undefined;

  return {
    plan: input.plan,
    planLabel: getPlanLabel(input),
    startDate: result.startDate,
    endDate: result.endDate,
    dosesPerDay: input.dosesPerDay,
    quantityIncrement: formatQuantity(input.quantityIncrement),
    startQuantity: formatQuantity(result.startQuantity),
    endQuantity: formatQuantity(result.endQuantity),
    startingDoses: toMealList(result.startingDoses, activeMeals),
    endingDoses: toMealList(result.endingDoses, activeMeals),
    ...(result.peakDate ? { peakDate: result.peakDate } : {}),
    ...(result.peakQuantity !== undefined
      ? { peakQuantity: formatQuantity(result.peakQuantity) }
      : {}),
    ...(result.peakDoses
      ? { peakDoses: toMealList(result.peakDoses, activeMeals) }
      : {}),
    ...(increase ? { increase } : {}),
    ...(input.plan === "increase-hold-decrease"
      ? { holdDays: input.holdDays }
      : {}),
    ...(decrease ? { decrease } : {}),
    days,
  };
}
