// The web part of the home page (the pages themselves are the phone app's pages, as they are):
// - the service worker (vite-plugin-pwa): everything is kept on the device, so the app works offline, and a new
//   version replaces the old one by itself.
// - the ⟳ button: on the web the content is refreshed once a day on GitHub (scripts/refresh.cjs), so ⟳ checks
//   for a new version and shows when the content was last refreshed.
// - an "install the app" banner (Android/computer: a button; iPhone: how to add it in Safari).
import { useEffect, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";

declare global {
  interface Window {
    rstatus?: (html: string) => void;
    refreshContent?: () => void;
  }
}

let swReg: ServiceWorkerRegistration | undefined;
registerSW({
  immediate: true,
  onRegisteredSW: (_url, reg) => { swReg = reg; },
  onRegisterError: (e) => console.error("service worker:", e),
});

// The meditations from the Drive folder: saved on the device in the background, one by one, so they open offline
// (the service worker keeps each file it is asked for in the "meditations" cache).
async function saveMeditations() {
  if (!("serviceWorker" in navigator) || !("caches" in window)) return;
  if (!navigator.serviceWorker.controller) await new Promise((ok) => navigator.serviceWorker.addEventListener("controllerchange", ok, { once: true }));
  try {
    const list: { file: string }[] = await (await fetch("data/meditations.json")).json();
    for (const m of list) {
      if (!navigator.onLine) return;
      if (await caches.match(m.file)) continue;
      try { await fetch(m.file); } catch { /* next time */ }
    }
  } catch { /* offline */ }
}
setTimeout(saveMeditations, 4000);

const fmt = (iso: string) => new Date(iso).toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

window.refreshContent = async () => {
  const btn = document.getElementById("refresh");
  btn?.classList.add("spin");
  window.rstatus?.("בודק אם יש גרסה חדשה…");
  try { await swReg?.update(); } catch { /* offline */ }
  let updated = "";
  try {
    const r = await fetch("data/updated.json", { cache: "no-store" });
    if (r.ok) updated = fmt(await r.json());
  } catch { /* offline */ }
  // a new version reloads the page by itself; otherwise say how it works
  setTimeout(() => {
    btn?.classList.remove("spin");
    window.rstatus?.(
      "התוכן מתעדכן מהגוגל דרייב פעם ביום, לבד." +
        (updated ? "<br>עודכן לאחרונה: <b>" + updated + "</b>" : "") +
        (navigator.onLine ? "" : "<br>אין חיבור לאינטרנט כרגע.") +
        '<br><button onclick="location.reload()">טען מחדש</button> <button onclick="rstatus(``)">סגור</button>'
    );
  }, 1500);
};

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "install-banner-closed";
const standalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function InstallBanner() {
  const [ev, setEv] = useState<InstallEvent | null>(null);
  const [closed, setClosed] = useState(() => standalone() || localStorage.getItem(KEY) === "1");
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); setEv(e as InstallEvent); };
    const done = () => setClosed(true);
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", on); window.removeEventListener("appinstalled", done); };
  }, []);
  if (closed || (!ev && !isIos)) return null;
  const close = () => { localStorage.setItem(KEY, "1"); setClosed(true); };
  const install = async () => {
    if (!ev) return;
    await ev.prompt();
    if ((await ev.userChoice).outcome === "accepted") setClosed(true);
    setEv(null);
  };
  return (
    <div style={box} role="dialog" aria-label="התקנת האפליקציה">
      <div style={{ flex: 1 }}>
        <b style={{ color: "#c9a24a" }}>להתקין את "לימוד יומי"?</b>
        <div style={{ fontSize: 12, color: "#cfcac0", marginTop: 2 }}>
          {ev ? "האפליקציה תופיע במסך הבית ותעבוד גם בלי אינטרנט." : "בספארי: כפתור השיתוף ⎋ ← \"הוסף למסך הבית\"."}
        </div>
      </div>
      {ev && <button style={btn} onClick={install}>התקנה</button>}
      <button style={x} onClick={close} aria-label="סגור">✕</button>
    </div>
  );
}

const box: CSSProperties = {
  position: "fixed", insetInline: 12, bottom: 12, zIndex: 50, maxWidth: 396, margin: "0 auto",
  display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 14,
  background: "#151518", border: "1px solid #3a3226", color: "#f4f1ea", fontFamily: "Heebo, Arial, sans-serif",
  fontSize: 14, boxShadow: "0 6px 24px rgba(0,0,0,.6)",
};
const btn: CSSProperties = {
  fontFamily: "inherit", background: "#c9a24a", color: "#0b0b0d", border: 0, borderRadius: 999,
  padding: "6px 16px", fontWeight: 700, fontSize: 14, cursor: "pointer",
};
const x: CSSProperties = { background: "none", border: 0, color: "#8e8a82", fontSize: 16, cursor: "pointer", padding: 4 };

createRoot(document.getElementById("web-root")!).render(<InstallBanner />);
