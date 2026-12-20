// Content refresh: reads the sources (the Google Sheets, the verses Excel file and the meditations folder on Google
// Drive, the hilulot page) and turns them into the app's lists. Plain JavaScript with no imports, so the same code runs
// on the phone (src/content.ts) and on the computer (scripts/refresh-content.js - also a test of this file).
// A source that can't be read, or reads as much shorter than what's already kept, is skipped: the last good list stays.

const SOURCES = {
  michael: 'https://docs.google.com/spreadsheets/d/1smPB5x12SH-uFFUvUkwm4UWAvFbJpnjb92Lvq4kP2kI/export?format=csv&gid=7621721',
  zohar: 'https://docs.google.com/spreadsheets/d/1gEOTlnNIpaMPVPpjD9vK-7TpOLGzeYRgmMiEbKKr_qA/export?format=csv&gid=1449654866',
  inspiration: [
    'https://docs.google.com/spreadsheets/d/1usap4jxHQ3dgrOQsOUhbaG_jCBIV1-d-_LG8G0NG2CU/export?format=csv&gid=831440684',
    'https://docs.google.com/spreadsheets/d/1lW7AqfsUCJQsux9Wc7YqyJ6cMGDPz1VdYJdR390cy5k/export?format=csv&gid=831440684',
  ],
  verses: 'https://drive.google.com/uc?export=download&id=1F0Kc0evIbgTOty5KvS7Vxv12PZpFxyAP',
  meditations: 'https://drive.google.com/embeddedfolderview?id=1E9_23W1mQOcl08TWvGfG_XZUX8QSARfB',
  hilulot: 'https://unleash72.com/he/hilulot/',
};
// confirm=t: big files (videos) download directly instead of Drive's "can't scan for viruses" page
const driveFile = id => 'https://drive.usercontent.google.com/download?export=download&confirm=t&id=' + encodeURIComponent(id);

function parseCsv(s) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// Michael / Zohar: column A the number, column B the text (which repeats its number: "12. ...")
function numbered(csv) {
  const out = [];
  for (const r of parseCsv(csv)) {
    const n = parseInt(r[0], 10);
    const text = (r[1] || '').trim().replace(/^\d+\s*\.\s*/, '');
    if (n && text) out.push({ n, text });
  }
  return out;
}

function inspiration(csvs) {
  const items = [];
  csvs.forEach((csv, si) => {
    if (csv == null) return;
    for (const r of numbered(csv)) items.push({ id: `${si + 1}-${r.n}`, n: r.n, sheet: si + 1, text: r.text });
  });
  items.forEach((it, i) => { it.n = i + 1; });           // numbered 1..N across both sheets
  return items;
}

// The verses: the Excel file's ALL sheet, column B the letters ("א - ה"), column C one or more verses, each followed
// by its book in parentheses.
const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
// NFD splits a letter typed as one character with its dot (שׁ, גּ...) into the plain letter and the mark
const letters = t => t.normalize('NFD').replace(/[^א-ת]/g, '').split('').map(c => FIN[c] || c);
const BOOK = { 'ת': 'תהילים', 'מ': 'משלי', 'ק': 'קהלת', 'תהילים': 'תהילים', 'משלי': 'משלי', 'קהלת': 'קהלת', 'עמוס': 'עמוס', 'בראשית': 'בראשית', 'ברשאית': 'בראשית', 'במדבר': 'במדבר', 'דברים': 'דברים', 'איוב': 'איוב', 'ויקרא': 'ויקרא', 'ירמיהו': 'ירמיהו', 'ירמיה': 'ירמיהו', 'ירימיה': 'ירמיהו', 'שמואל': 'שמואל', 'שמואל א': 'שמואל א', 'ישעיה': 'ישעיהו', 'ישעיהו': 'ישעיהו', 'ישיעיו': 'ישעיהו', 'ישיעהו': 'ישעיהו', 'שיר': 'שיר השירים', 'שרי': 'שיר השירים', 'שיר השירים': 'שיר השירים', 'אסתר': 'אסתר', 'יחזקאל': 'יחזקאל', 'מלכים': 'מלכים', "מלכים א'": 'מלכים א', 'שמות': 'שמות', 'שמת': 'שמות', 'מיכה': 'מיכה', 'ד.הימים': 'דברי הימים', 'ד.המים': 'דברי הימים', 'דברי הימים': 'דברי הימים', 'דברים הימים': 'דברי הימים', 'דברי הימים א': 'דברי הימים א', 'חגי': 'חגי', 'איכה': 'איכה', 'מלאכי': 'מלאכי', 'דניאל': 'דניאל', 'הושע': 'הושע', 'שופטים': 'שופטים', 'יהושע': 'יהושע', 'נחמיה': 'נחמיה', 'צפניה': 'צפניה', 'זכריה': 'זכריה', 'יונה': 'יונה', 'נחום': 'נחום', 'חבקוק': 'חבקוק', 'שירה': 'שמות', 'שמואל, תהילים': 'שמואל, תהילים', 'שמות + דברים': 'שמות, דברים', 'אין': '' };

