import type {
  DoseFrequency,
  Meal,
  SchedulePlan,
} from "../../domain/scheduleTypes";

export interface ScheduleSetupValues {
  plan: SchedulePlan;
  startDate: string;
  dosesPerDay: "1" | "2" | "3";
  singleDailyMeal: Meal;
  startingDoses: Record<Meal, string>;
  quantityIncrement: string;
  increaseEveryDays: string;
  increaseAmount: string;
  increaseTargetTotal: string;
  increaseEndDate: string;
  increaseStartMeal: Meal;
  holdDays: string;
  decreaseEveryDays: string;
  decreaseAmount: string;
  decreaseTargetTotal: string;
  decreaseStartMeal: Meal;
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
  plan: SchedulePlan;
  planLabel: string;
  startDate: string;
  endDate: string;
  dosesPerDay: DoseFrequency;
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
