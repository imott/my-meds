export type ScheduleDirection = "increase" | "decrease";
export type ScheduleMode = "fixed-daily-change" | "target-date";

export interface ScheduleSetupValues {
  direction: ScheduleDirection;
  mode: ScheduleMode;
  startDate: string;
  startQuantity: string;
  quantityIncrement: string;
  dailyChange: string;
  endQuantity: string;
  targetDate: string;
  targetQuantity: string;
  clinicianApproved: boolean;
}

export interface ScheduleDayPresentation {
  date: string;
  quantity: string;
  isStartDay: boolean;
  isTargetDay: boolean;
}

export interface SchedulePresentation {
  direction: ScheduleDirection;
  mode: ScheduleMode;
  startDate: string;
  startQuantity: string;
  endDate: string;
  endQuantity: string;
  quantityIncrement: string;
  quantityUnit: string;
  days: ScheduleDayPresentation[];
}
