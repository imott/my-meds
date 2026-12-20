import { describe, expect, it } from "vitest";
import { calculateSchedule } from "../src/domain/scheduleCalculator";
import type {
  MealDoses,
  ScheduleInput,
  ScheduleResult,
} from "../src/domain/scheduleTypes";

type IncreaseInput = Extract<ScheduleInput, { plan: "increase" }>;
type DateIncreaseInput = Extract<
  ScheduleInput,
  { plan: "increase-until-date" }
>;
type DecreaseInput = Extract<ScheduleInput, { plan: "decrease" }>;
type CombinedInput = Extract<
  ScheduleInput,
  { plan: "increase-hold-decrease" }
>;

const startingDoses = (
  overrides: Partial<MealDoses> = {},
): MealDoses => ({
  breakfast: 1,
  lunch: 0,
  dinner: 1,
  ...overrides,
});

const commonInput = {
  startDate: "2026-01-01",
  dosesPerDay: 3 as const,
  singleDailyMeal: "breakfast" as const,
  startingDoses: startingDoses(),
  quantityIncrement: 1,
};

const increaseInput = (
  overrides: Partial<IncreaseInput> = {},
): IncreaseInput => ({
  ...commonInput,
  plan: "increase",
  increase: {
    everyDays: 1,
    amount: 1,
    targetTotal: 4,
    startMeal: "dinner",
  },
  ...overrides,
});

const dateIncreaseInput = (
  overrides: Partial<DateIncreaseInput> = {},
): DateIncreaseInput => ({
  ...commonInput,
  plan: "increase-until-date",
  increaseEndDate: "2026-01-06",
  increase: {
    everyDays: 2,
    amount: 1,
    startMeal: "dinner",
  },
  ...overrides,
});

const decreaseInput = (
  overrides: Partial<DecreaseInput> = {},
): DecreaseInput => ({
  ...commonInput,
  plan: "decrease",
  decrease: {
    everyDays: 2,
    amount: 1,
    targetTotal: 0,
    startMeal: "breakfast",
  },
  ...overrides,
});

const combinedInput = (
  overrides: Partial<CombinedInput> = {},
): CombinedInput => ({
  ...commonInput,
  plan: "increase-hold-decrease",
  increase: {
    everyDays: 1,
    amount: 1,
    targetTotal: 5,
    startMeal: "dinner",
  },
  holdDays: 2,
  decrease: {
    everyDays: 2,
    amount: 1,
    targetTotal: 1,
    startMeal: "breakfast",
  },
  ...overrides,
});

function getSchedule(result: ReturnType<typeof calculateSchedule>): ScheduleResult {
  if (!result.ok) {
    throw new Error(result.errors.map((error) => error.message).join("; "));
  }
  return result.schedule;
}

describe("calculateSchedule increase phase", () => {
  it("increases at the selected interval and continues the calendar through the chosen end date", () => {
    const result = getSchedule(
      calculateSchedule(dateIncreaseInput()),
    );

    expect(result.days.map(({ date, doses, phase }) => [
      date,
      doses.breakfast,
      doses.lunch,
      doses.dinner,
      phase,
    ])).toEqual([
      ["2026-01-01", 1, 0, 1, "start"],
      ["2026-01-02", 1, 0, 1, "hold"],
      ["2026-01-03", 1, 0, 2, "increase"],
      ["2026-01-04", 1, 0, 2, "hold"],
      ["2026-01-05", 2, 0, 2, "increase"],
      ["2026-01-06", 2, 0, 2, "hold"],
    ]);
    expect(result.endDate).toBe("2026-01-06");
    expect(result.days.at(-1)?.isEndDay).toBe(true);
    expect(result.peakDate).toBeUndefined();
  });

  it("rotates each pill increment through active meals from the selected start meal", () => {
    const result = getSchedule(calculateSchedule(increaseInput()));

    expect(
      result.days.map(({ date, doses, totalQuantity }) => [
        date,
        doses.breakfast,
        doses.lunch,
        doses.dinner,
        totalQuantity,
      ]),
    ).toEqual([
      ["2026-01-01", 1, 0, 1, 2],
      ["2026-01-02", 1, 0, 2, 3],
      ["2026-01-03", 2, 0, 2, 4],
    ]);
    expect(result.days.at(-1)?.isPeakDay).toBe(true);
    expect(result.days.at(-1)?.isEndDay).toBe(true);
  });

  it("holds the starting dose for the configured interval between increases", () => {
    const result = getSchedule(
      calculateSchedule(
        increaseInput({
          increase: {
            everyDays: 2,
            amount: 1,
            targetTotal: 3,
            startMeal: "dinner",
          },
        }),
      ),
    );

    expect(result.days.map(({ date, totalQuantity }) => [date, totalQuantity])).toEqual([
      ["2026-01-01", 2],
      ["2026-01-02", 2],
      ["2026-01-03", 3],
    ]);
  });

  it("distributes multi-pill changes one increment at a time in meal order", () => {
    const result = getSchedule(
      calculateSchedule(
        increaseInput({
          increase: {
            everyDays: 1,
            amount: 2,
            targetTotal: 4,
            startMeal: "dinner",
          },
        }),
      ),
    );

    expect(result.days.at(-1)?.doses).toEqual({
      breakfast: 2,
      lunch: 0,
      dinner: 2,
    });
  });
});

