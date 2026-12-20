import { describe, expect, it } from "vitest";
import {
  toScheduleInput,
  toSchedulePresentation,
} from "../src/scheduleAdapter";
import type { ScheduleSetupValues } from "../src/components/schedule/types";

const commonValues: ScheduleSetupValues = {
  direction: "decrease",
  mode: "fixed-daily-change",
  startDate: "2026-03-01",
  startQuantity: "2",
  quantityIncrement: "0.5",
  dailyChange: "0.5",
  endQuantity: "0",
  targetDate: "",
  targetQuantity: "",
  clinicianApproved: true,
};

describe("schedule adapter", () => {
  it("converts fixed daily change form values into numeric domain inputs", () => {
    expect(toScheduleInput(commonValues)).toEqual({
      direction: "decrease",
      mode: "fixed-daily-change",
      startDate: "2026-03-01",
      startQuantity: 2,
      quantityIncrement: 0.5,
      dailyChange: 0.5,
      endQuantity: 0,
      clinicianApproved: true,
    });
  });

  it("maps calculated values into the presentation contract", () => {
    const input = toScheduleInput(commonValues);

    expect(
      toSchedulePresentation(input, {
        startDate: "2026-03-01",
        endDate: "2026-03-05",
        startQuantity: 2,
        endQuantity: 0,
        days: [
          {
            date: "2026-03-01",
            quantity: 2,
            isStartDay: true,
            isTargetDay: false,
          },
          {
            date: "2026-03-05",
            quantity: 0,
            isStartDay: false,
            isTargetDay: true,
          },
        ],
      }),
    ).toEqual({
      direction: "decrease",
      mode: "fixed-daily-change",
      startDate: "2026-03-01",
      startQuantity: "2",
      endDate: "2026-03-05",
      endQuantity: "0",
      quantityIncrement: "0.5",
      quantityUnit: "tablets per day",
      days: [
        {
          date: "2026-03-01",
          quantity: "2",
          isStartDay: true,
          isTargetDay: false,
        },
        {
          date: "2026-03-05",
          quantity: "0",
          isStartDay: false,
          isTargetDay: true,
        },
      ],
    });
  });
});
