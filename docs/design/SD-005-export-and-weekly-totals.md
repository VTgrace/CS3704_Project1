<!--
AI-generated following docs/templates/sequence-diagram.md; reviewed by the team
in the pull request.
Grounded in: docs/requirements/US-005-export-and-weekly-totals.md,
docs/requirements/UC-005-export-and-weekly-totals.md,
src/src/components/ScheduleCalendar.tsx (downloadCsv, "Export to Excel",
"Print / PDF", <ScheduleTotals events={events} />),
src/src/components/ScheduleTotals.tsx,
src/src/services/scheduleExport.ts (scheduleRows, csvCell, scheduleCsv,
csvFileName, coveredMinutes, weeklyTotals, formatDuration),
src/src/services/scheduler.ts (formatTime), src/src/types/index.ts
(ScheduleEvent), src/src/styles.css (@media print),
src/src/services/scheduleExport.test.ts, src/src/components/ScheduleTotals.test.tsx.
-->

# Sequence Diagram: schedule-export-and-weekly-totals

**Document ID:** SD-005
**Derives from:** US-005 — Save my schedule and see my weekly time (see also UC-005)

## Diagram — Export to Excel

```
[ Student ]             [ ScheduleCalendar :UI ]        [ ScheduleExport :module ]        [ Browser :API ]
    |                              |                               |                              |
    | 1. click "Export to Excel"   |                               |                              |
    |----------------------------->|                               |                              |
    |                              |                               |                              |
    |                              | 2. downloadCsv(events, semester)                              |
    |                              |--------------------.          |                              |
    |                              |<-------------------'          |                              |
    |                              |                               |                              |
    |                              | 3. scheduleCsv(events)        |                              |
    |                              |------------------------------>|                              |
    |                              |                               |                              |
    |                              |                               | 4. scheduleRows(events):     |
    |                              |                               |    one row per meeting day,  |
    |                              |                               |    Mon..Sun, by start/end    |
    |                              |                               |--------------------.         |
    |                              |                               |<-------------------'         |
    |                              |                               |                              |
    |                              |                               | 5. csvCell(value) per cell:  |
    |                              |                               |    quote ", CR, LF; prefix ' |
    |                              |                               |    when value starts = + - @ |
    |                              |                               |--------------------.         |
    |                              |                               |<-------------------'         |
    |                              |                               |                              |
    |                              | 6. CSV text (header + rows)   |                              |
    |                              |<------------------------------|                              |
    |                              |                               |                              |
    |                              | 7. csvFileName(semester)      |                              |
    |                              |    "hokie-schedule-fall-2026.csv"                            |
    |                              |--------------------.          |                              |
    |                              |<-------------------'          |                              |
    |                              |                               |                              |
    |                              | 8. Blob([BOM + csv], type="text/csv;charset=utf-8")          |
    |                              |------------------------------------------------------------->|
    |                              |                               |                              |
    |                              | 9. createObjectURL(blob); a.download = name; a.click()        |
    |                              |------------------------------------------------------------->|
    |                              |                               |                              |
    | 10. downloaded CSV file      |                               |                              |
    |<--------------------------------------------------------------------------------------------|
    |                              |                               |                              |
    |                              | 11. a.remove(); revokeObjectURL(url)                          |
    |                              |------------------------------------------------------------->|
    |                              |                               |                              |
```

## Diagram — Weekly totals on render

