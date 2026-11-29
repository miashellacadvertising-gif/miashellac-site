// Never deploy without the original homepage.
import fs from "node:fs";
const f = "site-original/index.html";
if (!fs.existsSync(f) || fs.statSync(f).size < 100000) {
  console.error("site-original/index.html lipsește: oprim publicarea ca să nu stricăm homepage-ul.");
  process.exit(1);
}
