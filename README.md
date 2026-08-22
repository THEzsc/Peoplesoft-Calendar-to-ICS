# PS Calendar to ICS (iZJU)

将 PeopleSoft「我的每周课程表-列表查看」一键导出为 .ics 日历文件（Asia/Shanghai）。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/Version-0.5.4-blue.svg)](./VERSION.md)
[![Platform](https://img.shields.io/badge/Platform-Tampermonkey-green.svg)](https://www.tampermonkey.net/)

## 链接

- [👍Greasyfork脚本](https://greasyfork.org/zh-CN/scripts/561424-ps-calendar-to-ics-izju)
- [Openusejs脚本](https://openuserjs.org/scripts/THEzsc/PS_Calendar_to_ICS_(iZJU)/)
- [博客](https://tzblog.tech/posts/iZJUCalendar/)
- [Github](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS)

## 功能

- 自动读取 PeopleSoft「列表查看」课程表，提取课程、班级、教师、教室、时间和起止日期
- 支持中文/英文星期、AM/PM、24 小时制、同日多节课及单双周课程
- 按 2026-2027 学年校历处理节假日、运动会、寒假和国庆调休，补课会单独标记
- 在浏览器本地生成 `Asia/Shanghai` 时区的 `.ics` 文件，支持直连、WebVPN 和本地样例页面

## 数据与连接

脚本不会主动连接第三方服务，也不会上传课程数据。它只读取当前 PeopleSoft 页面（及其同源课程表 iframe）的 DOM，并在浏览器本地生成 `.ics` 文件；PeopleSoft 页面本身的登录和页面请求仍由学校系统负责。

## 安装

1. 安装 [Tampermonkey](https://www.tampermonkey.net/)
2. 打开脚本链接并安装

## 使用

1. 进入 PeopleSoft → 我的每周课程表 → 列表查看
2. 点击页面右上角「导出 ICS」

## 说明

- 仅支持列表查看（非“每周日历”视图）
- 时区固定为 `Asia/Shanghai`
