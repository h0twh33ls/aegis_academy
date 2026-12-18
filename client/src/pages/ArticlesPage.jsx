import { useCallback, useEffect, useState } from 'react';
import { Bookmark, Search } from 'lucide-react';
import { fetchArticles } from '../lib/api.js';
import { articleCategories } from '../data/catalog.js';
import { ArticleCard, loadBookmarks } from '../components/Research.jsx';
import { Input, Label } from '../components/ui/form-controls.jsx';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs.jsx';
import { Reveal, SectionTag, Stagger, StaggerItem } from '../components/motion.jsx';
import { cn } from '../lib/utils.js';
import Skeleton from '../components/ui/skeleton.jsx';

export default function ArticlesPage() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { articles: list, live: isLive } = await fetchArticles({ category, search });
    setArticles(list);
    setLive(isLive);
    setLoading(false);
  }, [category, search]);

  useEffect(() => { load(); }, [load]);

  const visible = savedOnly
    ? articles.filter((a) => loadBookmarks().includes(a.slug))
    : articles;
  const featured = !savedOnly && category === 'All' && !search
    ? (visible.find((a) => a.featured) || visible[0])
    : null;
  const rest = featured ? visible.filter((a) => a.slug !== featured.slug) : visible;

  return (
    <main className="relative pb-28 pt-36 md:pt-44">
      <div className="container">
        <Reveal>
          <SectionTag index="RES">Articles &amp; research</SectionTag>
          <h1 className="max-w-3xl font-display text-4xl font-bold uppercase leading-[1.02] tracking-tight text-white md:text-6xl">
            Research briefs &amp;<br /><span className="text-primary">intrusion anatomy.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-zinc-400">
            Declassified findings from live engagements — detection logic, tradecraft notes and threat intel for defenders.
            {!live && <span className="text-zinc-600"> (Catalogue preview — start the API for live data.)</span>}
          </p>
        </Reveal>

        <Reveal delay={0.08} className="mt-10">
          <div className="flex flex-col gap-4 border border-zinc-800 bg-zinc-950/70 p-4 lg:flex-row lg:items-end lg:justify-between">
            <Tabs value={category} onValueChange={setCategory}>
              <TabsList aria-label="Filter articles by category">
                {articleCategories.map((c) => <TabsTrigger key={c} value={c}>{c}</TabsTrigger>)}
              </TabsList>
            </Tabs>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <button
                onClick={() => setSavedOnly((v) => !v)}
                aria-pressed={savedOnly}
                className={cn(
                  'flex h-10 items-center gap-2 border px-4 font-mono text-[11px] font-bold uppercase tracking-[0.18em] transition-colors',
                  savedOnly ? 'border-red-500 bg-primary text-white' : 'border-zinc-800 text-zinc-400 hover:border-red-500 hover:text-white',
                )}
              >
                <Bookmark className="size-4" fill={savedOnly ? 'currentColor' : 'none'} /> Saved only
              </button>
              <div className="grid gap-1.5">
                <Label htmlFor="article-search">Search</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-600" />
                  <Input id="article-search" className="h-10 w-64 pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="kerberoasting, tomcat…" />
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {loading ? (
          <div className="mt-8 grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-2" aria-label="Loading research" aria-busy="true">
            <Skeleton className="h-64 md:col-span-2" />
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-56" />)}
          </div>
        ) : visible.length === 0 ? (
          <p className="mt-8 border border-dashed border-zinc-800 py-20 text-center font-mono text-xs uppercase tracking-[0.22em] text-zinc-500">
            {savedOnly ? 'No bookmarked articles yet — tap the bookmark icon on any article.' : 'No articles match those filters.'}
          </p>
        ) : (
          <Stagger className="mt-8 grid gap-px border border-zinc-800 bg-zinc-800 md:grid-cols-2" key={`${category}-${search}-${savedOnly}`} gap={0.08}>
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
    </main>
  );
}
