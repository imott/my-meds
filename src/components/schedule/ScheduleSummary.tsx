import { format, parseISO } from "date-fns";
import type { SchedulePresentation } from "./types";

interface ScheduleSummaryProps {
  schedule: SchedulePresentation;
}

export function ScheduleSummary({ schedule }: ScheduleSummaryProps) {
  const isTargetDate = schedule.mode === "target-date";

  return (
    <section
      className="schedule-summary"
      aria-labelledby="schedule-summary-heading"
    >
      <h2 id="schedule-summary-heading">Schedule summary</h2>
      <dl className="schedule-summary-grid">
        <div>
          <dt>Direction</dt>
          <dd>{schedule.direction === "increase" ? "Increase" : "Decrease"}</dd>
        </div>
        <div>
          <dt>Calculation method</dt>
          <dd>
            {isTargetDate ? "Target date and quantity" : "Fixed daily change"}
          </dd>
        </div>
        <div>
          <dt>Starting quantity</dt>
          <dd>
            {schedule.startQuantity} {schedule.quantityUnit}
          </dd>
        </div>
        <div>
          <dt>Start date</dt>
          <dd>
            <time dateTime={schedule.startDate}>
              {format(parseISO(schedule.startDate), "PPP")}
            </time>
          </dd>
        </div>
        <div>
          <dt>{isTargetDate ? "Target quantity" : "End quantity"}</dt>
          <dd>
            {schedule.endQuantity} {schedule.quantityUnit}
          </dd>
        </div>
        <div>
          <dt>{isTargetDate ? "Target date" : "End date"}</dt>
          <dd>
            <time dateTime={schedule.endDate}>
              {format(parseISO(schedule.endDate), "PPP")}
            </time>
          </dd>
        </div>
        <div>
          <dt>Permitted increment</dt>
          <dd>{schedule.quantityIncrement} tablets</dd>
        </div>
      </dl>
    </section>
  );
}
