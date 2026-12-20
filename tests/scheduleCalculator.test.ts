import { describe, expect, it } from "vitest";
import { calculateSchedule } from "../src/domain/scheduleCalculator";
import type { ScheduleInput, ScheduleResult } from "../src/domain/scheduleTypes";

const commonInput: ScheduleInput = {
  startDate: "2026-01-01",
  meals: ["breakfast", "lunch", "dinner"],
  startingDoses: { breakfast: 1, lunch: 0, dinner: 1 },
  quantityIncrement: 1,
};

const increaseInput = (
  overrides: Partial<ScheduleInput> = {},
): ScheduleInput => ({
  ...commonInput,
  increase: {
    endpoint: "target",
    everyDays: 1,
    amount: 1,
    targetTotal: 4,
    startMeal: "dinner",
  },
  ...overrides,
});

const dateIncreaseInput = (
  overrides: Partial<ScheduleInput> = {},
): ScheduleInput => ({
  ...commonInput,
  increase: {
    endpoint: "date",
    everyDays: 2,
    amount: 1,
    endDate: "2026-01-06",
    startMeal: "dinner",
  },
  ...overrides,
});

const decreaseInput = (
  overrides: Partial<ScheduleInput> = {},
): ScheduleInput => ({
  ...commonInput,
  decrease: {
    endpoint: "target",
    everyDays: 2,
    amount: 1,
    targetTotal: 0,
    startMeal: "breakfast",
  },
  ...overrides,
});

