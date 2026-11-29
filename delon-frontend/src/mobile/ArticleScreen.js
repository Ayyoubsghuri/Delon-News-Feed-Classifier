import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, MoreHorizontal, Bookmark, Share, Sparkles, Loader2, ExternalLink, Trash2, Link2 } from "lucide-react";
import { toParagraphs, stripHtml, firstImage } from "../lib/format";
import { Photo, Sheet, SheetAction, SourceHeader, readMinutes, shareArticle } from "./ui";
import { openExternal } from "../lib/api";
import { summarize } from "./engine/ai";

function useReader() {
  const [r, setR] = useState(() => {
    try {
      return { size: 17, fade: false, ...JSON.parse(localStorage.getItem("delon.reader4") || "{}") };
    } catch (_) {
      return { size: 17, fade: false };
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("delon.reader4", JSON.stringify(r));
    } catch (_) {}
  }, [r]);
  return [r, setR];
}

const fmtDate = (v) => {
  const d = new Date(v);
  return isNaN(d) ? "" : d.toLocaleString("ar-MA", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const Glass = ({ children, onClick }) => (
  <motion.button whileTap={{ scale: 0.85 }} onClick={onClick}
    className="flex h-11 w-11 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-md ring-1 ring-white/30">
    {children}
  </motion.button>
);

export default function ArticleScreen({ article, onBack, onToggleBookmark, onDelete, notify }) {
  const scrollRef = useRef(null);
  const { scrollY, scrollYProgress } = useScroll({ container: scrollRef });
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 30 });
  const heroScale = useTransform(scrollY, [-180, 0], [1.25, 1]);
  const barOpacity = useTransform(scrollY, [180, 260], [0, 1]);
  const titleLight = useTransform(barOpacity, (v) => 1 - v);
  const [reader, setReader] = useReader();
  const [sheet, setSheet] = useState(null);
  const [summary, setSummary] = useState(article.summary || null);
  const [busy, setBusy] = useState(false);
  const paragraphs = toParagraphs(article.content || article.description);
  const hasPhoto = !!firstImage(article);

  const runSummary = async () => {
    setBusy(true);
    try {
      setSummary(await summarize(article));
    } catch (e) {
      notify(e.message === "no-key" ? "أضف مفتاح OpenRouter في الإعدادات" : "تعذر إنشاء الملخص");
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div className="m-app fixed inset-0 z-40" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%", pointerEvents: "none" }}
      transition={{ type: "spring", stiffness: 360, damping: 38 }}>
      <motion.div className="m-bg-ink fixed left-0 right-0 top-0 z-30 h-[3px] origin-right" style={{ scaleX: progress }} />
      <motion.div style={{ opacity: hasPhoto ? barOpacity : 1 }}
        className="m-glass m-line pointer-events-none absolute inset-x-0 top-0 z-10 h-[calc(env(safe-area-inset-top)+66px)] border-b" />

      {/* top bar: back · category · more */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-4 pt-[calc(env(safe-area-inset-top)+10px)]" dir="rtl">
        <Glass onClick={onBack}><ArrowRight size={20} /></Glass>
        <div className="relative h-6 flex-1 text-center text-[15px] font-semibold">
          <motion.span style={{ opacity: titleLight }} className="absolute inset-0 truncate text-white" >
            <span style={{ textShadow: "0 1px 6px rgba(0,0,0,0.45)" }}>{article.category || "خبر"}</span>
          </motion.span>
          <motion.span style={{ opacity: barOpacity }} className="m-ink absolute inset-0 truncate">{stripHtml(article.title)}</motion.span>
        </div>
        <Glass onClick={() => setSheet("more")}><MoreHorizontal size={20} /></Glass>
      </div>

      <div ref={scrollRef} className="h-full overflow-y-auto overscroll-contain pb-32">
        {hasPhoto ? (
          <div className="relative h-[46vh] min-h-[280px] overflow-hidden">
            <motion.div style={{ scale: heroScale }} className="absolute inset-0">
              <Photo article={article} className="h-full w-full" rounded="" />
            </motion.div>
            <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-transparent" />
          </div>
        ) : (
          <div className="h-[calc(env(safe-area-inset-top)+96px)] bg-[#111]" />
        )}

        <motion.article dir="rtl" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.45 }}
          className="m-card relative -mt-8 min-h-[60vh] rounded-t-[30px] px-5 pb-10 pt-5">
          <SourceHeader article={article}
            right={
              <motion.button whileTap={{ scale: 0.85 }} onClick={() => shareArticle(article)}
                className="m-chip-bg m-ink flex h-10 w-10 items-center justify-center rounded-xl"><Share size={17} /></motion.button>
            } />

          {(() => {
            const words = stripHtml(article.title).split(" ");
            const cut = Math.max(1, words.length - 3);
            return (
              <h1 className="m-ink m-select mt-4 text-[21px] font-medium leading-[1.55]">
                {words.slice(0, cut).join(" ")}{" "}
                <span className="text-[26px] font-bold">{words.slice(cut).join(" ")}</span>
              </h1>
            );
          })()}
          <div className="m-muted mt-1.5 text-[12.5px]">{fmtDate(article.pubDate)}</div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-[13px]">
            <span className="m-ink font-semibold">بقلم <bdi dir="ltr">{article.source}</bdi></span>
            <span className="h-4 w-px bg-[var(--m-line)]" />
            <span className="m-ink font-semibold">{article.category || "خبر"}</span>
            <span className="h-4 w-px bg-[var(--m-line)]" />
            <span className="m-muted">{readMinutes(article)} د قراءة</span>
          </div>

          <AnimatePresence>
            {summary && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                <div className="m-chip-bg mt-4 rounded-2xl p-4">
                  <div className="m-label mb-1.5 flex items-center gap-1"><Sparkles size={12} /> ملخص بالذكاء الاصطناعي</div>
                  <p className="m-ink m-select text-[15px] leading-8">{summary}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="m-ink m-select mt-5 space-y-5" style={{ fontSize: reader.size, lineHeight: 1.95 }}>
            {paragraphs.map((p, i) => (
              <motion.p key={i}
                initial={reader.fade ? { opacity: 0.25 } : false}
                whileInView={{ opacity: 1 }}
                viewport={{ root: scrollRef, once: true, margin: "0px 0px -35% 0px" }}
                transition={{ duration: 0.6 }}
                >
                {(() => {
                  const m = p.match(/^(.+?[.،!؟?])\s+([\s\S]*)$/);
                  return m && m[1].length < 160 ? (<><b className="font-bold">{m[1]}</b> {m[2]}</>) : p;
                })()}
              </motion.p>
            ))}
          </div>
        </motion.article>
      </div>

      {/* floating toolbar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+18px)] z-30 flex justify-center">
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
          className="m-card m-shadow pointer-events-auto flex items-center gap-1.5 rounded-full p-1.5" dir="ltr">
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => setSheet("reader")} className="m-ink flex h-11 w-11 items-center justify-center rounded-full text-[15px] font-bold">Aa</motion.button>
          <motion.button whileTap={{ scale: 0.85 }} onClick={runSummary} className="m-ink flex h-11 w-11 items-center justify-center rounded-full">
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
          </motion.button>
          <motion.button whileTap={{ scale: 0.85 }} onClick={onToggleBookmark}
            className={`flex h-11 w-11 items-center justify-center rounded-full ${article.bookmarked ? "m-bg-ink text-white dark:text-[#111]" : "m-ink"}`}>
            <motion.span key={String(article.bookmarked)} animate={{ scale: [0.6, 1.2, 1] }} className="flex">
              <Bookmark size={18} fill={article.bookmarked ? "currentColor" : "none"} />
            </motion.span>
          </motion.button>
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => shareArticle(article)} className="m-ink flex h-11 w-11 items-center justify-center rounded-full"><Share size={18} /></motion.button>
        </motion.div>
      </div>

      <AnimatePresence>
        {sheet === "reader" && (
          <Sheet title="إعدادات القراءة" onClose={() => setSheet(null)}>
            <div className="flex items-center gap-3" dir="ltr">
              <span className="m-muted text-[13px]">A</span>
              <input type="range" min={14} max={26} step={0.5} value={reader.size}
                onChange={(e) => setReader({ ...reader, size: +e.target.value })} className="flex-1 accent-[#111]" />
              <span className="m-ink text-[21px]">A</span>
            </div>
            <label className="m-chip-bg mt-5 flex items-center justify-between rounded-2xl px-4 py-3" dir="rtl">
              <span className="m-ink text-[14px] font-medium">إبراز النص أثناء القراءة</span>
              <input type="checkbox" checked={reader.fade} onChange={(e) => setReader({ ...reader, fade: e.target.checked })} className="h-5 w-5 accent-[#111]" />
            </label>
          </Sheet>
        )}
        {sheet === "more" && (
          <Sheet onClose={() => setSheet(null)}>
            <SheetAction icon={<Share size={19} />} label="مشاركة" onClick={() => { setSheet(null); shareArticle(article); }} />
            <SheetAction icon={<Link2 size={19} />} label="نسخ الرابط" onClick={() => {
              setSheet(null);
              if (navigator.clipboard) navigator.clipboard.writeText(article.link).then(() => notify("تم نسخ الرابط"), () => {});
            }} />
            <SheetAction icon={<ExternalLink size={19} />} label="فتح في المتصفح" onClick={() => { setSheet(null); openExternal(article.link); }} />
            <SheetAction icon={<Trash2 size={19} />} label="حذف الخبر" danger onClick={() => { setSheet(null); onDelete(); }} />
          </Sheet>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
