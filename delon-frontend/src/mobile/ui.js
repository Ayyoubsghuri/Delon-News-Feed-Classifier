// "Hub" building blocks for the mobile app: white rounded cards, black pills,
// source avatars with a verified tick, minimal grey labels.
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, MoreVertical, Share, Clock, BadgeCheck, Tag, LayoutGrid, LayoutList, TrendingUp, Newspaper, CheckCheck } from "lucide-react";
import { firstImage, stripHtml, faviconFor } from "../lib/format";

export const CAT_COLORS = {
  "شؤون جهوية": "#2a78d6", "شؤون أمنية": "#e34948", "شؤون سياسية": "#6250d6", "مجالس منتخبة": "#1baf7a", "مختلفات": "#c98500",
};

/** Estimated reading time in minutes (≈200 words per minute). */
export const readMinutes = (a) => {
  const words = `${a.title || ""} ${stripHtml(a.content || a.description || "")}`.split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
};

export function arAgo(v) {
  const d = new Date(v);
  if (isNaN(d)) return "";
  const s = Math.max(0, (Date.now() - d) / 1000);
  if (s < 60) return "الآن";
  if (s < 3600) return `قبل ${Math.floor(s / 60)} دقيقة`;
  if (s < 86400) return `قبل ${Math.floor(s / 3600)} ساعة`;
  if (s < 7 * 86400) return `قبل ${Math.floor(s / 86400)} يوم`;
  return d.toLocaleDateString("ar-MA", { day: "numeric", month: "short" });
}

export function Meta({ article, className = "" }) {
  return (
    <div className={`text-[12px] ${className}`} dir="rtl">
      <bdi dir="ltr">{article.source}</bdi>
      <span className="mx-1.5 opacity-50">•</span>
      <span>{readMinutes(article)} د قراءة</span>
    </div>
  );
}

/** Round source logo (favicon) with a letter fallback. */
export function SourceAvatar({ article, size = 38 }) {
  const [bad, setBad] = useState(false);
  const src = faviconFor(article.source, article.link);
  return (
    <span style={{ width: size, height: size }} className="m-card m-line flex shrink-0 items-center justify-center overflow-hidden rounded-full border">
      {src && !bad ? (
        <img src={src} alt="" className="h-[62%] w-[62%] object-contain" onError={() => setBad(true)} />
      ) : (
        <span className="m-ink text-[13px] font-bold uppercase">{(article.source || "?")[0]}</span>
      )}
    </span>
  );
}

export function SourceHeader({ article, onMore, right }) {
  return (
    <div className="flex items-center gap-2.5" dir="rtl">
      <SourceAvatar article={article} />
      <div className="min-w-0 flex-1">
        <div className="m-ink flex items-center gap-1 text-[14px] font-bold" dir="ltr" style={{ justifyContent: "flex-end" }}>
          <BadgeCheck size={15} className="shrink-0 fill-[#1d9bf0] text-white" />
          <span className="truncate">{article.source}</span>
        </div>
        <div className="m-muted text-[11.5px]">{arAgo(article.pubDate)}</div>
      </div>
      {right}
      {onMore && (
        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => { e.stopPropagation(); onMore(article); }}
          className="m-card m-ink flex h-9 w-9 items-center justify-center rounded-full shadow-[0_1px_6px_rgba(0,0,0,0.08)]">
          <MoreVertical size={17} />
        </motion.button>
      )}
    </div>
  );
}

