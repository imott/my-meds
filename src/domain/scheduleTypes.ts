export type Meal = "breakfast" | "lunch" | "dinner";
export type DoseFrequency = 1 | 2 | 3;
export type SchedulePlan =
  | "increase"
  | "increase-until-date"
  | "decrease"
  | "increase-hold-decrease";
export type SchedulePhase = "start" | "increase" | "hold" | "decrease";

export type MealDoses = Record<Meal, number>;

export interface ScheduleChangeInput {
  everyDays: number;
  amount: number;
  startMeal: Meal;
}

export interface SchedulePhaseInput extends ScheduleChangeInput {
  targetTotal: number;
}

interface CommonScheduleInput {
  startDate: string;
  dosesPerDay: DoseFrequency;
  singleDailyMeal: Meal;
  startingDoses: MealDoses;
  quantityIncrement: number;
}

export type ScheduleInput = CommonScheduleInput &
  (
    | {
        plan: "increase";
        increase: SchedulePhaseInput;
      }
    | {
        plan: "increase-until-date";
        increase: ScheduleChangeInput;
        increaseEndDate: string;
      }
    | {
        plan: "decrease";
        decrease: SchedulePhaseInput;
      }
    | {
        plan: "increase-hold-decrease";
        increase: SchedulePhaseInput;
        holdDays: number;
        decrease: SchedulePhaseInput;
      }
  );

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
