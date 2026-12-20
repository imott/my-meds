import { describe, expect, it } from "vitest";
import {
  toScheduleInput,
  toSchedulePresentation,
} from "../src/scheduleAdapter";
import type { ScheduleSetupValues } from "../src/components/schedule/types";

const commonValues: ScheduleSetupValues = {
  startDate: "2026-03-01",
  meals: ["breakfast", "lunch", "dinner"],
  startingDoses: {
    breakfast: "1",
    lunch: "0",
    dinner: "1",
  },
  increaseEnabled: true,
  increaseEndpoint: "target",
  increaseEveryDays: "2",
  increaseAmount: "0.5",
  increaseTargetTotal: "3",
  increaseEndDate: "2026-03-10",
  increaseStartMeal: "dinner",
  decreaseEnabled: true,
  decreaseEndpoint: "target",
  decreaseEveryDays: "3",
  decreaseAmount: "0.5",
  decreaseTargetTotal: "1",
  decreaseEndDate: "2026-03-20",
  decreaseStartMeal: "breakfast",
  holdDays: "2",
};

describe("schedule adapter", () => {
  it("converts phase checkboxes and decimal fields into a schedule input", () => {
    expect(toScheduleInput(commonValues)).toEqual({
      startDate: "2026-03-01",
      meals: ["breakfast", "lunch", "dinner"],
      startingDoses: { breakfast: 1, lunch: 0, dinner: 1 },
      quantityIncrement: 0.5,
      increase: {
        endpoint: "target",
        everyDays: 2,
        amount: 0.5,
        targetTotal: 3,
        startMeal: "dinner",
      },
      decrease: {
        endpoint: "target",
        everyDays: 3,
        amount: 0.5,
        targetTotal: 1,
        startMeal: "breakfast",
      },
      holdDays: 2,
    });
  });

  it("maps a date cutoff and includes only selected meal doses", () => {
    const input = toScheduleInput({
      ...commonValues,
      meals: ["breakfast", "dinner"],
      startingDoses: {
        breakfast: "1",
        lunch: "9",
        dinner: "1",
      },
      increaseEnabled: false,
      decreaseEndpoint: "date",
    });

    expect(input).toMatchObject({
      meals: ["breakfast", "dinner"],
      startingDoses: { breakfast: 1, lunch: 0, dinner: 1 },
      decrease: {
        endpoint: "date",
        everyDays: 3,
        amount: 0.5,
        endDate: "2026-03-20",
      },
    });
    expect(input).not.toHaveProperty("increase");
    expect(input).not.toHaveProperty("holdDays");
  });

  it("maps date-ended increases with an optional decrease phase", () => {
    const input = toScheduleInput({
      ...commonValues,
      increaseEndpoint: "date",
      decreaseEnabled: false,
    });

    expect(input).toMatchObject({
      increase: {
        endpoint: "date",
        everyDays: 2,
        amount: 0.5,
        endDate: "2026-03-10",
      },
    });
    expect(input).not.toHaveProperty("decrease");
  });

  it("derives pill precision from the entered doses and change amounts", () => {
    const input = toScheduleInput({
      ...commonValues,
      startingDoses: {
        breakfast: "0.25",
        lunch: "0",
        dinner: "0.25",
      },
      increaseTargetTotal: "2.5",
      decreaseEnabled: false,
    });

    expect(input.quantityIncrement).toBe(0.25);
    expect(input.increase?.amount).toBe(0.5);
  });

  it("presents active meals, phase endpoints, and calendar days", () => {
    const input = toScheduleInput(commonValues);
    const presentation = toSchedulePresentation(input, {
      startDate: "2026-03-01",
      endDate: "2026-03-08",
      startQuantity: 2,
      endQuantity: 1,
      startingDoses: { breakfast: 1, lunch: 0, dinner: 1 },
      endingDoses: { breakfast: 1, lunch: 0, dinner: 0 },
      peakDate: "2026-03-05",
      peakDoses: { breakfast: 1, lunch: 1, dinner: 1 },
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
          isHoldDay: false,
        },
        {
          date: "2026-03-08",
          doses: { breakfast: 1, lunch: 0, dinner: 0 },
          totalQuantity: 1,
          phase: "decrease",
          isStartDay: false,
          isPeakDay: false,
          isEndDay: true,
          isHoldDay: false,
        },
      ],
    });

    expect(presentation).toMatchObject({
      planLabel: "Increase, hold, then decrease",
      meals: ["breakfast", "lunch", "dinner"],
      increase: { targetTotal: "3" },
      decrease: { targetTotal: "1" },
      holdDays: 2,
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
          doses: [{ meal: "breakfast", quantity: "1" }],
        },
      ],
    });
  });

  it("converts a single selected meal without requiring a meal frequency", () => {
    const input = toScheduleInput({
      ...commonValues,
      meals: ["lunch"],
      startingDoses: { breakfast: "9", lunch: "2", dinner: "9" },
      increaseEnabled: true,
      decreaseEnabled: false,
      increaseStartMeal: "lunch",
      increaseTargetTotal: "3",
    });

    expect(input.meals).toEqual(["lunch"]);
    expect(input.startingDoses).toEqual({ breakfast: 0, lunch: 2, dinner: 0 });
    expect(input.increase?.startMeal).toBe("lunch");
  });
});
