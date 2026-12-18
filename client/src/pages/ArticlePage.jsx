import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bookmark, Check, Clock3, Link2 } from 'lucide-react';
import { fetchArticle, fetchArticles } from '../lib/api.js';
import { ArticleCard, formatDate, loadBookmarks } from '../components/Research.jsx';
import { Badge } from '../components/ui/badge.jsx';
import { Button } from '../components/ui/button.jsx';
import { Reveal, SectionTag } from '../components/motion.jsx';
import { cn } from '../lib/utils.js';

export default function ArticlePage() {
  const { slug } = useParams();
  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setArticle(null);
    fetchArticle(slug).then(async ({ article: found }) => {
      if (!alive) return;
      setArticle(found);
      setSaved(loadBookmarks().includes(slug));
      setLoading(false);
      if (found) {
        const { articles } = await fetchArticles({ category: found.category });
        if (alive) setRelated(articles.filter((a) => a.slug !== slug).slice(0, 3));
      }
    });
    return () => { alive = false; };
  }, [slug]);

  const toggleBookmark = () => {
    const next = saved ? loadBookmarks().filter((s) => s !== slug) : [...loadBookmarks(), slug];
    localStorage.setItem('aegis_bookmarks', JSON.stringify(next));
    setSaved(!saved);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard unavailable */ }
  };

  if (loading) {
    return (
      <main className="pb-28 pt-40">
        <p className="text-center font-mono text-xs uppercase tracking-[0.24em] text-zinc-500">Decrypting article<span className="ml-1 inline-block animate-blink">▊</span></p>
      </main>
    );
  }

  if (!article) {
    return (
      <main className="pb-28 pt-40">
        <div className="container text-center">
          <p className="font-impact text-6xl text-primary">404</p>
          <h1 className="mt-4 font-display text-2xl font-bold uppercase text-white">Article not found</h1>
          <p className="mt-2 text-zinc-500">This brief may have been moved or declassified under a different slug.</p>
          <Button asChild className="mt-8"><Link to="/research"><ArrowLeft /> Back to research</Link></Button>
        </div>
      </main>
    );
  }

  return (
    <main className="relative pb-28 pt-36 md:pt-44">
      <div className="container max-w-4xl">
        <Reveal>
          <Link to="/research" className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-zinc-400 transition-colors hover:text-red-400">
            <ArrowLeft className="size-4" /> All research
          </Link>

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <Badge>{article.category}</Badge>
            {(article.tags || []).map((t) => <Badge key={t} variant="secondary">{t}</Badge>)}
          </div>

          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-white md:text-5xl">{article.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-zinc-400">{article.excerpt}</p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-zinc-900 py-4 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
            <span>By <span className="text-zinc-200">{article.author}</span></span>
            <span>{formatDate(article.date)}</span>
            <span className="flex items-center gap-1.5"><Clock3 className="size-3.5 text-red-500" /> {article.readMinutes} min read</span>
            <span className="ml-auto flex items-center gap-2">
              <button
                onClick={toggleBookmark}
                aria-pressed={saved}
                className={cn('flex items-center gap-2 border px-3 py-1.5 font-bold uppercase tracking-[0.16em] transition-colors', saved ? 'border-red-500 bg-primary text-white' : 'border-zinc-800 text-zinc-400 hover:border-red-500 hover:text-white')}
              >
                <Bookmark className="size-3.5" fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
              </button>
              <button
                onClick={copyLink}
                className="flex items-center gap-2 border border-zinc-800 px-3 py-1.5 font-bold uppercase tracking-[0.16em] text-zinc-400 transition-colors hover:border-red-500 hover:text-white"
              >
                {copied ? <Check className="size-3.5 text-emerald-400" /> : <Link2 className="size-3.5" />} {copied ? 'Copied' : 'Copy link'}
              </button>
            </span>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="mt-10">
          <div className="space-y-5 text-[17px] leading-[1.85] text-zinc-300">
            {(article.content || []).map((para, i) => (
              para.startsWith('## ')
                ? <h2 key={i} className="pt-4 font-display text-2xl font-bold uppercase tracking-tight text-white">{para.replace('## ', '')}</h2>
                : <p key={i}>{para}</p>
            ))}
          </div>

          <div className="clip-panel mt-14 flex flex-col items-start justify-between gap-5 border border-primary/40 bg-gradient-to-r from-primary/15 to-transparent p-7 md:flex-row md:items-center">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-red-400">Train on this tradecraft</p>
              <h3 className="mt-2 font-display text-xl font-bold uppercase text-white">Reproduce it safely in the Academy range</h3>
            </div>
            <Button asChild className="shrink-0"><Link to="/#academy">Browse courses <ArrowRight /></Link></Button>
          </div>
        </Reveal>

        {related.length > 0 && (
          <section className="mt-20" aria-label="Related articles">
            <SectionTag index="REL">Related briefs</SectionTag>
            <div className="grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-3">
              {related.map((a) => <ArticleCard key={a.slug} article={a} />)}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
