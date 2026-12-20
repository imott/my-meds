import { mealLabels } from "../../domain/mealUtils";
import type { DoseAtMeal } from "./types";

export function formatPillCount(quantity: string): string {
  return `${quantity} ${quantity === "1" ? "pill" : "pills"}`;
}

export function formatDose(dose: DoseAtMeal): string {
  return `${mealLabels[dose.meal]}: ${formatPillCount(dose.quantity)}`;
}

export function formatDoses(doses: DoseAtMeal[]): string {
  return doses.length === 0
    ? "No doses scheduled"
    : doses.map(formatDose).join("; ");
}
