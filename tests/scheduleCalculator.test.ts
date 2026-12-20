import { describe, expect, it } from "vitest";
import { calculateSchedule } from "../src/domain/scheduleCalculator";
import type { ScheduleInput, ScheduleResult } from "../src/domain/scheduleTypes";

const fixedInput = (overrides: Partial<Extract<ScheduleInput, { mode: "fixed-daily-change" }>> = {}) => ({
  mode: "fixed-daily-change" as const,
  direction: "increase" as const,
  startDate: "2026-01-01",
  startQuantity: 1,
  quantityIncrement: 0.5,
  dailyChange: 0.5,
  endQuantity: 2,
  clinicianApproved: true,
  ...overrides,
});

const targetInput = (overrides: Partial<Extract<ScheduleInput, { mode: "target-date" }>> = {}) => ({
  mode: "target-date" as const,
  direction: "increase" as const,
  startDate: "2024-02-28",
  startQuantity: 1,
  quantityIncrement: 0.5,
  targetDate: "2024-03-01",
  targetQuantity: 2,
  clinicianApproved: true,
  ...overrides,
});

function getSchedule(result: ReturnType<typeof calculateSchedule>): ScheduleResult {
  if (!result.ok) throw new Error(result.errors.map((error) => error.message).join("; "));
  return result.schedule;
}

