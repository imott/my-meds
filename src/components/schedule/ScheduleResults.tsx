import { SafetyNotice } from "./SafetyNotice";
import { ScheduleCalendar } from "./ScheduleCalendar";
import { ScheduleList } from "./ScheduleList";
import { ScheduleSummary } from "./ScheduleSummary";
import type { SchedulePresentation } from "./types";
import "./schedule-presentation.css";

interface ScheduleResultsProps {
  schedule: SchedulePresentation;
  onEdit: () => void;
  onStartAgain: () => void;
  onPrint?: (target: SchedulePrintTarget) => void;
}

export type SchedulePrintTarget = "page" | "calendar" | "list";

function printSchedule(target: SchedulePrintTarget) {
  if (target === "page") {
    window.print();
    return;
  }

  const clearTarget = () => {
    delete document.body.dataset.schedulePrintTarget;
  };
  document.body.dataset.schedulePrintTarget = target;
  window.addEventListener("afterprint", clearTarget, { once: true });
  window.print();
}

export function PrintScheduleButton({
  onPrint,
  target = "page",
  label = "Print / Save whole page",
}: {
  onPrint?: (target: SchedulePrintTarget) => void;
  target?: SchedulePrintTarget;
  label?: string;
}) {
  return (
    <button
      className="schedule-button schedule-no-print"
      type="button"
      onClick={onPrint ? () => onPrint(target) : () => printSchedule(target)}
    >
      {label}
    </button>
  );
}

export function ScheduleResults({
  schedule,
  onEdit,
  onStartAgain,
  onPrint,
}: ScheduleResultsProps) {
  return (
    <main className="schedule-page">
      <div className="schedule-content">
        <header className="schedule-page-header">
          <p className="schedule-eyebrow">Clinician-prepared calendar</p>
          <h1>Medication schedule calendar</h1>
          <p>
            Review every date and meal dose before sharing this calendar with a
            patient.
          </p>
        </header>

        <SafetyNotice />
        <ScheduleSummary schedule={schedule} />
        <ScheduleCalendar days={schedule.days} />
        <ScheduleList days={schedule.days} />

        <div className="schedule-actions schedule-no-print">
          <PrintScheduleButton onPrint={onPrint} target="page" />
          <PrintScheduleButton
            onPrint={onPrint}
            target="calendar"
            label="Print calendar"
          />
          <PrintScheduleButton
            onPrint={onPrint}
            target="list"
            label="Print list"
          />
          <button
            className="schedule-button schedule-button-secondary"
            type="button"
            onClick={onEdit}
          >
            Edit inputs
          </button>
          <button
            className="schedule-text-button"
            type="button"
            onClick={onStartAgain}
          >
            Start again
          </button>
        </div>
      </div>
    </main>
  );
}
