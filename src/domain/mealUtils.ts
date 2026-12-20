import type { DoseFrequency, Meal } from "./scheduleTypes";

export const mealOrder: readonly Meal[] = ["breakfast", "lunch", "dinner"];

export const mealLabels: Record<Meal, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};

export function getActiveMeals(
  dosesPerDay: number,
  singleDailyMeal: Meal,
): Meal[] {
  if (dosesPerDay === 1) return [singleDailyMeal];
  if (dosesPerDay === 2) return ["breakfast", "dinner"];
  if (dosesPerDay === 3) return [...mealOrder];
  return [];
}

export function isMeal(value: unknown): value is Meal {
  return value === "breakfast" || value === "lunch" || value === "dinner";
}

export function isDoseFrequency(value: unknown): value is DoseFrequency {
  return value === 1 || value === 2 || value === 3;
}
