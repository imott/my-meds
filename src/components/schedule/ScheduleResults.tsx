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
  onPrint?: () => void;
}

export function PrintScheduleButton({ onPrint }: { onPrint?: () => void }) {
  return (
    <button
      className="schedule-button schedule-no-print"
      type="button"
      onClick={onPrint ?? (() => window.print())}
    >
      Print / Save as PDF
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
          <p className="schedule-eyebrow">Medication schedule calculator</p>
          <h1>Schedule results</h1>
          <p>Review the entered parameters and displayed schedule values.</p>
        </header>

        <SafetyNotice />
        <ScheduleSummary schedule={schedule} />
        <ScheduleCalendar days={schedule.days} />
        <ScheduleList
          days={schedule.days}
          quantityUnit={schedule.quantityUnit}
        />

        <div className="schedule-actions schedule-no-print">
          <PrintScheduleButton onPrint={onPrint} />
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
