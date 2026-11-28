// Mürekkep-style building blocks for the mobile app.
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Bookmark } from "lucide-react";
import { firstImage, stripHtml } from "../lib/format";

export const CAT_EMOJI = { "شؤون جهوية": "🏛️", "شؤون أمنية": "⚖️", "شؤون سياسية": "📜", "مجالس منتخبة": "🗳️", "مختلفات": "🗞️" };
export const CAT_COLORS = {
  "شؤون جهوية": "#a93a2c", "شؤون أمنية": "#7c2d22", "شؤون سياسية": "#3f5e4a", "مجالس منتخبة": "#7a5a2b", "مختلفات": "#4f5b73",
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
  if (s < 3600) return `قبل ${Math.floor(s / 60)} د`;
  if (s < 86400) return `قبل ${Math.floor(s / 3600)} س`;
  if (s < 7 * 86400) return `قبل ${Math.floor(s / 86400)} يوم`;
  return d.toLocaleDateString("ar-MA", { day: "numeric", month: "short" });
}

/** "hespress.com · 4 د قراءة · قبل 3 س" with correct right-to-left ordering. */
export function Meta({ article, className = "", ago = true }) {
  return (
    <div className={`text-[11.5px] ${className}`} dir="rtl">
      <bdi dir="ltr">{article.source}</bdi>
      <span className="mx-1 opacity-60">·</span>
      <span>{readMinutes(article)} د قراءة</span>
      {ago && (
        <>
          <span className="mx-1 opacity-60">·</span>
          <span>{arAgo(article.pubDate)}</span>
        </>
      )}
    </div>
  );
}

export function Logo({ size = 30 }) {
  return (
    <div className="flex items-center gap-2" dir="ltr">
      <span style={{ width: size, height: size, fontSize: size * 0.56 }}
        className="m-display m-bg-ink m-text-paper flex items-center justify-center rounded-full leading-none">D</span>
      <span className="m-display m-ink text-[21px] leading-none">Delon</span>
    </div>
  );
}

export function Photo({ article, className = "", rounded = "rounded-xl" }) {
  const [ok, setOk] = useState(true);
  const src = article && firstImage(article);
  if (!src || !ok) {
    return (
      <div className={`${className} ${rounded} m-chip-bg flex items-center justify-center`}>
        <span className="text-2xl opacity-70">{CAT_EMOJI[article && article.category] || "🗞️"}</span>
      </div>
    );
  }
  return <img src={src} alt="" loading="lazy" onError={() => setOk(false)} className={`${className} ${rounded} object-cover m-chip-bg`} />;
}

export const Kicker = ({ children, className = "" }) =>
  children ? <div className={`m-label m-red ${className}`} style={{ letterSpacing: "0.04em", fontSize: 11 }}>{children}</div> : null;

/** Pills: black filled when active, outlined otherwise. */
export function Pills({ options, value, onChange, id }) {
  return (
    <div className="flex gap-2 overflow-x-auto" dir="rtl">
      {options.map(([v, label]) => {
        const active = value === v;
        return (
          <button key={v} onClick={() => onChange(v)}
            className={`relative shrink-0 rounded-full border px-3.5 py-1.5 text-[12.5px] font-bold ${active ? "border-transparent m-text-paper" : "m-line m-muted"}`}>
            {active && <motion.span layoutId={`pill-${id}`} className="m-bg-ink absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Rounded segmented control (black pill on a beige track). */
export function Segmented({ options, value, onChange, id }) {
  return (
    <div className="m-chip-bg grid gap-1 rounded-full p-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} className={`relative rounded-full py-1.5 text-[12px] font-bold ${value === v ? "m-text-paper" : "m-muted"}`}>
          {value === v && <motion.span layoutId={`seg-${id}`} className="m-bg-ink absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}

export const SectionLabel = ({ children }) => (
  <div className="m-label m-muted px-5 pb-1 pt-6" dir="rtl" style={{ letterSpacing: "0.06em" }}>{children}</div>
);

/** Featured story: photo with dark gradient, label pill and serif title. */
export function FeaturedCard({ article, onOpen }) {
  return (
    <motion.button initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}
      whileTap={{ scale: 0.985 }} onClick={() => onOpen(article)}
      className="m-shadow relative block h-[240px] w-full overflow-hidden rounded-2xl text-right" dir="rtl">
      <Photo article={article} className="absolute inset-0 h-full w-full" rounded="" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/10" />
      <span className="m-label absolute right-3 top-3 rounded-full bg-[#faf7f1] px-2.5 py-1 text-[#1c1917]" style={{ fontSize: 10, letterSpacing: "0.04em" }}>
        خبر بارز
      </span>
      <div className="absolute inset-x-0 bottom-0 p-4">
        <h2 className="m-serif line-clamp-3 text-[21px] font-bold leading-[1.5] text-white">{stripHtml(article.title)}</h2>
        <Meta article={article} className="mt-1.5 text-white/75" />
      </div>
    </motion.button>
  );
}

/** List row: kicker, serif title, meta — thumbnail on the left (RTL). */
export function StoryRow({ article, onOpen, unread, index = 0, saved, onBookmark, thumbFirst }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 10) * 0.03 }}
      onClick={() => onOpen(article)} className="flex cursor-pointer items-start gap-3 px-5 py-3.5 active:opacity-80" dir="rtl">
      {thumbFirst && <Photo article={article} className="h-[58px] w-[58px] shrink-0" rounded="rounded-lg" />}
      <div className="min-w-0 flex-1">
        <Kicker>{article.category}</Kicker>
        <h3 className={`m-serif mt-0.5 line-clamp-2 text-[15.5px] font-bold leading-[1.55] ${unread === false ? "m-muted" : "m-ink"}`}>{stripHtml(article.title)}</h3>
        <Meta article={article} className="m-muted mt-1" />
      </div>
      {!thumbFirst && <Photo article={article} className="h-[64px] w-[64px] shrink-0" rounded="rounded-lg" />}
      {saved && (
        <motion.button whileTap={{ scale: 0.8 }} onClick={(e) => { e.stopPropagation(); onBookmark && onBookmark(article); }} className="m-red self-center p-1">
          <Bookmark size={17} fill="currentColor" />
        </motion.button>
      )}
    </motion.div>
  );
}

export function Sheet({ onClose, children, title }) {
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}
        drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => info.offset.y > 110 && onClose()}
        className="m-paper max-h-[88vh] w-full overflow-y-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--m-line)]" />
        {title && <h2 className="m-display m-ink mb-4 text-[23px]">{title}</h2>}
        {children}
      </motion.div>
    </motion.div>
  );
}

export function Empty({ icon, title, text }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center px-8 py-14 text-center">
      <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 3.5, repeat: Infinity }} className="mb-4 text-5xl">{icon}</motion.div>
      <div className="m-serif m-ink text-[18px] font-bold">{title}</div>
      {text && <div className="m-muted mt-1 text-[13px]">{text}</div>}
    </motion.div>
  );
}

export function TitleBar({ title, right, left, logo }) {
  return (
    <div className="m-paper sticky top-0 z-20 pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 items-center gap-2 px-5" dir="ltr">
        {left}
        {logo ? <Logo /> : <h1 className="m-display m-ink text-[26px] leading-none" dir="auto">{title}</h1>}
        <div className="flex-1" />
        {right}
      </div>
    </div>
  );
}

export const IconBtn = ({ children, onClick, className = "" }) => (
  <motion.button whileTap={{ scale: 0.85 }} onClick={onClick} className={`m-ink flex h-9 w-9 items-center justify-center rounded-full ${className}`}>{children}</motion.button>
);
