import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useTransform, animate } from "framer-motion";
import {
  RefreshCw, Newspaper, Search, X, Loader2, Plus, Trash2, Check, Settings, Bookmark, SlidersHorizontal,
  Rss, Type, Sparkles, Palette, Clock, Database, ChevronLeft, BarChart3, Crown,
} from "lucide-react";
import { Pills, Segmented, SectionLabel, FeaturedCard, StoryRow, Sheet, Empty, TitleBar, IconBtn } from "./ui";
import { timeAgo } from "../lib/format";
import { CATEGORIES } from "./engine/classify";
import { buildNewspaper, collect, savePdf } from "./engine/newspaper";
import { editorial as aiEditorial, aiConfig } from "./engine/ai";
import { getFeeds, addFeed, removeFeed, getTerms, saveRehamnaTerms, checkAllFeeds, feedHealthSummary } from "./engine/feeds";
import { kvGet, kvSet, clearAll } from "./engine/store";
import { stripHtml } from "./engine/classify";
import Analytics from "../components/reader/Analytics";
import { overview } from "./engine/analytics";

const dayStart = (offset) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - offset);
  return d;
};
const pub = (a) => new Date(a.pubDate);

// ---------------------------------------------------------------- pull to refresh
function PullToRefresh({ onRefresh, children, scrollRef }) {
  const y = useMotionValue(0);
  const rotate = useTransform(y, [0, 80], [0, 300]);
  const opacity = useTransform(y, [10, 60], [0, 1]);
  const start = useRef(null);
  return (
    <div
      onTouchStart={(e) => {
        if (scrollRef.current && scrollRef.current.scrollTop <= 0) start.current = e.touches[0].clientY;
      }}
      onTouchMove={(e) => {
        if (start.current == null) return;
        const d = e.touches[0].clientY - start.current;
        y.set(d > 0 ? Math.min(100, d * 0.5) : 0);
      }}
      onTouchEnd={() => {
        if (y.get() > 65) onRefresh();
        start.current = null;
        animate(y, 0, { type: "spring", stiffness: 400, damping: 30 });
      }}
    >
      <motion.div style={{ height: y, opacity }} className="flex items-end justify-center overflow-hidden">
        <motion.div style={{ rotate }} className="m-red mb-2"><RefreshCw size={20} /></motion.div>
      </motion.div>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- home
export function HomeScreen({ articles, readIds, onOpen, syncing, progress, last, onSync, scrollRef, goSaved }) {
  const [section, setSection] = useState("all");
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);

  const list = useMemo(() => {
    let l = articles;
    if (section !== "all") l = l.filter((a) => a.category === section);
    if (q.trim()) {
      const t = q.trim().toLowerCase();
      l = l.filter((a) => `${a.title} ${a.content || ""} ${a.source}`.toLowerCase().includes(t));
    }
    return l;
  }, [articles, section, q]);
  const featured = list.find((a) => a.image_url && a.image_url !== "No Image") || list[0];
  const rest = list.filter((a) => a !== featured);
  const today = rest.filter((a) => pub(a) >= dayStart(0));
  const yesterday = rest.filter((a) => pub(a) >= dayStart(1) && pub(a) < dayStart(0));
  const earlier = rest.filter((a) => pub(a) < dayStart(1) || isNaN(pub(a)));

  const group = (label, items) =>
    items.length > 0 && (
      <div key={label}>
        <SectionLabel>{label}</SectionLabel>
        <div className="m-divide">
          {items.map((a, i) => <StoryRow key={a.id} article={a} index={i} unread={!readIds.has(a.id)} onOpen={onOpen} />)}
        </div>
      </div>
    );

  return (
    <PullToRefresh onRefresh={onSync} scrollRef={scrollRef}>
      <TitleBar logo
        right={
          <>
            <IconBtn onClick={() => setSearching((s) => !s)}>{searching ? <X size={19} /> : <Search size={19} />}</IconBtn>
            <IconBtn onClick={goSaved}><Bookmark size={19} /></IconBtn>
          </>
        }
      />
      {syncing && <div className="mx-5 h-[2px] overflow-hidden rounded bg-[var(--m-line)]"><motion.div className="m-bg-red h-full" animate={{ width: `${Math.max(4, progress * 100)}%` }} /></div>}
      <AnimatePresence>
        {searching && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-5">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} dir="auto" placeholder="ابحث في الأخبار…"
              className="m-card m-ink m-line mt-2 w-full rounded-full border px-4 py-2.5 text-[14.5px] outline-none" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-5 pt-3">
        <Pills id="sec" value={section} onChange={setSection} options={[["all", "الكل"], ...CATEGORIES.map((c) => [c, c])]} />
      </div>
      <div className="flex items-center justify-end px-5 pt-2">
        <button onClick={onSync} className="m-muted flex items-center gap-1 text-[11px]" dir="ltr">
          <RefreshCw size={11} className={syncing ? "m-red animate-spin" : ""} />
          {syncing ? `${Math.round(progress * 100)}%` : last ? `Updated ${timeAgo(last)}` : "Update"}
        </button>
      </div>

      {list.length === 0 ? (
        <Empty icon="📰" title={syncing ? "جاري جلب الأخبار…" : "لا توجد أخبار بعد"} text={syncing ? "Reading all your sources…" : "اسحب للأسفل لتحديث الأخبار"} />
      ) : (
        <div className="pb-28">
          {featured && <div className="px-5 pt-2"><FeaturedCard article={featured} onOpen={onOpen} /></div>}
          {group("اليوم", today)}
          {group("أمس", yesterday)}
          {group("في وقت سابق", earlier)}
        </div>
      )}
    </PullToRefresh>
  );
}

// ---------------------------------------------------------------- rehamna
export function RehamnaScreen({ articles, readIds, onOpen, notify }) {
  const [sheet, setSheet] = useState(false);
  const [period, setPeriod] = useState("recent");
  const reh = articles.filter((a) => a.rehamna);
  const todayList = reh.filter((a) => pub(a) >= dayStart(0));
  const yesterdayList = reh.filter((a) => pub(a) >= dayStart(1) && pub(a) < dayStart(0));
  const weekList = reh.filter((a) => pub(a) >= dayStart(6));
  const shown = { recent: [...todayList, ...yesterdayList], today: todayList, yesterday: yesterdayList, week: weekList, all: reh }[period];

  return (
    <div className="pb-28">
      <TitleBar title="الرحامنة" />
      <div className="px-5 pt-1">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="m-dark-bg relative overflow-hidden rounded-2xl p-5 text-[#f3eee5]" dir="rtl">
          <div className="m-label text-[#d8644f]" style={{ letterSpacing: "0.04em" }}>جريدة الرحامنة اليومية</div>
          <div className="m-serif mt-1 text-[24px] font-bold">أخبار الرحامنة</div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[[todayList.length, "اليوم"], [yesterdayList.length, "أمس"], [weekList.length, "هذا الأسبوع"]].map(([n, l]) => (
              <div key={l} className="rounded-xl bg-white/[0.06] py-2.5 text-center">
                <div className="m-display text-[26px] leading-none">{n}</div>
                <div className="mt-1 text-[11px] text-white/60">{l}</div>
              </div>
            ))}
          </div>
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => setSheet(true)}
            className="m-bg-red mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3 text-[14.5px] font-bold text-white">
            <Newspaper size={17} /> إنشاء الصفحة الأولى PDF
          </motion.button>
        </motion.div>
      </div>
      <div className="px-5 pt-5">
        <Pills id="reh" value={period} onChange={setPeriod}
          options={[["recent", "اليوم وأمس"], ["today", "اليوم"], ["yesterday", "أمس"], ["week", "الأسبوع"], ["all", "الكل"]]} />
      </div>
      <div className="m-divide pt-2">
        {shown.length === 0 ? (
          <Empty icon="🗞️" title={reh.length ? "لا توجد أخبار في هذه الفترة" : "لا توجد أخبار عن الرحامنة بعد"}
            text={reh.length ? "اختر الأسبوع أو الكل لرؤية أخبار أقدم." : "حدّث الأخبار من الصفحة الرئيسية."} />
        ) : (
          shown.map((a, i) => <StoryRow key={a.id} article={a} index={i} unread={!readIds.has(a.id)} onOpen={onOpen} />)
        )}
      </div>
      <AnimatePresence>{sheet && <NewspaperSheet articles={articles} onClose={() => setSheet(false)} notify={notify} />}</AnimatePresence>
    </div>
  );
}