```
[ Student ]        [ ScheduleCalendar :UI ]      [ ScheduleTotals :UI ]       [ ScheduleExport :module ]
    |                        |                             |                              |
    | 1. open Dashboard      |                             |                              |
    |----------------------->|                             |                              |
    |                        |                             |                              |
    |                        | 2. render <ScheduleTotals events={events} />                 |
    |                        |---------------------------->|                              |
    |                        |                             |                              |
    |                        |                             | 3. weeklyTotals(events)      |
    |                        |                             |----------------------------->|
    |                        |                             |                              |
    |                        |                             |                              | 4. shown = Mon-Fri + scheduled Sat/Sun
    |                        |                             |                              |--------------------.
    |                        |                             |                              |<-------------------'
    |                        |                             |                              |
    |                        |                             |                              | 5. per day: coveredMinutes(classes),
    |                        |                             |                              |    coveredMinutes(personal);
    |                        |                             |                              |    sort spans, skip end<=start, merge
    |                        |                             |                              |--------------------.
    |                        |                             |                              |<-------------------'
    |                        |                             |                              |
    |                        |                             | 6. WeeklyTotals {days, classMinutes, personalMinutes,
    |                        |                             |    totalMinutes, busiest, freeDays}
    |                        |                             |<-----------------------------|
    |                        |                             |                              |
    |                        |                             | 7. formatDuration(); formatTime(start/end)
    |                        |                             |--------------------.         |
    |                        |                             |<-------------------'         |
    | 8. summary + bar chart |                             |                              |
    |<-----------------------|-----------------------------|                              |
    |                        |                             |                              |
```

## Diagram — Print / PDF branch

```
[ Student ]        [ ScheduleCalendar :UI ]        [ Browser :API ]
    |                        |                            |
    | 1. click "Print / PDF" |                            |
    |----------------------->|                            |
    |                        |                            |
    |                        | 2. window.print()          |
    |                        |--------------------------->|
    |                        |                            |
    |                        |                            | 3. apply @media print:
    |                        |                            |    hide all; show .schedule;
    |                        |                            |    display:none on .calendar-controls, .toast
    |                        |                            |--------------------.
    |                        |                            |<-------------------'
    |                        |                            |
    | 4. print dialog (Save as PDF / printer / cancel)   |
    |<----------------------------------------------------|
    |                        |                            |
```

## Notation
- header row — participants; the `:Type` suffix names the real code symbol
- vertical line — lifeline (time flows downward)
- `--->` solid arrow — call; `<---` / `- -` arrow back — return
- `|` block between two lifeline points — activation (the participant is executing)
- number every message in time order (`1.`, `2.`, …); branch messages use `<step><branch>`
- `[alt]` / `[else]` / `[end alt]` — optional/alternative fragments; the print path is shown as its own diagram rather than inline so the export flow stays readable
- an arrow spanning non-adjacent lifelines passes over the lifelines in between (message 10)
- self-arrows (`--.` / `<--'`) — internal call inside the same participant

## Scenario
- **Use case:** UC-005 — Save the schedule and review weekly time commitments. There is no separate `UC-###` beyond UC-005; US-005 is the user story.
- **Preconditions:** The Dashboard is selected; `App.tsx` renders `ScheduleCalendar` with `events` and `semester={filters.semester}` (default "Fall 2026"); each event has `days` (0 = Sunday … 6 = Saturday), `start`/`end` in minutes after midnight, and optional `courseId`, `courseName`, `notes`; for the export main flow, `events.length > 0`.
- **Outcome:** **Export (1–11):** a CSV named by `csvFileName(semester)` downloads with a UTF-8 BOM, header plus one row per meeting day, and the temporary anchor/object URL are cleaned up. **Totals (1–8):** the "Weekly time" section shows the four summary values and one bar per shown day, updating whenever `events` changes. **Print (1–4):** the browser dialog opens with only `.schedule` visible and `.calendar-controls` / `.toast` suppressed; cancelling changes nothing.
- **Related requirement:** US-005 AC1–AC11; UC-005 S1–S12 and E1–E7.

