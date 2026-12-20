import { getActiveMeals } from "./domain/mealUtils";
import { getCommonIncrement } from "./domain/quantityMath";
import type {
  Meal,
  MealDoses,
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
  values: ScheduleSetupValues,
  phase: "increase" | "decrease",
): SchedulePhaseInput {
  const endpoint = values[`${phase}Endpoint`];
  const common = {
    everyDays: parseQuantity(values[`${phase}EveryDays`]),
    amount: parseQuantity(values[`${phase}Amount`]),
    startMeal: values[`${phase}StartMeal`],
  };
  return endpoint === "target"
    ? {
        ...common,
        endpoint,
        targetTotal: parseQuantity(values[`${phase}TargetTotal`]),
      }
    : {
        ...common,
        endpoint,
        endDate: values[`${phase}EndDate`],
      };
}

export function toScheduleInput(values: ScheduleSetupValues): ScheduleInput {
  const meals = getActiveMeals(values.meals);
  const increase = values.increaseEnabled
    ? toPhaseInput(values, "increase")
    : undefined;
  const decrease = values.decreaseEnabled
    ? toPhaseInput(values, "decrease")
    : undefined;
  const quantities = [
    ...meals.map((meal) => parseQuantity(values.startingDoses[meal])),
    ...(increase
      ? [
          increase.amount,
          ...(increase.endpoint === "target" ? [increase.targetTotal] : []),
        ]
      : []),
    ...(decrease
      ? [
          decrease.amount,
          ...(decrease.endpoint === "target" ? [decrease.targetTotal] : []),
        ]
      : []),
  ].filter(Number.isFinite);

  return {
    startDate: values.startDate,
    meals,
    startingDoses: toStartingDoses(values, meals),
    quantityIncrement: getCommonIncrement(quantities) ?? 1,
    ...(increase ? { increase } : {}),
    ...(decrease ? { decrease } : {}),
    ...(increase && decrease
      ? { holdDays: parseQuantity(values.holdDays) }
      : {}),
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
    startMeal: phase.startMeal,
    ...(phase.endpoint === "target"
      ? { targetTotal: formatQuantity(phase.targetTotal) }
      : { endDate: phase.endDate }),
  };
}

function getPlanLabel(
  increase?: SchedulePhaseInput,
  decrease?: SchedulePhaseInput,
  holdDays?: number,
): string {
  if (increase && decrease) {
    return holdDays && holdDays > 0
      ? "Increase, hold, then decrease"
      : "Increase, then decrease";
  }
  if (increase) {
    return increase.endpoint === "target"
      ? "Increase to daily total"
      : "Increase through a date";
  }
  if (decrease) {
    return decrease.endpoint === "target"
      ? "Decrease to daily total"
      : "Decrease through a date";
  }
  return "No dose changes selected";
}

export function toSchedulePresentation(
  input: ScheduleInput,
  result: ScheduleResult,
): SchedulePresentation {
  const activeMeals = getActiveMeals(input.meals);
  const days: ScheduleDayPresentation[] = result.days.map((day) => ({
    date: day.date,
    doses: toMealList(day.doses, activeMeals),
    totalQuantity: formatQuantity(day.totalQuantity),
    phase: day.phase,
    isStartDay: day.isStartDay,
    isPeakDay: day.isPeakDay,
    isEndDay: day.isEndDay,
    isHoldDay: Boolean(input.increase && input.decrease) && day.phase === "hold",
  }));
  const planLabel = getPlanLabel(input.increase, input.decrease, input.holdDays);

  return {
    planLabel,
    startDate: result.startDate,
    endDate: result.endDate,
    meals: activeMeals,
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
    ...(input.increase
      ? { increase: toPhasePresentation(input.increase) }
      : {}),
    ...(input.increase && input.decrease
      ? { holdDays: input.holdDays ?? 0 }
      : {}),
    ...(input.decrease
      ? { decrease: toPhasePresentation(input.decrease) }
      : {}),
    days,
  };
}
