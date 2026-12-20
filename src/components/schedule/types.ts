import type { Meal } from "../../domain/scheduleTypes";

export interface ScheduleSetupValues {
  startDate: string;
  meals: Meal[];
  startingDoses: Record<Meal, string>;
  quantityIncrement: string;
  increaseEnabled: boolean;
  increaseEndpoint: "target" | "date";
  increaseEveryDays: string;
  increaseAmount: string;
  increaseTargetTotal: string;
  increaseEndDate: string;
  increaseStartMeal: Meal;
  decreaseEnabled: boolean;
  decreaseEndpoint: "target" | "date";
  decreaseEveryDays: string;
  decreaseAmount: string;
  decreaseTargetTotal: string;
  decreaseEndDate: string;
  decreaseStartMeal: Meal;
  holdDays: string;
}

export interface DoseAtMeal {
  meal: Meal;
  quantity: string;
}

export interface SchedulePhasePresentation {
  everyDays: string;
  amount: string;
  targetTotal?: string;
  endDate?: string;
  startMeal: Meal;
}

export interface ScheduleDayPresentation {
  date: string;
  doses: DoseAtMeal[];
  totalQuantity: string;
  phase: string;
  isStartDay: boolean;
  isPeakDay: boolean;
  isEndDay: boolean;
}

export interface SchedulePresentation {
  planLabel: string;
  startDate: string;
  endDate: string;
  meals: Meal[];
  quantityIncrement: string;
  startQuantity: string;
  endQuantity: string;
  startingDoses: DoseAtMeal[];
  endingDoses: DoseAtMeal[];
  peakDate?: string;
  peakQuantity?: string;
  peakDoses?: DoseAtMeal[];
  increase?: SchedulePhasePresentation;
  holdDays?: number;
  decrease?: SchedulePhasePresentation;
  days: ScheduleDayPresentation[];
}
