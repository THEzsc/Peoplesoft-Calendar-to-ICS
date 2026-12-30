// ==UserScript==
// @name         PS Calendar to ICS (iZJU)
// @namespace    https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS
// @version      0.6.2
// @description  浙江大学国际联合学院 PeopleSoft 已选课表预览、ICS 与 AI 日历清单，含 2027 春夏院历
// @author       THEzsc
// @match        https://scrsprd.zju.edu.cn/psc/CSPRD/EMPLOYEE/HRMS/*
// @match        https://scrsprd.zju.edu.cn/psp/CSPRD/EMPLOYEE/HRMS/*
// @match        https://webvpn.zju.edu.cn/https/*/psc/CSPRD/EMPLOYEE/HRMS/*
// @match        https://webvpn.zju.edu.cn/https/*/psp/CSPRD/EMPLOYEE/HRMS/*
// @match        file:///*
// @run-at       document-idle
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  "use strict";

  const TZID = "Asia/Shanghai";
  const DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  const pad = n => String(n).padStart(2, "0");
  const cleanText = s => String(s || "").replace(/\s+/g, " ").trim();
  const clock = t => pad(t.hour) + ":" + pad(t.minute);
  // Parser dates are local calendar fields. Use civil dates thereafter, even abroad.
  const iso = d => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
  const offset = (s, n) => new Date(Date.parse(s + "T00:00:00Z") + 86400000 * n).toISOString().slice(0, 10);
  const weekday = s => new Date(s + "T00:00:00Z").getUTCDay();
  const between = (d, a, b) => d >= a && d <= b;

  // Haining campus, checked 2026-12-18. Endpoints here are inclusive.
  // https://www.intl.zju.edu.cn/zh-hans/academiccalendar/18305
  // https://www.intl.zju.edu.cn/zh-hans/academiccalendar/18306
  // The first spring week is printed on the autumn calendar.
  const calendars = {
    FA26: {
      title: "2026 秋冬", from: "2026-08-01", to: "2027-01-10",
      closed: [
        ["2026-09-25", "2026-09-27", "中秋节"],
        ["2026-10-01", "2026-10-07", "国庆节"],
        ["2026-10-24", "2026-10-25", "秋季校运动会"],
        ["2026-12-26", "2027-01-10", "秋冬课程结束"]
      ],
      moves: { "2026-09-25": "2026-09-20" },
      milestones: [
        ["2026-08-21", "本科生新生报到注册"],
        ["2026-08-22", "本科生新生始业教育、军训", "2026-09-13"],
        ["2026-09-10", "研究生新生报到注册"],
        ["2026-09-11", "本科生老生、研究生老生报到注册"],
        ["2026-09-11", "研究生新生始业教育", "2026-09-30"],
        ["2026-09-13", "新生开学典礼"],
        ["2026-09-14", "秋冬学期开始上课"],
        ["2026-09-21", "秋季研究生毕业教育及离校", "2026-09-30"],
        ["2026-09-25", "中秋节放假", "2026-09-27"],
        ["2026-10-01", "国庆节放假调休（9 月 20 日补 9 月 25 日课）", "2026-10-07"],
        ["2026-10-24", "秋季校运动会", "2026-10-25"],
        ["2026-12-21", "冬季研究生毕业教育及离校", "2026-12-30"],
        ["2026-12-25", "秋冬学期课程结束"],
        ["2026-12-28", "秋冬学期复习与考试", "2026-12-30"],
        ["2026-12-31", "浙江大学学生节"],
        ["2027-01-01", "元旦放假"],
        ["2027-01-02", "秋冬学期复习与考试", "2027-01-09"]
      ]
    },
    SP27: {
      title: "2027 春夏", from: "2027-01-11", to: "2027-06-30",
      closed: [
        ["2027-01-16", "2027-02-21", "寒假及续课前"],
        ["2027-04-05", "2027-04-05", "清明节"],
        ["2027-05-01", "2027-05-02", "劳动节"],
        ["2027-05-22", "2027-06-30", "春夏课程结束"]
      ],
      moves: {},
      note: "1 月 11 日开课，1 月 16 日至 2 月 21 日暂停常规课，2 月 22 日续课，5 月 21 日结课。清明、劳动节调休补课待学院通知。",
      milestones: [
        ["2027-01-11", "春夏学期开始上课"],
        ["2027-01-16", "学生寒假开始"],
        ["2027-02-19", "本科生、研究生及春季入学博士新生报到注册"],
        ["2027-02-22", "春夏学期续课"],
        ["2027-03-21", "春季研究生毕业教育及离校", "2027-03-30"],
        ["2027-03-27", "春季校运动会", "2027-03-28"],
        ["2027-04-05", "清明节放假（调休补课待通知）"],
        ["2027-05-01", "劳动节放假（调休补课待通知）", "2027-05-02"],
        ["2027-05-21", "校庆日"],
        ["2027-05-21", "春夏学期课程结束"],
        ["2027-05-24", "春夏学期复习与考试", "2027-06-04"],
        ["2027-06-05", "非毕业生暑假开始"],
        ["2027-06-09", "端午节放假"],
        ["2027-06-18", "毕业教育及离校（含毕业典礼）", "2027-06-27"]
      ]
    }
  };

  function termOf(date) {
    return Object.keys(calendars).find(k => between(date, calendars[k].from, calendars[k].to));
  }

  // Deterministic keys for re-exports. No timestamp or student identifier in the UID.
  function uid(parts) {
    const bytes = new TextEncoder().encode(JSON.stringify(parts));
    let h = 14695981039346656037n;
    for (const byte of bytes) h = BigInt.asUintN(64, (h ^ BigInt(byte)) * 1099511628211n);
    return "izju-" + h.toString(16).padStart(16, "0") + "@scrsprd.zju.edu.cn";
  }

  function campusEvents(term) {
    return calendars[term].milestones.map(([start, summary, last]) => ({
      kind: "campus", uid: uid([term, start, summary]), summary,
      start, end: offset(last || start, 1), term, location: "",
      description: "浙江大学国际联合学院 · " + calendars[term].title + "学期院历"
    }));
  }

  // AI interchange includes only meeting fields, never the page, URL or student header.
  function snapshot(parsed, includeCampus = false) {
    const rows = parsed.events.map(e => ({
      courseTitle: e.courseTitle, status: "Enrolled", classNumber: e.classNumber, section: e.section,
      component: e.component, room: e.location, instructor: e.instructor,
      dateTime: DAYS[e.days[0]] + " " + clock(e.startTime) + " - " + clock(e.endTime),
      startEndDate: e.dateRanges.map(r => iso(r.start) + " - " + iso(r.end)).join(", ")
    }));
    return { schema: "izju-rows/1", timezone: TZID, includeCampus, warnings: parsed.warnings || [], rows };
  }

  function makePlan(parsed, includeCampus = false) {
    const warnings = new Set(parsed.warnings || []);
    const terms = new Set(), groups = new Map(), skipped = new Map();
    const events = [], notes = [];
    for (const e of parsed.events) {
      const day = e.days[0], from = clock(e.startTime), to = clock(e.endTime);
      let found = false;
      for (const r of e.dateRanges) {
        const start = iso(r.start), end = iso(r.end);
        if (end < start || end > offset(start, 370)) {
          warnings.add(e.summary + " 日期范围异常，已跳过");
          continue;
        }
        for (let d = offset(start, (day - weekday(start) + 7) % 7); d <= end; d = offset(d, 7)) {
          found = true;
          const term = termOf(d);
          if (term) terms.add(term);
          else warnings.add("部分日期超出内置院历，按 PeopleSoft 原日期导出，请核对假期。");
          const cal = calendars[term];
          const moved = cal?.moves[d];
          const closed = cal?.closed.find(([a, b]) => between(d, a, b));
          const key = [term || d.slice(0, 4), e.courseTitle, e.classNumber, e.section,
            e.component, day, from, to, e.location, e.instructor];
          if (closed) {
            skipped.set(JSON.stringify([...key, d]), { date: d, summary: e.summary, reason: closed[2] });
            if (!moved) continue;
          }
          if (between(d, "2027-03-27", "2027-03-28"))
            warnings.add("春季运动会未明确停课，已保留 3 月 27–28 日的课，请核对。");
          // Only a scheduled original meeting can trigger a make-up, including sparse weeks.
          const groupKey = JSON.stringify([...key, moved ? d : ""]);
          if (!groups.has(groupKey))
            groups.set(groupKey, { term, e, from, to, original: moved ? d : "", dates: new Set() });
          groups.get(groupKey).dates.add(moved || d);
        }
      }
      if (!found) warnings.add(e.summary + " 未找到与日期范围匹配的星期，请复核。");
    }
    const slots = new Map();
    for (const g of groups.values()) {
      const { e, from, term, original } = g;
      const course = e.courseTitle.match(/^[A-Za-z]+\s*\d+\w*/)?.[0].replace(/\s/g, "").toUpperCase();
      const identity = [term || [...g.dates].sort()[0].slice(0, 4), course || e.courseTitle,
        e.classNumber || e.component, e.section, e.days[0], from, original];
      g.key = identity;
      const key = JSON.stringify(identity);
      slots.set(key, (slots.get(key) || 0) + 1);
    }
    for (const { e, term, from, to, original, dates: set, key } of groups.values()) {
      const dates = [...set].sort(), first = dates[0], last = dates[dates.length - 1];
      const recurrence = [];
      if (dates.length > 1) {
        // Derive exclusions from the exact union of PS dates. Never fill a missing week.
        const missing = [];
        let count = 0;
        for (let d = first; d <= last; d = offset(d, 7)) {
          count++;
          if (!set.has(d)) missing.push(d.replace(/-/g, "") + "T" + from.replace(":", "") + "00");
        }
        recurrence.push("RRULE:FREQ=WEEKLY;COUNT=" + count + ";BYDAY=" + DAYS[weekday(first)]);
        if (missing.length) recurrence.push("EXDATE;TZID=" + TZID + ":" + missing.join(","));
      }
      const id = slots.get(JSON.stringify(key)) > 1
        ? uid([...key, e.courseTitle, e.component, to, e.location, e.instructor]) : uid(key);
      const description = [
        e.classNumber && "课号 " + e.classNumber, e.instructor && "教师 " + e.instructor,
        original && "调课，原定 " + original
      ].filter(Boolean).join("\n");
      events.push({
        kind: original ? "makeup" : "class", uid: id, summary: e.summary + (original ? "（调课）" : ""),
        course: e.courseTitle, section: e.section, classNumber: e.classNumber, term,
        start: first + "T" + from + ":00", end: first + "T" + to + ":00",
        dates, recurrence, location: e.location, description
      });
    }
    events.sort((a, b) => a.start.localeCompare(b.start) || a.uid.localeCompare(b.uid));
    const meetings = events.flatMap(e => e.dates.map(d => ({
      start: d + e.start.slice(10), end: d + e.end.slice(10), summary: e.summary
    }))).sort((a, b) => a.start.localeCompare(b.start));
    const conflicts = [];
    for (let i = 0; i < meetings.length; i++) {
      const a = meetings[i];
      for (let j = i + 1; j < meetings.length && meetings[j].start < a.end; j++) {
        const b = meetings[j];
        conflicts.push({ at: b.start, courses: [a.summary, b.summary] });
      }
    }
    if (terms.size > 1) warnings.add("检测到多个学期，请核对课表范围。");
    for (const term of terms) {
      if (calendars[term].note) notes.push(calendars[term].note);
      if (includeCampus) events.push(...campusEvents(term));
    }
    if (new Set(events.map(e => e.uid)).size !== events.length) throw Error("课程标识冲突，请检查重复行");
    return { schema: "izju-plan/1", timezone: TZID, terms: [...terms].sort(),
      courses: new Set(events.filter(e => e.course).map(e => e.course)).size,
      meetings: meetings.length, skipped: [...skipped.values()], warnings: [...warnings],
      conflicts, notes, events };
  }

  function escapeICS(text) {
    return String(text).replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r\n?|\n/g, "\\n");
  }

  // RFC 5545 counts UTF-8 octets, including the continuation space.
  function fold(line) {
    let out = "", used = 0;
    for (const ch of line) {
      const n = ch.codePointAt(0), width = n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
      if (used + width > 75) { out += "\r\n "; used = 1; }
      out += ch;
      used += width;
    }
    return out;
  }

  function buildICS(plan) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const lines = ["BEGIN:VCALENDAR", "PRODID:-//PS Calendar to ICS (iZJU)//EN", "VERSION:2.0",
      "CALSCALE:GREGORIAN", "BEGIN:VTIMEZONE", "TZID:" + TZID, "BEGIN:STANDARD",
      "DTSTART:19700101T000000", "TZOFFSETFROM:+0800", "TZOFFSETTO:+0800",
      "TZNAME:CST", "END:STANDARD", "END:VTIMEZONE"];
    for (const ev of plan.events) {
      const allDay = ev.kind === "campus";
      if (allDay) {
        lines.push("BEGIN:VEVENT", "UID:" + ev.uid, "DTSTAMP:" + stamp,
          "DTSTART;VALUE=DATE:" + ev.start.replace(/-/g, ""),
          "DTEND;VALUE=DATE:" + ev.end.replace(/-/g, ""),
          "SUMMARY:" + escapeICS(ev.summary), "TRANSP:TRANSPARENT");
        if (ev.location) lines.push("LOCATION:" + escapeICS(ev.location));
        if (ev.description) lines.push("DESCRIPTION:" + escapeICS(ev.description));
        lines.push("END:VEVENT");
        continue;
      }
      // Split at every gap instead of emitting folded comma-separated EXDATE lists,
      // which Outlook and some other ICS importers fail to parse reliably.
      const runs = [];
      for (const d of ev.dates || [ev.start.slice(0, 10)]) {
        const prev = runs.at(-1);
        if (prev && offset(prev.at(-1), 7) === d) prev.push(d);
        else runs.push([d]);
      }
      const startTime = ev.start.slice(11).replace(/:/g, "");
      const endTime = ev.end.slice(11).replace(/:/g, "");
      for (const days of runs) {
        const first = days[0], compact = first.replace(/-/g, "");
        const eventUid = runs.length > 1 ? ev.uid.replace("@", "-" + compact + "@") : ev.uid;
        lines.push("BEGIN:VEVENT", "UID:" + eventUid, "DTSTAMP:" + stamp,
          "DTSTART;TZID=" + TZID + ":" + compact + "T" + startTime,
          "DTEND;TZID=" + TZID + ":" + compact + "T" + endTime);
        // Omit BYDAY (RFC 5545 defaults it to DTSTART's weekday): macOS Calendar.app's
        // Exchange sync strips imported RRULEs that include BYDAY.
        if (days.length > 1)
          lines.push("RRULE:FREQ=WEEKLY;COUNT=" + days.length);
        lines.push("SUMMARY:" + escapeICS(ev.summary));
        if (ev.location) lines.push("LOCATION:" + escapeICS(ev.location));
        if (ev.description) lines.push("DESCRIPTION:" + escapeICS(ev.description));
        lines.push("END:VEVENT");
      }
    }
    return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
  }

  function parseScheduleFromDocument(doc) {
    const events = [], warnings = [];
    const termTitle = detectTermTitle(doc);
    for (const table of doc.querySelectorAll('table[id^="CLASS_MTG_VW$scroll" i]')) {
      const box = table.closest('div[id*="divDERIVED_REGFRM1_DESCR20" i]') ||
        table.closest("table.PSGROUPBOXWBO");
      const courseTitle = cleanText(box?.querySelector(".PAGROUPDIVIDER")?.textContent || "");
      if (!courseTitle) {
        warnings.push("一张上课时间表缺少课程标题，已跳过。");
        continue;
      }
      const state = box.querySelector('[id^="STATUS$" i]');
      const status = state ? cleanText(state.textContent) || state.getAttribute("alt") ||
        state.querySelector("img")?.alt || "未知状态" : "未读取到选课状态";
      const rows = [];
      for (const tr of table.rows) {
        if (tr.querySelector("th") || !cleanText(tr.textContent)) continue;
        if (tr.cells.length !== 7) {
          warnings.push(`${courseTitle} 有一行不是 7 列，已跳过。`);
          continue;
        }
        const [classNumber, section, component, dateTime, room, instructor, startEndDate] =
          Array.from(tr.cells, cellText);
        rows.push({ courseTitle, status, classNumber, section, component, dateTime, room, instructor, startEndDate });
      }
      const parsed = parseRows(rows, termTitle);
      events.push(...parsed.events);
      warnings.push(...parsed.warnings);
      if (!rows.length) warnings.push(`${courseTitle} 没有上课记录，请检查筛选条件。`);
    }
    return { termTitle, events, warnings: [...new Set(warnings)] };
  }

  function cellText(cell) {
    // Detached HTML documents have no layout or meaningful innerText.
    if (cell.innerText) return cell.innerText.trim();
    const copy = cell.cloneNode(true);
    for (const br of copy.querySelectorAll("br")) br.replaceWith("\n");
    return copy.textContent.trim();
  }

  function parseRows(rows, termTitle = "") {
    const events = [], warnings = new Set();
    let current = {};
    for (const [index, row] of rows.entries()) {
      if (!row || typeof row !== "object" || Array.isArray(row)) {
        warnings.add(`第 ${index + 1} 行缺少课程记录，已跳过。`);
        current = {};
        continue;
      }
      const text = key => cleanText(String(row[key] ?? ""));
      const lines = key => String(row[key] ?? "").split(/\r?\n/).map(cleanText).filter(Boolean);
      const courseTitle = text("courseTitle") || current.courseTitle;
      if (!courseTitle) {
        warnings.add(`第 ${index + 1} 行缺少课程标题，已跳过。`);
        continue;
      }
      const status = text("status") || (!text("courseTitle") ? current.status : "");
      if (!/^(?:enrolled|registered|已注册|已选课|已选|已选中)$/i.test(status)) {
        warnings.add(`${courseTitle}（${status || "缺少状态"}）未确认注册，已跳过。`);
        current = { courseTitle, status };
        continue;
      }
      // PeopleSoft suppresses repeated cells. Never borrow a room or teacher from a different section.
      const ids = ["classNumber", "section", "component"];
      if (current.courseTitle !== courseTitle || ids.some(k => text(k) && text(k) !== current[k])) {
        current = { courseTitle, status };
      }
      for (const key of ids) current[key] = text(key) || current[key] || "";
      for (const key of ["room", "instructor"]) {
        if (text(key)) current[key] = lines(key);
      }
      const { classNumber, section, component } = current;
      const summary = courseTitle + (component ? ` - ${component}` : "") + (section ? ` (${section})` : "");
      const warn = message => warnings.add(`${summary}（第 ${index + 1} 行）${message}`);
      const slots = parseMeetingTimes(text("dateTime"), warn);
      if (!slots.length) continue;
      const dates = lines("startEndDate");
      const aligned = dates.length > 1 && dates.length === slots.length && dates.length === lines("dateTime").length;
      const info = (key, i, j) => {
        const items = current[key] || [];
        if (items.length <= 1) return items[0] || "";
        if (items.length === slots.length) return items[i];
        if (items.length === slots.reduce((n, s) => n + s.days.length, 0)) return items[j];
        warn("多行教室或教师无法逐项匹配，请核对。");
        return items.join(" / ");
      };
      let position = 0;
      for (const [i, slot] of slots.entries()) {
        const ranges = parseDateRanges(aligned ? dates[i] : dates.join(" "));
        if (!ranges) {
          warn("日期缺失、格式不明或无效，已跳过对应时段。");
          position += slot.days.length;
          continue;
        }
        for (const day of slot.days) {
          events.push({
            summary, courseTitle, component, section, classNumber,
            location: info("room", i, position), instructor: info("instructor", i, position),
            days: [day], startTime: slot.startTime, endTime: slot.endTime,
            startDate: ranges[0].start, endDate: new Date(Math.max(...ranges.map(r => +r.end))),
            dateRanges: ranges, isBiweekly: ranges.length > 1
          });
          position++;
        }
      }
    }
    return { termTitle, events, warnings: [...warnings] };
  }

  function parseDateRanges(text) {
    // International Campus uses DD/MM/YYYY. ISO dates are also accepted from AI input.
    const parseDate = raw => {
      const [year, month, day] = raw.includes("/") ? raw.split("/").reverse().map(Number) : raw.split("-").map(Number);
      const date = new Date(year, month - 1, day);
      return date.getFullYear() === year && date.getMonth() + 1 === month && date.getDate() === day ? date : null;
    };
    const token = "(\\d{1,2}/\\d{1,2}/\\d{4}|\\d{4}-\\d{1,2}-\\d{1,2})";
    const pattern = new RegExp(token + "(?:\\s*(?:[-–—~～至]|to)\\s*" + token + ")?", "gi");
    if (text.replace(pattern, "").replace(/[\s,，;；、]/g, "")) return null;
    const ranges = [];
    for (const [, from, to] of text.matchAll(pattern)) {
      const start = parseDate(from), end = parseDate(to || from);
      if (!start || !end || start > end) return null;
      ranges.push({ start, end });
    }
    return ranges.length ? ranges.sort((a, b) => a.start - b.start) : null;
  }

  function parseMeetingTimes(text, warn) {
    const slots = [];
    const interval = /(\d{1,2}):(\d{2})\s*(AM|PM)?\s*[-–—~～至]\s*(\d{1,2}):(\d{2})(?:\s*(AM|PM)|(?!\d|\s*[ap]))/gi;
    const weekday = /su(?:nday|n)?|mo(?:nday|n)?|tu(?:esday|es|e)?|we(?:dnesday|d)?|th(?:ursday|urs|ur|u)?|fr(?:iday|i)?|sa(?:turday|t)?|(?:星期|周|礼拜)?([日天一二三四五六])/gi;
    const clock = (h, m, ampm) => {
      const hour = Number(h), minute = Number(m);
      if (minute > 59 || (ampm ? hour < 1 || hour > 12 : hour > 23)) return null;
      return { hour: ampm ? hour % 12 + (/pm/i.test(ampm) ? 12 : 0) : hour, minute };
    };
    const separators = /[\s.,，;；、/&+]/g;
    let days = [], cursor = 0;
    for (const match of text.matchAll(interval)) {
      // Match whole weekday prefixes, including TuTh11:00AM and 周二、四. A bare following interval repeats the day.
      const prefix = text.slice(cursor, match.index).replace(/TBA|TBD|待定/gi, () => {
        warn("有待定的上课时间，请核对。");
        days = [];
        return "";
      }).replace(separators, "");
      cursor = match.index + match[0].length;
      if (prefix) {
        const found = new Set();
        const rest = prefix.replace(weekday, (token, zh) => {
          found.add(zh ? "日一二三四五六".indexOf(zh.replace("天", "日")) :
            ["su", "mo", "tu", "we", "th", "fr", "sa"].indexOf(token.slice(0, 2).toLowerCase()));
          return "";
        });
        days = rest ? [] : [...found];
      }
      const startTime = clock(match[1], match[2], match[3]);
      const endTime = clock(match[4], match[5], match[6]);
      if (!days.length || !startTime || !endTime || Boolean(match[3]) !== Boolean(match[6]) ||
          startTime.hour * 60 + startTime.minute >= endTime.hour * 60 + endTime.minute) {
        warn("星期或时间无效，已跳过对应时段。");
        continue;
      }
      slots.push({ days, startTime, endTime });
    }
    if (cursor === 0 || text.slice(cursor).replace(separators, "")) warn("有待定或无法识别的上课时间，请核对。");
    return slots;
  }

  function detectTermTitle(doc) {
    const el = doc.querySelector('[id^="DERIVED_REGFRM1_SSR_STDNTKEY_DESCR"]');
    return cleanText(el?.textContent || doc.title || "") || "课程表";
  }

  function mount(doc, read, container) {
    if (doc.getElementById("izju-tools")) return;
    const host = doc.createElement("div");
    host.id = "izju-tools";
    (container || doc.body).appendChild(host);
    const root = host.attachShadow({ mode: "open" });
    // The template is constant. Only textContent receives course fields.
    root.innerHTML = '<style>' + STYLE + '</style>' +
      '<div class="bar' + (container ? '' : ' fixed') + '">' +
        '<button id="preview">预览 / AI</button><button id="export" class="solid">导出 ICS</button>' +
      '</div><dialog aria-labelledby="heading">' +
        '<header><div><small>iZJU　/　Asia/Shanghai</small><h2 id="heading">课表预览</h2></div>' +
          '<button id="close" aria-label="关闭">关闭</button></header>' +
        '<main><p id="stats"></p><p id="notice"></p><div id="alerts"></div>' +
        '<div id="meetings"></div></main>' +
        '<footer><label><input id="campus" type="checkbox"> 附上本学期院历（全天）</label>' +
          '<div class="bar"><button id="json" title="提供给 AI 日历助手的已选课程明细">导出 AI 清单</button>' +
          '<button class="solid" id="ics">下载 ICS</button></div></footer>' +
        '<p id="privacy">仅在本机处理。AI 清单含课程、教室和教师，请按需分享。</p></dialog>';
    const $ = id => root.getElementById(id);
    const dialog = root.querySelector("dialog");
    const add = (parent, tag, text) => {
      const el = doc.createElement(tag);
      el.textContent = text;
      parent.appendChild(el);
      return el;
    };
    let parsed, plan;
    function save(kind) {
      const include = $("campus").checked;
      const data = kind === "ics" ? buildICS(plan) : JSON.stringify(snapshot(parsed, include), null, 2);
      const mime = kind === "ics" ? "text/calendar" : "application/json";
      const link = doc.createElement("a");
      link.href = URL.createObjectURL(new Blob([data], { type: mime + ";charset=utf-8" }));
      link.download = "iZJU-" + (plan.terms.join("-") || "schedule") + (include ? "-campus" : "") + "." + kind;
      doc.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }

    function show(quick) {
      try {
        parsed = read();
        plan = makePlan(parsed, $("campus").checked);
        if (quick && plan.meetings && !plan.warnings.length && !plan.conflicts.length) {
          save("ics");
          return;
        }
        $("heading").textContent = (plan.terms.map(k => calendars[k].title).join(" · ") || "课程") + "课表";
        $("stats").textContent = plan.courses + " 门课　·　" + plan.meetings + " 次上课　·　" +
          plan.skipped.length + " 次因院历排除　·　" + plan.conflicts.length + " 处冲突";
        $("notice").textContent = plan.notes.join("\n");
        const alertBox = $("alerts"), list = $("meetings");
        alertBox.replaceChildren();
        list.replaceChildren();
        if (!plan.meetings)
          add(alertBox, "p", "没有可导出的课次。请在列表查看中选择已注册课程，点击 Filter / 筛选后再试。");
        const problems = [...plan.warnings, ...plan.conflicts.map(c =>
          c.at.slice(0, 16).replace("T", " ") + " 时间冲突 · " + c.courses.join(" / "))];
        if (problems.length) {
          const warnings = add(alertBox, "details", "");
          add(warnings, "summary", "请核对 " + problems.length + " 条提示");
          warnings.open = problems.length <= 4;
          for (const message of problems) add(warnings, "p", message);
        }
        if (plan.skipped.length) {
          const skip = add(list, "details", "");
          add(skip, "summary", "查看按院历排除的课次");
          for (const row of plan.skipped) add(skip, "p", row.date + " · " + row.reason + " · " + row.summary);
        }
        for (const event of plan.events) {
          const item = add(list, "details", "");
          const title = add(item, "summary", event.summary);
          if (event.kind === "campus") {
            const last = offset(event.end, -1);
            add(title, "span", event.start + (last === event.start ? "" : " – " + last) + "　全天");
            add(item, "p", event.description);
          } else {
            const fmt = t => t.slice(11, 16);
            const label = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][weekday(event.dates[0])];
            add(title, "span", [label + " " + fmt(event.start) + "–" + fmt(event.end), event.location,
              event.dates.length + " 次"].filter(Boolean).join("　"));
            add(item, "p", event.dates.map(d => d.slice(5).replace("-", "/")).join("　"));
            if (event.description) add(item, "p", event.description);
          }
        }
        $("campus").disabled = !plan.terms.length || !plan.meetings;
        $("ics").disabled = $("json").disabled = !plan.meetings;
        if (!dialog.open) dialog.showModal();
      } catch (error) {
        if (dialog.open) dialog.close();
        doc.defaultView.alert("无法读取课表。" + error.message);
      }
    }
    $("close").onclick = () => dialog.close();
    $("preview").onclick = () => show(false);
    $("export").onclick = () => show(true);
    $("campus").onchange = () => show(false);
    $("ics").onclick = () => save("ics");
    $("json").onclick = () => save("json");
    return () => show(false);
  }

  const STYLE = [
    ':host{all:initial} .bar,dialog{font:14px/1.6 "PingFang SC",Georgia,"Songti SC",serif;color:#162f3c}',
    '.bar,header,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '.fixed{position:fixed;z-index:10000;right:16px;top:14px;padding:4px;background:white;border-radius:12px;box-shadow:0 3px 18px #122a3e20}',
    'button{border:1px solid #cfdddc;background:white;color:#144b4d;padding:7px 13px;cursor:pointer;border-radius:8px;font:inherit;font-weight:500}',
    'button:hover{background:#edf6f4}.solid{background:#086359;border-color:#086359;color:white}.solid:hover{background:#004d47}',
    'button:disabled{opacity:.45;cursor:default}dialog{width:min(570px,94vw);max-width:95vw;border:0;box-sizing:border-box;padding:0;border-radius:18px;box-shadow:0 18px 80px #0b272840}',
    'dialog[open]{display:flex;flex-direction:column;max-height:90vh}dialog::backdrop{background:#112f3e60}',
    'header,footer{justify-content:space-between;padding:18px 24px}header{border-bottom:1px solid #dce7e6}',
    'small{letter-spacing:.06em;color:#086359;font:13px Georgia,"Songti SC",serif}h2{font-size:23px;margin:3px 0 0;line-height:1.3}',
    'main{padding:0 24px 12px;overflow:auto;overflow-wrap:anywhere}p{margin:9px 0}#notice,details p{color:#45626a;font-size:13px;white-space:pre-line}',
    '#stats{font-weight:600;margin-top:16px}#alerts>*{padding:10px 12px;background:#fff3df;color:#84460a;border-radius:8px;margin:8px 0}',
    '#meetings details{padding:10px 0;border-top:1px solid #e0e9e8}summary{cursor:pointer;font-weight:500}',
    'summary span{display:block;color:#35665e;font-size:13px;font-weight:400;margin-left:16px}',
    'footer{padding:14px 24px 8px;border-top:1px solid #dce7e6}label{cursor:pointer;font-size:13px}input{accent-color:#086359;vertical-align:middle}',
    '#privacy{padding:0 24px 14px;color:#597178;font-size:12px;margin:0}'
  ].join("");

  function bootstrap(doc) {
    const seen = new WeakSet();
    function watch(target) {
      if (!target || seen.has(target)) return;
      seen.add(target);
      function refresh() {
        const table = target.querySelector('table[id^="CLASS_MTG_VW$scroll" i]');
        const bar = target.getElementById("izju-tools");
        if (table && !bar) mount(target, () => parseScheduleFromDocument(target));
        if (!table && bar) bar.remove();
        for (const frame of target.querySelectorAll("iframe.ps_target-iframe,iframe#ptifrmtgtframe")) {
          if (seen.has(frame)) continue;
          seen.add(frame);
          const listen = () => { try { watch(frame.contentDocument); } catch (_) { /* same origin only */ } };
          frame.addEventListener("load", listen);
          listen();
        }
      }
      refresh();
      new MutationObserver(refresh).observe(target.documentElement, { childList: true, subtree: true });
    }
    watch(doc);
  }

  if (typeof document === "undefined") {
    if (typeof module !== "undefined") module.exports = {
      parseRows, parseScheduleFromDocument, makePlan, snapshot, buildICS, campusEvents, calendars
    };
  } else {
    bootstrap(document);
  }
})();
