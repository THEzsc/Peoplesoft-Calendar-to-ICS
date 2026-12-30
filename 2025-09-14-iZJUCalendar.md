# iZJU 课表导出与日历同步

[博客原文](https://thezsc.com/posts/iZJUCalendar/) · 2026 年 12 月 30 日更新

春夏学期最容易排错的是寒假。2027 年 1 月 11 日先上一周课，接着要等到 2 月 22 日才上第二周。把第一周直接设成「每周重复」，寒假里就会多出好几次上课提醒。

这次把 **iZJU 课表工具更新到了 v0.6.2**（修复了经 macOS「日历」App 导入 Outlook / Exchange 账户时 `RRULE` 带 `BYDAY` 被同步抹掉、只剩每段第一天的问题；ICS 现已拆分为连续周段且省略 `EXDATE` 与 `BYDAY`）。先在 PeopleSoft（下文简称 PS）打开「我的每周课程表 → 列表查看」，选好学期，只勾选已注册的课，点击 **Filter / 筛选**。如果有分页，记得展开全部。接下来选一种用法就行。

| 想做什么 | 入口 |
| --- | --- |
| 临时导一次课表 | **[打开免安装网页版](https://thezsc.com/downloads/izju-calendar/iZJU-Calendar.html)** |
| 直接在 PS 页面导出 | [安装油猴脚本](https://www.tampermonkey.net/script_installation.php#url=https://thezsc.com/assets/userscripts/ps-calendar-to-ics.user.js) · [看安装步骤](https://thezsc.com/posts/iZJUCalendar/#step-by-step) |
| 让 AI 核对退换课、更新日历 | [下载 Codex Skill](https://thezsc.com/downloads/izju-calendar/izju-peoplesoft-calendar.zip) |
| 只想记住报到、放假和考试周 | [下载 2027 春夏院历 ICS](https://thezsc.com/downloads/izju-calendar/iZJU-SP27-campus.ics) |

[下载完整包和示例课表](https://thezsc.com/downloads/izju-calendar/iZJU-Calendar-v0.6.2.zip) · [GitHub Release](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS/releases/tag/v0.6.2)

## 不装插件，直接粘贴或拖入课表

在 PS 的列表视图里复制完整课表，切到[转换页](https://thezsc.com/downloads/izju-calendar/iZJU-Calendar.html)，按 Command + V 或 Ctrl + V 粘贴。想完全离线使用，可以下载上面的完整包，解压后双击 `iZJU-Calendar.html`。

有的浏览器复制时会丢掉表格结构。如果粘贴后找不到课程，就在 PS 页面按 Command + S 或 Ctrl + S，选择「网页，全部」。在同名的 `_files` 文件夹里找到文件名含 `SSR_SSENRL_SCHD_W` 的 HTML 内页，拖进转换页。

![两门示例课程的预览，含实际课次、院历排除和冲突提示](https://thezsc.com/downloads/izju-calendar/preview-v060.png)

点开教学班就能看具体日期。例如，周一的实验课如果贯穿整个学期，清明节当天就少一次。只上半学期的课和隔周实验按 PS 里列出的日期计算。检查有没有漏掉某门课、实验或讨论班，再点「下载 ICS」。状态不明、已退或时间待定的记录会另作提示。

默认只导出课程。勾选「附上本学期院历」会多出 14 项全天日程，包含报到、假期和考试周。如果已经单独导入院历，这里就不用再勾了。两种方式都会扣除已知的停课日。

## 让 AI 帮忙核对退换课

我更想解决的是选完课又换了一个实验班的情况。已经导入过一学期的课表，只改一节课却要整份重导，很容易重复。

1. 解压 [Skill 压缩包](https://thezsc.com/downloads/izju-calendar/izju-peoplesoft-calendar.zip)，将整个 `izju-peoplesoft-calendar` 文件夹放进 Codex 的 `~/.codex/skills/`，再开一个新对话。转换工具需要 Node.js 18.3 或更高版本，直接读保存的 HTML 时还需要 Python 3。
2. 在 PS 右上角点「预览 / AI → 导出 AI 清单」，或者在免安装网页中导出同样的 JSON。把这份文件交给 Codex。如果要比对或改动已有日程，需要先连接对应的 Google 日历或 Outlook。
3. 先看差异，再决定要写入哪些日程。比如可以这样说。

> 用 `$izju-peoplesoft-calendar` 对比这份课表和我的「2027 春夏课表」日历。只列出新增、冲突、换教室和可能退掉的课，先不要写入。

确认后可以接着说「只更新换教室的课，保留我的提醒，不要删其他事件」。如果用 Apple 日历，直接导入 ICS 也很方便。**同一份课表只导一次**，已经让 AI 写入就不要再手动导入。

网页和脚本在浏览器本地处理文件。AI 清单包含课程、教室和教师，分享前请自行核对。完整的 PS 网页可能含学号或登录信息，请勿公开上传。

## 2027 春夏学期要留意的日期

按[国际联合学院院历](https://www.intl.zju.edu.cn/zh-hans/academics/calendar)，1 月 11–15 日是第一周，1 月 16 日起放寒假，2 月 19 日报到，2 月 22 日续课。5 月 21 日结课，5 月 24 日至 6 月 4 日复习考试。考试周只作全天提示，个人考试时间请另查。

4 月 5 日清明和 5 月 1–2 日劳动节按院历放假。**调休与补课等学院另行通知**。3 月 27–28 日运动会没有明确停课，碰到周末排课会保留并提示。5 月 21 日校庆也仍按课表上课。

## 先认识油猴、脚本和这几个网站

### 油猴和脚本是什么关系？

这里说的“油猴”指 **Tampermonkey（篡改猴）**，它是一款浏览器扩展，用来安装、管理和运行“用户脚本”。用户脚本是一小段为网页增加功能的程序：当你打开符合运行条件的网页时，油猴会执行对应脚本。

本文使用的脚本叫 **PS Calendar to ICS (iZJU)**。它会在 PS 课表页面添加“导出 ICS”按钮，把页面中的课程信息整理成日历文件。因此需要安装两样东西：**油猴扩展负责运行脚本，课表脚本负责导出课表**。只安装油猴，还不会出现导出按钮。

### 这些网站分别用来做什么？

| 网站 | 用途 | 你需要做什么 |
| --- | --- | --- |
| [Tampermonkey 官网](https://www.tampermonkey.net/) | 提供油猴扩展的安装入口 | 选择自己的浏览器，前往对应扩展商店安装 |
| [本站脚本安装入口](https://www.tampermonkey.net/script_installation.php#url=https://thezsc.com/assets/userscripts/ps-calendar-to-ics.user.js) | 经 Tampermonkey 安装中转页唤起扩展，脚本文件及更新由本站提供 | 安装油猴后点击链接，在弹出的页面确认安装 |
| [Greasy Fork](https://greasyfork.org/zh-CN/scripts/561424-ps-calendar-to-ics-izju) | 用户脚本发布平台，提供本脚本的备用安装页面 | 点击“安装此脚本”，再到油猴弹出的页面确认安装 |
| [OpenUserJS](https://openuserjs.org/scripts/THEzsc/PS_Calendar_to_ICS_%28iZJU%29/) | 另一个用户脚本发布平台，也提供本脚本 | 可作为备用安装入口，点击“Install” |
| [GitHub 项目仓库](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS) | 存放源代码、更新记录，并通过 Issues 收集问题 | 想查看实现或反馈问题时再打开，无需下载整个仓库 |
| [这篇博客](https://thezsc.com/posts/iZJUCalendar/) | 使用教程 | 按下文步骤操作即可 |

**安装脚本时，本站、Greasy Fork 和 OpenUserJS 三个入口任选一个即可。** 本站版保留相同的脚本名称和功能，脚本下载与更新地址均指向 `thezsc.com`，安装按钮通过 Tampermonkey 官方中转页唤起扩展。后续可在油猴管理面板中检查更新，本站发布更高版本后即可获取。

如果之前从其他平台安装过，想改用本站更新，请通过本站链接重新安装，并检查油猴中该脚本的更新地址是否已指向 `thezsc.com`；若仍保留旧平台地址，可删除旧脚本后从本站重新安装，最终只保留一份启用的课表脚本。

## 前言

2025 年 9 月开学前，有一天和 dalao 吃饭时聊到课表。他说 ZJU 本部已经有人写了脚本，可以把课表导入手机日历。我想到 iZJU 的 PS 也有“打印机友好界面”，既然课表已经能整理成网页，是不是也能转成日历文件？于是就有了这个工具，开发过程中使用了 Cursor 和 Codex。

平时用 iZJU 小程序、支付宝等工具查课表很方便，但我也希望在常用日历里同时看到课程、会议和个人安排。`.ics` 是日历应用常用的交换文件格式；导入后，还可以通过对应账户把课程同步到手机。

> [!NOTE] 使用前须知
>
> - 脚本支持中英文课表标签，只读取 PS 的“列表查看”课表。功能和校历适配范围以 [项目说明](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS) 为准。
> - 导出的文件是当时课表的一份副本。**之后 PS 上的选课、退课或调课不会自动更新到日历**，需要重新导出并处理旧日程。
> - 我此前在 25 级 ZJUI 的课表上使用未遇到问题，但仍请在导入后核对课程日期、时间、地点，尤其是单双周、节假日和补课安排。

### 2026 年更新与旧版迁移

脚本已添加 2026—2027 学年校历相关适配，包含寒假、节假日及调休等处理。新学期使用前，请先在油猴中检查更新；具体支持范围请查看 [更新记录](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS/blob/main/VERSION.md)。

如果你安装过 **0.3.8 或更早版本**，且旧脚本名称中是“ZJU”而非“iZJU”，请在油猴管理面板中删除旧脚本，再安装本文链接中的脚本。**这里删除的是旧课表脚本，无需卸载 Tampermonkey 扩展。** 安装或更新后，请刷新 PS 页面。

新学期进入课表后，记得选择目标学期并点击 **“Filter / 筛选”**，等待课表加载完成再导出，避免读到空表或未刷新的内容。

![PeopleSoft 课表筛选入口](https://thezsc.com/assets/img/datas/202601050137_0001.png)

## 从零开始安装和导出


以下以电脑端 Chrome / Edge 为例。建议先在电脑上完成导出和导入，再通过日历账户同步到手机。

### 1. 安装 Tampermonkey 扩展

打开 [Tampermonkey 官网](https://www.tampermonkey.net/)，选择你正在使用的浏览器，按页面指引安装扩展。安装成功后，可在浏览器的扩展菜单中找到 Tampermonkey。

### 2. 允许扩展运行用户脚本

在浏览器地址栏输入扩展管理页地址并打开：Chrome 是 `chrome://extensions/`，Edge 是 `edge://extensions/`。这些是浏览器内部地址，需要复制到地址栏打开。

找到 **Tampermonkey → 详情**，如果有“允许用户脚本”（Allow User Scripts）开关，将其打开；如果没有该开关，则按当前浏览器及油猴的提示开启扩展管理页的“开发者模式”。权限入口随版本变化，参见 [Tampermonkey 官方说明](https://www.tampermonkey.net/faq.php?q=Q209)。

下面的截图供定位参考，实际名称和位置以你的浏览器界面为准。

<img src="https://thezsc.com/assets/img/datas/202509142239_0001.png" alt="浏览器扩展设置入口" width="200"/>

![允许油猴运行用户脚本的设置示例](https://thezsc.com/assets/img/datas/202509142239_0002.png)

### 3. 安装课表脚本

1. 点击 **[通过 Tampermonkey 安装本站脚本](https://www.tampermonkey.net/script_installation.php#url=https://thezsc.com/assets/userscripts/ps-calendar-to-ics.user.js)**。如果使用备用渠道，则打开前面列出的 Greasy Fork 或 OpenUserJS 页面，再点击安装按钮。
2. 浏览器会打开 Tampermonkey 的安装确认页，确认名称为 **PS Calendar to ICS (iZJU)**，点击“安装”。
3. 打开 Tampermonkey 管理面板，确认该脚本已启用。如果之前已打开 PS，请刷新页面。

如果点击安装入口后停留在 Tampermonkey 中转页，或官网无法访问，可以打开 Tampermonkey 管理面板 →【实用工具】→【从 URL 安装】，粘贴 `https://thezsc.com/assets/userscripts/ps-calendar-to-ics.user.js` 后安装。原始 `.user.js` 直链在部分浏览器中会直接下载文件，下载完成并不代表已经安装。

### 4. 在 PS 中导出课表

1. **登录系统**：在安装了油猴和脚本的同一个浏览器中，打开 [PeopleSoft 选课系统](https://scrsprd.zju.edu.cn) 并登录。脚本也支持通过学校 WebVPN 网页入口访问 PS。
2. **进入课表**：选择【学期选课】→【我的每周课程表】，确认目标学期。
3. **加载列表**：切换到【列表查看】，点击【Filter / 筛选】，等待课程列表显示完整。不要停留在“每周日历”视图。
4. **导出文件**：点【预览 / AI】核对课次和教室，再点【下载 ICS】。也可点【导出 ICS】快速下载，有异常时会先弹出预览。
5. **导入并核对**：按下一节的方法导入日历，检查课程是否与 PS 一致。

如果想按下面的中文截图操作，可先把 PS 切换为中文。登录页右上角显示“English”时，通常表示点击它会切换到英文，而当前是中文界面；脚本本身支持中英文标签。

![PeopleSoft 课表操作页面](https://thezsc.com/assets/img/datas/202509142239_0003.png)

<img src="https://thezsc.com/assets/img/datas/202509142239_0004.png" alt="课表菜单入口" width="200"/>

![PeopleSoft 列表查看页面](https://thezsc.com/assets/img/datas/202509142239_0005.png)

![导出 ICS 按钮示例](https://thezsc.com/assets/img/datas/202509142239_0006.png)

## 导入日历应用

**建议为每个学期新建一个专门的课表日历**，例如“2027 春夏课表”，再把文件导入其中。这样可以单独设置颜色、隐藏课表，后续更新时也更容易清理旧课程。

### Outlook

1. 在电脑浏览器打开 [Outlook 日历](https://outlook.office.com/calendar)，登录你准备同步到手机的账户。
2. 点击【添加日历】→【创建空白日历】，创建本学期的课表日历。
3. 再进入【添加日历】→【从文件上传】，选择下载的 `.ics` 文件。
4. 将导入目标设为刚创建的课表日历，点击【导入】。

不同账户的菜单名称可能略有差别，详见 [Outlook 官方导入说明](https://support.microsoft.com/en-us/outlook/import-or-subscribe-to-a-calendar-in-outlook-com-or-outlook-on-the-web)。

### Google 日历

1. 在电脑浏览器打开 [Google 日历](https://calendar.google.com)，登录目标账户。
2. 在左侧【其他日历】旁点击“+”，选择【创建新日历】，创建本学期的课表日历。
3. 打开【设置】→【导入和导出】→【导入】，选择 `.ics` 文件。
4. 在“添加到日历”中选择刚创建的课表日历，点击【导入】。

脚本导出时使用 `Asia/Shanghai`（北京时间）。在国内使用时，可在 Google 日历设置中检查显示时区是否为上海；这不是导入文件时必须选择的一个选项。详见 [Google 官方导入说明](https://support.google.com/calendar/answer/37118?hl=zh-Hans)。

### Apple 日历（在 Mac 上导入）

1. 打开 Mac 自带的“日历”应用，新建一个课表日历。如果需要同步到 iPhone，请将它建在 **iCloud** 账户下，而不是“在我的 Mac 上”。
2. 选择【文件】→【导入】，选中 `.ics` 文件；也可以双击该文件打开导入窗口。
3. 选择刚创建的课表日历，确认导入。

这是 **macOS 日历应用**的操作步骤。仅使用 iPhone 的同学，可以先通过电脑网页版 Outlook 或 Google 日历导入，再按下一节添加账户。Mac 的具体操作参见 [Apple 官方说明](https://support.apple.com/zh-cn/guide/calendar/icl1023/mac)。

### 其他日历应用

如果应用支持导入 iCalendar（`.ics`）文件，也可以尝试使用。导入入口和重复日程处理方式因应用而异，请先导入到单独的课表日历中核对。

## 同步到 iPhone

完成导入后，需要让 iPhone 访问**存放课表的同一个日历账户**。手机上只安装邮箱 App，并不代表系统日历已经添加了这个账户。

1. 如果课表已导入 iCloud 日历，在 iPhone 上登录同一个 Apple 账户，并在 iCloud 设置中开启“日历”同步。
2. 如果课表在 Outlook 或 Google 中，打开【设置】→【App】→【日历】→【日历账户】→【添加账户】。旧版 iOS 的入口可能直接位于【设置】→【日历】→【账户】。
3. 选择对应账户类型并登录。学校 Microsoft 365 邮箱通常选择 **Microsoft Exchange**；个人微软账户选择 **Outlook.com**；Google 账户选择 **Google**。登录后确认已开启“日历”同步。
4. 打开 iPhone“日历”App，点击底部【日历】，勾选刚才创建的课表日历，等待同步完成。
5. 如需上课提醒，检查课程事件的提醒设置，以及系统是否允许“日历”发送通知。能看到课程，并不等于已经设置了提醒。

账户设置可参考 [Apple 官方说明](https://support.apple.com/zh-cn/guide/iphone/iph3d1110d4/ios)。

## 常见问题与使用边界

### 页面没有“导出 ICS”按钮怎么办？

先确认当前浏览器已安装并启用 Tampermonkey 和课表脚本，且已允许运行用户脚本；然后确认进入的是 PS 的“列表查看”页面。安装或更新后刷新页面，再点击“Filter / 筛选”加载课表。

### 选课或调课后，手机日历会自动更新吗？

不会。账户同步会把你导入的日程同步到手机，但它不会重新读取 PS。课表变化后，可以用新的 AI 清单比对日程，或重新导出 `.ics` 并导入。

重新导入前，请先处理旧课程，避免重复。若此前创建了只存放本学期课程的专用日历，可以确认其中没有其他日程后，删除旧课表日历、重新创建并导入；不要直接删除混有个人安排的日历。

### 需要全程使用代理吗？

不需要把代理作为导出的必要条件。安装时需要能访问扩展商店和脚本站点，使用时需要能正常登录 PS。校外访问学校系统时，按学校提供的 WebVPN 等方式连接即可。

按照 [项目的数据与连接说明](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS)，脚本在浏览器本地读取课表并生成文件，不主动向第三方服务上传课程数据。之后将文件导入 Outlook、Google 或 iCloud，则会把这些日程保存到你选择的日历服务中。

### 时区或其他学校的 PS 系统能直接改吗？

普通使用无需修改脚本。当前导出时区为 `Asia/Shanghai`；人在其他时区时，日历可能会按当地时区显示同一事件，应先检查日历的显示设置，不要为了调整显示而直接改脚本中的时区。

脚本中的 `@match` 只决定在哪些网址运行。给其他学校的 PeopleSoft 地址添加匹配规则，并不代表已适配其页面结构、日期格式或校历，需要另行检查和修改解析逻辑。

如果发现漏课、日期偏移或补课安排不一致，欢迎到 [GitHub Issues](https://github.com/THEzsc/Peoplesoft-Calendar-to-ICS/issues) 反馈，说明脚本版本、目标学期，以及 PS 与导出结果的具体差异。
