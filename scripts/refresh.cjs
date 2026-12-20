// The daily content refresh (GitHub Actions runs it before every build, and once a day by itself):
// reads the Google Sheets, the verses Excel file and the hilulot page with the same code as the phone app
// (content/content-core.cjs, copied by pack.mjs) into public/data/*.json, and writes the verses into public/quiz.html.
// A source that can't be read, or reads as much shorter than what's kept, is skipped: the last good list stays.
const fs = require("fs"), path = require("path");
const core = require("../content/content-core.cjs");
const XLSX = require("xlsx");

const web = path.join(__dirname, "..");
const data = path.join(web, "public", "data");
const kept = (name) => { try { return [].concat(JSON.parse(fs.readFileSync(path.join(data, name + ".json"), "utf8"))).length; } catch (e) { return 0; } };
async function get(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " " + r.status);
  return r;
}

(async () => {
  const result = await core.refreshAll({
    XLSX,
    text: async (url) => (await get(url)).text(),
    bytes: async (url) => new Uint8Array(await (await get(url)).arrayBuffer()),
    kept,
    save: async (name, list) => { if (name !== "meditations") fs.writeFileSync(path.join(data, name + ".json"), JSON.stringify(list)); },
    haveFile: () => true,
    download: async () => {},
    remove: () => {},
    keptFiles: () => [],
    progress: (t) => console.log("· " + t),
  });
  console.log(JSON.stringify(result, null, 1));
  const t = fs.readFileSync(path.join(web, "content", "quiz-template.html"), "utf8");
  fs.writeFileSync(path.join(web, "public", "quiz.html"), t.replace("/*VERSES*/[]", () => fs.readFileSync(path.join(data, "verses.json"), "utf8")));
  fs.writeFileSync(path.join(data, "updated.json"), JSON.stringify(new Date().toISOString()));
})().catch((e) => { console.error(e); process.exit(1); });
