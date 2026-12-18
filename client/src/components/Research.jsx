import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Bookmark, Clock3 } from 'lucide-react';
import { fetchArticles } from '../lib/api.js';
import { Badge } from './ui/badge.jsx';
import { Button } from './ui/button.jsx';
import { Reveal, SectionTag, Stagger, StaggerItem } from './motion.jsx';
import { cn } from '../lib/utils.js';
import Skeleton from './ui/skeleton.jsx';

const BOOKMARK_KEY = 'aegis_bookmarks';

export function loadBookmarks() {
  try { return JSON.parse(localStorage.getItem(BOOKMARK_KEY) || '[]'); } catch { return []; }
}

export function formatDate(iso) {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function ArticleCard({ article, featured = false }) {
  const [saved, setSaved] = useState(() => loadBookmarks().includes(article.slug));

  const toggleBookmark = () => {
    const next = saved
      ? loadBookmarks().filter((s) => s !== article.slug)
      : [...loadBookmarks(), article.slug];
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
    setSaved(!saved);
  };

  return (
    <article className={cn(
      'group relative flex h-full flex-col border border-zinc-800 bg-zinc-950 p-7 transition-all duration-300 hover:-translate-y-1 hover:border-red-600/60 hover:shadow-[0_20px_50px_-24px_rgba(225,6,0,0.5)]',
      featured && 'md:col-span-2 md:p-9',
    )}>
      <span className="pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100" aria-hidden="true" />
      <div className="mb-5 flex items-center gap-2">
        <Badge variant={featured ? 'default' : 'secondary'}>{article.category}</Badge>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-600">{formatDate(article.date)}</span>
        <button
          onClick={toggleBookmark}
          aria-label={saved ? 'Remove bookmark' : 'Bookmark article'}
          aria-pressed={saved}
          className={cn('ml-auto grid size-8 place-items-center border transition-colors', saved ? 'border-red-500 bg-primary text-white' : 'border-zinc-800 text-zinc-500 hover:border-red-500 hover:text-red-400')}
        >
          <Bookmark className="size-4" fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <h3 className={cn('font-display font-bold leading-snug tracking-tight text-white', featured ? 'text-3xl md:text-4xl' : 'text-xl')}>
        <Link to={`/articles/${article.slug}`} className="transition-colors hover:text-red-300">{article.title}</Link>
      </h3>
      <p className={cn('mt-3 flex-1 text-sm leading-relaxed text-zinc-400', !featured && 'line-clamp-3')}>{article.excerpt}</p>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-zinc-900 pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
        <span className="text-zinc-300">{article.author}</span>
        <span className="flex items-center gap-1.5"><Clock3 className="size-3.5 text-red-500" /> {article.readMinutes} min read</span>
        <Link to={`/articles/${article.slug}`} className="ml-auto inline-flex items-center gap-1.5 font-bold text-zinc-200 transition-colors hover:text-red-400">
          Read brief <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </article>
  );
}

export default function Research() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchArticles().then(({ articles: list, live: isLive }) => {
      if (!alive) return;
      setArticles(list);
      setLive(isLive);
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  const featured = articles.find((a) => a.featured) || articles[0];
  const rest = articles.filter((a) => a.slug !== featured?.slug).slice(0, 4);

  return (
    <section id="research" className="relative scroll-mt-28 border-t border-zinc-900 bg-[#050505] py-24 md:py-32">
      <div className="container">
        <Reveal>
          <SectionTag index="04">Articles &amp; research</SectionTag>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-2xl font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight text-white md:text-6xl">
              Field notes from<br /><span className="text-primary">the front line.</span>
            </h2>
            <div className="max-w-md">
              <p className="text-zinc-400">
                Detection write-ups, intrusion anatomy and threat intel from live engagements — declassified for defenders.
                {!live && <span className="text-zinc-600"> (Catalogue preview — start the API for live data.)</span>}
              </p>
              <Button asChild variant="outline" className="mt-4">
                <Link to="/research">All research <ArrowRight /></Link>
              </Button>
            </div>
          </div>
        </Reveal>

        {loading ? (
          <div className="mt-12 grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-2" aria-label="Loading research" aria-busy="true">
            <Skeleton className="h-64 md:col-span-2" />
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-52" />)}
          </div>
        ) : (
          <Stagger className="mt-12 grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-2" gap={0.09}>
            {featured && (
              <StaggerItem className="md:col-span-2">
                <ArticleCard article={featured} featured />
              </StaggerItem>
            )}
            {rest.map((a) => (
              <StaggerItem key={a.slug}>
                <ArticleCard article={a} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </div>
    </section>
  );
}
