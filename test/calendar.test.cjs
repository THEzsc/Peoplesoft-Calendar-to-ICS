const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { parseRows, snapshot, makePlan, buildICS, campusEvents } = require("../scripts/ps-calendar-to-ics.user.js");
const { load, google, outlook } = require("../skills/izju-peoplesoft-calendar/scripts/convert.cjs");
const sample = require("./spring27.json").rows;
const day = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
const row = values => ({ ...sample[1], ...values });
const plan = (...rows) => makePlan(parseRows(rows));

test("Spring teaching boundaries, gap, holidays and optional term-specific calendar", () => {
  const course = plan(...sample);
  assert.deepEqual(course.terms, ["SP27"]);
  assert.equal(course.meetings, 48);
  assert.equal(course.events.length, 4);
  assert.deepEqual(course.warnings, []);
  const monday = course.events.find(e => e.section === "LA1");
  assert.deepEqual(monday.dates, ["2027-01-11", "2027-02-22", "2027-03-01", "2027-03-08",
    "2027-03-15", "2027-03-22", "2027-03-29", "2027-04-12", "2027-04-19", "2027-04-26",
    "2027-05-03", "2027-05-10", "2027-05-17"]);
  const wkend = plan(row({ dateTime: "SaSu 9:00 - 10:00", startEndDate: "2027-03-27 - 2027-05-02" }));
  assert.equal(wkend.skipped.length, 2);
  assert.equal(wkend.meetings, 10);
  assert.match(wkend.warnings[0], /运动会/);
  const all = makePlan(parseRows(sample), true);
  assert.equal(all.events.length, 4 + campusEvents("SP27").length);
  assert.ok(all.events.every(e => e.start.startsWith("2027")));
  const exam = all.events.find(e => e.summary.includes("考试"));
  assert.deepEqual([exam.start, exam.end], ["2027-05-24", "2027-06-05"]);
  assert.equal(all.events.filter(e => e.start === "2027-05-21").length, 2);
  assert.equal(course.events.find(e => e.section === "DI1").dates.at(-1), "2027-05-21");
});

test("Fragmented weeks never gain dates, duplicates collapse, class times stay separate", () => {
  const r = row({ startEndDate: "22/02/2027,01/03/2027,15/03/2027,22/03/2027,29/03/2027" });
  const p = plan(r, r, row({ startEndDate: r.startEndDate, dateTime: "Mo 12:00 - 13:00" }));
  assert.equal(p.events.length, 2);
  assert.equal(p.meetings, 10);
  assert.ok(p.events.every(e => e.recurrence[1].includes("20270308")));
  const twice = plan(row({ startEndDate: "22/02/2027", dateTime: "Mo 2:00PM-3:00PM 3:00PM-3:50PM" }));
  assert.deepEqual(twice.events.map(e => e.start.slice(11)), ["14:00:00", "15:00:00"]);
  assert.equal(twice.conflicts.length, 0);
});

test("Make-up requires the original occurrence even if moved outside a one-day date range", () => {
  const friday = dates => plan(row({ dateTime: "周五 09:00-09:50", startEndDate: dates }));
  assert.equal(friday("2026-09-25").events[0].start, "2026-09-20T09:00:00");
  assert.equal(friday("2026-09-18,2026-10-09").meetings, 2);
  assert.deepEqual(friday("2026-09-18 - 2026-10-09").events.map(e => e.kind), ["class", "makeup"]);
  assert.equal(friday("2026-09-18 - 2026-10-09").meetings, 3);
  assert.ok(!campusEvents("FA26").some(e => e.term === "SP27"));
});

test("Reject uncertain status, invalid date/time, TBA and unknown term assumptions", () => {
  for (const change of [{ status: "已退" }, { status: "Waitlisted" }, { status: "" }, { status: "Dropped" },
    { startEndDate: "31/02/2027" }, { dateTime: "TBA" }, { dateTime: "Mo 30:00-31:00" }]) {
    const p = plan(row(change));
    assert.equal(p.meetings, 0);
    assert.ok(p.warnings.length);
  }
  assert.equal(plan(row({startEndDate:"2027-02-15"})).meetings, 0);
  const old = makePlan(load(path.join(__dirname, "test-schedule.html")).parsed, true);
  assert.equal(old.meetings, 60);
  assert.deepEqual(old.terms, []);
  assert.ok(old.warnings.length);
  assert.ok(!old.events.some(e => e.kind === "campus"));
});