function verses(XLSX, bytes) {
  const wb = XLSX.read(bytes, { type: 'array' });
  const ws = wb.Sheets.ALL;
  if (!ws) throw new Error('no ALL sheet');
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  const out = [];
  for (const row of rows) {
    const k = String(row[1] ?? '').trim();                                   // column B
    let cell = String(row[2] ?? '').replace(/\s+/g, ' ').trim();             // column C
    const m = k.match(/^(.)\s*-\s*(.)$/);
    if (!m || !cell) continue;
    // hand fixes (the owner's instructions, 07/12/2026)
    cell = cell.replace(/\s*\(שירה\)\s*\S+/, ' שִׁירֹה').replace(/\s*רבי מלובביץ\)/, '');
    // split only at parentheses that name a book (others are part of the verse)
    let buf = '';
    const parts = [];
    cell.split(/(\([^)]*\))/).forEach(seg => {
      const pm = seg.match(/^\(([^)]*)\)$/);
      if (pm && BOOK[pm[1].trim()] !== undefined) { parts.push([buf, BOOK[pm[1].trim()]]); buf = ''; }
      else buf += seg;
    });
    if (buf.trim()) parts.push([buf, '']);
    for (let [t, src] of parts) {
      t = t.replace(/[:׃\s]+$/, '').trim();
      // junk check on the bare letters: niqqud and cantillation marks sit between letters, so a fully pointed verse
      // has no two letters side by side
      if (!t || t === 'אין' || !/[א-ת]{2}/.test(t.replace(/[֑-ׇ]/g, ''))) continue;
      const L = letters(t.replace(/\([^)]*\)/g, ''));
      // a verse whose letters don't match its row goes under its own letters
      const ok = L[0] === m[1] && L[L.length - 1] === m[2];
      out.push({ first: ok ? m[1] : L[0], last: ok ? m[2] : L[L.length - 1], text: t, src });
    }
  }
  return out;
}

// The hilulot calendar page: <section class="mon" id="m9"><h2>כסלו</h2> ... <a href><span class="d">..</span><b>..</b><span>..</span></a>
const GEM = { 'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'כ': 20, 'ל': 30 };
const dayOf = d => [...d.split(' ')[0].replace(/[^א-ת]/g, '')].reduce((s, c) => s + (GEM[c] || 0), 0);
const unhtml = s => s.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
const absolute = (href, base) => /^https?:/i.test(href) ? href : href.startsWith('/') ? base.match(/^https?:\/\/[^/]+/)[0] + href : base + href;

function hilulot(html) {
  const out = [];
  for (const sec of html.matchAll(/<section class="mon" id="m(\d+)"><h2>([^<]+)<\/h2>([\s\S]*?)<\/section>/g)) {
    const month = +sec[1], monthName = sec[2];
    for (const li of sec[3].matchAll(/<a href="([^"]+)"><span class="d">([^<]+)<\/span><b>([\s\S]*?)<\/b><span>([\s\S]*?)<\/span><\/a>/g)) {
      out.push({ month, monthName, day: dayOf(li[2]), date: unhtml(li[2]), name: unhtml(li[3]), aka: unhtml(li[4]), url: absolute(li[1], SOURCES.hilulot) });
    }
  }
  return out.filter(h => h.day >= 1 && h.day <= 30);
}

