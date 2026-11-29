// Hourly check for scheduled posts: if a post's date has arrived and it is not on the site yet, rebuild.
import fs from "node:fs";
const now = new Date();
const due = [];
for (const dir of ["src/blog/posts", "src/press"]) {
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md"))) {
    const fm = (fs.readFileSync(`${dir}/${f}`, "utf8").match(/^---\n([\s\S]*?)\n---/) || [])[1] || "";
    const status = (fm.match(/^status:\s*["']?(\w+)/m) || [])[1];
    const date = (fm.match(/^date:\s*["']?([^"'\n]+)/m) || [])[1];
    if (status === "published" && date && new Date(date) <= now) due.push(`./${dir}/${f}`);
  }
}
let live = [];
try { live = await (await fetch("https://miashellac.com/blog/published.json", { cache: "no-store" })).json(); } catch {}
const missing = due.filter((p) => !live.includes(p));
console.log(missing.length ? `Due now: ${missing.join(", ")}` : "Nothing new to publish.");
fs.writeFileSync(process.env.GITHUB_OUTPUT || "/dev/null", `rebuild=${missing.length ? "yes" : "no"}\n`, { flag: "a" });