**Notes**
- **Where the code lives:** `downloadCsv` is a module-level function in `src/src/components/ScheduleCalendar.tsx`; the "Export to Excel" button calls it with `(events, semester)` and is `disabled={!events.length}`. CSV generation is in `src/src/services/scheduleExport.ts` (`scheduleRows`, `scheduleCsv`, `csvCell`, `csvFileName`). The chart is `src/src/components/ScheduleTotals.tsx`, which calls `weeklyTotals` and `formatDuration` from the same service and `formatTime` from `src/src/services/scheduler.ts`. `ScheduleCalendar` renders `<ScheduleTotals events={events} />` below the grid.
- **Download mechanics (7–11):** `downloadCsv` prepends the UTF-8 BOM character so Excel reads the file as UTF-8, wraps the text in a `Blob` of type `text/csv;charset=utf-8`, creates an object URL, appends a temporary `<a download=…>`, clicks it, removes the anchor, and calls `URL.revokeObjectURL` so the blob is not leaked. No network request occurs; the file is built in the browser.
- **CSV safety (5):** `csvCell` first neutralises formula-leading values (`/^[=+\-@\t\r]/` → prefix `'`), then quotes when the value contains `"`, `,`, `\r`, or `\n`, doubling internal quotes. The neutralisation runs for all eight columns, not only Title or Notes.
- **Ordering (4):** `scheduleRows` iterates `DAY_ORDER = [1,2,3,4,5,6,0]` and, per day, sorts the matching events by `start`, then `end`, then `title` (`localeCompare`). An event on `days: [1,3]` therefore becomes two rows. `Type` is `"Class"` iff `courseId` is set; `courseName` and `notes` default to `""`.
- **Totals (4–6):** `weeklyTotals` shows Monday–Friday always, plus any weekend day that at least one event lists in `days`. Per day it filters `end > start`, splits class versus personal by `courseId`, and calls `coveredMinutes` separately for each kind. `coveredMinutes` sorts spans by start and merges them, so overlapping minutes are counted once within a kind. `busiest` is the day with the largest `classMinutes + personalMinutes`; a strict `>` comparison keeps the earlier day on ties and `null` when all days are zero.
- **Rendering (7–8):** `ScheduleTotals` scales bars against `Math.max(60, …day loads)` so a small schedule still renders visibly; a day with no minutes shows "Free" and 0%-width segments. Bars are `aria-hidden`, and non-free days carry `sr-only` text with class/personal minutes and the first start / last end.
- **Print (3–4):** the handler is exactly `window.print()`; the filter is `@media print` in `src/src/styles.css`, which hides `body *`, shows `.schedule` and descendants, sets `.calendar-controls` and `.toast` to `display: none`, unclips `.calendar-scroll`, forces `print-color-adjust: exact` on event blocks/bars/legend swatches, and sets `break-inside: avoid` on `.schedule-totals`.
- **Scope:** no save/load, no server round-trip, no `.xlsx` or PDF bytes are produced. "Excel" is CSV; "PDF" is the browser's print-to-PDF destination.

## Design decision
- **Chosen:** a pure `scheduleExport` module (CSV rows, CSV serialisation, filename, interval-merged totals, duration formatting) used by two thin UI pieces: `ScheduleCalendar.downloadCsv` for export and `ScheduleTotals` for the chart; PDF uses the browser print dialog plus a print stylesheet.
- **Alternatives considered:**

| Alternative | Why rejected |
|---|---|
| Generate a real `.xlsx` (SheetJS, exceljs) | Adds a dependency and bundle weight; a CSV opens directly in Excel, Numbers, and Google Sheets, and the project forbids unapproved dependencies. |
| Generate PDF bytes (jsPDF, pdf-lib) | Adds a dependency; the browser print dialog already produces a vector PDF that respects the user's page size and margins, and CSS controls exactly what is printed. |
| Sum event durations naively for totals | Double-counts overlapping events; `coveredMinutes` merges spans instead, which is what AC9 asks for. |
| Compute totals inside `ScheduleTotals` | Would couple arithmetic to React and make it hard to unit test; the pure module is covered by `node:test` in `scheduleExport.test.ts`, and the component test only checks rendering. |
| Export via a backend endpoint | The schedule is in-memory client state with no accounts or persistence, so a server round-trip adds cost and failure modes for no benefit. |