export function Photo({ article, className = "", rounded = "rounded-2xl" }) {
  const [ok, setOk] = useState(true);
  const src = article && firstImage(article);
  if (!src || !ok) {
    // Default image: soft branded panel with the source logo and name.
    const big = /aspect-|h-full|h-\[1[5-9]\d|h-\[[2-9]\d\d/.test(className);
    return (
      <div className={`${className} ${rounded} relative flex flex-col items-center justify-center gap-2 overflow-hidden`}
        style={{ background: "linear-gradient(145deg, var(--m-chip) 0%, var(--m-mint) 100%)" }}>
        <svg className="absolute inset-0 h-full w-full opacity-[0.07]" aria-hidden>
          <defs><pattern id="dl-dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="currentColor" /></pattern></defs>
          <rect width="100%" height="100%" fill="url(#dl-dots)" className="m-ink" />
        </svg>
        <SourceAvatar article={article || {}} size={big ? 52 : 30} />
        {big && (
          <div className="relative text-center" dir="ltr">
            <div className="m-ink text-[13px] font-semibold">{article && article.source}</div>
            <div className="m-muted text-[10px] font-semibold tracking-[0.3em]">DELON NEWS</div>
          </div>
        )}
      </div>
    );
  }
  return <img src={src} alt="" loading="lazy" onError={() => setOk(false)} className={`${className} ${rounded} object-cover m-chip-bg`} />;
}

/** Black filled pill when active, light grey otherwise. */
export function Pills({ options, value, onChange, id }) {
  return (
    <div className="flex gap-2 overflow-x-auto" dir="rtl">
      {options.map(([v, label]) => {
        const active = value === v;
        return (
          <button key={v} onClick={() => onChange(v)}
            className={`relative shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold ${active ? "text-white dark:text-[#111]" : "m-chip-bg m-ink"}`}>
            {active && <motion.span layoutId={`pill-${id}`} className="m-bg-ink absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Underlined text tabs (uppercase-style, like the podcast reference). */
export function Tabs({ options, value, onChange, id }) {
  return (
    <div className="m-line flex gap-5 overflow-x-auto border-b" dir="rtl">
      {options.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} className={`relative shrink-0 pb-2.5 text-[13.5px] font-semibold ${value === v ? "m-ink" : "m-muted"}`}>
          {label}
          {value === v && <motion.span layoutId={`tab-${id}`} className="m-bg-ink absolute inset-x-0 -bottom-px h-[2px] rounded" />}
        </button>
      ))}
    </div>
  );
}

export function Segmented({ options, value, onChange, id }) {
  return (
    <div className="m-chip-bg grid gap-1 rounded-full p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} className={`relative rounded-full py-2 text-[12.5px] font-semibold ${value === v ? "text-white dark:text-[#111]" : "m-muted"}`}>
          {value === v && <motion.span layoutId={`seg-${id}`} className="m-bg-ink absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}

export function SectionHead({ title, action, onAction }) {
  return (
    <div className="flex items-center justify-between px-5 pb-3 pt-6" dir="rtl">
      <h2 className="m-ink text-[17px] font-bold">{title}</h2>
      {action && <button onClick={onAction} className="m-muted text-[12.5px] font-medium">{action}</button>}
    </div>
  );
}

export const Label = ({ children, className = "" }) => <div className={`m-label ${className}`} dir="rtl">{children}</div>;

/** Is this a trending story? Recent stories about Rehamna or with a photo. */
export const isHot = (a) => {
  const d = new Date(a.pubDate);
  return !isNaN(d) && Date.now() - d < 12 * 3600000 && (a.rehamna || !!firstImage(a));
};

/** News Hub card: source header, bold headline, big photo, action row. */
export function NewsCard({ article, onOpen, onMore, onBookmark, index = 0, unread = true, animate = true }) {
  return (
    <motion.div initial={animate ? { opacity: 0, y: 16 } : false} animate={{ opacity: unread ? 1 : 0.6, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.04, duration: 0.4 }}
      onClick={() => onOpen(article)} className="m-card m-shadow cursor-pointer rounded-[28px] p-4 active:scale-[0.99]">
      <SourceHeader article={article} onMore={onMore} />
      {isHot(article) && unread && (
        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[var(--m-green-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--m-green)]" dir="rtl">
          <TrendingUp size={12} /> رائج
        </div>
      )}
      <h3 dir="rtl" className={`mt-2 line-clamp-3 text-[16.5px] font-bold leading-[1.6] ${unread ? "m-ink" : "m-muted"}`}>
        {stripHtml(article.title)}
      </h3>
      <Photo article={article} className={`mt-3 aspect-[16/10] w-full ${unread ? "" : "grayscale"}`} rounded="rounded-[22px]" />
      <div className="m-ink mt-3 flex items-center gap-4 px-1 text-[12.5px] font-medium" dir="rtl">
        {unread ? (
          <span className="flex items-center gap-1.5"><Clock size={15} /> {readMinutes(article)} د</span>
        ) : (
          <span className="m-muted flex items-center gap-1.5"><CheckCheck size={15} /> تمت القراءة</span>
        )}
        {article.category && <span className="flex items-center gap-1.5"><Tag size={14} /> {article.category}</span>}
        <span className="flex-1" />
        <motion.button whileTap={{ scale: 0.8 }} onClick={(e) => { e.stopPropagation(); onBookmark && onBookmark(article); }}
          className="m-chip-bg flex h-9 w-9 items-center justify-center rounded-xl">
          <Bookmark size={16} fill={article.bookmarked ? "currentColor" : "none"} />
        </motion.button>
        <motion.button whileTap={{ scale: 0.8 }} onClick={(e) => { e.stopPropagation(); shareArticle(article); }}
          className="m-chip-bg flex h-9 w-9 items-center justify-center rounded-xl">
          <Share size={16} />
        </motion.button>
      </div>
    </motion.div>
  );
}

/** Stacked deck of cards (News Hub "Popular News"): swipe the top card to see the next. */
export function CardDeck({ articles, onOpen, onMore, onBookmark, readIds }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  if (!articles.length) return null;
  const at = (k) => articles[(i + k) % articles.length];
  const behind = [2, 1].filter((k) => k < articles.length);
  return (
    <div className="relative px-4" style={{ paddingTop: behind.length * 30 }}>
      {behind.map((k) => (
        <motion.div key={`b-${at(k).id}`}
          className="m-card absolute inset-x-4 rounded-[28px] px-4 pb-10 pt-3 shadow-[0_6px_20px_-12px_rgba(0,0,0,0.35)]"
          style={{ top: (behind.length - k) * 30, transform: `scale(${1 - k * 0.06})`, transformOrigin: "top center", opacity: 1 - k * 0.18, zIndex: 3 - k }}>
          <SourceHeader article={at(k)} />
        </motion.div>
      ))}
      <div className="relative" style={{ zIndex: 5 }}>
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <motion.div key={at(0).id} custom={dir}
            initial={{ opacity: 0, y: -24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={(d) => ({ x: d * 420, rotate: d * 12, opacity: 0, transition: { duration: 0.3 } })}
            drag="x" dragSnapToOrigin dragElastic={0.6}
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.x) > 90) {
                setDir(info.offset.x > 0 ? 1 : -1);
                setI((v) => v + 1);
              }
            }}>
            <NewsCard article={at(0)} onOpen={onOpen} onMore={onMore} onBookmark={onBookmark} unread={!readIds.has(at(0).id)} animate={false} />
          </motion.div>
        </AnimatePresence>
      </div>
      {articles.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5">
          {articles.slice(0, 6).map((a, k) => (
            <span key={a.id} className={`h-1.5 rounded-full transition-all ${k === i % articles.length ? "w-5 m-bg-ink" : "w-1.5 bg-[var(--m-faint)]"}`} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Carousel card ("continue reading"). */
export function CarouselCard({ article, onOpen }) {
  return (
    <motion.button whileTap={{ scale: 0.97 }} onClick={() => onOpen(article)} className="w-[250px] shrink-0 text-right" dir="rtl">
      <Photo article={article} className="h-[170px] w-full" rounded="rounded-[22px]" />
      <h3 className="m-ink mt-2.5 line-clamp-2 text-[15px] font-bold leading-[1.5]">{stripHtml(article.title)}</h3>
      <Meta article={article} className="m-muted mt-1" />
    </motion.button>
  );
}

/** Compact row: square photo + text (lists). */
export function StoryRow({ article, onOpen, unread = true, index = 0, saved, onBookmark }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: unread ? 1 : 0.55, y: 0 }} transition={{ delay: Math.min(index, 10) * 0.03 }}
      onClick={() => onOpen(article)} className="flex cursor-pointer items-center gap-3 px-5 py-3 active:opacity-80" dir="rtl">
      <Photo article={article} className={`h-[72px] w-[72px] shrink-0 ${unread ? "" : "grayscale"}`} rounded="rounded-[16px]" />
      <div className="min-w-0 flex-1">
        <h3 className={`line-clamp-2 text-[14.5px] font-bold leading-[1.55] ${unread ? "m-ink" : "m-muted"}`}>{stripHtml(article.title)}</h3>
        <div className="m-muted mt-1 flex items-center gap-1 text-[11.5px]" dir="rtl">
          {!unread && <><CheckCheck size={13} /> <span>تمت القراءة</span> <span className="opacity-50">•</span></>}
          <bdi dir="ltr">{article.source}</bdi> <span className="opacity-50">•</span> {arAgo(article.pubDate)}
        </div>
      </div>
      {saved && (
        <motion.button whileTap={{ scale: 0.8 }} onClick={(e) => { e.stopPropagation(); onBookmark && onBookmark(article); }} className="m-ink p-1">
          <Bookmark size={18} fill="currentColor" />
        </motion.button>
      )}
    </motion.div>
  );
}

export async function shareArticle(a) {
  try {
    const { Share: S } = await import("@capacitor/share");
    await S.share({ title: stripHtml(a.title), text: stripHtml(a.title), url: a.link });
  } catch (_) {
    if (navigator.share) navigator.share({ title: a.title, url: a.link }).catch(() => {});
  }
}

export function Sheet({ onClose, children, title }) {
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end bg-black/40"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      // Stop catching taps the moment the sheet starts closing, so an unfinished
      // exit animation can never leave an invisible layer over the app.
      exit={{ opacity: 0, pointerEvents: "none", transition: { duration: 0.18 } }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%", transition: { duration: 0.18 } }} transition={{ type: "spring", stiffness: 380, damping: 38 }}
        drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => info.offset.y > 110 && onClose()}
        className="m-card max-h-[88vh] w-full overflow-y-auto rounded-t-[30px] px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--m-line)]" />
        {title && <h2 className="m-ink mb-4 text-[20px] font-bold" dir="rtl">{title}</h2>}
        {children}
      </motion.div>
    </motion.div>
  );
}

export function SheetAction({ icon, label, onClick, danger }) {
  return (
    <button onClick={onClick} className={`flex w-full items-center gap-3.5 py-3.5 text-[15px] font-medium ${danger ? "text-red-600" : "m-ink"}`} dir="rtl">
      <span className={danger ? "text-red-600" : "m-muted"}>{icon}</span>
      {label}
    </button>
  );
}

export function Empty({ icon: Icon = Newspaper, title, text }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center px-8 py-16 text-center">
      <div className="m-card m-shadow mb-4 flex h-16 w-16 items-center justify-center rounded-full">
        {typeof Icon === "string" ? <Newspaper size={26} strokeWidth={1.6} className="m-muted" /> : <Icon size={26} strokeWidth={1.6} className="m-muted" />}
      </div>
      <div className="m-ink text-[16px] font-bold">{title}</div>
      {text && <div className="m-muted mt-1 max-w-[260px] text-[13px] leading-relaxed">{text}</div>}
    </motion.div>
  );
}

/** Loading placeholders that pulse while stories are fetched. */
export function Skeleton({ layout = "normal", count = 5 }) {
  const bar = "rounded-full bg-[var(--m-chip)]";
  if (layout === "cards") {
    return (
      <div className="space-y-4 px-4 pt-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="m-card m-shadow animate-pulse rounded-[28px] p-4">
            <div className="flex items-center gap-2.5" dir="rtl"><span className="h-9 w-9 rounded-full bg-[var(--m-chip)]" /><span className={`${bar} h-3 w-28`} /></div>
            <div className={`${bar} mt-4 h-3.5 w-11/12`} /><div className={`${bar} mt-2 h-3.5 w-2/3`} />
            <div className="mt-3 aspect-[16/10] rounded-[22px] bg-[var(--m-chip)]" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="px-4 pt-4">
      <div className="m-card m-shadow m-divide animate-pulse overflow-hidden rounded-[24px] py-1">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-5 py-3" dir="rtl">
            <span className="h-[72px] w-[72px] shrink-0 rounded-[16px] bg-[var(--m-chip)]" />
            <div className="flex-1 space-y-2"><div className={`${bar} h-3 w-11/12`} /><div className={`${bar} h-3 w-3/4`} /><div className={`${bar} h-2.5 w-1/3`} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Arabic count with the right noun form: 1 يوم · 2 يومان · 3–10 أيام · 11+ يوما. */
export function arCount(n, [one, two, few, many]) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

/** Screen header: small date + big bold title, round icon buttons. */
export function Header({ title, sub, right, left }) {
  return (
    <div className="sticky top-0 z-20 pt-[env(safe-area-inset-top)]" style={{ background: "var(--m-paper)" }}>
      <div className="flex items-center gap-2 px-5 pb-2 pt-3" dir="rtl">
        {left}
        <div className="min-w-0 flex-1">
          {sub && <div className="m-muted text-[12px]">{sub}</div>}
          <h1 className="m-ink truncate text-[25px] font-bold leading-tight">{title}</h1>
        </div>
        {right}
      </div>
    </div>
  );
}

export const RoundBtn = ({ children, onClick, className = "", dark }) => (
  <motion.button whileTap={{ scale: 0.86 }} onClick={onClick}
    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${dark ? "m-bg-ink text-white dark:text-[#111]" : "m-card m-ink m-line border"} ${className}`}>
    {children}
  </motion.button>
);

/** "Normal" layout: rows grouped in one white rounded panel. */
export function StoryList({ articles, onOpen, readIds, title }) {
  if (!articles.length) return null;
  return (
    <div className="px-4">
      {title && <div className="m-label px-1 pb-2 pt-5" dir="rtl">{title}</div>}
      <div className="m-card m-shadow m-divide overflow-hidden rounded-[24px] py-1">
        {articles.map((a, i) => (
          <StoryRow key={a.id} article={a} index={i} unread={!readIds.has(a.id)} onOpen={onOpen} />
        ))}
      </div>
    </div>
  );
}

/** Small round toggle between the normal list and the cards layout. */
export function LayoutToggle({ layout, setLayout }) {
  const Icon = layout === "cards" ? LayoutList : LayoutGrid;
  return (
    <RoundBtn onClick={() => setLayout(layout === "cards" ? "normal" : "cards")}>
      <motion.span key={layout} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} className="flex">
        <Icon size={18} />
      </motion.span>
    </RoundBtn>
  );
}

/** "Delon News" wordmark (Latin display type). */
export function Wordmark({ size = 26 }) {
  return (
    <span dir="ltr" className="inline-flex items-baseline gap-[0.28em] leading-none" style={{ fontSize: size, fontFamily: '"MLatin", sans-serif' }}>
      <span className="m-ink font-extrabold" style={{ letterSpacing: "-0.04em" }}>Delon</span>
      <span className="m-muted font-medium" style={{ letterSpacing: "-0.02em" }}>News</span>
    </span>
  );
}
