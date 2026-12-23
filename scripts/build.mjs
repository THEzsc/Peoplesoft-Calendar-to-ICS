// node scripts/build.mjs <new-output-directory>
import { mkdirSync, readFileSync, copyFileSync, writeFileSync, cpSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

if (!process.argv[2]) throw Error("Specify a new output directory.");
const src = dirname(fileURLToPath(import.meta.url));
const dest = resolve(process.argv[2]);
const skill = "izju-peoplesoft-calendar";
const userscript = "ps-calendar-to-ics.user.js";
const engine = readFileSync(join(src, userscript), "utf8");
const offline = readFileSync(join(src, "offline.html"), "utf8");
const adapter = readFileSync(join(src, "offline.js"), "utf8");
const entry = "    bootstrap(document);";
if (engine.split(entry).length !== 2 || !offline.includes("/* OFFLINE_ENGINE */") ||
    /<\/script/i.test(engine + adapter)) throw Error("Check the offline entry point before building.");
mkdirSync(dest);
cpSync(join(src, "..", "skills", skill), join(dest, skill), {
  recursive: true, filter: p => !/(?:\.DS_Store|__pycache__|\.pyc)$/.test(p)
});
copyFileSync(join(src, userscript), join(dest, skill, "scripts", userscript));
copyFileSync(join(src, userscript), join(dest, userscript));
writeFileSync(join(dest, "iZJU-Calendar.html"), offline.replace("/* OFFLINE_ENGINE */",
  () => engine.replace(entry, () => adapter)));
