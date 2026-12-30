# iZJU 课表转日历 · 0.6.2

把浙江大学国际联合学院（海宁国际校区）PeopleSoft 已选课表转成 ICS 或 AI 可读取的课程明细。支持中英文列表、上海时间、2026 秋冬和 2027 春夏院历。

**[下载完整包](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS/releases/download/v0.6.2/iZJU-Calendar-v0.6.2.zip)** · [直接打开网页版](https://thezsc.com/downloads/izju-calendar/iZJU-Calendar.html) · [安装油猴脚本](https://www.tampermonkey.net/script_installation.php#url=https://thezsc.com/assets/userscripts/ps-calendar-to-ics.user.js) · [下载 Codex Skill](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS/releases/download/v0.6.2/izju-peoplesoft-calendar.zip) · [下载春夏院历](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS/releases/download/v0.6.2/iZJU-SP27-campus.ics)

[图文教程](https://thezsc.com/posts/iZJUCalendar/)涵盖课表筛选、iPhone 同步和重复导入问题。只想试用时，可将完整包里的示例课表拖入离线网页。

## 选一种方式

| 需求 | 用法 |
| --- | --- |
| 偶尔导一次，不安装插件 | 用浏览器打开离线版 `iZJU-Calendar.html`，粘贴带格式的完整课程列表，或拖入保存的 HTML 课表内页。 |
| 经常换课、重新导出 | 在篡改猴里安装或更新 [用户脚本](scripts/ps-calendar-to-ics.user.js)，进入列表查看，点右上角「导出 ICS」或「预览 / AI」。 |
| 想让 AI 查重、检查冲突、操作日历 | 用 [izju-peoplesoft-calendar](skills/izju-peoplesoft-calendar/SKILL.md) Skill 读取插件 JSON、完整保存的课表网页或逐行整理的课程记录。 |
| 只要院历 | 直接导入发行包内的 `iZJU-SP27-campus.ics`，包括报到、续课、放假与考试周。 |

## 获取正确的个人课表

打开 **我的每周课程表 → 列表查看**（My Class Schedule → List View）。选择目标学期，勾选已注册，点击「筛选 / Filter」。如有分页，先展开全部，核对课程数、教学班及日期。请勿使用选课购物车或学院排课总表。

浏览器复制可能丢失表格结构。若无法粘贴，把网页另存为「网页，全部」，从同名 `_files` 文件夹选择文件名含 `SSR_SSENRL_SCHD_W` 的 HTML 内页。转换器只读表格，不执行导入的网页脚本。插件支持直连、WebVPN 及本地样本。

预览里可以点开每个教学班核对具体日期，也能看到因院历排除的课次和时间冲突。导出的 ICS 会在寒假、节假日与隔周空档处拆分为连续周段（输出 `RRULE:FREQ=WEEKLY;COUNT=N`，省略 `EXDATE` 与 `BYDAY`），兼容 Outlook 网页版及通过 macOS「日历」App 导入 Outlook / Exchange 账户。默认只导出课程。如需报到日、假期与考试周，可勾选「附上本学期院历」。两种模式都会扣除已知停课日。未读到注册状态、日期或时间的课程会跳过并提示。

## 让 AI 处理日历

把打包好的 `izju-peoplesoft-calendar` 文件夹解压到 Codex 的 skills 目录。在新会话中可以这样提问。

> 用 $izju-peoplesoft-calendar 读这份课表，对照我的 Google 课程日历列出新增、重复和冲突。先给我预览，不要写入。

Skill 需要 Node.js 18.3 或更新版本，读取 HTML 时还需要 Python 3。命令行工具只在本机生成计划、ICS 和待写入参数。AI 通过已连接的日历工具，在用户指定的范围内查重、写入并回读。Google 使用按周重复和排除日期，Outlook 按连续周拆段。缺少连接器时可用 ICS 手动导入。

同一课次重复导出使用稳定标识。不同日历对重复导入文件的处理不同，建议使用独立课表日历，避免同时手动导入和 AI 创建。切换旧版时先核对已有课程。

## 2027 春夏的日期依据

[秋冬院历](https://www.intl.zju.edu.cn/zh-hans/academiccalendar/18305)列出春夏第一周。[春夏院历](https://www.intl.zju.edu.cn/zh-hans/academiccalendar/18306)和[国际校区学术日历](https://www.intl.zju.edu.cn/zh-hans/academics/calendar)列出续课及后续安排。核对日期为 2026 年 12 月 23 日。

- 1 月 11–15 日为第一周。1 月 16 日起休寒假，2 月 19 日报到，2 月 22 日续课。5 月 21 日结课，5 月 24 日至 6 月 4 日复习考试。考试周是全天提示，不生成个人考试安排。
- 4 月 5 日和 5 月 1–2 日按院历放假，调休与补课待学院另行通知。3 月 27–28 日运动会未明确停课，如有课程会保留并提示。5 月 21 日校庆日保留原课。
- 常规课在 PeopleSoft 实际日期范围内计算。半学期课、单日课和隔周安排以表中日期段为准。无对应院历的其他学期保留原日期并提示核对。临时调课和教师单独通知需要另核。

## 本地构建与测试

```sh
node --test test/calendar.test.cjs
node scripts/build.mjs dist
node dist/izju-peoplesoft-calendar/scripts/convert.cjs --campus-only SP27 --ics dist/iZJU-SP27-campus.ics
node dist/izju-peoplesoft-calendar/scripts/convert.cjs test/spring27.json --plan preview.json --ics preview.ics
```

`dist` 应为新目录。构建会将同一份脚本嵌入离线页并复制到 Skill。只复制源码树中的 Skill 子目录会缺失转换引擎。测试数据为虚构课程。

插件、离线页和转换命令都不会主动联网或上传课表。AI 清单保留课程、教师和教室，不包含页面登录信息。请妥善保管完整网页和个人课表。

[版本记录](VERSION.md) · [Greasy Fork](https://greasyfork.org/zh-CN/scripts/561424-ps-calendar-to-ics-izju) · [OpenUserJS](https://openuserjs.org/scripts/THEzsc/PS_Calendar_to_ICS_(iZJU)/) · [博客](https://thezsc.com/posts/iZJUCalendar/) · [GitHub](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS)

外部脚本平台的版本以各页面显示为准。
