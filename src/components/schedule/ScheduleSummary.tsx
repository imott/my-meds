import { format, parseISO } from "date-fns";
import { mealLabels } from "../../domain/mealUtils";
import { formatDoses, formatPillCount } from "./formatDose";
import type {
  SchedulePhasePresentation,
  SchedulePresentation,
} from "./types";

interface ScheduleSummaryProps {
  schedule: SchedulePresentation;
}

function formatPhase(
  phase: SchedulePhasePresentation,
  direction: "increase" | "decrease",
): string {
  const endpoint = phase.targetTotal
    ? `to ${formatPillCount(phase.targetTotal)} per day`
    : phase.endDate
      ? `through ${format(parseISO(phase.endDate), "PPP")}`
      : "";
  return `${direction === "increase" ? "Increase" : "Decrease"} by ${formatPillCount(phase.amount)} every ${phase.everyDays} ${phase.everyDays === "1" ? "day" : "days"} ${endpoint}, starting at ${mealLabels[phase.startMeal]}.`;
}

export function ScheduleSummary({ schedule }: ScheduleSummaryProps) {
  const frequencyLabel =
    schedule.dosesPerDay === 1
      ? "Once daily"
      : schedule.dosesPerDay === 2
        ? "Twice daily"
        : "Three times daily";

  return (
    <section
      className="schedule-summary"
      aria-labelledby="schedule-summary-heading"
    >
      <h2 id="schedule-summary-heading">Schedule summary</h2>
      <dl className="schedule-summary-grid">
        <div>
          <dt>Plan</dt>
          <dd>{schedule.planLabel}</dd>
        </div>
        <div>
          <dt>Dose times per day</dt>
          <dd>{frequencyLabel}</dd>
        </div>
        <div>
          <dt>Starting doses</dt>
          <dd>{formatDoses(schedule.startingDoses)}</dd>
        </div>
        <div>
          <dt>Starting daily total</dt>
          <dd>{formatPillCount(schedule.startQuantity)}</dd>
        </div>
        <div>
          <dt>First date</dt>
          <dd>
            <time dateTime={schedule.startDate}>
              {format(parseISO(schedule.startDate), "PPP")}
            </time>
          </dd>
        </div>
        {schedule.increase && (
          <div>
            <dt>Increase instructions</dt>
            <dd>{formatPhase(schedule.increase, "increase")}</dd>
          </div>
        )}
        {schedule.peakQuantity && schedule.peakDate && schedule.peakDoses && (
          <>
            <div>
              <dt>Increase target reached</dt>
              <dd>
                {format(parseISO(schedule.peakDate), "PPP")} —{" "}
                {formatPillCount(schedule.peakQuantity)}
              </dd>
            </div>
            <div>
              <dt>Doses at increase target</dt>
              <dd>{formatDoses(schedule.peakDoses)}</dd>
            </div>
          </>
        )}
        {schedule.holdDays !== undefined && (
          <div>
            <dt>Days at increase target</dt>
            <dd>{schedule.holdDays}</dd>
          </div>
        )}
        {schedule.decrease && (
          <div>
            <dt>Decrease instructions</dt>
            <dd>{formatPhase(schedule.decrease, "decrease")}</dd>
          </div>
        )}
        <div>
          <dt>Ending doses</dt>
          <dd>{formatDoses(schedule.endingDoses)}</dd>
        </div>
        <div>
          <dt>Ending daily total</dt>
          <dd>{formatPillCount(schedule.endQuantity)}</dd>
        </div>
        <div>
          <dt>Final date</dt>
          <dd>
            <time dateTime={schedule.endDate}>
              {format(parseISO(schedule.endDate), "PPP")}
            </time>
          </dd>
        </div>
        <div>
          <dt>Smallest pill increment</dt>
          <dd>{formatPillCount(schedule.quantityIncrement)}</dd>
        </div>
      </dl>
      <p className="schedule-help-text">
        Changes rotate one pill increment at a time through the active meals,
        starting at the selected meal. Meals with zero doses are omitted.
      </p>
    </section>
  );
}
