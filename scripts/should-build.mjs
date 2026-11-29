// Netlify "ignore" step: exit 0 = skip this build (saves credits), exit 1 = build.
// Saving a draft in /admin/ creates a commit; we only build when something visible on the site changes.
import { execSync } from "node:child_process";
import fs from "node:fs";

const build = (why) => { console.log("BUILD:", why); process.exit(1); };
const skip = (why) => { console.log("SKIP:", why); process.exit(0); };

if (process.env.INCOMING_HOOK_URL || process.env.INCOMING_HOOK_TITLE || process.env.INCOMING_HOOK_BODY) build("build hook");
const prev = process.env.CACHED_COMMIT_REF, cur = process.env.COMMIT_REF;
if (!prev || !cur || prev === cur) build("no previous build to compare");

let changed;
try { changed = execSync(`git diff --name-only ${prev} ${cur}`, { encoding: "utf8" }).split("\n").filter(Boolean); }
catch { build("could not compare commits"); }

const now = new Date();
const isPublic = (text) => {
  if (!text) return false;
  const fm = (text.match(/^---\n([\s\S]*?)\n---/) || [])[1] || "";
  const status = (fm.match(/^status:\s*["']?(\w+)/m) || [])[1];
  const date = (fm.match(/^date:\s*["']?([^"'\n]+)/m) || [])[1];
  return status === "published" && date && new Date(date) <= now;
};
const oldText = (f) => { try { return execSync(`git show ${prev}:${f}`, { encoding: "utf8" }); } catch { return ""; } };
const newText = (f) => { try { return fs.readFileSync(f, "utf8"); } catch { return ""; } };

for (const f of changed) {
  if (/^src\/(blog\/posts|press|events\/projects)\/[^/]+\.md$/.test(f)) {
    if (isPublic(oldText(f)) || isPublic(newText(f))) build(`published content changed: ${f}`);
    continue;
  }
  if (f.startsWith("src/uploads/")) continue; // shipped with the next real build
  build(`site file changed: ${f}`);
}
skip("only drafts, scheduled posts or uploads changed");
