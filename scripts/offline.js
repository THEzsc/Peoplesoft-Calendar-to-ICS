// Inserted by build.mjs inside the browser engine closure. No network or HTML execution.
const byId = id => document.getElementById(id);
const fileInput = byId("file"), drop = byId("drop"), status = byId("status");
let generation = 0;
async function openFile(file) {
  if (!file) return;
  const id = ++generation;
  byId("tools").replaceChildren();
  status.textContent = "正在读取课表…";
  status.className = "";
  try {
    if (file.size > 16 * 1024 * 1024) throw Error("文件过大，请选择只有课表的内页。");
    const raw = await file.text();
    if (id !== generation) return;
    let parsed, campus = false;
    if (/\.json$/i.test(file.name)) {
      const input = JSON.parse(raw);
      if (!Array.isArray(input?.rows) || input.schema && input.schema !== "izju-rows/1")
        throw Error("请选择插件导出的 AI 清单。");
      parsed = parseRows(input.rows);
      if (Array.isArray(input.warnings))
        parsed.warnings.push(...input.warnings.filter(w => typeof w === "string"));
      campus = input.includeCampus === true;
    } else {
      // Template contents are inert. Never attach imported elements to the live document.
      const inert = document.createElement("template");
      inert.innerHTML = raw;
      if (!inert.content.querySelector('table[id^="CLASS_MTG_VW$scroll" i]'))
        throw Error("没找到课程明细。请从同名 _files 文件夹选择文件名含 SSR_SSENRL_SCHD_W 的 HTML 内页。");
      parsed = parseScheduleFromDocument(inert.content);
    }
    const show = mount(document, () => parsed, byId("tools"));
    byId("izju-tools").shadowRoot.getElementById("campus").checked = campus;
    status.textContent = "已读取 " + file.name;
    show();
  } catch (error) {
    status.className = "error";
    status.textContent = error instanceof SyntaxError ? "文件格式有误，请重新选择课表。" : error.message;
  }
}
byId("choose").onclick = () => fileInput.click();
fileInput.onchange = () => { openFile(fileInput.files[0]); fileInput.value = ""; };
for (const name of ["dragover", "drop"]) window.addEventListener(name, e => e.preventDefault());
drop.ondragover = () => drop.classList.add("over");
drop.ondragleave = () => drop.classList.remove("over");
drop.ondrop = e => {
  drop.classList.remove("over");
  openFile(e.dataTransfer.files[0]);
};
// Read only an explicit paste gesture. Browser clipboard permissions are unnecessary.
document.addEventListener("paste", e => {
  if (document.getElementById("izju-tools")?.shadowRoot.querySelector("dialog[open]")) return;
  const html = e.clipboardData?.getData("text/html");
  if (!html || !/CLASS_MTG_VW\$scroll/i.test(html)) {
    status.textContent = "剪贴板里没有完整的课表表格，请改用已保存的 HTML 文件。";
    status.className = "error";
    return;
  }
  e.preventDefault();
  openFile(new File([html], "粘贴的课表.html", { type: "text/html" }));
});
