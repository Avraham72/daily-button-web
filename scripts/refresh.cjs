// The daily content refresh (GitHub Actions runs it before every build, and once a day by itself):
// reads the Google Sheets, the verses Excel file, the hilulot page and the meditations folder with the same code as the phone app
// (content/content-core.cjs, copied by pack.mjs) into public/data/*.json, and writes the verses into public/quiz.html.
// A source that can't be read, or reads as much shorter than what's kept, is skipped: the last good list stays.
const fs = require("fs"), path = require("path");
const core = require("../content/content-core.cjs");
const XLSX = require("xlsx");

const web = path.join(__dirname, "..");
const pub = path.join(web, "public");
const data = path.join(pub, "data");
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
    save: async (name, list) => fs.writeFileSync(path.join(data, name + ".json"), JSON.stringify(list)),
    // the meditation files (med/<id>.<ext>): downloaded into public/med/, not kept in git
    haveFile: (f) => fs.existsSync(path.join(pub, f)),
    download: async (url, f) => {
      const bytes = Buffer.from(await (await get(url)).arrayBuffer());
      // Drive answers a page instead of the file when it refuses: don't keep that as a meditation
      if (bytes.length < 100 || /^\s*</.test(bytes.subarray(0, 64).toString())) throw new Error(f + ": not a file");
      fs.mkdirSync(path.dirname(path.join(pub, f)), { recursive: true });
      fs.writeFileSync(path.join(pub, f), bytes);
    },
    remove: (f) => fs.rmSync(path.join(pub, f), { force: true }),
    keptFiles: () => (fs.existsSync(path.join(pub, "med")) ? fs.readdirSync(path.join(pub, "med")).map((f) => "med/" + f) : []),
    progress: (t) => console.log("· " + t),
  });
  console.log(JSON.stringify(result, null, 1));
  const t = fs.readFileSync(path.join(web, "content", "quiz-template.html"), "utf8");
  fs.writeFileSync(path.join(web, "public", "quiz.html"), t.replace("/*VERSES*/[]", () => fs.readFileSync(path.join(data, "verses.json"), "utf8")));
  fs.writeFileSync(path.join(data, "updated.json"), JSON.stringify(new Date().toISOString()));
})().catch((e) => { console.error(e); process.exit(1); });
