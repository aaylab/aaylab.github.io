"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useAllWritings, getWritingHref } from "@/lib/writings-client";

const filters = [
  "All",
  "Essay",
  "Poem",
  "Story",
  "Technical",
  "Note",
  "Short Ramblings",
] as const;
type WritingFilter = (typeof filters)[number];

const typeBadgeColors: Record<string, string> = {
  Essay: "bg-[var(--accent-soft)] text-[var(--accent)]",
  Poem: "bg-[var(--accent-soft)] text-[var(--accent-bright)]",
  Story: "bg-[var(--border)] text-[var(--fg)]",
  Technical: "bg-[var(--bg-raised)] text-[var(--fg-muted)]",
  Note: "bg-[var(--bg-raised)] text-[var(--fg-muted)]",
};

const SCROLL_KEY = "aylab_writing_scroll";
const FILTER_KEY = "aylab_writing_filter";
const SEARCH_KEY = "aylab_writing_search";

export default function WritingPage() {
  const allWritings = useAllWritings();
  const [selectedFilter, setSelectedFilter] = useState<WritingFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [restored, setRestored] = useState(false);

  // Restore saved filter, search, and scroll position on return
  useEffect(() => {
    try {
      const savedFilter = sessionStorage.getItem(FILTER_KEY) as WritingFilter | null;
      const savedSearch = sessionStorage.getItem(SEARCH_KEY);
      if (savedFilter && filters.includes(savedFilter)) {
        setSelectedFilter(savedFilter);
      }
      if (savedSearch !== null) {
        setSearchQuery(savedSearch);
      }
    } catch {
      // ignore storage errors
    }
    setRestored(true);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      const savedScroll = sessionStorage.getItem(SCROLL_KEY);
      if (savedScroll) {
        const y = parseInt(savedScroll, 10);
        if (!Number.isNaN(y) && y > 0) {
          requestAnimationFrame(() => {
            window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
          });
        }
        sessionStorage.removeItem(SCROLL_KEY);
      }
    } catch {
      // ignore
    }
  }, [restored]);

  const handleFilterChange = (filter: WritingFilter) => {
    setSelectedFilter(filter);
    try {
      sessionStorage.setItem(FILTER_KEY, filter);
    } catch {
      // ignore
    }
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    try {
      sessionStorage.setItem(SEARCH_KEY, val);
    } catch {
      // ignore
    }
  };

  const saveScrollPosition = () => {
    try {
      sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
      sessionStorage.setItem(FILTER_KEY, selectedFilter);
      sessionStorage.setItem(SEARCH_KEY, searchQuery);
    } catch {
      // ignore
    }
  };

  const filteredWritings = useMemo(() => {
    return allWritings.filter((item) => {
      const matchesFilter =
        selectedFilter === "All"
          ? true
          : selectedFilter === "Short Ramblings"
            ? item.tags?.includes("Short Ramblings")
            : item.type === selectedFilter;

      const matchesSearch =
        searchQuery.trim() === "" ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags?.some((t) =>
          t.toLowerCase().includes(searchQuery.toLowerCase())
        );
      return matchesFilter && matchesSearch;
    });
  }, [allWritings, selectedFilter, searchQuery]);

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      {/* Header */}
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-4 h-0.5 w-10 bg-[var(--accent)]" />
          <h1 className="font-[family-name:var(--font-headline)] text-3xl font-bold tracking-tight text-[var(--fg)] md:text-5xl">
            Writing
          </h1>
          <p className="mt-3 font-[family-name:var(--font-body)] text-base text-[var(--fg-muted)]">
            Essays, poems, short ramblings, and notes across genres.
          </p>
        </div>
        <Link
          href="/feed"
          className="rounded-lg border border-[var(--border)] bg-[var(--bg-raised)]/60 px-3.5 py-2 font-[family-name:var(--font-body)] text-xs font-medium text-[var(--accent)] transition-colors hover:border-[var(--accent)]"
        >
          Open Poem Feed →
        </Link>
      </div>

      {/* Search Input */}
      <div className="mb-6">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search by topic, concept, or phrase..."
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-raised)] px-4 py-2.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg)] placeholder-[var(--fg-muted)] outline-none transition-colors focus:border-[var(--accent)]"
        />
      </div>

      {/* Filter pills */}
      <div className="mb-10 flex flex-wrap gap-2">
        {filters.map((filter) => {
          const count =
            filter === "All"
              ? allWritings.length
              : filter === "Short Ramblings"
                ? allWritings.filter((w) => w.tags?.includes("Short Ramblings")).length
                : allWritings.filter((w) => w.type === filter).length;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => handleFilterChange(filter)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 font-[family-name:var(--font-body)] text-xs font-medium transition-all ${
                selectedFilter === filter
                  ? "bg-[var(--accent)] text-[#F6F3EE] shadow-sm"
                  : "border border-[var(--border)] bg-[var(--bg-raised)]/60 text-[var(--fg-muted)] hover:border-[var(--accent)]/40 hover:text-[var(--fg)]"
              }`}
            >
              <span>{filter}</span>
              <span
                className={`text-[10px] ${
                  selectedFilter === filter ? "text-[#F6F3EE]/80" : "text-[var(--fg-muted)]"
                }`}
              >
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Writing list */}
      {filteredWritings.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] p-12 text-center">
          <p className="font-[family-name:var(--font-body)] text-sm text-[var(--fg-muted)]">
            No entries found matching &ldquo;{searchQuery}&rdquo; in {selectedFilter}.
          </p>
          <button
            type="button"
            onClick={() => {
              handleFilterChange("All");
              handleSearchChange("");
            }}
            className="mt-3 font-[family-name:var(--font-body)] text-xs text-[var(--accent)] underline underline-offset-4"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-[var(--border)]">
          {filteredWritings.map((piece) => (
            <Link
              key={piece.slug}
              href={getWritingHref(piece)}
              onClick={saveScrollPosition}
              className="group py-7 first:pt-0 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`rounded-full px-2 py-0.5 font-[family-name:var(--font-body)] text-[10px] font-medium ${
                    typeBadgeColors[piece.type] || ""
                  }`}
                >
                  {piece.type}
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                  {piece.date}
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                  · {piece.readTime}
                </span>
              </div>
              <h2 className="mt-2.5 font-[family-name:var(--font-headline)] text-xl font-bold text-[var(--fg)] transition-colors group-hover:text-[var(--accent-bright)] md:text-2xl">
                {piece.title}
              </h2>
              <p className="mt-1.5 font-[family-name:var(--font-body)] text-xs leading-relaxed text-[var(--fg-muted)]">
                {piece.excerpt}
              </p>
              {piece.tags && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {piece.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-[var(--border)] bg-[var(--bg-raised)]/40 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--fg-muted)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
