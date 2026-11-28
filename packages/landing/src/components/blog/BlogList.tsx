'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatPostDate } from '@/lib/format';
import type { Post } from '@/lib/blog';
import { seriesTitle } from '@/lib/series-meta';

const POSTS_PER_PAGE = 10;
const PINNED_SLUG = 'welcome-to-soccers';
const MAX_CARD_TAGS = 4;

type BlogListProps = Readonly<{ posts: Post[] }>;

const seriesLabel = (slug: string): string =>
  seriesTitle(slug) ??
  slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const PinnedCard = ({ post }: Readonly<{ post: Post }>) => (
  <Link
    href={`/blog/${post.slug}`}
    className="card border-primary/40 bg-primary/5 hover:border-primary group mb-6 flex flex-col gap-2 border p-6 transition sm:flex-row sm:items-center sm:gap-6">
    <div className="shrink-0">
      <span className="badge badge-primary badge-sm">Start here</span>
    </div>
    <div className="min-w-0">
      <h2 className="text-base-content group-hover:text-primary text-xl font-semibold">
        {post.title}
      </h2>
      {post.description ? (
        <p className="text-base-content/60 mt-1 line-clamp-2 text-sm">
          {post.description}
        </p>
      ) : null}
      <span className="text-base-content/50 mt-2 block text-xs">
        {post.date ? `${formatPostDate(post.date)} · ` : ''}
        {post.readingTime} min read
      </span>
    </div>
    <span className="text-primary shrink-0 text-sm font-medium sm:ml-auto">
      Read post →
    </span>
  </Link>
);

export default function BlogList({ posts }: BlogListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [query, setQuery] = useState('');
  const [activeSeries, setActiveSeries] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const pinned = posts.find((post) => post.slug === PINNED_SLUG);
  const unpinned = useMemo(
    () => posts.filter((post) => post.slug !== PINNED_SLUG),
    [posts]
  );

  const seriesFacets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of unpinned) {
      if (post.series) {
        counts.set(post.series, (counts.get(post.series) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .map(([slug, count]) => ({ slug, count }))
      .sort(
        (a, b) =>
          seriesLabel(a.slug).localeCompare(seriesLabel(b.slug)) ||
          b.count - a.count
      );
  }, [unpinned]);

  const tagFacets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of unpinned) {
      for (const tag of post.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [unpinned]);

  const q = query.trim().toLowerCase();
  const filteredPosts = unpinned.filter((post) => {
    if (activeSeries && post.series !== activeSeries) return false;
    if (activeTag && !post.tags.includes(activeTag)) return false;
    if (!q) return true;
    return (
      post.title.toLowerCase().includes(q) ||
      post.description?.toLowerCase().includes(q) ||
      post.tags.some((tag) => tag.toLowerCase().includes(q)) ||
      (post.series !== undefined &&
        seriesLabel(post.series).toLowerCase().includes(q))
    );
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPosts.length / POSTS_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * POSTS_PER_PAGE;
  const paginatedPosts = filteredPosts.slice(
    startIndex,
    startIndex + POSTS_PER_PAGE
  );

  const isFiltering = q !== '' || activeSeries !== null || activeTag !== null;

  const resetFilters = () => {
    setQuery('');
    setActiveSeries(null);
    setActiveTag(null);
    setCurrentPage(1);
  };

  const onFilterChange = (setter: (value: string | null) => void) => {
    return (value: string) => {
      setter(value === '' ? null : value);
      setCurrentPage(1);
    };
  };

  if (posts.length === 0) {
    return <p className="text-base-content/60">No posts yet.</p>;
  }

  return (
    <>
      {pinned ? <PinnedCard post={pinned} /> : null}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search posts…"
          aria-label="Search posts"
          className="input input-bordered border-base-300 bg-base-100 w-full sm:max-w-xs"
        />
        <select
          value={activeSeries ?? ''}
          onChange={(e) => onFilterChange(setActiveSeries)(e.target.value)}
          aria-label="Filter by series"
          className="select select-bordered select-sm border-base-300 bg-base-100">
          <option value="">All series</option>
          {seriesFacets.map(({ slug, count }) => (
            <option key={slug} value={slug}>
              {seriesLabel(slug)} ({count})
            </option>
          ))}
        </select>
        <select
          value={activeTag ?? ''}
          onChange={(e) => onFilterChange(setActiveTag)(e.target.value)}
          aria-label="Filter by tag"
          className="select select-bordered select-sm border-base-300 bg-base-100 max-w-48">
          <option value="">All tags</option>
          {tagFacets.map(({ tag, count }) => (
            <option key={tag} value={tag}>
              {tag} ({count})
            </option>
          ))}
        </select>
        {isFiltering ? (
          <button
            type="button"
            onClick={resetFilters}
            className="btn btn-ghost btn-sm">
            Clear
          </button>
        ) : null}
      </div>

      <p className="text-base-content/50 mb-4 text-xs">
        {filteredPosts.length} {filteredPosts.length === 1 ? 'post' : 'posts'}
      </p>

      {filteredPosts.length === 0 ? (
        <p className="text-base-content/60">No posts match the filters.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {paginatedPosts.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/blog/${post.slug}`}
                className="card border-base-300 bg-base-100 hover:border-primary/60 group flex h-full flex-col border p-5 transition">
                <div className="text-base-content/50 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  {post.date ? (
                    <time dateTime={post.date}>
                      {formatPostDate(post.date)}
                    </time>
                  ) : null}
                  {post.author ? <span>· {post.author}</span> : null}
                  <span>· {post.readingTime} min read</span>
                </div>
                <h2 className="text-base-content group-hover:text-primary mt-2 text-lg font-semibold">
                  {post.title}
                </h2>
                {post.description ? (
                  <p className="text-base-content/60 mt-1 line-clamp-3 text-sm">
                    {post.description}
                  </p>
                ) : null}
                {post.series ? (
                  <span className="badge badge-primary badge-sm mt-3 w-fit">
                    {seriesLabel(post.series)}
                  </span>
                ) : null}
                {post.tags.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {post.tags.slice(0, MAX_CARD_TAGS).map((tag) => (
                      <span key={tag} className="badge badge-ghost badge-sm">
                        {tag}
                      </span>
                    ))}
                    {post.tags.length > MAX_CARD_TAGS ? (
                      <span className="badge badge-ghost badge-sm">
                        +{post.tags.length - MAX_CARD_TAGS}
                      </span>
                    ) : null}
                  </div>
                ) : null}
                <span className="text-primary mt-auto pt-4 text-sm font-medium">
                  Read post →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="btn btn-outline btn-sm">
            ← Previous
          </button>
          <span className="text-base-content/60 mx-4 text-sm">
            Page {safePage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage === totalPages}
            className="btn btn-outline btn-sm">
            Next →
          </button>
        </div>
      )}
    </>
  );
}
