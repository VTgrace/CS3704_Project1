<!--
Story produced from the team contract enhancement ideas: "Allow users to save
schedules as a pdf or excel sheet" and "Add a mock schedule chart to view
total timings". AI-generated following docs/templates/user-story.md; reviewed
by the team in the pull request.
Grounded in: src/src/components/ScheduleCalendar.tsx,
src/src/components/ScheduleTotals.tsx, src/src/services/scheduleExport.ts,
src/src/styles.css (print rules).
-->

# User Stories: Hokie Scheduler

## US-005 — Save my schedule and see my weekly time

**Story:** As a student who has built a schedule in Hokie Scheduler, I want to save it as a spreadsheet or PDF and see how much time each day takes, so that I can keep a copy outside the app and judge whether the week is balanced.

**Acceptance Criteria**
1. Given my schedule has at least one event, when I choose "Export to Excel", then a CSV file named for the semester (e.g. `hokie-schedule-fall-2026.csv`) downloads and opens in Excel with the columns Day, Start, End, Title, Course name, Type, Location, Notes.
2. Given an event meets on several days, when I export, then it appears as one row per day, ordered Monday first and then by start time, and each row is marked "Class" (it has a course) or "Personal".
3. Given a title, location, or note contains a comma, quotation mark, or line break, when I export, then that value stays in one cell.
4. Given a title or note begins with `=`, `+`, `-`, or `@`, when I export, then the cell is written so a spreadsheet shows it as text and does not run it as a formula.
5. Given my schedule is empty, when I look at the export control, then "Export to Excel" is disabled.
6. Given I choose "Print / PDF", when the browser print dialog opens, then the page to print contains only My Schedule and the weekly totals (no filters, recommendations, or buttons), so that "Save as PDF" produces a clean copy.
7. Given my schedule, when I look below the calendar, then a "Weekly time" chart shows one bar per weekday split into class time and personal time, with the day's total written beside it and "Free" for a day with nothing scheduled.
8. Given my schedule, when I look at the weekly totals, then I see total class time, total personal time, the combined total, and the busiest day.
9. Given two events on the same day overlap in time, when totals are calculated, then the overlapping time is counted once.
10. Given an event is scheduled on Saturday or Sunday, when totals are shown, then that day is added to the chart; otherwise only Monday to Friday are shown.
11. Given I add or remove an event, when the calendar updates, then the weekly totals update to match.

**Priority:** Should-have (MoSCoW)

**Related requirements:** Team contract enhancement ideas "Allow users to save schedules as a pdf or excel sheet" and "Add a mock schedule chart to view total timings". Tests: `src/src/services/scheduleExport.test.ts`, `src/src/components/ScheduleTotals.test.tsx`.

**Assumptions / dependencies:**
- "Excel" means a CSV file, which Excel, Numbers, and Google Sheets open directly; no spreadsheet library is added.
- "PDF" uses the browser's own print dialog and its "Save as PDF" destination; no PDF library is added.
- Totals describe the one sample week the calendar shows. Events do not carry credit hours, so credits are not totalled.
