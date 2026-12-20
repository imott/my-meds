import type {
  SchedulePresentation,
  ScheduleSetupValues,
} from "./components/schedule/types";
import type {
  ScheduleInput,
  ScheduleResult,
} from "./domain/scheduleTypes";

function parseQuantity(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

function formatQuantity(value: number): string {
  return String(value);
}

export function toScheduleInput(values: ScheduleSetupValues): ScheduleInput {
  const common = {
    direction: values.direction,
    startDate: values.startDate,
    startQuantity: parseQuantity(values.startQuantity),
    quantityIncrement: parseQuantity(values.quantityIncrement),
    clinicianApproved: values.clinicianApproved,
  };

  if (values.mode === "fixed-daily-change") {
    return {
      ...common,
      mode: values.mode,
      dailyChange: parseQuantity(values.dailyChange),
      endQuantity: parseQuantity(values.endQuantity),
    };
  }

  return {
    ...common,
    mode: values.mode,
    targetDate: values.targetDate,
    targetQuantity: parseQuantity(values.targetQuantity),
  };
}

export function toSchedulePresentation(
  input: ScheduleInput,
  result: ScheduleResult,
): SchedulePresentation {
  return {
    direction: input.direction,
    mode: input.mode,
    startDate: result.startDate,
    startQuantity: formatQuantity(result.startQuantity),
    endDate: result.endDate,
    endQuantity: formatQuantity(result.endQuantity),
    quantityIncrement: formatQuantity(input.quantityIncrement),
    quantityUnit: "tablets per day",
    days: result.days.map((day) => ({
      date: day.date,
      quantity: formatQuantity(day.quantity),
      isStartDay: day.isStartDay,
      isTargetDay: day.isTargetDay,
    })),
  };
}