const combinedInput = (
  overrides: Partial<ScheduleInput> = {},
): ScheduleInput => ({
  ...commonInput,
  increase: {
    endpoint: "target",
    everyDays: 1,
    amount: 1,
    targetTotal: 5,
    startMeal: "dinner",
  },
  holdDays: 2,
  decrease: {
    endpoint: "target",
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
  it("increases at the selected interval and continues through a date cutoff", () => {
    const result = getSchedule(calculateSchedule(dateIncreaseInput()));

    expect(
      result.days.map(({ date, doses, phase }) => [
        date,
        doses.breakfast,
        doses.lunch,
        doses.dinner,
        phase,
      ]),
    ).toEqual([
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

  it("rotates pill steps through only the selected meal times", () => {
    const result = getSchedule(
      calculateSchedule(
        increaseInput({
          meals: ["breakfast", "dinner"],
          increase: {
            endpoint: "target",
            everyDays: 1,
            amount: 1,
            targetTotal: 4,
            startMeal: "dinner",
          },
        }),
      ),
    );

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

  it("supports any selected meal pair, including breakfast and lunch", () => {
    const result = getSchedule(
      calculateSchedule(
        increaseInput({
          meals: ["breakfast", "lunch"],
          startingDoses: { breakfast: 1, lunch: 0, dinner: 0 },
          increase: {
            endpoint: "target",
            everyDays: 1,
            amount: 1,
            targetTotal: 3,
            startMeal: "lunch",
          },
        }),
      ),
    );

    expect(result.days.at(-1)?.doses).toEqual({
      breakfast: 2,
      lunch: 1,
      dinner: 0,
    });
  });
});

describe("calculateSchedule decrease phase", () => {
  it("decreases in meal order, skips zero meals, and includes every calendar date", () => {
    const input = decreaseInput({
      startingDoses: { breakfast: 1, lunch: 1, dinner: 1 },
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

  it("uses a date as a cutoff and clamps reductions at zero", () => {
    const result = getSchedule(
      calculateSchedule(
        decreaseInput({
          startingDoses: { breakfast: 2, lunch: 0, dinner: 0 },
          decrease: {
            endpoint: "date",
            everyDays: 2,
            amount: 1,
            endDate: "2026-01-06",
            startMeal: "breakfast",
          },
        }),
      ),
    );

    expect(result.endDate).toBe("2026-01-06");
    expect(result.endQuantity).toBe(0);
    expect(result.days.at(-1)?.isEndDay).toBe(true);
  });

  it("keeps the last calculated dose when a cutoff arrives before zero", () => {
    const result = getSchedule(
      calculateSchedule(
        decreaseInput({
          startingDoses: { breakfast: 5, lunch: 0, dinner: 0 },
          decrease: {
            endpoint: "date",
            everyDays: 3,
            amount: 1,
            endDate: "2026-01-06",
            startMeal: "breakfast",
          },
        }),
      ),
    );

    expect(result.endDate).toBe("2026-01-06");
    expect(result.endQuantity).toBe(4);
    expect(result.endingDoses).toEqual({
      breakfast: 4,
      lunch: 0,
      dinner: 0,
    });
  });
});

describe("calculateSchedule increase, hold, and decrease", () => {
  it("increases to a peak, holds for extra days, then decreases at its interval", () => {
    const result = getSchedule(calculateSchedule(combinedInput()));
    const peakDay = result.days.find((day) => day.isPeakDay);

    expect(peakDay).toMatchObject({
      date: "2026-01-04",
      totalQuantity: 5,
      doses: { breakfast: 2, lunch: 1, dinner: 2 },
    });
    expect(result.days.slice(3, 5).map((day) => day.totalQuantity)).toEqual([5, 5]);
    expect(
      result.days
        .filter((day) => day.phase === "decrease")
        .map(({ date, totalQuantity }) => [date, totalQuantity]),
    ).toEqual([
      ["2026-01-08", 4],
      ["2026-01-10", 3],
      ["2026-01-12", 2],
      ["2026-01-14", 1],
    ]);
    expect(result.endQuantity).toBe(1);
    expect(result.days.at(-1)?.isEndDay).toBe(true);
  });

  it("allows an increase-through-date followed by a date-cutoff decrease", () => {
    const result = getSchedule(
      calculateSchedule({
        ...commonInput,
        increase: {
          endpoint: "date",
          everyDays: 2,
          amount: 1,
          endDate: "2026-01-04",
          startMeal: "dinner",
        },
        holdDays: 1,
        decrease: {
          endpoint: "date",
          everyDays: 2,
          amount: 1,
          endDate: "2026-01-08",
          startMeal: "breakfast",
        },
      }),
    );

    expect(result.peakDate).toBe("2026-01-04");
    expect(result.endDate).toBe("2026-01-08");
    expect(result.endQuantity).toBe(2);
  });

  it("starts decreasing after the increase phase when no hold days are requested", () => {
    const result = getSchedule(
      calculateSchedule(
        combinedInput({
          holdDays: 0,
          decrease: {
            endpoint: "target",
            everyDays: 1,
            amount: 1,
            targetTotal: 4,
            startMeal: "breakfast",
          },
        }),
      ),
    );

    expect(result.days.at(-1)?.date).toBe("2026-01-05");
    expect(result.days.at(-1)?.totalQuantity).toBe(4);
  });
});

describe("schedule validation safeguards", () => {
  it("rejects doses and phase amounts not aligned to the dose step", () => {
    const result = calculateSchedule(
      increaseInput({
        startingDoses: { breakfast: 1.25, lunch: 0, dinner: 1 },
        quantityIncrement: 0.5,
        increase: {
          endpoint: "target",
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

  it("requires a target that can be reached with the selected change amount", () => {
    const result = calculateSchedule(
      increaseInput({
        increase: {
          endpoint: "target",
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

  it("requires a phase start meal selected for this schedule", () => {
    const result = calculateSchedule(
      increaseInput({
        meals: ["breakfast", "dinner"],
        increase: {
          endpoint: "target",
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

  it("requires at least one selected meal and a positive starting dose", () => {
    const noMeals = calculateSchedule(
      increaseInput({ meals: [] }),
    );
    const noStartingDose = calculateSchedule(
      increaseInput({
        startingDoses: { breakfast: 0, lunch: 0, dinner: 0 },
      }),
    );

    expect(noMeals.ok).toBe(false);
    expect(noStartingDose.ok).toBe(false);
    if (!noStartingDose.ok) {
      expect(noStartingDose.errors.map((error) => error.code)).toContain(
        "starting-dose-required",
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
          endpoint: "target",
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
          endpoint: "target",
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
        increase: {
          endpoint: "target",
          everyDays: 1,
          amount: 1,
          targetTotal: 3,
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
          endpoint: "date",
          everyDays: 1,
          amount: 1e308,
          endDate: "2026-01-02",
          startMeal: "breakfast",
        },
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

  it("accepts zero optional hold days and rejects negative values", () => {
    const valid = calculateSchedule(
      combinedInput({
        holdDays: 0,
        decrease: {
          endpoint: "target",
          everyDays: 1,
          amount: 1,
          targetTotal: 4,
          startMeal: "breakfast",
        },
      }),
    );
    const invalid = calculateSchedule(combinedInput({ holdDays: -1 }));

    expect(valid.ok).toBe(true);
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors.map((error) => error.code)).toContain(
        "invalid-hold-days",
      );
    }
  });

  it("rejects a phase end date before its first scheduled change", () => {
    const result = calculateSchedule(
      dateIncreaseInput({
        increase: {
          endpoint: "date",
          everyDays: 2,
          amount: 1,
          endDate: "2026-01-02",
          startMeal: "dinner",
        },
      }),
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.code)).toContain(
        "date-before-first-change",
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