describe("calculateSchedule fixed daily change", () => {
  it("applies an exact increasing change from the starting day through a non-zero endpoint", () => {
    const result = getSchedule(calculateSchedule(fixedInput()));
    expect(result.days.map(({ date, quantity }) => [date, quantity])).toEqual([
      ["2026-01-01", 1],
      ["2026-01-02", 1.5],
      ["2026-01-03", 2],
    ]);
    expect(result.days[0].isStartDay).toBe(true);
    expect(result.days.at(-1)?.isTargetDay).toBe(true);
  });

  it("supports a decrease that arrives at zero exactly", () => {
    const result = getSchedule(calculateSchedule(fixedInput({
      direction: "decrease",
      startQuantity: 1,
      dailyChange: 0.5,
      endQuantity: 0,
    })));
    expect(result.days.map((day) => day.quantity)).toEqual([1, 0.5, 0]);
  });

  it("rejects a decrease that would pass below zero before reaching zero", () => {
    const result = calculateSchedule(fixedInput({
      direction: "decrease",
      startQuantity: 1,
      dailyChange: 0.75,
      endQuantity: 0,
      quantityIncrement: 0.25,
    }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((error) => error.code)).toContain("would-cross-below-zero");
  });

  it("supports a one-day schedule when both endpoint quantities match", () => {
    const result = getSchedule(calculateSchedule(fixedInput({
      startQuantity: 1,
      endQuantity: 1,
    })));
    expect(result.days).toHaveLength(1);
    expect(result.days[0].isTargetDay).toBe(true);
  });

  it("rejects a fixed-step schedule whose endpoint is not exactly reachable", () => {
    const result = calculateSchedule(fixedInput({ endQuantity: 1.75 }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((error) => error.code)).toContain("quantity-not-aligned");

    const unreachable = calculateSchedule(fixedInput({ dailyChange: 1, endQuantity: 2.5 }));
    expect(unreachable.ok).toBe(false);
    if (!unreachable.ok) expect(unreachable.errors.map((error) => error.code)).toContain("unreachable-end-quantity");
  });
});

describe("calculateSchedule target date", () => {
  it("creates an exact linear progression including both endpoints and leap day", () => {
    const result = getSchedule(calculateSchedule(targetInput()));
    expect(result.days.map(({ date, quantity }) => [date, quantity])).toEqual([
      ["2024-02-28", 1],
      ["2024-02-29", 1.5],
      ["2024-03-01", 2],
    ]);
  });

  it("supports a target date one day after the start", () => {
    const result = getSchedule(calculateSchedule(targetInput({
      startDate: "2026-01-01",
      targetDate: "2026-01-02",
      startQuantity: 1.25,
      targetQuantity: 1.5,
      quantityIncrement: 0.25,
    })));
    expect(result.days.map((day) => day.quantity)).toEqual([1.25, 1.5]);
  });

  it("supports an exact decreasing progression", () => {
    const result = getSchedule(calculateSchedule(targetInput({
      direction: "decrease",
      startQuantity: 2,
      targetQuantity: 1,
    })));
    expect(result.days.map((day) => day.quantity)).toEqual([2, 1.5, 1]);
  });

  it("allows equal endpoints while requiring a later target date", () => {
    const result = getSchedule(calculateSchedule(targetInput({ targetQuantity: 1 })));
    expect(result.days.map((day) => day.quantity)).toEqual([1, 1, 1]);
    expect(result.days.every((day) => day.isStartDay === (day.date === "2024-02-28"))).toBe(true);

    const invalid = calculateSchedule(targetInput({ targetDate: "2024-02-27" }));
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.errors.map((error) => error.code)).toContain("target-date-not-after-start");
  });

  it("rejects direction contradictions and target progressions that need rounding", () => {
    const wrongDirection = calculateSchedule(targetInput({ targetQuantity: 0.5 }));
    expect(wrongDirection.ok).toBe(false);
    if (!wrongDirection.ok) expect(wrongDirection.errors.map((error) => error.code)).toContain("direction-mismatch");

    const inexact = calculateSchedule(targetInput({ targetQuantity: 1.5 }));
    expect(inexact.ok).toBe(false);
    if (!inexact.ok) expect(inexact.errors.map((error) => error.code)).toContain("inexact-progression");
  });
});

describe("schedule validation safeguards", () => {
  it("rejects quantities and daily changes not aligned to the permitted increment", () => {
    const result = calculateSchedule(fixedInput({
      startQuantity: 1.25,
      dailyChange: 0.25,
      quantityIncrement: 0.5,
      endQuantity: 2,
    }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.field)).toContain("startQuantity");
      expect(result.errors.map((error) => error.field)).toContain("dailyChange");
    }
  });

  it("rejects an unaligned target quantity and non-positive daily changes", () => {
    const unalignedTarget = calculateSchedule(targetInput({ targetQuantity: 1.25 }));
    const zeroChange = calculateSchedule(fixedInput({ dailyChange: 0 }));
    const negativeChange = calculateSchedule(fixedInput({ dailyChange: -0.5 }));

    expect(unalignedTarget.ok).toBe(false);
    expect(zeroChange.ok).toBe(false);
    expect(negativeChange.ok).toBe(false);
    if (!unalignedTarget.ok) {
      expect(unalignedTarget.errors.map((error) => error.field)).toContain("targetQuantity");
    }
    if (!zeroChange.ok) expect(zeroChange.errors.map((error) => error.code)).toContain("invalid-daily-change");
    if (!negativeChange.ok) expect(negativeChange.errors.map((error) => error.code)).toContain("invalid-daily-change");
  });

  it("requires clinician approval before generating any schedule", () => {
    const result = calculateSchedule(fixedInput({ clinicianApproved: false }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((error) => error.code)).toContain("approval-required");
  });

  it("enforces configurable schedule length", () => {
    const result = calculateSchedule(fixedInput({ endQuantity: 3 }), { maxScheduleDays: 3 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((error) => error.code)).toContain("schedule-too-long");
  });

  it("reports invalid schedule-length limits without throwing", () => {
    const result = calculateSchedule(fixedInput(), { maxScheduleDays: 1.5 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((error) => error.code)).toContain("invalid-limit");
  });

  it("rejects schedules that would leave the supported ISO calendar-date range", () => {
    const result = calculateSchedule(fixedInput({
      startDate: "9999-12-31",
      startQuantity: 0,
      endQuantity: 0.5,
    }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((error) => error.code)).toContain("date-range-overflow");
  });

  it("rejects invalid dates, negative quantities, and direction mismatches", () => {
    const badDate = calculateSchedule(fixedInput({ startDate: "2026-02-30" }));
    const negative = calculateSchedule(fixedInput({ startQuantity: -0.5 }));
    const backwards = calculateSchedule(fixedInput({ endQuantity: 0.5 }));

    expect(badDate.ok).toBe(false);
    expect(negative.ok).toBe(false);
    expect(backwards.ok).toBe(false);
    if (!backwards.ok) expect(backwards.errors.map((error) => error.code)).toContain("direction-mismatch");
  });
});
