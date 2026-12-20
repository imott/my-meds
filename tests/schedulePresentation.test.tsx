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
  direction: "increase",
  mode: "target-date",
  startDate: "2026-03-31",
  startQuantity: "1",
  endDate: "2026-04-02",
  endQuantity: "2",
  quantityIncrement: "0.5",
  quantityUnit: "tablets per day",
  days: [
    {
      date: "2026-03-31",
      quantity: "1",
      isStartDay: true,
      isTargetDay: false,
    },
    {
      date: "2026-04-01",
      quantity: "1.5",
      isStartDay: false,
      isTargetDay: false,
    },
    {
      date: "2026-04-02",
      quantity: "2",
      isStartDay: false,
      isTargetDay: true,
    },
  ],
};

describe("medication schedule presentation", () => {
  it("renders the full safety copy", () => {
    const markup = renderToStaticMarkup(<SafetyNotice />);

    expect(markup).toContain(
      "This tool only calculates a schedule from values entered by the user.",
    );
    expect(markup).toContain(
      "Use only a schedule prescribed or explicitly approved by a doctor or pharmacist.",
    );
    expect(markup).toContain(
      "A mathematical progression is not a clinical recommendation.",
    );
  });

  it("shows only fields for the selected setup method", () => {
    const markup = renderToStaticMarkup(
      <ScheduleSetupForm
        initialValues={{ mode: "target-date" }}
        onSubmit={vi.fn()}
      />,
    );

    expect(markup).toContain('id="schedule-target-date"');
    expect(markup).toContain('id="schedule-target-quantity"');
    expect(markup).not.toContain('id="schedule-daily-change"');
    expect(markup).toContain('id="schedule-approved"');
    expect(markup).toContain("Review entered values");
  });

  it("renders matching summary, calendar, list, and print action", () => {
    const markup = renderToStaticMarkup(
      <ScheduleResults
        schedule={schedule}
        onEdit={vi.fn()}
        onStartAgain={vi.fn()}
      />,
    );

    expect(markup).toContain("Schedule summary");
    expect(markup).toContain("March 2026");
    expect(markup).toContain("April 2026");
    expect(markup).toContain("1.5");
    expect(markup).toContain("Start");
    expect(markup).toContain("Target");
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
