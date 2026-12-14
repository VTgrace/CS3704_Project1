// AI-generated tests; a teammate reviews them in the pull request, per the
// team AI policy.
import test from "node:test";
import assert from "node:assert/strict";
import type { ScheduleEvent } from "../types";
import {
  csvFileName,
  formatDuration,
  scheduleCsv,
  scheduleRows,
  weeklyTotals,
} from "./scheduleExport";

const event = (overrides: Partial<ScheduleEvent> = {}): ScheduleEvent => ({
  id: "e1",
  title: "CS 3114",
  courseName: "Data Structures and Algorithms",
  courseId: "CS 3114",
  days: [1, 3],
  start: 600,
  end: 675,
  location: "Torgersen Hall",
  color: "pink",
  ...overrides,
});
const gym = event({
  id: "gym",
  title: "Gym",
  courseName: undefined,
  courseId: undefined,
  days: [2],
  start: 960,
  end: 1020,
  location: "Rec Center",
});

test("rows list one meeting per day, Monday first, then by start time", () => {
  const rows = scheduleRows([
    gym,
    event(),
    event({
      id: "early",
      title: "MATH 2114",
      courseId: "MATH 2114",
      days: [3],
      start: 480,
      end: 530,
    }),
    event({ id: "sun", title: "Study group", courseId: undefined, days: [0] }),
  ]);
  assert.deepEqual(
    rows.map((r) => [r.day, r.start, r.title, r.type]),
    [
      ["Monday", "10:00 AM", "CS 3114", "Class"],
      ["Tuesday", "4:00 PM", "Gym", "Personal"],
      ["Wednesday", "8:00 AM", "MATH 2114", "Class"],
      ["Wednesday", "10:00 AM", "CS 3114", "Class"],
      ["Sunday", "10:00 AM", "Study group", "Personal"],
    ],
  );
  assert.equal(rows[0].end, "11:15 AM");
  assert.equal(rows[0].courseName, "Data Structures and Algorithms");
  assert.equal(rows[1].courseName, "");
  assert.equal(rows[1].notes, "");
});

test("an empty schedule exports only the header row", () => {
  assert.deepEqual(scheduleRows([]), []);
  assert.equal(
    scheduleCsv([]),
    "Day,Start,End,Title,Course name,Type,Location,Notes\r\n",
  );
});

test("CSV quotes commas, quotes, and line breaks", () => {
  const csv = scheduleCsv([
    event({
      days: [1],
      title: 'Lab, "advanced"',
      location: "Room 1\nBasement",
      notes: "bring laptop",
    }),
  ]);
  const [header, ...rest] = csv.split("\r\n");
  assert.equal(header.split(",").length, 8);
  assert.equal(
    rest.join("\r\n"),
    'Monday,10:00 AM,11:15 AM,"Lab, ""advanced""",Data Structures and Algorithms,Class,"Room 1\nBasement",bring laptop\r\n',
  );
});

test("CSV neutralises cells that a spreadsheet would run as formulas", () => {
  const csv = scheduleCsv([
    event({ days: [1], title: '=HYPERLINK("http://x")', notes: "+1 guest" }),
    event({ id: "b", days: [2], title: "@home", location: "-" }),
  ]);
  assert.match(csv, /,"'=HYPERLINK\(""http:\/\/x""\)",/);
  assert.match(csv, /,'\+1 guest\r\n/);
  assert.match(csv, /,'@home,/);
  assert.match(csv, /,'-,/);
  assert.match(csv, /10:00 AM/, "ordinary values are left alone");
});

test("file name is built from the semester", () => {
  assert.equal(csvFileName("Fall 2026"), "hokie-schedule-fall-2026.csv");
  assert.equal(csvFileName("  "), "hokie-schedule.csv");
});

test("weekly totals split class and personal time per weekday", () => {
  const totals = weeklyTotals([event(), gym]);
  assert.deepEqual(
    totals.days.map((d) => [d.label, d.classMinutes, d.personalMinutes]),
    [
      ["Mon", 75, 0],
      ["Tue", 0, 60],
      ["Wed", 75, 0],
      ["Thu", 0, 0],
      ["Fri", 0, 0],
    ],
  );
  assert.equal(totals.classMinutes, 150);
  assert.equal(totals.personalMinutes, 60);
  assert.equal(totals.totalMinutes, 210);
  assert.equal(totals.busiest?.label, "Mon", "first of equally busy days");
  assert.deepEqual(totals.freeDays, ["Thu", "Fri"]);
  assert.deepEqual(
    [totals.days[0].start, totals.days[0].end, totals.days[3].start],
    [600, 675, null],
  );
});

test("an empty week has no busiest day and five free weekdays", () => {
  const totals = weeklyTotals([]);
  assert.equal(totals.totalMinutes, 0);
  assert.equal(totals.busiest, null);
  assert.deepEqual(totals.freeDays, ["Mon", "Tue", "Wed", "Thu", "Fri"]);
});

test("overlapping time is counted once and zero-length events are ignored", () => {
  const totals = weeklyTotals([
    event({ id: "a", days: [1], start: 600, end: 700 }),
    event({ id: "b", days: [1], start: 650, end: 720 }),
    event({ id: "c", days: [1], start: 660, end: 680 }),
    event({ id: "d", days: [1], start: 800, end: 800 }),
  ]);
  assert.equal(totals.days[0].classMinutes, 120);
  assert.equal(totals.days[0].end, 720);
});

test("weekend days are shown only when something is scheduled on them", () => {
  assert.equal(weeklyTotals([event()]).days.length, 5);
  const withSaturday = weeklyTotals([event({ days: [6] })]);
  assert.deepEqual(
    withSaturday.days.map((d) => d.label),
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  );
  assert.equal(withSaturday.busiest?.label, "Sat");
});

test("durations read naturally", () => {
  assert.equal(formatDuration(0), "0h");
  assert.equal(formatDuration(45), "45m");
  assert.equal(formatDuration(60), "1h");
  assert.equal(formatDuration(150), "2h 30m");
});
