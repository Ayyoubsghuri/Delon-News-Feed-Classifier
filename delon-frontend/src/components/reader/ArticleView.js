import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ExternalLink, Bookmark, Trash2, Share2, ChevronLeft, CircleDot, Sparkles, Loader2, Newspaper } from "lucide-react";
import { timeAgo, firstImage, toParagraphs, stripHtml } from "../../lib/format";
import { fetchJSON, openExternal } from "../../lib/api";

function Tool({ title, onClick, children, active, disabled }) {
  return (
    <motion.button
      whileTap={{ scale: 0.82 }}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`tb-btn ${active ? "!text-orange-500" : ""}`}
    >
      {children}
    </motion.button>
  );
}

export default function ArticleView({
  article, bookmarked, onToggleBookmark, onDelete, onMarkUnread, onBack, notify,
}) {
  const [shares, setShares] = useState(null);
  const [summary, setSummary] = useState(null);
  const [summarizing, setSummarizing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [imgOk, setImgOk] = useState(true);

  const articleId = article && article.id;
  useEffect(() => {
    setShares(null);
    setSummary(null);
    setConfirm(false);
    setImgOk(true);
  }, [articleId]);

  if (!article) {
    return (
      <div className="flex h-full flex-col items-center justify-center m-paper text-zinc-400">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: [0, -6, 0] }}
          transition={{ opacity: { duration: 0.4 }, scale: { duration: 0.4 }, y: { duration: 4, repeat: Infinity, ease: "easeInOut" } }}
          className="text-5xl mb-3 opacity-40"
        >
          <Newspaper size={44} strokeWidth={1.3} />
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="text-sm">
          No article selected
        </motion.div>
      </div>
    );
  }

  const image = firstImage(article);
  const paragraphs = toParagraphs(article.content || article.description);
  const body = paragraphs.length ? paragraphs : toParagraphs(article.description);

  const loadShares = async () => {
    try {
      const data = await fetchJSON(`/get-share-counts?url=${encodeURIComponent(article.link)}`);
      setShares(data);
    } catch (_) {
      notify("Share counts unavailable");
    }
  };

  const summarize = async () => {
    setSummarizing(true);
    try {
      const data = await fetchJSON(`/get-article-summary?article_id=${encodeURIComponent(article.id)}`);
      setSummary(data.summary || data.message || "No summary available.");
    } catch (_) {
      notify("AI summary unavailable (check OPENROUTER_API_KEY)");
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <section className="flex h-full flex-col m-paper">
      <header className="flex h-12 shrink-0 items-center gap-1 px-3 text-zinc-500 pt-safe box-content">
        {onBack && <Tool title="Back" onClick={onBack}><ChevronLeft size={20} /></Tool>}
        <Tool title="Mark as unread" onClick={onMarkUnread}><CircleDot size={16} /></Tool>
        <Tool title="AI summary" onClick={summarize} disabled={summarizing}>
          {summarizing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
        </Tool>
        <div className="ml-auto flex items-center gap-1">
          <Tool title={bookmarked ? "Remove bookmark" : "Bookmark"} onClick={onToggleBookmark} active={bookmarked}>
            <motion.span key={bookmarked ? "on" : "off"} initial={{ scale: 0.5 }} animate={{ scale: [0.5, 1.25, 1] }} transition={{ duration: 0.35 }} className="flex">
              <Bookmark size={16} className={bookmarked ? "fill-orange-500" : ""} />
            </motion.span>
          </Tool>
          <Tool title="Share counts" onClick={loadShares}><Share2 size={16} /></Tool>
          <Tool title="Delete" onClick={() => setConfirm(true)}><Trash2 size={16} /></Tool>
          <Tool title="Open in browser" onClick={() => openExternal(article.link)}><ExternalLink size={16} /></Tool>
        </div>
      </header>

      <AnimatePresence>
      {confirm && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden"
        >
        <div className="mx-4 mb-2 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/50 px-3 py-2 text-sm">
          <span className="flex-1 text-red-700 dark:text-red-300">Delete this article? It won't come back on the next refresh.</span>
          <button className="rounded px-2 py-1 text-zinc-600 dark:text-zinc-300 hover:bg-black/5" onClick={() => setConfirm(false)}>Cancel</button>
          <button className="rounded bg-red-600 px-2 py-1 text-white hover:bg-red-700" onClick={() => { setConfirm(false); onDelete(); }}>Delete</button>
        </div>
        </motion.div>
      )}
      </AnimatePresence>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
        <motion.article
          key={article.id}
          dir="auto"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-[700px] px-6 pb-24 pt-6 sm:px-8"
        >
          <div dir="rtl">
            {article.category && (
              <span className="inline-block rounded-full bg-[var(--m-chip)] px-3 py-1 text-[11px] font-bold m-ink">{article.category}</span>
            )}
            <h1 className="m-ink mt-3 text-[27px] font-bold leading-[1.5]">{stripHtml(article.title)}</h1>
            <div className="mt-3 flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--m-red-soft)] text-[11px] font-bold text-[var(--m-red)]" dir="ltr">
                {(article.source || "?").replace(/^www\./, "").slice(0, 2).toUpperCase()}
              </span>
              <span className="m-muted text-[13px]">
                <bdi dir="ltr">{article.source}</bdi> · <bdi dir="ltr">{timeAgo(article.pubDate || article.time || article.timestamp)}</bdi>
              </span>
            </div>
          </div>

          {shares && (
            <div className="mt-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 px-3 py-2 text-xs text-zinc-600 dark:text-zinc-300" dir="ltr">
              Facebook: <b>{shares.Facebook || 0}</b> shares
              {shares.FacebookDetails && (
                <> · {shares.FacebookDetails.comments || 0} comments · {shares.FacebookDetails.reactions || 0} reactions</>
              )}
            </div>
          )}

          {image && imgOk && (
            <figure className="my-8">
              <motion.img
                src={image}
                alt=""
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                onError={() => setImgOk(false)}
                className="mx-auto max-h-[420px] w-full rounded-md object-cover shadow-[0_10px_30px_-10px_rgba(0,0,0,0.35)]"
              />
            </figure>
          )}

          {summary && (
            <motion.div initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35 }} dir="auto" className="my-6 rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50 dark:bg-violet-950/40 p-4 text-[15px] leading-8 m-ink">
              <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-violet-600 dark:text-violet-300" dir="ltr">
                <Sparkles size={13} /> AI summary
              </div>
              {summary}
            </motion.div>
          )}

          <div className="reader-body m-sans mt-6 space-y-5 text-[17px] leading-[1.95] m-ink">
            {body.map((p, i) => (
              <motion.p
                key={i}
                dir="auto"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.12 + Math.min(i, 6) * 0.05 }}
              >
                {p}
              </motion.p>
            ))}
          </div>

          <button
            onClick={() => openExternal(article.link)}
            className="mt-10 inline-flex items-center gap-1 text-sm text-[var(--m-ink)] underline-offset-4 hover:underline"
            dir="ltr"
          >
            Read on {article.source || "source"} <ExternalLink size={13} />
          </button>
        </motion.article>
        </AnimatePresence>
      </div>
    </section>
  );
}
