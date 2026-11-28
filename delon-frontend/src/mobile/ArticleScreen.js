import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowLeft, Bookmark, Share, Sparkles, Loader2, ExternalLink, Trash2 } from "lucide-react";
import { toParagraphs, stripHtml, firstImage } from "../lib/format";
import { Photo, Sheet, readMinutes } from "./ui";
import { openExternal } from "../lib/api";
import { summarize } from "./engine/ai";

async function shareArticle(a) {
  try {
    const { Share: S } = await import("@capacitor/share");
    await S.share({ title: stripHtml(a.title), text: stripHtml(a.title), url: a.link });
  } catch (_) {
    if (navigator.share) navigator.share({ title: a.title, url: a.link }).catch(() => {});
  }
}

function useReader() {
  const [r, setR] = useState(() => {
    try {
      return { size: 17.5, font: "serif", ...JSON.parse(localStorage.getItem("delon.reader") || "{}") };
    } catch (_) {
      return { size: 17.5, font: "serif" };
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("delon.reader", JSON.stringify(r));
    } catch (_) {}
  }, [r]);
  return [r, setR];
}

const initials = (s) => (s || "?").replace(/^www\./, "").slice(0, 2).toUpperCase();
const fmtDate = (v) => {
  const d = new Date(v);
  return isNaN(d) ? "" : d.toLocaleDateString("ar-MA", { day: "numeric", month: "long", year: "numeric" });
};

