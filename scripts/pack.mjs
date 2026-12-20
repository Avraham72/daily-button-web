// Copies the pages from the Daily Button project (the source of truth, next to this folder) into this web version.
//   node scripts/pack.mjs            (run it after any change to the pages there, then commit and push here)
// - index.html (the home page) becomes Vite's entry: it gets the React part (src/main.tsx: the install banner, the
//   service worker, the ⟳ button for the web).
// - the other pages, faces.js, data/, fonts/, images/ and vendor/ go to public/ as they are.
// - content/: what the daily content refresh in GitHub Actions needs (scripts/refresh.cjs).
// The meditations folder on Drive stays out of the web version (it has private pictures): the web shows only יהוה.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.join(here, "..");
const src = process.env.DAILY_BUTTON || path.join(web, "..", "Daily Button");
if (!fs.existsSync(path.join(src, "index.html"))) throw new Error("Daily Button project not found at " + src);
const pub = path.join(web, "public");
const read = (f) => fs.readFileSync(path.join(src, f), "utf8");

for (const dir of ["data", "fonts", "images", "vendor"]) {
  fs.rmSync(path.join(pub, dir), { recursive: true, force: true });
  fs.cpSync(path.join(src, dir), path.join(pub, dir), { recursive: true });
}
fs.writeFileSync(path.join(pub, "data", "meditations.json"), "[]");
for (const p of ["quiz.html", "michael.html", "inspiration.html", "zohar.html", "meditation.html", "faces.js"]) {
  fs.writeFileSync(path.join(pub, p), read(p));
}

let home = read("index.html");
const HEAD = `<meta name="theme-color" content="#0b0b0d">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="לימוד יומי">
<link rel="icon" href="./favicon.png" type="image/png">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">`;
if (!home.includes("<title>") || !home.includes("</body>")) throw new Error("index.html: no <title> or </body>");
home = home.replace("<title>", HEAD + "\n<title>");
home = home.replace("</body>", '<div id="web-root"></div>\n<script type="module" src="/src/main.tsx"></script>\n</body>');
fs.writeFileSync(path.join(web, "index.html"), home);

fs.mkdirSync(path.join(web, "content"), { recursive: true });
fs.writeFileSync(path.join(web, "content", "quiz-template.html"), read("quiz-template.html"));
// the shared refresh code, without the meditations folder's address
const core = read("app/src/content-core.js").replace(/^\s*meditations: '[^']*',\r?\n/m, "");
if (core.includes("embeddedfolderview?id=")) throw new Error("content-core.js: the meditations folder address is still there");
fs.writeFileSync(path.join(web, "content", "content-core.cjs"), core);
console.log("packed from", src);
