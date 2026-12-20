import {
  format,
  getDaysInMonth,
  getDay,
  parseISO,
} from "date-fns";
import type { ScheduleDayPresentation } from "./types";

interface ScheduleCalendarProps {
  days: ScheduleDayPresentation[];
}

const weekdays = [
  ["Sunday", "Su"],
  ["Monday", "Mo"],
  ["Tuesday", "Tu"],
  ["Wednesday", "We"],
  ["Thursday", "Th"],
  ["Friday", "Fr"],
  ["Saturday", "Sa"],
] as const;

export function ScheduleCalendar({ days }: ScheduleCalendarProps) {
  const months = [...new Set(days.map(({ date }) => date.slice(0, 7)))];
  const daysByDate = new Map(days.map((day) => [day.date, day]));

  if (months.length === 0) {
    return <p className="schedule-empty-state">No schedule data to display.</p>;
  }

  return (
    <section
      className="schedule-calendar-section"
      aria-labelledby="schedule-calendar-heading"
    >
      <h2 id="schedule-calendar-heading">Calendar view</h2>
      {months.map((month) => {
        const firstOfMonth = parseISO(`${month}-01`);
        const startWeekday = getDay(firstOfMonth);
        const numberOfDays = getDaysInMonth(firstOfMonth);
        const cells = [
          ...Array.from({ length: startWeekday }, () => null),
          ...Array.from({ length: numberOfDays }, (_, index) => {
            const date = `${month}-${String(index + 1).padStart(2, "0")}`;
            return { date, scheduledDay: daysByDate.get(date) };
          }),
        ];
        while (cells.length % 7 !== 0) cells.push(null);

        return (
          <div className="schedule-month" key={month}>
            <h3>{format(firstOfMonth, "MMMM yyyy")}</h3>
            <table className="schedule-calendar">
              <caption className="schedule-visually-hidden">
                {format(firstOfMonth, "MMMM yyyy")} medication schedule calendar
              </caption>
              <thead>
                <tr>
                  {weekdays.map(([name, shortName]) => (
                    <th scope="col" key={name}>
                      <abbr title={name}>{shortName}</abbr>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: cells.length / 7 }, (_, weekIndex) => (
                  <tr key={`${month}-week-${weekIndex}`}>
                    {cells
                      .slice(weekIndex * 7, weekIndex * 7 + 7)
                      .map((cell, dayIndex) => {
                        if (!cell) {
                          return (
                            <td
                              className="schedule-calendar-empty"
                              key={`${month}-empty-${weekIndex}-${dayIndex}`}
                              aria-hidden="true"
                            />
                          );
                        }

                        const dayNumber = Number(cell.date.slice(-2));
                        const day = cell.scheduledDay;
                        const marks = [
                          day?.isStartDay ? "Start day" : "",
                          day?.isTargetDay ? "Target day" : "",
                        ].filter(Boolean);

                        return (
                          <td
                            className={[
                              "schedule-calendar-day",
                              day?.isStartDay ? "is-start-day" : "",
                              day?.isTargetDay ? "is-target-day" : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            key={cell.date}
                            aria-label={
                              day
                                ? `${format(parseISO(cell.date), "PPP")}: ${day.quantity} tablets per day${marks.length ? `, ${marks.join(", ")}` : ""}`
                                : undefined
                            }
                          >
                            <time dateTime={cell.date}>{dayNumber}</time>
                            {day && (
                              <>
                                <span className="schedule-calendar-quantity">
                                  {day.quantity}
                                </span>
                                {marks.length > 0 && (
                                  <span className="schedule-day-marker">
                                    {marks.join(" · ")}
                                  </span>
                                )}
                              </>
                            )}
                          </td>
                        );
                      })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      <p className="schedule-help-text">
        Calendar values are also available in the chronological list below.
      </p>
    </section>
  );
}