const Round = ({ children, onClick, active }) => (
  <motion.button whileTap={{ scale: 0.85 }} onClick={onClick}
    className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md ${active ? "m-bg-red text-white" : "bg-[#faf7f1]/80 text-[#1c1917]"}`}>
    {children}
  </motion.button>
);

export default function ArticleScreen({ article, onBack, onToggleBookmark, onDelete, notify }) {
  const scrollRef = useRef(null);
  const { scrollY, scrollYProgress } = useScroll({ container: scrollRef });
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 30 });
  const heroScale = useTransform(scrollY, [-180, 0], [1.25, 1]);
  const barOpacity = useTransform(scrollY, [120, 220], [0, 1]);
  const [reader, setReader] = useReader();
  const [sheet, setSheet] = useState(false);
  const [summary, setSummary] = useState(article.summary || null);
  const [busy, setBusy] = useState(false);
  const paragraphs = toParagraphs(article.content || article.description);
  const [firstWord, ...rest] = (paragraphs[0] || "").split(" ");
  const hasPhoto = !!firstImage(article);
  const quote = paragraphs.length > 3 ? (paragraphs[1].split(/(?<=[.!؟?])\s+/)[0] || "") : "";

  const runSummary = async () => {
    setBusy(true);
    try {
      setSummary(await summarize(article));
    } catch (e) {
      notify(e.message === "no-key" ? "أضف مفتاح OpenRouter في الملف الشخصي" : "تعذر إنشاء الملخص");
    } finally {
      setBusy(false);
    }
  };

  const bodyFont = reader.font === "serif" ? "m-serif" : "m-sans";

  return (
    <motion.div className="m-app fixed inset-0 z-40" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
      transition={{ type: "spring", stiffness: 360, damping: 38 }}>
      {/* thin progress bar */}
      <motion.div className="m-bg-red fixed left-0 right-0 top-0 z-30 h-[3px] origin-left" style={{ scaleX: progress }} />

      {/* cream bar that fades in once the photo has scrolled away */}
      <motion.div style={{ opacity: barOpacity }}
        className="m-paper m-line pointer-events-none absolute inset-x-0 top-0 z-10 h-[calc(env(safe-area-inset-top)+60px)] border-b" />

      {/* floating top buttons */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-4 pt-[calc(env(safe-area-inset-top)+10px)]" dir="ltr">
        <Round onClick={onBack}><ArrowLeft size={19} /></Round>
        <div className="flex-1" />
        <Round onClick={onToggleBookmark} active={article.bookmarked}>
          <motion.span key={String(article.bookmarked)} animate={{ scale: [0.6, 1.2, 1] }} className="flex">
            <Bookmark size={17} fill={article.bookmarked ? "currentColor" : "none"} />
          </motion.span>
        </Round>
        <Round onClick={() => shareArticle(article)}><Share size={17} /></Round>
      </div>

      <div ref={scrollRef} className="h-full overflow-y-auto overscroll-contain pb-32">
        {hasPhoto ? (
          <div className="relative h-[40vh] min-h-[250px] overflow-hidden">
            <motion.div style={{ scale: heroScale }} className="absolute inset-0">
              <Photo article={article} className="h-full w-full" rounded="" />
            </motion.div>
          </div>
        ) : (
          <div className="h-[calc(env(safe-area-inset-top)+64px)]" />
        )}

        <motion.article dir="rtl" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.45 }}
          className={`m-paper relative px-6 pt-6 ${hasPhoto ? "-mt-5 rounded-t-[24px]" : ""}`}>
          {article.category && (
            <span className="m-label m-chip-bg m-ink inline-block rounded-full px-3 py-1" style={{ fontSize: 10.5, letterSpacing: "0.03em" }}>{article.category}</span>
          )}
          <h1 className="m-serif m-ink m-select mt-3 text-[26px] font-bold leading-[1.5]">{stripHtml(article.title)}</h1>
          <div className="mt-3 flex items-center gap-2.5">
            <span className="m-bg-red-soft m-red flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold" dir="ltr">{initials(article.source)}</span>
            <span className="m-muted text-[12.5px]">
              <bdi dir="ltr">{article.source}</bdi> · {fmtDate(article.pubDate)} · {readMinutes(article)} د قراءة
            </span>
          </div>

          <AnimatePresence>
            {summary && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                <div className="m-card m-line mt-5 rounded-xl border p-4">
                  <div className="m-label m-red mb-1.5 flex items-center gap-1"><Sparkles size={12} /> ملخص الذكاء الاصطناعي</div>
                  <p className="m-serif m-ink m-select text-[15px] leading-8">{summary}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className={`${bodyFont} m-ink m-select mt-6 space-y-5`} style={{ fontSize: reader.size, lineHeight: 2 }}>
            {paragraphs.length > 0 && (
              <p>
                <span className="m-display m-red float-right ml-2 text-[48px] leading-[0.95]">{firstWord}</span>
                {rest.join(" ")}
              </p>
            )}
            {paragraphs.slice(1).map((p, i) => (
              <React.Fragment key={i}>
                {i === 1 && quote && (
                  <blockquote className="m-serif m-ink border-r-[3px] border-[var(--m-red)] pr-4 text-[19px] font-bold italic leading-[1.8]">
                    «{quote.replace(/[.،]$/, "")}»
                  </blockquote>
                )}
                <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + Math.min(i, 6) * 0.05 }}>{p}</motion.p>
              </React.Fragment>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-2.5" dir="ltr">
            <button onClick={() => openExternal(article.link)} className="m-card m-line m-ink flex items-center justify-center gap-2 rounded-xl border py-3 text-[13.5px] font-semibold">
              <ExternalLink size={15} /> فتح الموقع
            </button>
            <button onClick={onDelete} className="m-card m-line m-red flex items-center justify-center gap-2 rounded-xl border py-3 text-[13.5px] font-semibold">
              <Trash2 size={15} /> حذف
            </button>
          </div>
        </motion.article>
      </div>

      {/* floating toolbar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+18px)] z-30 flex justify-center">
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
          className="m-shadow pointer-events-auto flex items-center gap-1 rounded-full bg-[#faf7f1] px-2 py-1.5 text-[#1c1917] dark:bg-[#2a2521] dark:text-[#f1ece4]" dir="ltr">
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => setSheet(true)} className="m-display px-3 py-1.5 text-[16px]">Aa</motion.button>
          <span className="h-5 w-px bg-[var(--m-line)]" />
          <motion.button whileTap={{ scale: 0.85 }} onClick={runSummary} className="px-3 py-1.5">
            {busy ? <Loader2 size={17} className="animate-spin" /> : <Sparkles size={17} />}
          </motion.button>
          <span className="h-5 w-px bg-[var(--m-line)]" />
          <motion.button whileTap={{ scale: 0.85 }} onClick={onToggleBookmark} className={`px-3 py-1.5 ${article.bookmarked ? "m-red" : ""}`}>
            <Bookmark size={17} fill={article.bookmarked ? "currentColor" : "none"} />
          </motion.button>
          <span className="h-5 w-px bg-[var(--m-line)]" />
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => shareArticle(article)} className="px-3 py-1.5"><Share size={17} /></motion.button>
        </motion.div>
      </div>

      <AnimatePresence>
        {sheet && (
          <Sheet title="إعدادات القراءة" onClose={() => setSheet(false)}>
            <div className="flex items-center gap-3" dir="ltr">
              <span className="m-muted text-[13px]">A</span>
              <input type="range" min={14} max={26} step={0.5} value={reader.size}
                onChange={(e) => setReader({ ...reader, size: +e.target.value })} className="flex-1 accent-[#a93a2c]" />
              <span className="m-ink text-[21px]">A</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {[["serif", "نسخ · Serif"], ["sans", "كوفي · Sans"]].map(([k, label]) => (
                <button key={k} onClick={() => setReader({ ...reader, font: k })}
                  className={`${k === "serif" ? "m-serif" : "m-sans"} rounded-xl border py-2.5 text-[14px] ${reader.font === k ? "border-[var(--m-red)] m-red" : "m-line m-muted"}`}>
                  {label}
                </button>
              ))}
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