- **Trade-off:** CSV carries no styling, formulas, or multiple sheets, and print output depends on the browser's dialog; the summary values duplicate the bar heights so the chart is never the only way to read the data.

## Messages

### Export to Excel
| # | From → To | Message | Kind |
|---|-----------|---------|------|
| 1 | Student → [:ScheduleCalendar] | click "Export to Excel" (enabled because `events.length > 0`) | call |
| 2 | [:ScheduleCalendar] → [:ScheduleCalendar] | `downloadCsv(events, semester)` | call (self) |
| 3 | [:ScheduleCalendar] → [:ScheduleExport] | `scheduleCsv(events)` | call |
| 4 | [:ScheduleExport] → [:ScheduleExport] | `scheduleRows(events)` — one row per meeting day, `DAY_ORDER` Mon..Sun, sorted by start/end/title | call (self) |
| 5 | [:ScheduleExport] → [:ScheduleExport] | `csvCell(value)` — quote `"`/`,`/CR/LF and double quotes; prefix `'` for `= + - @` | call (self) |
| 6 | [:ScheduleExport] → [:ScheduleCalendar] | CSV text: header + rows, CRLF including the last line | return |
| 7 | [:ScheduleCalendar] → [:ScheduleCalendar] | `csvFileName(semester)` → `hokie-schedule-fall-2026.csv` | call (self) |
| 8 | [:ScheduleCalendar] → [:Browser] | `new Blob([BOM + csv], { type: "text/csv;charset=utf-8" })` | call |
| 9 | [:ScheduleCalendar] → [:Browser] | `createObjectURL(blob)`; `a.download = name`; `a.click()` | call |
| 10 | [:Browser] → Student | downloaded CSV file | return |
| 11 | [:ScheduleCalendar] → [:Browser] | `a.remove()`; `URL.revokeObjectURL(url)` | call |

### Weekly totals on render
| # | From → To | Message | Kind |
|---|-----------|---------|------|
| 1 | Student → [:ScheduleCalendar] | open Dashboard | call |
| 2 | [:ScheduleCalendar] → [:ScheduleTotals] | render `<ScheduleTotals events={events} />` (mount, and after `setEvents`) | call |
| 3 | [:ScheduleTotals] → [:ScheduleExport] | `weeklyTotals(events)` | call |
| 4 | [:ScheduleExport] → [:ScheduleExport] | shown days = Mon–Fri plus weekend days present in `days` | call (self) |
| 5 | [:ScheduleExport] → [:ScheduleExport] | per day: `coveredMinutes(classes)` and `coveredMinutes(personal)`; skip `end <= start`, merge overlaps | call (self) |
| 6 | [:ScheduleExport] → [:ScheduleTotals] | `WeeklyTotals { days, classMinutes, personalMinutes, totalMinutes, busiest, freeDays }` | return |
| 7 | [:ScheduleTotals] → [:ScheduleExport] | `formatDuration(minutes)`; `formatTime(start)` / `formatTime(end)` | call |
| 8 | [:ScheduleTotals] → Student | summary (Classes/Personal/Total/Busiest day), one bar per day, "Free" for empty days, `sr-only` detail | return |

### Print / PDF
| # | From → To | Message | Kind |
|---|-----------|---------|------|
| 1 | Student → [:ScheduleCalendar] | click "Print / PDF" (never disabled) | call |
| 2 | [:ScheduleCalendar] → [:Browser] | `window.print()` | call |
| 3 | [:Browser] → [:Browser] | apply `@media print`: hide all, show `.schedule`, `display:none` on `.calendar-controls` and `.toast`, `break-inside: avoid` on `.schedule-totals` | call (self) |
| 4 | [:Browser] → Student | print dialog (Save as PDF / printer / cancel); cancel leaves state unchanged | return |
