export type Meal = "breakfast" | "lunch" | "dinner";
export type SchedulePhase = "start" | "increase" | "hold" | "decrease";

export type MealDoses = Record<Meal, number>;

export interface ScheduleChangeInput {
  everyDays: number;
  amount: number;
  startMeal: Meal;
}

export type SchedulePhaseInput = ScheduleChangeInput &
  (
    | { endpoint: "target"; targetTotal: number }
    | { endpoint: "date"; endDate: string }
  );

export interface ScheduleInput {
  startDate: string;
  meals: Meal[];
  startingDoses: MealDoses;
  quantityIncrement: number;
  increase?: SchedulePhaseInput;
  decrease?: SchedulePhaseInput;
  holdDays?: number;
}

export interface ScheduleDay {
  date: string;
  doses: MealDoses;
  totalQuantity: number;
  phase: SchedulePhase;
  isStartDay: boolean;
  isPeakDay: boolean;
  isEndDay: boolean;
}

export interface ScheduleResult {
  days: ScheduleDay[];
  startDate: string;
  endDate: string;
  startingDoses: MealDoses;
  endingDoses: MealDoses;
  startQuantity: number;
  endQuantity: number;
  peakDate?: string;
  peakDoses?: MealDoses;
  peakQuantity?: number;
}

export interface ScheduleOptions {
  maxScheduleDays?: number;
}

export interface ScheduleValidationError {
  field: string;
  code: string;
  message: string;
}

export type ScheduleCalculationResult =
  | { ok: true; schedule: ScheduleResult }
  | { ok: false; errors: ScheduleValidationError[] };
