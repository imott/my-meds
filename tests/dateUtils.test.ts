import { describe, expect, it } from "vitest";
import { addCalendarDays, differenceInCalendarDays, isIsoCalendarDate } from "../src/utils/dateUtils";

describe("date-only utilities", () => {
  it("validates ISO calendar dates without accepting normalized invalid dates", () => {
    expect(isIsoCalendarDate("2024-02-29")).toBe(true);
    expect(isIsoCalendarDate("2023-02-29")).toBe(false);
    expect(isIsoCalendarDate("2024-2-09")).toBe(false);
  });

  it("counts calendar days across month, year, and leap-day boundaries", () => {
    expect(differenceInCalendarDays("2024-02-28", "2024-03-01")).toBe(2);
    expect(differenceInCalendarDays("2025-12-31", "2026-01-01")).toBe(1);
    expect(addCalendarDays("2024-02-28", 1)).toBe("2024-02-29");
  });

  it("uses calendar-day arithmetic across a daylight-saving transition", () => {
    expect(differenceInCalendarDays("2026-03-07", "2026-03-09")).toBe(2);
    expect(addCalendarDays("2026-03-08", 1)).toBe("2026-03-09");
  });
});