describe("calculateSchedule decrease phase", () => {
  it("decreases in meal order, skips zero meals, and includes every calendar date", () => {
    const input = decreaseInput({
      startingDoses: startingDoses({ lunch: 1 }),
    });
    const result = getSchedule(calculateSchedule(input));

    expect(
      result.days.map(({ date, doses }) => [
        date,
        doses.breakfast,
        doses.lunch,
        doses.dinner,
      ]),
    ).toEqual([
      ["2026-01-01", 1, 1, 1],
      ["2026-01-02", 1, 1, 1],
      ["2026-01-03", 0, 1, 1],
      ["2026-01-04", 0, 1, 1],
      ["2026-01-05", 0, 0, 1],
      ["2026-01-06", 0, 0, 1],
      ["2026-01-07", 0, 0, 0],
    ]);
    expect(result.days.at(-1)?.isEndDay).toBe(true);
  });

  it("keeps twice-daily schedules at breakfast and dinner only", () => {
    const input = decreaseInput({
      dosesPerDay: 2,
      startingDoses: { breakfast: 1, lunch: 0, dinner: 1 },
      decrease: {
        everyDays: 1,
        amount: 1,
        targetTotal: 1,
        startMeal: "dinner",
      },
    });
    const result = getSchedule(calculateSchedule(input));

    expect(result.days.map(({ doses }) => doses)).toEqual([
      { breakfast: 1, lunch: 0, dinner: 1 },
      { breakfast: 1, lunch: 0, dinner: 0 },
    ]);
  });

  it("applies multi-pill decreases in meal order without going below zero", () => {
    const result = getSchedule(
      calculateSchedule(
        decreaseInput({
          startingDoses: {
            breakfast: 2,
            lunch: 2,
            dinner: 2,
          },
          decrease: {
            everyDays: 1,
            amount: 2,
            targetTotal: 4,
            startMeal: "breakfast",
          },
        }),
      ),
    );

    expect(result.days.at(-1)?.doses).toEqual({
      breakfast: 1,
      lunch: 1,
      dinner: 2,
    });
  });
});

describe("calculateSchedule increase, hold, and decrease", () => {
  it("supports the two-meal increase, hold, and step-down example", () => {
    const result = getSchedule(
      calculateSchedule(
        combinedInput({
          dosesPerDay: 2,
          increase: {
            everyDays: 1,
            amount: 1,
            targetTotal: 10,
            startMeal: "dinner",
          },
          decrease: {
            everyDays: 2,
            amount: 1,
            targetTotal: 8,
            startMeal: "breakfast",
          },
        }),
      ),
    );
    const peakDay = result.days.find((day) => day.isPeakDay);

    expect(peakDay).toMatchObject({
      date: "2026-01-09",
      totalQuantity: 10,
      doses: { breakfast: 5, lunch: 0, dinner: 5 },
    });
    expect(
      result.days
        .filter((day) => day.phase === "decrease")
        .map(({ date, doses }) => [date, doses.breakfast, doses.dinner]),
    ).toEqual([
      ["2026-01-11", 4, 5],
      ["2026-01-13", 4, 4],
    ]);
  });

  it("reaches the increase target, holds it for the requested days, then decreases", () => {
    const result = getSchedule(calculateSchedule(combinedInput()));
    const peakDay = result.days.find((day) => day.isPeakDay);

    expect(peakDay).toMatchObject({
      date: "2026-01-04",
      totalQuantity: 5,
      doses: { breakfast: 2, lunch: 1, dinner: 2 },
    });
    expect(result.days.slice(3, 5).map((day) => day.totalQuantity)).toEqual([5, 5]);
    expect(result.days.slice(5).map(({ date, doses }) => [
      date,
      doses.breakfast,
      doses.lunch,
      doses.dinner,
    ])).toEqual([
      ["2026-01-06", 1, 1, 2],
      ["2026-01-07", 1, 1, 2],
      ["2026-01-08", 1, 0, 2],
      ["2026-01-09", 1, 0, 2],
      ["2026-01-10", 1, 0, 1],
      ["2026-01-11", 1, 0, 1],
      ["2026-01-12", 0, 0, 1],
    ]);
    expect(result.endDate).toBe("2026-01-12");
    expect(result.endQuantity).toBe(1);
    expect(result.days.at(-1)?.isEndDay).toBe(true);
  });
});

