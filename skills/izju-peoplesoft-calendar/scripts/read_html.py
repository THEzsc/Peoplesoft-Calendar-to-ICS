#!/usr/bin/env python3
"""Extract only meeting rows from a saved iZJU PeopleSoft list view, offline."""

import argparse
import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote

COLUMNS = ("classNumber", "section", "component", "dateTime", "room", "instructor", "startEndDate")
FRAME = "SA_LEARNER_SERVICES.SSR_SSENRL_SCHD_W.html"
VOID = set("area base br col embed hr img input link meta param source track wbr".split())


def text(parts):
    # Ordinary HTML whitespace collapses, while explicit <br> delimiters survive.
    return "\n".join(" ".join(line.split()) for line in "".join(parts).split("\n")).strip()


class Schedule(HTMLParser):
    def __init__(self):
        super().__init__()
        self.term, self.rows, self.frames = [], [], []
        self.stack = []
        self.course = self.row = self.target = None
        self.grid = self.ignore = False

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            if (tag == "img" and not self.ignore and self.course is not None
                    and self.target is self.course["status"] and not text(self.target)):
                self.target.append(dict(attrs).get("alt") or "")
            if tag == "br" and self.target is not None and not self.ignore:
                self.target.append("\n")
            return

        # Save references, not HTML. On leaving a tag restore the enclosing scope.
        self.stack.append((tag, self.ignore, self.course, self.grid, self.row, self.target))
        if self.ignore or tag in ("script", "style", "template", "noscript", "iframe"):
            if tag == "iframe" and not self.ignore:
                self.frames.append(unquote(dict(attrs).get("src") or ""))
            self.ignore = True
            return

        attrs = dict(attrs)
        key = attrs.get("id") or ""
        if key.startswith("DERIVED_REGFRM1_SSR_STDNTKEY_DESCR"):
            self.target = self.term
        elif tag == "div" and "divDERIVED_REGFRM1_DESCR20" in key:
            self.course = {"courseTitle": [], "status": []}
        elif self.course is not None:
            if "PAGROUPDIVIDER" in (attrs.get("class") or "").split():
                self.target = self.course["courseTitle"]
            elif key.startswith("STATUS$"):
                self.target = self.course["status"]
            elif tag == "table":
                self.grid = key.startswith("CLASS_MTG_VW$scroll")
            elif self.grid and tag == "tr":
                self.row = []
                self.rows.append((self.course, self.row))
            elif self.grid and tag == "td" and self.row is not None:
                self.target = []
                self.row.append(self.target)

    def handle_data(self, data):
        if self.target is not None and not self.ignore:
            self.target.append(data.replace("\r", " ").replace("\n", " "))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                _, self.ignore, self.course, self.grid, self.row, self.target = self.stack[i]
                del self.stack[i:]
                break

    def result(self):
        meetings = []
        for course, cells in self.rows:
            if not cells:  # Header row with <th> cells
                continue
            if len(cells) != len(COLUMNS):
                raise ValueError("课程表列数有变化，请检查列表查看中的七列课程明细。")
            record = {field: text(parts) for field, parts in course.items()}
            record["status"] = record["status"] or "未读取到选课状态"
            record.update(zip(COLUMNS, map(text, cells)))
            meetings.append(record)
        if not meetings:
            raise ValueError("未找到课程明细。请在列表查看中筛选课程并保存完整网页，或直接提供课表内页。")
        return {"termTitle": text(self.term), "rows": meetings}


def parse(path):
    parser = Schedule()
    parser.feed(path.read_text(encoding="utf-8-sig"))
    parser.close()
    return parser


def read_schedule(path):
    page = parse(path)
    # Chrome's saved wrapper can reference exactly one known local companion.
    # Never resolve a path supplied by HTML, follow symlinks, or recurse.
    folder = path.with_name(path.stem + "_files")
    frame = folder / FRAME
    expected = folder.name + "/" + FRAME
    if not page.rows and any(src in (expected, "./" + expected) for src in page.frames):
        if folder.is_symlink() or frame.is_symlink() or not frame.is_file():
            raise ValueError("未找到安全的本地课表内页，请直接提供另存的课程明细文件。")
        page = parse(frame)
    return page.result()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("html", type=Path)
    try:
        print(json.dumps(read_schedule(cli.parse_args().html), ensure_ascii=False))
    except (OSError, ValueError) as error:
        sys.exit(f"无法读取课表 HTML。{error}")
