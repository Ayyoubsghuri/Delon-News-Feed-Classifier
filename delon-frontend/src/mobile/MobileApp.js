// Standalone Delon for Android: everything runs on the phone.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import { Home, Newspaper, Bookmark, User } from "lucide-react";
import "../css/index.css";
import "../css/murekkep.css";

import { HomeScreen, RehamnaScreen, SavedScreen, StatsScreen, ProfileScreen } from "./Screens";
import { readMinutes } from "./ui";
import ArticleScreen from "./ArticleScreen";
import { syncAll, loadArticles, rememberDeleted } from "./engine/feeds";
import { putArticles, deleteArticle, kvGet } from "./engine/store";

const TABS = [
  ["home", "الرئيسية", Home],
  ["rehamna", "الرحامنة", Newspaper],
  ["saved", "المحفوظات", Bookmark],
  ["settings", "الملف", User],
];
const AUTO_SYNC_MIN = 30;

const notify = (text) =>
  toast(text, { position: "bottom-center", className: "!rounded-full !text-[13px] !font-semibold !bg-[#1c1917] !text-[#f3eee5]" });

function useStored(key, initial) {
  const [v, setV] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch (_) {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch (_) {}
  }, [key, v]);
  return [v, setV];
}

export default function MobileApp() {
  const [tab, setTab] = useState("home");
  const [articles, setArticles] = useState([]);
  const [open, setOpen] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [last, setLast] = useState(null);
  const [readList, setReadList] = useStored("delon.m.read", []);
  const [theme, setTheme] = useStored("delon.theme", "system");
  const readIds = useMemo(() => new Set(readList), [readList]);
  const scrollRef = useRef(null);
  const syncingRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "system" && mq.matches));
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  const reload = useCallback(async () => {
    setArticles(await loadArticles());
    const l = await kvGet("sync.last", null);
    setLast(l ? new Date(l).toISOString() : null);
  }, []);

  const sync = useCallback(async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    setProgress(0.02);
    try {
      const first = !(await kvGet("sync.last", null));
      const r = await syncAll({ firstRun: first, onProgress: ({ done, total }) => setProgress(done / total) });
      notify(r.added ? `${r.added} new articles` : "You're up to date");
    } catch (e) {
      notify("Update failed — check the internet connection");
    } finally {
      syncingRef.current = false;
      setSyncing(false);
      reload();
    }
  }, [reload]);

  // initial load, auto-update when stale, and again when the app comes back
  useEffect(() => {
    const maybeSync = async () => {
      const l = await kvGet("sync.last", 0);
      if (Date.now() - l > AUTO_SYNC_MIN * 60000) sync();
    };
    reload().then(maybeSync);
    let sub;
    import("@capacitor/app")
      .then(({ App }) => App.addListener("appStateChange", ({ isActive }) => isActive && maybeSync()))
      .then((s) => (sub = s))
      .catch(() => {});
    return () => sub && sub.remove && sub.remove();
  }, [reload, sync]);

  // Android back button closes the article first
  useEffect(() => {
    let sub;
    import("@capacitor/app")
      .then(({ App }) =>
        App.addListener("backButton", () => {
          if (open) setOpen(null);
          else if (tab !== "home") setTab("home");
          else App.exitApp();
        })
      )
      .then((s) => (sub = s))
      .catch(() => {});
    return () => sub && sub.remove && sub.remove();
  }, [open, tab]);

  const openArticle = (a) => {
    setOpen(a);
    setReadList((p) => Array.from(new Set([...p, a.id])).slice(-8000));
    try {
      const log = JSON.parse(localStorage.getItem("delon.m.readlog") || "[]");
      log.push({ id: a.id, t: Date.now(), min: readMinutes(a) });
      localStorage.setItem("delon.m.readlog", JSON.stringify(log.slice(-3000)));
    } catch (_) {}
  };

  const toggleBookmark = async (target) => {
    const base = target && target.id ? target : open;
    const updated = { ...base, bookmarked: !base.bookmarked };
    if (open && open.id === updated.id) setOpen(updated);
    setArticles((list) => list.map((a) => (a.id === updated.id ? updated : a)));
    const { rehamna, ...plain } = updated;
    await putArticles([plain]);
    notify(updated.bookmarked ? "تم الحفظ في المحفوظات" : "أزيل من المحفوظات");
  };

  const remove = async () => {
    await deleteArticle(open.id);
    await rememberDeleted(open);
    setArticles((list) => list.filter((a) => a.id !== open.id));
    setOpen(null);
    notify("تم حذف الخبر");
  };

  const switchTab = (t) => {
    if (t === tab && scrollRef.current) scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    setTab(t);
  };

  const screens = {
    home: <HomeScreen articles={articles} readIds={readIds} onOpen={openArticle} syncing={syncing} progress={progress} last={last} onSync={sync} scrollRef={scrollRef} goSaved={() => setTab("saved")} />,
    rehamna: <RehamnaScreen articles={articles} readIds={readIds} onOpen={openArticle} notify={notify} />,
    saved: <SavedScreen articles={articles} readIds={readIds} onOpen={openArticle} onBookmark={toggleBookmark} />,
    stats: <StatsScreen articles={articles} />,
    settings: <ProfileScreen articles={articles} theme={theme} setTheme={setTheme} notify={notify} onDataChanged={reload} openStats={() => setTab("stats")} />,
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mobile-app m-app fixed inset-0 antialiased">
        <div ref={scrollRef} className="no-scrollbar h-full overflow-y-auto overscroll-contain">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
            {screens[tab]}
          </motion.div>
        </div>

        {/* bottom tab bar */}
        <nav className="m-paper m-line absolute inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)]">
          <div className="grid h-[60px] grid-cols-4" dir="rtl">
            {TABS.map(([id, label, Icon]) => {
              const active = tab === id || (id === "settings" && tab === "stats");
              return (
                <motion.button key={id} whileTap={{ scale: 0.88 }} onClick={() => switchTab(id)}
                  className={`relative flex flex-col items-center justify-center gap-1 ${active ? "m-red" : "m-muted"}`}>
                  <Icon size={20} strokeWidth={active ? 2.3 : 1.8} />
                  <span className="text-[10.5px] font-semibold">{label}</span>
                  {active && <motion.span layoutId="tab-dot" className="m-bg-red absolute bottom-1.5 h-1 w-1 rounded-full" />}
                </motion.button>
              );
            })}
          </div>
        </nav>

        <AnimatePresence>
          {open && (
            <ArticleScreen key={open.id} article={open} onBack={() => setOpen(null)} onToggleBookmark={() => toggleBookmark(open)} onDelete={remove} notify={notify} />
          )}
        </AnimatePresence>
        <Toaster containerStyle={{ bottom: "calc(env(safe-area-inset-bottom) + 76px)" }} />
      </div>
    </MotionConfig>
  );
}
