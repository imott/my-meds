import { format, parseISO } from "date-fns";
import type { ScheduleDayPresentation } from "./types";

interface ScheduleListProps {
  days: ScheduleDayPresentation[];
  quantityUnit: string;
}

export function ScheduleList({ days, quantityUnit }: ScheduleListProps) {
  return (
    <section
      className="schedule-list-section"
      aria-labelledby="schedule-list-heading"
    >
      <h2 id="schedule-list-heading">Chronological list</h2>
      <div className="schedule-table-wrapper">
        <table className="schedule-list">
          <caption className="schedule-visually-hidden">
            Daily medication schedule in chronological order
          </caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Quantity ({quantityUnit})</th>
              <th scope="col">Day</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr
                className={[
                  day.isStartDay ? "is-start-day" : "",
                  day.isTargetDay ? "is-target-day" : "",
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
                <td>{day.quantity}</td>
                <td>
                  {day.isStartDay && (
                    <span className="schedule-day-marker">Start</span>
                  )}
                  {day.isTargetDay && (
                    <span className="schedule-day-marker">Target</span>
                  )}
                  {!day.isStartDay && !day.isTargetDay && "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
