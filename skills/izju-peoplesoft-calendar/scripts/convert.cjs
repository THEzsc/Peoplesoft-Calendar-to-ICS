#!/usr/bin/env node
"use strict";
// Node 18+. Offline only. The packaged skill carries the exact browser engine.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { parseArgs } = require("node:util");
const embedded = path.join(__dirname, "ps-calendar-to-ics.user.js");
const engine = require(fs.existsSync(embedded) ? embedded : "../../../scripts/ps-calendar-to-ics.user.js");

function load(file) {
  let raw;
  if (/\.html?$/i.test(file)) {
    raw = execFileSync(process.env.PYTHON || "python3",
      [path.join(__dirname, "read_html.py"), path.resolve(file)], { encoding: "utf8", maxBuffer: 16 << 20 });
  } else raw = fs.readFileSync(file === "-" ? 0 : file, "utf8");
  const input = JSON.parse(raw.replace(/^\uFEFF/, ""));
  if (!Array.isArray(input?.rows) || input.schema && input.schema !== "izju-rows/1")
    throw Error("需要 PeopleSoft 列表网页或含 rows 数组的 AI 清单。");
  const parsed = engine.parseRows(input.rows);
  if (Array.isArray(input.warnings))
    parsed.warnings.push(...input.warnings.filter(w => typeof w === "string"));
  return { parsed, includeCampus: input.includeCampus === true };
}

const tag = (event, extra = "") => [event.description, "[iZJU " + event.uid + extra + "]"].filter(Boolean).join("\n");

function google(ev) {
  const allDay = ev.kind === "campus";
  const when = allDay ? { start_date: ev.start, end_date: ev.end, transparency: "transparent" }
    : { start_time: ev.start + "+08:00", end_time: ev.end + "+08:00", ...(ev.recurrence.length ? { recurrence: ev.recurrence } : {}) };
  return { title: ev.summary, description: tag(ev), location: ev.location, ...when,
    timezone_str: "Asia/Shanghai", attendees: [], add_google_meet: false, notify: false };
}

// Outlook series cannot express a Google-style EXDATE list. Split at every gap.
function outlook(ev) {
  const allDay = ev.kind === "campus";
  const timeZone = "China Standard Time";
  const chunks = [];
  for (const d of ev.dates || [ev.start]) {
    const prev = chunks.at(-1);
    if (prev && Date.parse(d) - Date.parse(prev.at(-1)) === 7 * 86400000) prev.push(d);
    else chunks.push([d]);
  }
  return chunks.map(days => {
    const first = days[0];
    const event = {
      subject: ev.summary, location: ev.location, is_all_day: allDay, is_online_meeting: false,
      body_content_type: "Text", body_content: tag(ev, allDay ? "" : "/" + first),
      start: { dateTime: allDay ? ev.start + "T00:00:00" : first + ev.start.slice(10), timeZone },
      end: { dateTime: allDay ? ev.end + "T00:00:00" : first + ev.end.slice(10), timeZone },
      show_as: allDay ? "free" : "busy"
    };
    if (days.length > 1) {
      const name = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date(first).getUTCDay()];
      event.recurrence = {
        pattern: { type: "weekly", interval: 1, daysOfWeek: [name], firstDayOfWeek: "monday" },
        range: { type: "numbered", startDate: first, numberOfOccurrences: days.length, recurrenceTimeZone: timeZone }
      };
    }
    return event;
  });
}

function main() {
  const options = Object.fromEntries(["plan", "ics", "google", "outlook", "campus-only"].map(k => [k, { type: "string" }]));
  for (const k of ["campus", "courses-only", "help"]) options[k] = { type: "boolean" };
  const { values: flags, positionals } = parseArgs({ options, allowPositionals: true });
  if (flags.help) {
    console.log("node convert.cjs (<schedule.html|rows.json|-> | --campus-only SP27) [--campus | --courses-only] [--plan plan.json] [--ics timetable.ics] [--google google.json] [--outlook outlook.json]");
    return;
  }
  const campus = flags["campus-only"];
  if (positionals.length !== (campus ? 0 : 1) || flags.campus && flags["courses-only"] ||
      campus && (flags.campus || flags["courses-only"] || !Object.hasOwn(engine.calendars, campus)))
    throw Error("输入或院历选项无效。使用 --help 查看格式。");
  let plan;
  if (campus) {
    plan = engine.makePlan({ events: [] });
    plan.terms = [campus];
    plan.events = engine.campusEvents(campus);
    if (engine.calendars[campus].note) plan.notes.push(engine.calendars[campus].note);
  } else {
    const { parsed, includeCampus } = load(positionals[0]);
    plan = engine.makePlan(parsed, flags.campus || (!flags["courses-only"] && includeCampus));
    if (!plan.meetings) throw Error(["没有可导出的课次，未写入文件。", ...plan.warnings].join("\n"));
  }
  const outputs = { plan: () => plan, ics: () => engine.buildICS(plan),
    google: () => plan.events.map(google), outlook: () => plan.events.flatMap(outlook) };
  const targets = Object.keys(outputs).filter(k => flags[k]);
  const names = targets.map(k => path.resolve(flags[k]));
  if (new Set(names).size !== names.length || names.some(p => fs.existsSync(p)))
    throw Error("输出路径重复或已存在。请选用新文件名，避免覆盖原件。");
  for (const key of targets) {
    const data = outputs[key]();
    fs.writeFileSync(flags[key], key === "ics" ? data : JSON.stringify(data, null, 2) + "\n",
      { flag: "wx", mode: 0o600 });
  }
  const { events, skipped, conflicts, ...stats } = plan;
  console.log(JSON.stringify({ ...stats, campusEvents: events.filter(e => e.kind === "campus").length,
    skipped: skipped.length, conflicts: conflicts.length, files: targets.map(k => flags[k]) }, null, 2));
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { load, google, outlook };