describe("schedule validation safeguards", () => {
  it("rejects doses and phase amounts not aligned to the pill increment", () => {
    const result = calculateSchedule(
      increaseInput({
        startingDoses: startingDoses({ breakfast: 1.25 }),
        quantityIncrement: 0.5,
        increase: {
          everyDays: 1,
          amount: 0.3,
          targetTotal: 4,
          startMeal: "dinner",
        },
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.field)).toContain(
        "startingDoseBreakfast",
      );
      expect(result.errors.map((error) => error.field)).toContain(
        "increaseAmount",
      );
    }
  });

  it("rejects unreachable phase targets rather than applying a final adjustment", () => {
    const result = calculateSchedule(
      increaseInput({
        increase: {
          everyDays: 1,
          amount: 2,
          targetTotal: 5,
          startMeal: "dinner",
        },
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.code)).toContain(
        "unreachable-target",
      );
    }
  });

  it("requires a phase start meal that is active for the selected frequency", () => {
    const result = calculateSchedule(
      increaseInput({
        dosesPerDay: 2,
        increase: {
          everyDays: 1,
          amount: 1,
          targetTotal: 4,
          startMeal: "lunch",
        },
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.code)).toContain(
        "invalid-start-meal",
      );
    }
  });

  it("rejects invalid dates, decreases below zero, and schedules over the day limit", () => {
    const invalidDate = calculateSchedule(
      decreaseInput({ startDate: "2026-02-30" }),
    );
    const belowZero = calculateSchedule(
      decreaseInput({
        decrease: {
          everyDays: 1,
          amount: 1,
          targetTotal: -1,
          startMeal: "breakfast",
        },
      }),
    );
    const tooLong = calculateSchedule(
      increaseInput({
        increase: {
          everyDays: 2,
          amount: 1,
          targetTotal: 4,
          startMeal: "dinner",
        },
      }),
      { maxScheduleDays: 2 },
    );

    expect(invalidDate.ok).toBe(false);
    expect(belowZero.ok).toBe(false);
    expect(tooLong.ok).toBe(false);
    if (!tooLong.ok) {
      expect(tooLong.errors.map((error) => error.code)).toContain(
        "schedule-too-long",
      );
    }
  });

  it("rejects schedules that extend beyond the supported calendar range", () => {
    const result = calculateSchedule(
      increaseInput({
        startDate: "9999-12-31",
        startingDoses: { breakfast: 0, lunch: 0, dinner: 0 },
        increase: {
          everyDays: 1,
          amount: 1,
          targetTotal: 1,
          startMeal: "breakfast",
        },
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.code)).toContain(
        "date-range-overflow",
      );
    }
  });

  it("reports starting and date-ended totals that exceed finite numeric range", () => {
    const invalidStartingTotal = calculateSchedule(
      dateIncreaseInput({
        quantityIncrement: 1e308,
        startingDoses: {
          breakfast: 1e308,
          lunch: 1e308,
          dinner: 0,
        },
      }),
    );
    const invalidDateIncreaseTotal = calculateSchedule(
      dateIncreaseInput({
        quantityIncrement: 1e308,
        startingDoses: {
          breakfast: 1e308,
          lunch: 0,
          dinner: 0,
        },
        increase: {
          everyDays: 1,
          amount: 1e308,
          startMeal: "breakfast",
        },
        increaseEndDate: "2026-01-02",
      }),
    );

    expect(invalidStartingTotal.ok).toBe(false);
    expect(invalidDateIncreaseTotal.ok).toBe(false);
    if (!invalidStartingTotal.ok) {
      expect(invalidStartingTotal.errors.map((error) => error.code)).toContain(
        "daily-total-not-representable",
      );
    }
    if (!invalidDateIncreaseTotal.ok) {
      expect(invalidDateIncreaseTotal.errors.map((error) => error.code)).toContain(
        "daily-total-not-representable",
      );
    }
  });

  it("rejects a combined plan with no hold days", () => {
    const result = calculateSchedule(combinedInput({ holdDays: 0 }));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.code)).toContain(
        "invalid-hold-days",
      );
    }
  });

  it("rejects an increase end date that occurs before the first increase", () => {
    const result = calculateSchedule(
      dateIncreaseInput({ increaseEndDate: "2026-01-02" }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.code)).toContain(
        "date-before-first-increase",
      );
    }
  });

  it("rejects invalid maximum schedule lengths", () => {
    const result = calculateSchedule(increaseInput(), {
      maxScheduleDays: 1.5,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.code)).toContain(
        "invalid-limit",
      );
    }
  });
});
