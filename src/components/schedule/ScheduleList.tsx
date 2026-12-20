import { format, parseISO } from "date-fns";
import { formatDoses, formatPillCount } from "./formatDose";
import type { ScheduleDayPresentation } from "./types";

interface ScheduleListProps {
  days: ScheduleDayPresentation[];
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
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr
                className={[
                  day.isHoldDay ? "is-hold-day" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                key={day.date}
              >
                <th scope="row">
                  <time dateTime={day.date}>
                    {day.isHoldDay ? (
                      <strong>{format(parseISO(day.date), "PPP")}</strong>
                    ) : (
                      format(parseISO(day.date), "PPP")
                    )}
                  </time>
                </th>
                <td>
                  {day.isHoldDay ? (
                    <strong>{formatDoses(day.doses)}</strong>
                  ) : (
                    formatDoses(day.doses)
                  )}
                </td>
                <td>
                  {day.isHoldDay ? (
                    <strong>{formatPillCount(day.totalQuantity)}</strong>
                  ) : (
                    formatPillCount(day.totalQuantity)
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
