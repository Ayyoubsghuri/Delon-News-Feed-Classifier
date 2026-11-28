import React from "react";
import { motion } from "framer-motion";
import { Search, PanelLeft, CheckCheck, ChevronLeft, FileDown } from "lucide-react";
import { timeAgo, stripHtml, firstImage } from "../../lib/format";

export default function ArticleList({
  title, articles, selectedId, onSelect, readIds, query, setQuery, onMarkAllRead,
  onToggleSidebar, onBack, loading, isRehamna, onNewspaper,
}) {
  return (
    <section className="flex h-full w-full flex-col m-paper border-r border-[var(--m-line)]">
      <header className="shrink-0 border-b border-[var(--m-line)] pt-safe">
        <div className="flex h-12 items-center gap-1 px-3 text-zinc-500">
          {onBack ? (
            <button className="tb-btn" onClick={onBack} title="Back"><ChevronLeft size={20} /></button>
          ) : (
            <button className="tb-btn" onClick={onToggleSidebar} title="Toggle sidebar"><PanelLeft size={17} /></button>
          )}
          <button className="tb-btn" onClick={onMarkAllRead} title="Mark all as read"><CheckCheck size={17} /></button>
          {isRehamna && (
            <button className="tb-btn !w-auto px-2 text-[12px] font-medium text-[var(--m-muted)]"
              onClick={onNewspaper} title="Generate front-page PDF">
              <FileDown size={15} className="mr-1" /> PDF
            </button>
          )}
          <div className="ml-auto text-right">
            <div className="text-[13px] font-semibold m-ink leading-tight" dir="auto">{title}</div>
            <div className="text-[11px] text-zinc-400 leading-tight">{articles.length} items</div>
          </div>
        </div>
        <div className="px-3 pb-2">
          <label className="flex items-center gap-2 rounded-md bg-[var(--m-chip)] px-2 py-1.5 text-zinc-500">
            <Search size={14} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              dir="auto"
              className="w-full bg-transparent text-[13px] m-ink outline-none placeholder:text-zinc-400"
            />
          </label>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        {loading && articles.length === 0 && (
          <div className="space-y-3 p-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="animate-pulse space-y-2">
                <div className="h-3 w-5/6 rounded bg-zinc-200 dark:bg-zinc-700" />
                <div className="h-3 w-3/5 rounded bg-zinc-200 dark:bg-zinc-700" />
                <div className="h-2 w-2/5 rounded bg-zinc-100 dark:bg-zinc-800" />
              </div>
            ))}
          </div>
        )}
        {!loading && articles.length === 0 && (
          <div className="p-8 text-center text-sm text-zinc-400">Nothing here.</div>
        )}
        <ul key={title}>
          {articles.map((a, i) => {
            const active = a.id === selectedId;
            const unread = !readIds.has(a.id);
            return (
              <motion.li
                key={a.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(i, 14) * 0.025, ease: [0.22, 1, 0.36, 1] }}
              >
                <motion.button
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onSelect(a)}
                  className={`relative block w-full border-b border-[var(--m-line)] px-4 py-3 text-left transition-colors
                    ${active ? "" : "hover:bg-black/[0.025] dark:hover:bg-white/[0.04]"}`}
                >
                  {active && (
                    <motion.span
                      layoutId="list-active"
                      className="absolute inset-0 bg-black/[0.07] dark:bg-white/[0.1]"
                      transition={{ type: "spring", stiffness: 520, damping: 42 }}
                    />
                  )}
                  <div className="relative flex gap-3" dir="rtl">
                    <div className="min-w-0 flex-1">
                      {a.category && (
                        <div className="mb-0.5 text-[11px] font-semibold text-[var(--m-muted)]">{a.category}</div>
                      )}
                      <h3 className={`text-[14.5px] transition-colors duration-300 leading-[1.55] line-clamp-3 ${unread ? "font-bold m-ink" : "font-medium m-muted"}`}>
                        {stripHtml(a.title)}
                      </h3>
                    </div>
                    {firstImage(a) && (
                      <img src={firstImage(a)} alt="" loading="lazy" onError={(e) => (e.target.style.display = "none")}
                        className="h-[60px] w-[60px] shrink-0 rounded-[14px] object-cover bg-[var(--m-chip)]" />
                    )}
                  </div>
                  <div className="relative mt-2 flex items-center gap-2 text-[11px] text-zinc-500">
                    <motion.span
                      animate={{ scale: unread ? 1 : 0.75 }}
                      transition={{ type: "spring", stiffness: 500, damping: 20 }}
                      className={`h-[7px] w-[7px] shrink-0 rounded-full border transition-colors duration-300 ${unread ? "border-[#34a368] bg-[#34a368]" : "border-zinc-300 dark:border-zinc-600"}`}
                    />
                    <span className="truncate">{a.source || a.author}</span>
                    <span className="ml-auto shrink-0 tabular-nums">{timeAgo(a.pubDate || a.time || a.timestamp)}</span>
                  </div>
                </motion.button>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
