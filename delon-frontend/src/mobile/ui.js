// "Hub" building blocks for the mobile app: white rounded cards, black pills,
// source avatars with a verified tick, minimal grey labels.
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, MoreVertical, Share, Clock, BadgeCheck, Tag, LayoutGrid, LayoutList } from "lucide-react";
import { firstImage, stripHtml, faviconFor } from "../lib/format";

export const CAT_EMOJI = { "شؤون جهوية": "🏛️", "شؤون أمنية": "🚨", "شؤون سياسية": "📜", "مجالس منتخبة": "🗳️", "مختلفات": "🌍" };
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
    const c = CAT_COLORS[article && article.category] || "#8a8a8f";
    return (
      <div className={`${className} ${rounded} flex items-center justify-center`} style={{ background: `linear-gradient(140deg, ${c}1f, ${c}47)` }}>
        <span className="text-3xl">{CAT_EMOJI[article && article.category] || "📰"}</span>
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

/** Is this a "hot" story (🔥)? Today's stories about Rehamna or with a photo near the top. */
export const isHot = (a) => {
  const d = new Date(a.pubDate);
  return !isNaN(d) && Date.now() - d < 12 * 3600000 && (a.rehamna || !!firstImage(a));
};

/** News Hub card: source header, bold headline, big photo, action row. */
export function NewsCard({ article, onOpen, onMore, onBookmark, index = 0, unread = true, animate = true }) {
  return (
    <motion.div initial={animate ? { opacity: 0, y: 16 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.04, duration: 0.4 }}
      onClick={() => onOpen(article)} className="m-card m-shadow cursor-pointer rounded-[28px] p-4 active:scale-[0.99]">
      <SourceHeader article={article} onMore={onMore} />
      <h3 dir="rtl" className={`mt-3 line-clamp-3 text-[17px] font-bold leading-[1.55] ${unread ? "m-ink" : "m-muted"}`}>
        {stripHtml(article.title)}{isHot(article) ? " 🔥" : ""}
      </h3>
      <Photo article={article} className="mt-3 aspect-[16/10] w-full" rounded="rounded-[22px]" />
      <div className="m-ink mt-3 flex items-center gap-4 px-1 text-[12.5px] font-medium" dir="rtl">
        <span className="flex items-center gap-1.5"><Clock size={15} /> {readMinutes(article)} د</span>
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
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 10) * 0.03 }}
      onClick={() => onOpen(article)} className="flex cursor-pointer items-center gap-3 px-5 py-3 active:opacity-80" dir="rtl">
      <Photo article={article} className="h-[72px] w-[72px] shrink-0" rounded="rounded-[16px]" />
      <div className="min-w-0 flex-1">
        <h3 className={`line-clamp-2 text-[14.5px] font-bold leading-[1.55] ${unread ? "m-ink" : "m-muted"}`}>{stripHtml(article.title)}</h3>
        <div className="m-muted mt-1 text-[11.5px]" dir="rtl"><bdi dir="ltr">{article.source}</bdi> <span className="opacity-50">•</span> {arAgo(article.pubDate)}</div>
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
    <motion.div className="fixed inset-0 z-50 flex items-end bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}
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

export function Empty({ icon, title, text }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center px-8 py-14 text-center">
      <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 3.5, repeat: Infinity }} className="mb-4 text-5xl">{icon}</motion.div>
      <div className="m-ink text-[17px] font-bold">{title}</div>
      {text && <div className="m-muted mt-1 text-[13px]">{text}</div>}
    </motion.div>
  );
}

/** Screen header: small date + big bold title, round icon buttons. */
export function Header({ title, sub, right, left }) {
  return (
    <div className="sticky top-0 z-20 pt-[env(safe-area-inset-top)] backdrop-blur-md" style={{ background: "color-mix(in srgb, var(--m-paper) 88%, transparent)" }}>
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
