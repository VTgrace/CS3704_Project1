import type { ScheduleEvent } from "../types";
import { formatTime } from "./scheduler";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
// Monday first, weekend last, matching the calendar.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAYS = [1, 2, 3, 4, 5];

export interface ScheduleRow {
  day: string;
  start: string;
  end: string;
  title: string;
  courseName: string;
  type: "Class" | "Personal";
  location: string;
  notes: string;
}

const isClass = (event: ScheduleEvent) => Boolean(event.courseId);

// One row per meeting: an event on Mon/Wed/Fri becomes three rows, ordered by
// day and then start time.
export function scheduleRows(events: ScheduleEvent[]): ScheduleRow[] {
  return DAY_ORDER.flatMap((day) =>
    events
      .filter((e) => e.days.includes(day))
      .sort(
        (a, b) =>
          a.start - b.start || a.end - b.end || a.title.localeCompare(b.title),
      )
      .map((e) => ({
        day: DAY_NAMES[day],
        start: formatTime(e.start),
        end: formatTime(e.end),
        title: e.title,
        courseName: e.courseName ?? "",
        type: isClass(e) ? ("Class" as const) : ("Personal" as const),
        location: e.location,
        notes: e.notes ?? "",
      })),
  );
}

const HEADERS: [keyof ScheduleRow, string][] = [
  ["day", "Day"],
  ["start", "Start"],
  ["end", "End"],
  ["title", "Title"],
  ["courseName", "Course name"],
  ["type", "Type"],
  ["location", "Location"],
  ["notes", "Notes"],
];

// Event titles and notes are typed by the user. A cell starting with = + - or
// @ would run as a formula when the file is opened in Excel, so it is
// neutralised with a leading apostrophe.
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

// Excel-compatible CSV: CRLF line endings, quoted where needed.
export function scheduleCsv(events: ScheduleEvent[]): string {
  const lines = [
    HEADERS.map(([, label]) => label),
    ...scheduleRows(events).map((row) => HEADERS.map(([key]) => row[key])),
  ];
  return (
    lines.map((cells) => cells.map(csvCell).join(",")).join("\r\n") + "\r\n"
  );
}

export function csvFileName(semester: string): string {
  const slug = semester
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `hokie-schedule${slug ? `-${slug}` : ""}.csv`;
}

export interface DayTotal {
  day: number;
  label: string;
  classMinutes: number;
  personalMinutes: number;
  // First start and last end of anything that day, or null when it is free.
  start: number | null;
  end: number | null;
}

export interface WeeklyTotals {
  days: DayTotal[];
  classMinutes: number;
  personalMinutes: number;
  totalMinutes: number;
  busiest: DayTotal | null;
  freeDays: string[];
}

// Minutes covered by a set of events, counting overlapping time once.
function coveredMinutes(events: ScheduleEvent[]): number {
  const spans = events
    .filter((e) => e.end > e.start)
    .map((e) => [e.start, e.end])
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let reach = -Infinity;
  for (const [start, end] of spans) {
    if (end <= reach) continue;
    total += end - Math.max(start, reach);
    reach = end;
  }
  return total;
}

// Time committed on each day of the sample week. Weekend days appear only
// when something is scheduled on them.
export function weeklyTotals(events: ScheduleEvent[]): WeeklyTotals {
  const shown = DAY_ORDER.filter(
    (day) => WEEKDAYS.includes(day) || events.some((e) => e.days.includes(day)),
  );
  const days = shown.map((day) => {
    const onDay = events.filter((e) => e.days.includes(day) && e.end > e.start);
    return {
      day,
      label: DAY_NAMES[day].slice(0, 3),
      classMinutes: coveredMinutes(onDay.filter(isClass)),
      personalMinutes: coveredMinutes(onDay.filter((e) => !isClass(e))),
      start: onDay.length ? Math.min(...onDay.map((e) => e.start)) : null,
      end: onDay.length ? Math.max(...onDay.map((e) => e.end)) : null,
    };
  });
  const classMinutes = days.reduce((n, d) => n + d.classMinutes, 0);
  const personalMinutes = days.reduce((n, d) => n + d.personalMinutes, 0);
  const load = (d: DayTotal) => d.classMinutes + d.personalMinutes;
  const busiest = days.reduce<DayTotal | null>(
    (best, d) => (load(d) > (best ? load(best) : 0) ? d : best),
    null,
  );
  return {
    days,
    classMinutes,
    personalMinutes,
    totalMinutes: classMinutes + personalMinutes,
    busiest,
    freeDays: days.filter((d) => load(d) === 0).map((d) => d.label),
  };
}

// 150 -> "2h 30m", 60 -> "1h", 45 -> "45m", 0 -> "0h".
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return m ? `${m}m` : "0h";
  return m ? `${h}h ${m}m` : `${h}h`;
}
