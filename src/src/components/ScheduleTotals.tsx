import type { ScheduleEvent } from "../types";
import { formatTime } from "../services/scheduler";
import { formatDuration, weeklyTotals } from "../services/scheduleExport";

// Weekly time chart: one bar per day, split into class time and personal
// commitments, with the totals written out so the chart is not the only way
// to read them.
export function ScheduleTotals({ events }: { events: ScheduleEvent[] }) {
  const totals = weeklyTotals(events);
  const longest = Math.max(
    60,
    ...totals.days.map((d) => d.classMinutes + d.personalMinutes),
  );
  return (
    <section
      className="schedule-totals"
      aria-labelledby="schedule-totals-title"
    >
      <div className="totals-head">
        <h3 id="schedule-totals-title">Weekly time</h3>
        <ul className="totals-legend">
          <li>
            <span className="swatch class" aria-hidden="true" />
            Classes
          </li>
          <li>
            <span className="swatch personal" aria-hidden="true" />
            Personal
          </li>
        </ul>
      </div>
      <dl className="totals-summary">
        <div>
          <dt>Classes</dt>
          <dd>{formatDuration(totals.classMinutes)}</dd>
        </div>
        <div>
          <dt>Personal</dt>
          <dd>{formatDuration(totals.personalMinutes)}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>{formatDuration(totals.totalMinutes)}</dd>
        </div>
        <div>
          <dt>Busiest day</dt>
          <dd>
            {totals.busiest
              ? `${totals.busiest.label} · ${formatDuration(totals.busiest.classMinutes + totals.busiest.personalMinutes)}`
              : "None"}
          </dd>
        </div>
      </dl>
      <ul className="totals-chart">
        {totals.days.map((d) => {
          const minutes = d.classMinutes + d.personalMinutes;
          return (
            <li key={d.day}>
              <strong>{d.label}</strong>
              <div className="totals-bar" aria-hidden="true">
                <span
                  className="class"
                  style={{ width: `${(d.classMinutes / longest) * 100}%` }}
                />
                <span
                  className="personal"
                  style={{ width: `${(d.personalMinutes / longest) * 100}%` }}
                />
              </div>
              <span className="totals-value">
                {minutes ? formatDuration(minutes) : "Free"}
                <span className="sr-only">
                  {minutes
                    ? `: ${formatDuration(d.classMinutes)} of classes, ${formatDuration(d.personalMinutes)} personal, from ${formatTime(d.start!)} to ${formatTime(d.end!)}`
                    : ""}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