function NewspaperSheet({ articles, onClose, notify }) {
  const [days, setDays] = useState(2);
  const [useAi, setUseAi] = useState(true);
  const [hasKey, setHasKey] = useState(false);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    aiConfig().then((c) => setHasKey(!!c.key));
  }, []);

  const generate = async () => {
    setBusy({ msg: "جمع الأخبار…", p: 0.03 });
    try {
      const { rehamna } = await getTerms();
      const picked = collect(articles, rehamna, days, 40);
      let editorial = null;
      if (useAi && hasKey && picked.length) {
        setBusy({ msg: "الذكاء الاصطناعي يكتب الافتتاحية…", p: 0.06 });
        const digest = picked.slice(0, 15).map((a) => `- ${stripHtml(a.title)}: ${(a.content || "").slice(0, 350)}`).join("\n\n");
        editorial = await aiEditorial(digest).catch(() => null);
      }
      const doc = await buildNewspaper(picked, { days, editorial, onProgress: (msg, p) => setBusy({ msg, p }) });
      const d = new Date();
      await savePdf(doc, `rehamna-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.pdf`);
      notify("الجريدة جاهزة ✓");
      onClose();
    } catch (e) {
      console.error(e);
      notify("تعذر إنشاء ملف PDF");
      setBusy(null);
    }
  };

  return (
    <Sheet title="الصفحة الأولى" onClose={busy ? () => {} : onClose}>
      <p className="m-muted mb-4 text-[13.5px] leading-relaxed" dir="rtl">جريدة PDF بالصور تُنشأ على هاتفك من كل أخبار الرحامنة.</p>
      <Segmented id="np" value={days} onChange={setDays} options={[[1, "اليوم"], [2, "اليوم وأمس"], [7, "الأسبوع"], [30, "الشهر"]]} />
      <label className="m-card m-line mt-4 flex items-center justify-between rounded-2xl border px-4 py-3" dir="rtl">
        <span className="m-ink text-[14px] font-semibold">
          افتتاحية بالذكاء الاصطناعي
          <span className="m-muted block text-[11.5px] font-normal">{hasKey ? "تُكتب من كل الأخبار" : "أضف مفتاح OpenRouter في الملف الشخصي"}</span>
        </span>
        <input type="checkbox" checked={useAi && hasKey} disabled={!hasKey} onChange={(e) => setUseAi(e.target.checked)} className="h-5 w-5 accent-[#a93a2c]" />
      </label>
      {busy ? (
        <div className="mt-6">
          <div className="m-muted mb-2 flex justify-between text-[12.5px]"><span>{busy.msg}</span><span>{Math.round(busy.p * 100)}%</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--m-line)]"><motion.div className="m-bg-red h-full rounded-full" animate={{ width: `${busy.p * 100}%` }} /></div>
        </div>
      ) : (
        <motion.button whileTap={{ scale: 0.97 }} onClick={generate}
          className="m-bg-ink m-text-paper mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[15px] font-bold">
          <Newspaper size={18} /> إنشاء الجريدة
        </motion.button>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------- saved
export function SavedScreen({ articles, readIds, onOpen, onBookmark }) {
  const [filter, setFilter] = useState("all");
  const saved = articles
    .filter((a) => a.bookmarked)
    .filter((a) => (filter === "unread" ? !readIds.has(a.id) : filter === "read" ? readIds.has(a.id) : true));
  const week = saved.filter((a) => pub(a) >= dayStart(6));
  const month = saved.filter((a) => pub(a) < dayStart(6) && pub(a) >= dayStart(30));
  const older = saved.filter((a) => !(pub(a) >= dayStart(30)));
  const group = (label, items) =>
    items.length > 0 && (
      <div key={label}>
        <SectionLabel>{label}</SectionLabel>
        <div className="m-divide">{items.map((a, i) => <StoryRow key={a.id} article={a} index={i} thumbFirst saved onBookmark={onBookmark} onOpen={onOpen} />)}</div>
      </div>
    );
  return (
    <div className="pb-28">
      <TitleBar title="المحفوظات" right={<IconBtn><SlidersHorizontal size={18} /></IconBtn>} />
      <div className="px-5 pt-1">
        <Segmented id="saved" value={filter} onChange={setFilter} options={[["all", "الكل"], ["unread", "غير مقروء"], ["read", "مقروء"]]} />
      </div>
      {saved.length === 0 ? (
        <Empty icon="🔖" title="لا توجد أخبار محفوظة" text="اضغط على علامة الحفظ في أي خبر لتجده هنا." />
      ) : (
        <>
          {group("هذا الأسبوع", week)}
          {group("هذا الشهر", month)}
          {group("أقدم", older)}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- stats
export function StatsScreen({ articles }) {
  const [feedsCount, setFeedsCount] = useState(0);
  useEffect(() => {
    getFeeds().then((f) => setFeedsCount(Object.values(f).reduce((a, v) => a + v.length, 0)));
  }, []);
  const loader = async (d) => overview(articles, d, feedsCount, await feedHealthSummary());
  return (
    <div className="pb-28">
      <TitleBar title="الإحصائيات" />
      <div className="m-stats">
        <Analytics compact loader={loader} onCheckFeeds={checkAllFeeds} key={`${articles.length}-${feedsCount}`} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- profile / settings
const field = "m-card m-ink m-line w-full rounded-xl border px-3 py-2.5 text-[14px] outline-none focus:border-[var(--m-red)]";

function SettingRow({ icon, label, value, onClick, danger }) {
  return (
    <motion.button whileTap={{ scale: 0.99 }} onClick={onClick} dir="rtl"
      className={`flex w-full items-center gap-3 px-4 py-3.5 text-right text-[14.5px] ${danger ? "m-red" : "m-ink"}`}>
      <span className={danger ? "m-red" : "m-muted"}>{icon}</span>
      <span className="flex-1">{label}</span>
      {value !== undefined && <span className="m-muted text-[13px]">{value}</span>}
      {!danger && <ChevronLeft size={16} className="m-muted" />}
    </motion.button>
  );
}

function readingStats() {
  let log = [];
  try {
    log = JSON.parse(localStorage.getItem("delon.m.readlog") || "[]");
  } catch (_) {}
  const now = new Date();
  const month = log.filter((r) => {
    const d = new Date(r.t);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const minutes = month.reduce((s, r) => s + (r.min || 1), 0);
  const days = new Set(log.map((r) => new Date(r.t).toDateString()));
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    if (days.has(dayStart(i).toDateString())) streak++;
    else if (i > 0) break;
  }
  return { count: month.length, time: minutes >= 60 ? `${Math.floor(minutes / 60)}س ${minutes % 60}د` : `${minutes}د`, streak };
}

export function ProfileScreen({ articles, theme, setTheme, notify, onDataChanged, openStats }) {
  const [sheet, setSheet] = useState(null);
  const [feeds, setFeeds] = useState({});
  const [ai, setAi] = useState({ key: "", model: "" });
  const [terms, setTerms] = useState("");
  const [retention, setRetention] = useState(30);
  const [newFeed, setNewFeed] = useState("");
  const [adding, setAdding] = useState(false);
  const stats = readingStats();

  const reload = async () => {
    setFeeds(await getFeeds());
    setAi(await aiConfig());
    setTerms((await getTerms()).rehamna.join("\n"));
    setRetention(await kvGet("settings.retention", 30));
  };
  useEffect(() => {
    reload();
  }, []);

  return (
    <div className="pb-28">
      <TitleBar title="الملف الشخصي" right={<IconBtn onClick={() => setSheet("theme")}><Settings size={18} /></IconBtn>} />
      <div className="flex items-center gap-3 px-5 pt-2" dir="rtl">
        <span className="m-display m-bg-red-soft m-red flex h-14 w-14 items-center justify-center rounded-full text-[22px]">D</span>
        <div>
          <div className="m-serif m-ink text-[17px] font-bold">قارئ Delon</div>
          <span className="m-label mt-1 inline-flex items-center gap-1 rounded-full bg-[#f4e3b6] px-2 py-0.5 text-[#7a5a12]" style={{ fontSize: 9.5, letterSpacing: "0.04em" }}>
            <Crown size={10} /> يعمل بدون خادم
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 px-5 pt-5" dir="rtl">
        {[[stats.count, "مقروء هذا الشهر"], [stats.time, "مدة القراءة"], [`${stats.streak} أيام`, "سلسلة القراءة", true]].map(([v, l, red]) => (
          <div key={l} className="m-card m-line rounded-xl border px-2 py-3 text-center">
            <div className={`m-display text-[21px] leading-none ${red ? "m-red" : "m-ink"}`}>{v}</div>
            <div className="m-muted mt-1.5 text-[10.5px]">{l}</div>
          </div>
        ))}
      </div>

      <div className="px-5 pt-4">
        <motion.button whileTap={{ scale: 0.98 }} onClick={openStats} className="m-dark-bg flex w-full items-center gap-3 rounded-2xl p-4 text-right text-[#f3eee5]" dir="rtl">
          <div className="flex-1">
            <div className="m-label text-[#d8644f]" style={{ letterSpacing: "0.04em" }}>{articles.length} خبر · {Object.keys(feeds).length} مصدر</div>
            <div className="mt-1 text-[13.5px] leading-relaxed text-white/85">الإحصائيات وصحة المصادر: تحقق من أن جميع الروابط تعمل.</div>
          </div>
          <BarChart3 size={22} className="text-white/60" />
        </motion.button>
      </div>

      <div className="m-label m-muted px-5 pb-2 pt-6" dir="rtl" style={{ letterSpacing: "0.04em" }}>الإعدادات</div>
      <div className="m-card m-line m-divide mx-5 overflow-hidden rounded-2xl border">
        <SettingRow icon={<Rss size={18} />} label="المصادر" value={Object.keys(feeds).length} onClick={() => setSheet("feeds")} />
        <SettingRow icon={<Type size={18} />} label="كلمات الرحامنة" onClick={() => setSheet("terms")} />
        <SettingRow icon={<Sparkles size={18} />} label="الذكاء الاصطناعي" value={ai.key ? "مفعل" : "غير مفعل"} onClick={() => setSheet("ai")} />
        <SettingRow icon={<Palette size={18} />} label="المظهر" value={{ system: "تلقائي", light: "فاتح", dark: "داكن" }[theme]} onClick={() => setSheet("theme")} />
        <SettingRow icon={<Clock size={18} />} label="مدة الاحتفاظ بالأخبار" value={`${retention} يوما`} onClick={() => setSheet("retention")} />
        <SettingRow icon={<Database size={18} />} label="حذف كل البيانات" danger onClick={async () => {
          if (window.confirm("حذف كل الأخبار والإعدادات المخزنة؟")) {
            await clearAll();
            onDataChanged();
            reload();
            notify("تم حذف كل البيانات");
          }
        }} />
      </div>
      <p className="m-muted px-8 pt-5 text-center text-[12px]" dir="rtl">يعمل Delon بالكامل على هاتفك — لا حاجة لحاسوب أو خادم.</p>

      <AnimatePresence>
        {sheet === "feeds" && (
          <Sheet title="المصادر" onClose={() => setSheet(null)}>
            <form className="mb-4 flex gap-2" onSubmit={async (e) => {
              e.preventDefault();
              if (!newFeed.trim()) return;
              setAdding(true);
              const r = await addFeed(newFeed).catch(() => ({ ok: false }));
              setAdding(false);
              notify(r.ok ? `تمت إضافة ${r.domain}` : "لم يتم العثور على رابط RSS");
              if (r.ok) { setNewFeed(""); reload(); }
            }}>
              <input className={field} placeholder="example.ma" value={newFeed} onChange={(e) => setNewFeed(e.target.value)} inputMode="url" />
              <button className="m-bg-ink m-text-paper flex shrink-0 items-center gap-1 rounded-xl px-4 text-[14px] font-bold" disabled={adding}>
                {adding ? <Loader2 size={15} className="animate-spin" /> : <Plus size={16} />} إضافة
              </button>
            </form>
            <ul className="m-divide">
              {Object.entries(feeds).sort().map(([d, urls]) => (
                <motion.li layout key={d} className="flex items-center gap-3 py-2.5">
                  <img src={`https://www.google.com/s2/favicons?domain=${d}&sz=64`} alt="" className="h-6 w-6 rounded" onError={(e) => (e.target.style.visibility = "hidden")} />
                  <div className="min-w-0 flex-1">
                    <div className="m-ink truncate text-[14px] font-semibold">{d}</div>
                    <div className="m-muted text-[11.5px]">{urls.length} feed{urls.length > 1 ? "s" : ""}</div>
                  </div>
                  <button onClick={async () => { await removeFeed(d); reload(); }} className="m-muted p-2"><Trash2 size={17} /></button>
                </motion.li>
              ))}
            </ul>
          </Sheet>
        )}
        {sheet === "terms" && (
          <Sheet title="كلمات الرحامنة" onClose={() => setSheet(null)}>
            <p className="m-muted mb-3 text-[13px]" dir="rtl">كلمة أو عبارة في كل سطر.</p>
            <textarea dir="auto" rows={12} className={field} value={terms} onChange={(e) => setTerms(e.target.value)} />
            <button className="m-bg-ink m-text-paper mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-bold" onClick={async () => {
              await saveRehamnaTerms(terms.split("\n").map((s) => s.trim()).filter(Boolean));
              onDataChanged();
              setSheet(null);
              notify("تم الحفظ");
            }}><Check size={17} /> حفظ</button>
          </Sheet>
        )}
        {sheet === "ai" && (
          <Sheet title="الذكاء الاصطناعي" onClose={() => setSheet(null)}>
            <p className="m-muted mb-3 text-[13px]" dir="rtl">احصل على مفتاح من openrouter.ai. يُحفظ على هذا الهاتف فقط ويُستخدم للملخصات وافتتاحية الجريدة.</p>
            <input className={field} placeholder="sk-or-…" value={ai.key} onChange={(e) => setAi({ ...ai, key: e.target.value })} />
            <input className={`${field} mt-2`} placeholder="openai/gpt-4o-mini" value={ai.model} onChange={(e) => setAi({ ...ai, model: e.target.value })} />
            <button className="m-bg-ink m-text-paper mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-bold" onClick={async () => {
              await kvSet("ai.key", ai.key.trim());
              await kvSet("ai.model", ai.model.trim() || "openai/gpt-4o-mini");
              setSheet(null);
              notify("تم الحفظ");
            }}><Check size={17} /> حفظ</button>
          </Sheet>
        )}
        {sheet === "theme" && (
          <Sheet title="المظهر" onClose={() => setSheet(null)}>
            <Segmented id="theme" value={theme} onChange={setTheme} options={[["system", "تلقائي"], ["light", "فاتح"], ["dark", "داكن"]]} />
          </Sheet>
        )}
        {sheet === "retention" && (
          <Sheet title="مدة الاحتفاظ" onClose={() => setSheet(null)}>
            <Segmented id="ret" value={retention} onChange={async (v) => { setRetention(v); await kvSet("settings.retention", v); }}
              options={[[7, "7 أيام"], [30, "30 يوما"], [90, "90 يوما"]]} />
            <p className="m-muted mt-3 text-[12.5px]" dir="rtl">الأخبار المحفوظة تبقى دائما.</p>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}
