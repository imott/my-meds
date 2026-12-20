import { addDays, format, parseISO } from "date-fns";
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
  planLabel: "Increase, hold, then decrease",
  startDate: "2026-03-31",
  endDate: "2026-04-04",
  meals: ["breakfast", "lunch", "dinner"],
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
      isHoldDay: false,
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
      isHoldDay: false,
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
      isHoldDay: true,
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
      isHoldDay: false,
    },
    {
      date: "2026-04-04",
      doses: [{ meal: "breakfast", quantity: "1" }],
      totalQuantity: "1",
      phase: "decrease",
      isStartDay: false,
      isPeakDay: false,
      isEndDay: true,
      isHoldDay: false,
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

  it("offers phase checkboxes and only shows starting doses for selected meals", () => {
    const markup = renderToStaticMarkup(
      <ScheduleSetupForm
        initialValues={{ meals: ["breakfast", "dinner"] }}
        onSubmit={vi.fn()}
      />,
    );

    expect(markup).toContain('name="increaseEnabled"');
    expect(markup).toContain('name="decreaseEnabled"');
    expect(markup).toContain('name="meals"');
    expect(markup).toContain("schedule-startingDoseBreakfast");
    expect(markup).toContain("schedule-startingDoseDinner");
    expect(markup).not.toContain("schedule-startingDoseLunch");
    expect(markup).toContain('value="0"');
    expect(markup).toMatch(/name="startingDoseBreakfast"[^>]*value="0"/);
    expect(markup).toMatch(/name="increaseEveryDays"[^>]*value="1"/);
    expect(markup).toMatch(/name="increaseAmount"[^>]*value="1"/);
    expect(markup).toContain("Generate calendar");
  });

  it("lets the clinician select any combination of meal times", () => {
    const markup = renderToStaticMarkup(
      <ScheduleSetupForm
        initialValues={{ meals: ["breakfast", "lunch"] }}
        onSubmit={vi.fn()}
      />,
    );

    expect(markup).toContain("You can choose one, two, or all three.");
    expect(markup).toContain("Breakfast");
    expect(markup).toContain("Lunch");
    expect(markup).toContain("Dinner");
    expect(markup).not.toContain("Twice daily (breakfast and dinner)");
  });

  it("defaults the start date to today and all required number inputs", () => {
    const markup = renderToStaticMarkup(
      <ScheduleSetupForm initialValues={{ decreaseEnabled: true }} onSubmit={vi.fn()} />,
    );

    expect(markup).toMatch(
      new RegExp(`name="startDate" value="${format(new Date(), "yyyy-MM-dd")}"`),
    );
    expect(markup).toMatch(/name="startingDoseBreakfast"[^>]*value="0"/);
    expect(markup).toMatch(/name="increaseEveryDays"[^>]*value="1"/);
    expect(markup).toMatch(/name="decreaseEveryDays"[^>]*value="1"/);
    expect(markup).toMatch(/name="increaseAmount"[^>]*value="1"/);
    expect(markup).toMatch(/name="decreaseAmount"[^>]*value="1"/);
    expect(markup).toMatch(/name="increaseTargetTotal"[^>]*value="0"/);
    expect(markup).toMatch(/name="decreaseTargetTotal"[^>]*value="0"/);
    expect(markup).toMatch(/name="holdDays"[^>]*value="0"/);
  });

  it("pre-fills conditional end dates with a future date", () => {
    const markup = renderToStaticMarkup(
      <ScheduleSetupForm
        initialValues={{
          increaseEndpoint: "date",
          decreaseEnabled: true,
          decreaseEndpoint: "date",
        }}
        onSubmit={vi.fn()}
      />,
    );
    const startDate = markup.match(/name="startDate" value="([^"]+)"/)?.[1];
    expect(startDate).toBe(format(new Date(), "yyyy-MM-dd"));
    const futureDate = format(addDays(parseISO(startDate ?? ""), 7), "yyyy-MM-dd");

    expect(markup).toMatch(
      new RegExp(`name="increaseEndDate" value="${futureDate}"`),
    );
    expect(markup).toMatch(
      new RegExp(`name="decreaseEndDate" value="${futureDate}"`),
    );
  });

  it("offers daily-total and date endpoints for increase and decrease", () => {
    const markup = renderToStaticMarkup(
      <ScheduleSetupForm
        initialValues={{
          increaseEndpoint: "date",
          decreaseEnabled: true,
          decreaseEndpoint: "date",
        }}
        onSubmit={vi.fn()}
      />,
    );

    expect(markup).toContain('id="schedule-increaseEndDate"');
    expect(markup).toContain('id="schedule-decreaseEndDate"');
    expect(markup).toContain("This is a cutoff");
    expect(markup).toContain("schedule-hold-days");
    expect(markup).toContain("Pills to add each time");
    expect(markup).toContain("Half pills are supported (for example, 0.5).");
    expect(markup).toContain('name="increaseStartMeal"');
    expect(markup).not.toContain("Dose step size");
    expect(markup).not.toContain("<select");
  });

  it("renders per-meal amounts and offers whole-page, calendar, and list printing", () => {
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
    expect(markup).not.toContain('<th scope="col">Milestone</th>');
    expect(markup).not.toContain("Increase target · End");
    expect(markup).toContain('class="schedule-calendar-day is-hold-day"');
    expect(markup).toContain('<tr class="is-hold-day">');
    expect(markup).toContain("<strong>Breakfast: 1 pill</strong>");
    expect(markup).toContain("Chronological list");
    expect(markup).toContain("Print / Save whole page");
    expect(markup).toContain("Print calendar");
    expect(markup).toContain("Print list");
  });

  it("supports an accessible empty calendar state", () => {
    const markup = renderToStaticMarkup(<ScheduleCalendar days={[]} />);

    expect(markup).toContain("No schedule data to display.");
  });

  it("routes an individual print action to the requested view", () => {
    const onPrint = vi.fn();
    const button = PrintScheduleButton({ onPrint, target: "calendar" });

    button.props.onClick();

    expect(onPrint).toHaveBeenCalledWith("calendar");
  });
});