test("Stable identity, UTF-8 folding, escaped text and a valid JSON round trip", () => {
  const original = parseRows([...sample, row({ classNumber: "9999", instructor: "名字".repeat(60),
    room: "一,二;三\\四", startEndDate: "2027-03-01" })], "private header");
  const p = makePlan(original, true);
  assert.equal(p.conflicts.length, 1);
  const copy = snapshot(original, true);
  assert.ok(!JSON.stringify(copy).includes("private header"));
  assert.deepEqual(makePlan(parseRows(copy.rows), true), p);
  const ids = rows => plan(...rows).events.map(e => e.uid).sort();
  assert.deepEqual(ids(sample), ids([...sample].reverse().map(r => ({ ...r, room: "变更教室" }))));
  const ics = buildICS(p);
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.ok(ics.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
  assert.ok(ics.replace(/\r\n /g, "").includes(String.raw`LOCATION:一\,二\;三\\四`));
  assert.ok(!ics.includes("�"));
});

test("Google recurrence and split Outlook series deliver exactly the dates in the plan", () => {
  for (const e of plan(...sample).events) {
    const g = google(e);
    assert.equal(g.timezone_str, "Asia/Shanghai");
    assert.deepEqual(g.attendees, []);
    const exceptions = (g.recurrence?.[1] || "").split(":").at(-1).split(",").map(d => d.slice(0, 8));
    const count = Number(g.recurrence?.[0]?.match(/COUNT=(\d+)/)?.[1] || 1);
    const dates = Array.from({ length: count }, (_, i) => day(g.start_time.slice(0, 10), i * 7));
    assert.deepEqual(dates.filter(d => !exceptions.includes(d.replaceAll("-", ""))), e.dates);
    const chunks = outlook(e);
    const meetings = chunks.flatMap(o => Array.from({ length: o.recurrence?.range.numberOfOccurrences || 1 },
      (_, i) => day(o.start.dateTime.slice(0, 10), 7 * i)));
    assert.deepEqual(meetings, e.dates);
    assert.ok(chunks.every(o => o.start.dateTime.slice(11) === e.start.slice(11)));
  }
});

test("ICS output splits gaps into pure weekly runs with no EXDATE and preserves exact meetings", () => {
  const uninterrupted = row({ classNumber: "9301", section: "LE2", startEndDate: "06/04/2027 - 18/05/2027" });
  const p = makePlan(parseRows([...sample, uninterrupted]), true);
  const ics = buildICS(p);
  assert.ok(!ics.includes("EXDATE"));
  assert.ok(!ics.includes("BYDAY"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  const rawLines = ics.split("\r\n");
  assert.ok(rawLines.every(line => Buffer.byteLength(line) <= 75));
  for (let i = 1; i < rawLines.length; i++) {
    if (rawLines[i].startsWith(" "))
      assert.ok(!/^(?:DTSTART|DTEND|RRULE|UID)/.test(rawLines[i - 1]));
  }
  const blocks = ics.replace(/\r\n /g, "").split("BEGIN:VEVENT\r\n").slice(1);
  const uids = new Set();
  const expanded = [];
  for (const blk of blocks) {
    const props = Object.fromEntries(blk.split("END:VEVENT")[0].trim().split("\r\n").map(line => {
      const idx = line.indexOf(":");
      return [line.slice(0, idx).split(";")[0], line.slice(idx + 1)];
    }));
    assert.ok(!uids.has(props.UID));
    uids.add(props.UID);
    const start = props.DTSTART, end = props.DTEND;
    if (start.length === 8) continue; // campus all-day event
    const d0 = `${start.slice(0, 4)}-${start.slice(4, 6)}-${start.slice(6, 8)}`;
    if (props.RRULE) assert.match(props.RRULE, /^FREQ=WEEKLY;COUNT=\d+$/);
    const count = Number(props.RRULE?.match(/COUNT=(\d+)/)?.[1] || 1);
    for (let i = 0; i < count; i++)
      expanded.push([day(d0, i * 7), start.slice(9, 13), end.slice(9, 13), props.SUMMARY].join("|"));
  }
  const expected = p.events.filter(e => e.kind !== "campus").flatMap(e => e.dates.map(d =>
    [d, e.start.slice(11, 16).replace(":", ""), e.end.slice(11, 16).replace(":", ""), e.summary].join("|")));
  assert.deepEqual(expanded.sort(), expected.sort());
  const singleUid = p.events.find(e => e.section === "LE2").uid;
  assert.ok(uids.has(singleUid));
  const campusUid = p.events.find(e => e.kind === "campus").uid;
  assert.ok(uids.has(campusUid));
});
