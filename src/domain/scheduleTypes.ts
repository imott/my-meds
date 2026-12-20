export type ScheduleDirection = "increase" | "decrease";
export type ScheduleMode = "fixed-daily-change" | "target-date";

interface CommonScheduleInput {
  direction: ScheduleDirection;
  startDate: string;
  startQuantity: number;
  quantityIncrement: number;
  clinicianApproved: boolean;
}

export interface FixedDailyChangeInput extends CommonScheduleInput {
  mode: "fixed-daily-change";
  dailyChange: number;
  endQuantity: number;
}

export interface TargetDateInput extends CommonScheduleInput {
  mode: "target-date";
  targetDate: string;
  targetQuantity: number;
}

export type ScheduleInput = FixedDailyChangeInput | TargetDateInput;

export interface ScheduleDay {
  date: string;
  quantity: number;
  isStartDay: boolean;
  isTargetDay: boolean;
}

export interface ScheduleResult {
  days: ScheduleDay[];
  startQuantity: number;
  endQuantity: number;
  startDate: string;
  endDate: string;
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
