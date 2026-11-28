import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus, Zap, Circle, CalendarDays, Bookmark, Folder, ChevronRight,
  Newspaper, BarChart3, FileText, Settings, RefreshCw,
} from "lucide-react";
import { faviconFor } from "../../lib/format";

const CATEGORY_ORDER = ["شؤون جهوية", "شؤون أمنية", "شؤون سياسية", "مجالس منتخبة", "مختلفات"];

function Row({ active, icon, label, count, onClick, indent = 0, chevron, onChevron, dir }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === "Enter" ? onClick() : null)}
      className={`group relative flex items-center gap-2 rounded-full px-3 py-2 text-[13.5px] cursor-pointer select-none transition-colors
        ${active ? "" : "hover:bg-[var(--m-chip)]"}`}
      style={{ paddingLeft: 8 + indent * 16 }}
    >
      {active && (
        <motion.span
          layoutId="sidebar-active"
          className="absolute inset-0 rounded-full bg-[var(--m-ink)]"
          transition={{ type: "spring", stiffness: 520, damping: 40 }}
        />
      )}
      <motion.span whileTap={{ scale: 0.85 }} className={`relative flex h-4 w-4 shrink-0 items-center justify-center ${active ? "[&_svg]:!text-white [&_svg]:!fill-transparent dark:[&_svg]:!text-[#111]" : ""}`}>{icon}</motion.span>
      <span className={`relative flex-1 truncate text-left font-medium ${active ? "text-white dark:text-[#111]" : "m-ink"}`} dir={dir}>{label}</span>
      <AnimatePresence initial={false} mode="popLayout">
        {count > 0 && (
          <motion.span
            key={count}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18 }}
            className={`relative text-[11px] tabular-nums ${active ? "text-white/70 dark:text-[#111]/70" : "text-zinc-500"}`}
          >
            {count}
          </motion.span>
        )}
      </AnimatePresence>
      {chevron !== undefined && (
        <span
          onClick={(e) => {
            e.stopPropagation();
            onChevron && onChevron();
          }}
          className="relative text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
        >
          <motion.span className="block" animate={{ rotate: chevron ? 90 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronRight size={14} />
          </motion.span>
        </span>
      )}
    </div>
  );
}

function SourceIcon({ source, link }) {
  const [failed, setFailed] = useState(false);
  const src = faviconFor(source, link);
  if (!src || failed) {
    return (
      <span className="flex h-4 w-4 items-center justify-center rounded bg-zinc-400 text-[9px] font-bold uppercase text-white">
        {(source || "?").slice(0, 1)}
      </span>
    );
  }
  return <img src={src} alt="" className="h-4 w-4 rounded-[3px]" onError={() => setFailed(true)} />;
}

export default function Sidebar({
  filter, setFilter, counts, categories, onSync, syncing, onAddFeed, onCharts,
  onSettings, onNewspaper,
}) {
  const [open, setOpen] = useState({ "شؤون جهوية": true });
  const toggle = (k) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const is = (type, value) => filter.type === type && (value === undefined || filter.value === value);

  const sortedCats = Object.keys(categories).sort(
    (a, b) => (CATEGORY_ORDER.indexOf(a) + 99) % 99 - (CATEGORY_ORDER.indexOf(b) + 99) % 99
  );

  return (
    <aside className="flex h-full w-full flex-col">
      {/* Toolbar (traffic-light row on macOS) */}
      <div className="flex h-14 shrink-0 items-center gap-1 px-3 pt-safe text-zinc-500">
        <div className="mr-auto flex items-center gap-2 pl-1">
          <span className="m-bg-ink flex h-7 w-7 font-bold text-white dark:text-[#111] items-center justify-center rounded-full text-[16px] leading-none">D</span>
          <span className="m-ink text-[20px] font-bold leading-none">Delon</span>
        </div>
        <button title="Add feed" onClick={onAddFeed} className="tb-btn"><Plus size={17} /></button>
        <button title="Analytics" onClick={onCharts} className="tb-btn"><BarChart3 size={17} /></button>
        <button title="Refresh all feeds" onClick={onSync} className="tb-btn" disabled={syncing}>
          {syncing ? <RefreshCw size={16} className="animate-spin" /> : <motion.span whileHover={{ scale: 1.15, rotate: -8 }} className="flex"><Zap size={17} /></motion.span>}
        </button>
        <button title="Settings" onClick={onSettings} className="tb-btn"><Settings size={16} /></button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pb-4">
        <Row active={is("unread")} onClick={() => setFilter({ type: "unread" })}
          icon={<Circle size={13} className="fill-[var(--m-ink)] text-[var(--m-ink)]" />} label="Unread" count={counts.unread} />
        <Row active={is("today")} onClick={() => setFilter({ type: "today" })}
          icon={<CalendarDays size={15} className="text-red-500" />} label="Today" count={counts.today} />
        <Row active={is("bookmarks")} onClick={() => setFilter({ type: "bookmarks" })}
          icon={<Bookmark size={15} className="fill-[var(--m-ink)] text-[var(--m-ink)]" />} label="Bookmarks" count={counts.bookmarks} />

        <div className="mt-4 mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Rehamna</div>
        <Row active={is("rehamna")} onClick={() => setFilter({ type: "rehamna" })}
          icon={<Newspaper size={15} className="text-[var(--m-ink)]" />} label="أخبار الرحامنة" dir="rtl" count={counts.rehamna} />
        <Row onClick={onNewspaper}
          icon={<FileText size={15} className="text-[var(--m-muted)]" />} label="Front page PDF…" />

        <div className="mt-4 mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Categories</div>
        {sortedCats.map((cat) => {
          const sources = categories[cat];
          const total = Object.values(sources).reduce((a, b) => a + b.count, 0);
          return (
            <div key={cat}>
              <Row
                active={is("category", cat)}
                onClick={() => setFilter({ type: "category", value: cat })}
                icon={<Folder size={15} className="fill-[var(--m-chip)] text-[var(--m-muted)]" />}
                label={cat}
                dir="rtl"
                count={total}
                chevron={!!open[cat]}
                onChevron={() => toggle(cat)}
              />
              <AnimatePresence initial={false}>
                {open[cat] && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                {Object.entries(sources)
                  .sort((a, b) => b[1].count - a[1].count)
                  .map(([src, info]) => (
                    <Row
                      key={src}
                      indent={1}
                      active={is("source", `${cat}::${src}`)}
                      onClick={() => setFilter({ type: "source", value: `${cat}::${src}` })}
                      icon={<SourceIcon source={src} link={info.link} />}
                      label={src}
                      count={info.count}
                    />
                  ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
        {sortedCats.length === 0 && (
          <div className="px-3 py-2 text-xs text-zinc-400">No articles yet — press refresh to fetch the news.</div>
        )}
      </nav>
    </aside>
  );
}
