import type { Meal } from "./scheduleTypes";

export const mealOrder: readonly Meal[] = ["breakfast", "lunch", "dinner"];

export const mealLabels: Record<Meal, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};

export function getActiveMeals(meals: readonly Meal[]): Meal[] {
  return mealOrder.filter((meal) => meals.includes(meal));
}

export function isMeal(value: unknown): value is Meal {
  return value === "breakfast" || value === "lunch" || value === "dinner";
}
