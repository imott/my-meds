import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SafetyNotice } from "../src/components/schedule/SafetyNotice";
import { ScheduleCalendar } from "../src/components/schedule/ScheduleCalendar";
import {
  PrintScheduleButton,
  ScheduleResults,
} from "../src/components/schedule/ScheduleResults";
import { ScheduleSetupForm } from "../src/components/schedule/ScheduleSetupForm";
import type { SchedulePresentation } from "../src/components/schedule/types";

const schedule: SchedulePresentation = {
  plan: "increase-hold-decrease",
  planLabel: "Increase, hold, then decrease",
  startDate: "2026-03-31",
  endDate: "2026-04-04",
  dosesPerDay: 3,
  quantityIncrement: "1",
  startQuantity: "2",
  endQuantity: "1",
  startingDoses: [
    { meal: "breakfast", quantity: "1" },
    { meal: "dinner", quantity: "1" },
  ],
  endingDoses: [{ meal: "breakfast", quantity: "1" }],
  peakDate: "2026-04-01",
  peakQuantity: "3",
  peakDoses: [
    { meal: "breakfast", quantity: "1" },
    { meal: "lunch", quantity: "1" },
    { meal: "dinner", quantity: "1" },
  ],
  increase: {
    everyDays: "1",
    amount: "1",
    targetTotal: "3",
    startMeal: "dinner",
  },
  holdDays: 2,
  decrease: {
    everyDays: "1",
    amount: "1",
    targetTotal: "1",
    startMeal: "breakfast",
  },
  days: [
    {
      date: "2026-03-31",
      doses: [
        { meal: "breakfast", quantity: "1" },
        { meal: "dinner", quantity: "1" },
      ],
      totalQuantity: "2",
      phase: "start",
      isStartDay: true,
      isPeakDay: false,
      isEndDay: false,
    },
    {
      date: "2026-04-01",
      doses: [
        { meal: "breakfast", quantity: "1" },
        { meal: "lunch", quantity: "1" },
        { meal: "dinner", quantity: "1" },
      ],
      totalQuantity: "3",
      phase: "increase",
      isStartDay: false,
      isPeakDay: true,
      isEndDay: false,
    },
    {
      date: "2026-04-02",
      doses: [
        { meal: "breakfast", quantity: "1" },
        { meal: "lunch", quantity: "1" },
        { meal: "dinner", quantity: "1" },
      ],
      totalQuantity: "3",
      phase: "hold",
      isStartDay: false,
      isPeakDay: false,
      isEndDay: false,
    },
    {
      date: "2026-04-03",
      doses: [
        { meal: "breakfast", quantity: "1" },
        { meal: "lunch", quantity: "1" },
      ],
      totalQuantity: "2",
      phase: "decrease",
      isStartDay: false,
      isPeakDay: false,
      isEndDay: false,
    },
    {
      date: "2026-04-04",
      doses: [{ meal: "breakfast", quantity: "1" }],
      totalQuantity: "1",
      phase: "decrease",
      isStartDay: false,
      isPeakDay: false,
      isEndDay: true,
    },
  ],
};

describe("medication schedule presentation", () => {
  it("explains the clinician-facing purpose and required review", () => {
    const markup = renderToStaticMarkup(<SafetyNotice />);

    expect(markup).toContain("Clinician review required");
    expect(markup).toContain("not patient self-service");
    expect(markup).toContain(
      "it does not recommend doses or determine whether a medication plan is appropriate.",
    );
    expect(markup).toContain("before sharing the calendar with a patient");
  });

  it("shows clinician-defined plan fields and only the active meal inputs", () => {
    const markup = renderToStaticMarkup(
      <ScheduleSetupForm
        initialValues={{ dosesPerDay: "2", plan: "decrease" }}
        onSubmit={vi.fn()}
      />,
    );

    expect(markup).toContain("For prescribing clinicians");
    expect(markup).toContain("schedule-decreaseStartMeal");
    expect(markup).toContain("schedule-startingDoseBreakfast");
    expect(markup).toContain("schedule-startingDoseDinner");
    expect(markup).not.toContain("schedule-startingDoseLunch");
    expect(markup).toContain("Generate calendar");
    expect(markup).not.toContain("schedule-approved");
  });

  it("lets a once-daily plan choose a time of day", () => {
    const markup = renderToStaticMarkup(
      <ScheduleSetupForm initialValues={{ dosesPerDay: "1" }} onSubmit={vi.fn()} />,
    );

    expect(markup).toContain("Time of day");
    expect(markup).toContain("Breakfast");
    expect(markup).toContain("Lunch");
    expect(markup).toContain("Dinner");
  });

  it("uses a calendar end date instead of a target dose for date-ended increases", () => {
    const markup = renderToStaticMarkup(
      <ScheduleSetupForm
        initialValues={{ plan: "increase-until-date" }}
        onSubmit={vi.fn()}
      />,
    );

    expect(markup).toContain('id="schedule-increaseEndDate"');
    expect(markup).not.toContain('id="schedule-increaseTargetTotal"');
  });

  it("renders per-meal amounts and omits zero-dose meals from the calendar", () => {
    const markup = renderToStaticMarkup(
      <ScheduleResults
        schedule={schedule}
        onEdit={vi.fn()}
        onStartAgain={vi.fn()}
      />,
    );

    expect(markup).toContain("Increase, hold, then decrease");
    expect(markup).toContain("Breakfast: 1 pill");
    expect(markup).toContain("Dinner: 1 pill");
    expect(markup).not.toContain("Lunch: 0 pills");
    expect(markup).toContain("Increase target");
    expect(markup).toContain("Chronological list");
    expect(markup).toContain("Print / Save as PDF");
  });

  it("supports an accessible empty calendar state", () => {
    const markup = renderToStaticMarkup(<ScheduleCalendar days={[]} />);

    expect(markup).toContain("No schedule data to display.");
  });

  it("calls the supplied print action", () => {
    const onPrint = vi.fn();
    const button = PrintScheduleButton({ onPrint });

    button.props.onClick();

    expect(onPrint).toHaveBeenCalledOnce();
  });
});
