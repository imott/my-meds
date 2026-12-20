import { describe, expect, it } from "vitest";
import {
  toScheduleInput,
  toSchedulePresentation,
} from "../src/scheduleAdapter";
import type { ScheduleSetupValues } from "../src/components/schedule/types";

const commonValues: ScheduleSetupValues = {
  plan: "increase-hold-decrease",
  startDate: "2026-03-01",
  dosesPerDay: "3",
  singleDailyMeal: "breakfast",
  startingDoses: {
    breakfast: "1",
    lunch: "0",
    dinner: "1",
  },
  quantityIncrement: "0.5",
  increaseEveryDays: "2",
  increaseAmount: "0.5",
  increaseTargetTotal: "3",
  increaseEndDate: "2026-03-10",
  increaseStartMeal: "dinner",
  holdDays: "2",
  decreaseEveryDays: "3",
  decreaseAmount: "0.5",
  decreaseTargetTotal: "1",
  decreaseStartMeal: "breakfast",
};

describe("schedule adapter", () => {
  it("converts form strings into meal-based domain inputs", () => {
    expect(toScheduleInput(commonValues)).toEqual({
      plan: "increase-hold-decrease",
      startDate: "2026-03-01",
      dosesPerDay: 3,
      singleDailyMeal: "breakfast",
      startingDoses: { breakfast: 1, lunch: 0, dinner: 1 },
      quantityIncrement: 0.5,
      increase: {
        everyDays: 2,
        amount: 0.5,
        targetTotal: 3,
        startMeal: "dinner",
      },
      holdDays: 2,
      decrease: {
        everyDays: 3,
        amount: 0.5,
        targetTotal: 1,
        startMeal: "breakfast",
      },
    });
  });

  it("omits inactive meals and maps non-zero meal doses to the calendar", () => {
    const values: ScheduleSetupValues = {
      ...commonValues,
      plan: "increase",
      dosesPerDay: "2",
      startingDoses: {
        breakfast: "1",
        lunch: "9",
        dinner: "1",
      },
      increaseEveryDays: "1",
      increaseAmount: "1",
      increaseTargetTotal: "3",
    };
    const input = toScheduleInput(values);

    expect(input.startingDoses).toEqual({ breakfast: 1, lunch: 0, dinner: 1 });
    expect(
      toSchedulePresentation(input, {
        startDate: "2026-03-01",
        endDate: "2026-03-02",
        startQuantity: 2,
        endQuantity: 3,
        startingDoses: { breakfast: 1, lunch: 0, dinner: 1 },
        endingDoses: { breakfast: 1, lunch: 0, dinner: 2 },
        peakDate: "2026-03-02",
        peakDoses: { breakfast: 1, lunch: 0, dinner: 2 },
        peakQuantity: 3,
        days: [
          {
            date: "2026-03-01",
            doses: { breakfast: 1, lunch: 0, dinner: 1 },
            totalQuantity: 2,
            phase: "start",
            isStartDay: true,
            isPeakDay: false,
            isEndDay: false,
          },
          {
            date: "2026-03-02",
            doses: { breakfast: 1, lunch: 0, dinner: 2 },
            totalQuantity: 3,
            phase: "increase",
            isStartDay: false,
            isPeakDay: true,
            isEndDay: true,
          },
        ],
      }),
    ).toMatchObject({
      planLabel: "Increase to target",
      dosesPerDay: 2,
      startingDoses: [
        { meal: "breakfast", quantity: "1" },
        { meal: "dinner", quantity: "1" },
      ],
      days: [
        {
          doses: [
            { meal: "breakfast", quantity: "1" },
            { meal: "dinner", quantity: "1" },
          ],
        },
        {
          doses: [
            { meal: "breakfast", quantity: "1" },
            { meal: "dinner", quantity: "2" },
          ],
        },
      ],
    });
  });

  it("maps a date-ended increase without requiring a target total", () => {
    const input = toScheduleInput({
      ...commonValues,
      plan: "increase-until-date",
      increaseEndDate: "2026-03-10",
    });

    expect(input).toMatchObject({
      plan: "increase-until-date",
      increaseEndDate: "2026-03-10",
      increase: {
        everyDays: 2,
        amount: 0.5,
        startMeal: "dinner",
      },
    });
    expect(input.increase).not.toHaveProperty("targetTotal");
  });

  it("uses the clinician-selected meal for a once-daily schedule", () => {
    const input = toScheduleInput({
      ...commonValues,
      plan: "increase",
      dosesPerDay: "1",
      singleDailyMeal: "lunch",
      startingDoses: {
        breakfast: "9",
        lunch: "2",
        dinner: "9",
      },
      increaseEveryDays: "1",
      increaseAmount: "1",
      increaseTargetTotal: "3",
      increaseStartMeal: "lunch",
    });

    expect(input.startingDoses).toEqual({ breakfast: 0, lunch: 2, dinner: 0 });
    expect(input.increase.startMeal).toBe("lunch");
  });
});