// The meditations folder (a public Google Drive folder): its pictures, PDFs, videos and audio files, by name.
const KIND = { jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', gif: 'image', pdf: 'pdf',
  mp4: 'video', m4v: 'video', webm: 'video', mov: 'video', '3gp': 'video', mp3: 'audio', m4a: 'audio', aac: 'audio', ogg: 'audio', wav: 'audio' };
function folder(html) {
  const out = [];
  for (const m of html.matchAll(/<div class="flip-entry" id="entry-([\w-]+)"[\s\S]*?flip-entry-title">([^<]*)</g)) {
    const title = unhtml(m[2]), ext = (title.match(/\.(\w+)$/) || [])[1];
    const kind = ext && KIND[ext.toLowerCase()];
    if (!kind) continue;
    out.push({ id: m[1], name: title.replace(/\.\w+$/, '').trim(), kind, ext: ext.toLowerCase(), file: `med/${m[1]}.${ext.toLowerCase()}` });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'he'));
}

// A new list replaces the kept one only if it isn't much shorter (a half-read sheet, a site with fewer entries).
const enough = (fresh, kept) => fresh.length > 0 && fresh.length >= Math.floor(kept * 0.8);

/**
 * io: {
 *   text(url) -> Promise<string>, bytes(url) -> Promise<Uint8Array>,
 *   kept(name) -> number (how many the app has now: the last refresh, or the copy built into the app),
 *   save(name, list) -> Promise, XLSX,
 *   haveFile(path) -> boolean, download(url, path) -> Promise, remove(path) -> void,
 *   progress?(text)
 * }
 * Returns { name: { count } | { skipped: reason } }.
 */
async function refreshAll(io) {
  const result = {};
  const step = async (name, label, read) => {
    io.progress && io.progress(label);
    try {
      const list = await read();
      if (!enough(list, io.kept(name))) { result[name] = { skipped: `${list.length} (כרגע ${io.kept(name)})` }; return; }
      await io.save(name, list);
      result[name] = { count: list.length };
    } catch (e) {
      result[name] = { skipped: String(e && e.message || e) };
    }
  };
  await step('michael', 'לימודים ממיכאל', async () => numbered(await io.text(SOURCES.michael)));
  await step('zohar', 'הזוהר', async () => numbered(await io.text(SOURCES.zohar)));
  await step('inspiration', 'השראה יומית', async () => {
    const csvs = [];
    for (const u of SOURCES.inspiration) {
      try { const t = await io.text(u); csvs.push(/^\s*</.test(t) ? null : t); } catch (e) { csvs.push(null); }
    }
    if (csvs.some(c => c == null)) throw new Error('גיליון לא נקרא');
    return inspiration(csvs);
  });
  await step('verses', 'שינון פסוקים', async () => verses(io.XLSX, await io.bytes(SOURCES.verses)));
  await step('hilulot', 'לוח ההילולות', async () => hilulot(await io.text(SOURCES.hilulot)));
  // meditations: the list, then each new file (kept files aren't downloaded again; removed ones are deleted)
  io.progress && io.progress('מדיטציות');
  try {
    const list = folder(await io.text(SOURCES.meditations));
    if (!list.length && io.kept('meditations') > 0) throw new Error('התיקייה ריקה');
    const ready = [];
    for (const [i, m] of list.entries()) {
      io.progress && io.progress(`מדיטציות ${i + 1}/${list.length}`);
      try {
        if (!io.haveFile(m.file)) await io.download(driveFile(m.id), m.file);
        ready.push(m);
      } catch (e) { /* this one again next time */ }
    }
    await io.save('meditations', ready);
    for (const f of io.keptFiles ? io.keptFiles() : []) if (!ready.some(m => m.file === f)) io.remove(f);
    result.meditations = { count: ready.length };
  } catch (e) {
    result.meditations = { skipped: String(e && e.message || e) };
  }
  return result;
}

module.exports = { SOURCES, parseCsv, numbered, inspiration, verses, hilulot, folder, refreshAll };
