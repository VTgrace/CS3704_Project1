// AI-generated tests; a teammate reviews them in the pull request, per the
// team AI policy.
import "../test/setupDom";
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ScheduleCalendar } from "./ScheduleCalendar";
import { ScheduleTotals } from "./ScheduleTotals";
import type { ScheduleEvent } from "../types";

afterEach(cleanup);

const lecture: ScheduleEvent = {
  id: "cs3114",
  title: "CS 3114",
  courseId: "CS 3114",
  days: [1, 3],
  start: 600,
  end: 690,
  location: "Torgersen Hall",
  color: "pink",
};
const gym: ScheduleEvent = {
  id: "gym",
  title: "Gym",
  days: [1],
  start: 960,
  end: 1020,
  location: "Rec Center",
  color: "green",
};
const calendar = (events: ScheduleEvent[]) =>
  render(
    <ScheduleCalendar
      events={events}
      semester="Fall 2026"
      onAdd={() => {}}
      onEvent={() => {}}
    />,
  );

test("totals show class, personal, combined time and the busiest day", () => {
  const { container } = render(<ScheduleTotals events={[lecture, gym]} />);
  const summary = Object.fromEntries(
    [...container.querySelectorAll(".totals-summary > div")].map((d) => [
      d.querySelector("dt")!.textContent,
      d.querySelector("dd")!.textContent,
    ]),
  );
  assert.deepEqual(summary, {
    Classes: "3h",
    Personal: "1h",
    Total: "4h",
    "Busiest day": "Mon · 2h 30m",
  });
});

test("each weekday has a bar sized against the busiest day, with a text value", () => {
  const { container } = render(<ScheduleTotals events={[lecture, gym]} />);
  const rows = [...container.querySelectorAll(".totals-chart li")];
  assert.deepEqual(
    rows.map((r) => r.querySelector("strong")!.textContent),
    ["Mon", "Tue", "Wed", "Thu", "Fri"],
  );
  const widths = (row: Element) =>
    [...row.querySelectorAll<HTMLElement>(".totals-bar span")].map(
      (s) => s.style.width,
    );
  assert.deepEqual(widths(rows[0]), ["60%", "40%"]);
  assert.deepEqual(widths(rows[2]), ["60%", "0%"]);
  assert.match(rows[0].textContent!, /2h 30m/);
  assert.match(rows[0].textContent!, /from 10:00 AM to 5:00 PM/);
  assert.match(rows[1].textContent!, /Free/);
});

test("an empty schedule shows zero totals without dividing by zero", () => {
  const { container } = render(<ScheduleTotals events={[]} />);
  assert.match(container.textContent!, /Busiest dayNone/);
  for (const bar of container.querySelectorAll<HTMLElement>(".totals-bar span"))
    assert.equal(bar.style.width, "0%");
});

test("the calendar shows the weekly totals and export controls", () => {
  calendar([lecture]);
  assert.ok(screen.getByRole("heading", { name: "Weekly time" }));
  assert.ok(screen.getByRole("button", { name: /Export to Excel/ }));
  assert.ok(screen.getByRole("button", { name: /Print \/ PDF/ }));
});

test("Export to Excel downloads a CSV named for the semester", async () => {
  const urls = URL as unknown as {
    createObjectURL: (b: Blob) => string;
    revokeObjectURL: (u: string) => void;
  };
  const original = { ...urls };
  let blob: Blob | undefined;
  let revoked = "";
  let download = "";
  urls.createObjectURL = (b) => ((blob = b), "blob:test");
  urls.revokeObjectURL = (u) => (revoked = u);
  const click = window.HTMLAnchorElement.prototype.click;
  window.HTMLAnchorElement.prototype.click = function () {
    download = this.download;
  };
  try {
    calendar([lecture]);
    fireEvent.click(screen.getByRole("button", { name: /Export to Excel/ }));
    assert.equal(download, "hokie-schedule-fall-2026.csv");
    assert.equal(revoked, "blob:test");
    assert.equal(blob!.type, "text/csv;charset=utf-8");
    const bytes = new Uint8Array(await blob!.arrayBuffer());
    assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf], "UTF-8 BOM");
    const text = new TextDecoder().decode(bytes);
    assert.match(
      text,
      /Monday,10:00 AM,11:30 AM,CS 3114,,Class,Torgersen Hall,/,
    );
    assert.equal(document.querySelector("a[download]"), null, "link removed");
  } finally {
    Object.assign(urls, original);
    window.HTMLAnchorElement.prototype.click = click;
  }
});

test("Export is disabled with nothing to export; Print opens the print dialog", () => {
  let printed = 0;
  const print = window.print;
  window.print = () => void printed++;
  try {
    calendar([]);
    const exportButton = screen.getByRole("button", {
      name: /Export to Excel/,
    });
    assert.equal((exportButton as HTMLButtonElement).disabled, true);
    fireEvent.click(screen.getByRole("button", { name: /Print \/ PDF/ }));
    assert.equal(printed, 1);
  } finally {
    window.print = print;
  }
});
