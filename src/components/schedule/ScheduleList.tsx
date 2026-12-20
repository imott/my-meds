import { format, parseISO } from "date-fns";
import { formatDoses, formatPillCount } from "./formatDose";
import type { ScheduleDayPresentation } from "./types";

interface ScheduleListProps {
  days: ScheduleDayPresentation[];
}

function getMilestones(day: ScheduleDayPresentation): string {
  return [
    day.isStartDay ? "Start" : "",
    day.isPeakDay ? "Increase target" : "",
    day.isEndDay ? "End" : "",
  ]
    .filter(Boolean)
    .join(", ") || "—";
}

export function ScheduleList({ days }: ScheduleListProps) {
  return (
    <section
      className="schedule-list-section"
      aria-labelledby="schedule-list-heading"
    >
      <h2 id="schedule-list-heading">Chronological list</h2>
      <div className="schedule-table-wrapper">
        <table className="schedule-list">
          <caption className="schedule-visually-hidden">
            Daily medication doses by meal in chronological order
          </caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Doses by meal</th>
              <th scope="col">Daily total</th>
              <th scope="col">Milestone</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr
                className={[
                  day.isStartDay ? "is-start-day" : "",
                  day.isPeakDay ? "is-peak-day" : "",
                  day.isEndDay ? "is-end-day" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                key={day.date}
              >
                <th scope="row">
                  <time dateTime={day.date}>
                    {format(parseISO(day.date), "PPP")}
                  </time>
                </th>
                <td>{formatDoses(day.doses)}</td>
                <td>{formatPillCount(day.totalQuantity)}</td>
                <td>{getMilestones(day)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
