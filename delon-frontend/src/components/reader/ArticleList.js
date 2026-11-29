import React from "react";
import { motion } from "framer-motion";
import { Search, PanelLeft, CheckCheck, ChevronLeft, FileDown, LayoutGrid, LayoutList } from "lucide-react";
import { NewsCard } from "../../mobile/ui";
import { timeAgo, stripHtml, firstImage } from "../../lib/format";

export default function ArticleList({
  title, articles, selectedId, onSelect, readIds, query, setQuery, onMarkAllRead,
  onToggleSidebar, onBack, loading, isRehamna, onNewspaper, layout = "cards", setLayout, onBookmark,
}) {
  return (
    <section className="flex h-full w-full flex-col">
      <header className="shrink-0 px-4 pb-3 pt-4 pt-safe">
        <div className="flex items-center gap-2">
          {onBack ? (
            <button className="tb-btn" onClick={onBack} title="Back"><ChevronLeft size={19} /></button>
          ) : (
            <button className="tb-btn" onClick={onToggleSidebar} title="Toggle sidebar"><PanelLeft size={16} /></button>
          )}
          <button className="tb-btn" onClick={onMarkAllRead} title="Mark all as read"><CheckCheck size={16} /></button>
          {setLayout && (
            <button className="tb-btn" title={layout === "cards" ? "List view" : "Cards view"} onClick={() => setLayout(layout === "cards" ? "normal" : "cards")}>
              {layout === "cards" ? <LayoutList size={16} /> : <LayoutGrid size={16} />}
            </button>
          )}
          {isRehamna && (
            <button className="tb-btn !w-auto px-3 text-[12px] font-semibold" onClick={onNewspaper} title="Generate front-page PDF">
              <FileDown size={15} className="mr-1" /> PDF
            </button>
          )}
          <div className="ml-auto min-w-0 text-right">
            <div className="truncate text-[19px] font-bold leading-tight m-ink" dir="auto">{title}</div>
            <div className="text-[11.5px] leading-tight text-[var(--m-muted)]">{articles.length} items</div>
          </div>
        </div>
        <label className="mt-3 flex items-center gap-2 rounded-full bg-[var(--m-card)] px-4 py-2.5 text-[var(--m-muted)] m-shadow">
          <Search size={15} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" dir="auto"
            className="w-full bg-transparent text-[13.5px] m-ink outline-none placeholder:text-[var(--m-muted)]" />
        </label>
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
          <div className="p-8 text-center text-sm text-[var(--m-muted)]">Nothing here.</div>
        )}
        {layout === "cards" && (
          <div key={title} className="space-y-4 px-4 pb-6">
            {articles.map((a, i) => (
              <div key={a.id} className={`rounded-[30px] transition-shadow ${a.id === selectedId ? "ring-2 ring-[var(--m-ink)] ring-offset-2 ring-offset-[var(--m-paper)]" : ""}`}>
                <NewsCard article={a} index={i} unread={!readIds.has(a.id)} onOpen={onSelect} onBookmark={onBookmark} />
              </div>
            ))}
          </div>
        )}
        {layout !== "cards" && (
        <ul key={title} className="mx-3 mb-6 overflow-hidden rounded-[24px] bg-[var(--m-card)] m-shadow">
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
                  className={`relative block w-full border-b border-[var(--m-line)] px-4 py-3 text-left transition-colors last:border-b-0
                    ${active ? "" : "hover:bg-[var(--m-chip)]"}`}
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
                        className={`h-[60px] w-[60px] shrink-0 rounded-[14px] object-cover bg-[var(--m-chip)] ${unread ? "" : "grayscale opacity-60"}`} />
                    )}
                  </div>
                  <div className="relative mt-2 flex items-center gap-2 text-[11px] text-zinc-500">
                    <motion.span
                      animate={{ scale: unread ? 1 : 0.75 }}
                      transition={{ type: "spring", stiffness: 500, damping: 20 }}
                      className={`h-[7px] w-[7px] shrink-0 rounded-full border transition-colors duration-300 ${unread ? "border-[#34a368] bg-[#34a368]" : "border-zinc-300 dark:border-zinc-600"}`}
                    />
                    <span className="truncate">{a.source || a.author}</span>
                    {!unread && <span className="shrink-0 rounded-full bg-[var(--m-chip)] px-1.5 text-[10px]">Read</span>}
                    <span className="ml-auto shrink-0 tabular-nums">{timeAgo(a.pubDate || a.time || a.timestamp)}</span>
                  </div>
                </motion.button>
              </motion.li>
            );
          })}
        </ul>
        )}
      </div>
    </section>
  );
}
