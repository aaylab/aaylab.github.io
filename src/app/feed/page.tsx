"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import {
  useAllWritings,
  getWritingHref,
  MergedWritingItem,
} from "@/lib/writings-client";

interface FeedComment {
  id: string;
  slug: string;
  author: string;
  body: string;
  createdAt: string;
}

interface LikesState {
  [slug: string]: { count: number; liked: boolean };
}

interface CommentsState {
  [slug: string]: FeedComment[];
}

function stripTagsToText(html: string): string {
  return html
    .replace(/<figure[\s\S]*?<\/figure>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function extractImagesFromHtml(html: string): string[] {
  const urls: string[] = [];
  const regex = /<img[^>]+src=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    if (match[1] && match[1].trim()) {
      urls.push(match[1].trim());
    }
  }
  return urls;
}

export default function PoemFeedPage() {
  const allWritings = useAllWritings();
  const [feedTab, setFeedTab] = useState<"poems" | "ramblings" | "all">("poems");
  const [likes, setLikes] = useState<LikesState>({});
  const [comments, setComments] = useState<CommentsState>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [draftAuthor, setDraftAuthor] = useState<Record<string, string>>({});
  const [draftBody, setDraftBody] = useState<Record<string, string>>({});
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  const feedItems = useMemo(() => {
    return allWritings.filter((item) => {
      const isPoem =
        item.type === "Poem" ||
        item.tags?.includes("Poetry") ||
        item.tags?.includes("Poem Note");
      const isNoteOrRambling =
        item.type === "Note" || item.tags?.includes("Short Ramblings");

      if (feedTab === "poems") return isPoem;
      if (feedTab === "ramblings") return isNoteOrRambling && !isPoem;
      return isPoem || isNoteOrRambling;
    });
  }, [allWritings, feedTab]);

  // Load likes & comments from localStorage (and Supabase if configured)
  useEffect(() => {
    try {
      const savedLikes = localStorage.getItem("aylab_feed_likes");
      if (savedLikes) setLikes(JSON.parse(savedLikes));

      const savedComments = localStorage.getItem("aylab_feed_comments");
      if (savedComments) setComments(JSON.parse(savedComments));
    } catch {
      // ignore
    }

    if (isSupabaseConfigured && supabase) {
      (async () => {
        try {
          const { data: likesRows } = await supabase
            .from("feed_likes")
            .select("slug, count");
          if (likesRows) {
            setLikes((prev) => {
              const next = { ...prev };
              for (const row of likesRows) {
                next[row.slug] = {
                  count: row.count ?? 0,
                  liked: prev[row.slug]?.liked ?? false,
                };
              }
              return next;
            });
          }

          const { data: commentRows } = await supabase
            .from("feed_comments")
            .select("*")
            .order("created_at", { ascending: true });
          if (commentRows) {
            const grouped: CommentsState = {};
            for (const row of commentRows) {
              if (!grouped[row.slug]) grouped[row.slug] = [];
              grouped[row.slug].push({
                id: row.id,
                slug: row.slug,
                author: row.author,
                body: row.body,
                createdAt: new Date(row.created_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                }),
              });
            }
            setComments(grouped);
          }
        } catch {
          // fallback to localStorage
        }
      })();
    }
  }, []);

  const toggleLike = async (slug: string) => {
    const current = likes[slug] || { count: 0, liked: false };
    const nextLiked = !current.liked;
    const nextCount = Math.max(0, current.count + (nextLiked ? 1 : -1));
    const updated = {
      ...likes,
      [slug]: { count: nextCount, liked: nextLiked },
    };
    setLikes(updated);
    try {
      localStorage.setItem("aylab_feed_likes", JSON.stringify(updated));
    } catch {
      // ignore
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: serverCount } = await supabase.rpc("toggle_feed_like", {
          target_slug: slug,
          delta: nextLiked ? 1 : -1,
        });
        if (typeof serverCount === "number") {
          setLikes((prev) => ({
            ...prev,
            [slug]: { count: serverCount, liked: nextLiked },
          }));
        }
      } catch {
        // ignore
      }
    }
  };

  const submitComment = async (slug: string, e: React.FormEvent) => {
    e.preventDefault();
    const body = (draftBody[slug] || "").trim();
    if (!body) return;
    const author = (draftAuthor[slug] || "").trim() || "Anonymous Reader";

    const newComment: FeedComment = {
      id: `${Date.now()}`,
      slug,
      author,
      body,
      createdAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
    };

    const updated = {
      ...comments,
      [slug]: [...(comments[slug] || []), newComment],
    };
    setComments(updated);
    setDraftBody((prev) => ({ ...prev, [slug]: "" }));

    try {
      localStorage.setItem("aylab_feed_comments", JSON.stringify(updated));
    } catch {
      // ignore
    }

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from("feed_comments").insert([
          {
            slug,
            author,
            body,
          },
        ]);
      } catch {
        // ignore
      }
    }
  };

  const handleShare = async (slug: string) => {
    try {
      const url = `${window.location.origin}/writing/${slug}`;
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 md:py-20">
      {/* Header */}
      <div className="mb-8">
        <div className="mb-4 h-0.5 w-10 bg-[var(--accent)]" />
        <h1 className="font-[family-name:var(--font-headline)] text-3xl font-bold tracking-tight text-[var(--fg)] md:text-4xl">
          Poem &amp; Notes Feed
        </h1>
        <p className="mt-2 font-[family-name:var(--font-body)] text-sm text-[var(--fg-muted)]">
          Daily verse, visual poem notes, and short ramblings — Substack-style.
        </p>
      </div>

      {/* Feed Tabs */}
      <div className="mb-8 flex gap-2 border-b border-[var(--border)] pb-4">
        {[
          { id: "poems", label: "Poems & Poem Notes" },
          { id: "ramblings", label: "Short Ramblings" },
          { id: "all", label: "Everything" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFeedTab(tab.id as typeof feedTab)}
            className={`rounded-full px-3.5 py-1.5 font-[family-name:var(--font-body)] text-xs font-medium transition-all ${
              feedTab === tab.id
                ? "bg-[var(--accent)] text-[#F6F3EE]"
                : "border border-[var(--border)] bg-[var(--bg-raised)]/50 text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Stream */}
      <div className="flex flex-col divide-y divide-[var(--border)]">
        {feedItems.map((item: MergedWritingItem) => {
          const text = stripTagsToText(item.content);
          const imgs =
            item.images && item.images.length > 0
              ? item.images
              : extractImagesFromHtml(item.content);
          const itemLikes = likes[item.slug] || { count: 0, liked: false };
          const itemComments = comments[item.slug] || [];
          const commentsOpen = Boolean(openComments[item.slug]);

          return (
            <article key={item.slug} className="py-7 first:pt-2">
              {/* Author Row */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-raised)] font-[family-name:var(--font-headline)] text-sm font-bold text-[var(--accent)]">
                    D
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-[family-name:var(--font-headline)] text-sm font-bold text-[var(--fg)]">
                        Daedalus
                      </span>
                      <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                        @icarusdaeda
                      </span>
                    </div>
                    <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                      {item.date}
                    </span>
                  </div>
                </div>

                <Link
                  href={getWritingHref(item)}
                  className="rounded-full border border-[var(--border)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--fg-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)]"
                >
                  {item.type} ↗
                </Link>
              </div>

              {/* Body Text */}
              {text && (
                <div className="mt-3.5 whitespace-pre-line font-[family-name:var(--font-body)] text-[15px] leading-relaxed text-[var(--fg)]">
                  {text}
                </div>
              )}

              {/* Attached Images */}
              {imgs.length > 0 && (
                <div
                  className={`mt-4 grid gap-2.5 ${
                    imgs.length > 1 ? "grid-cols-2" : "grid-cols-1"
                  }`}
                >
                  {imgs.map((src, idx) => (
                    <button
                      key={`${item.slug}-img-${idx}`}
                      type="button"
                      onClick={() => setLightboxImg(src)}
                      className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-raised)] text-left transition-opacity hover:opacity-95"
                    >
                      <img
                        src={src}
                        alt={item.title}
                        loading="lazy"
                        className="max-h-[520px] w-full object-contain"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Tags */}
              {item.tags && item.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Action Bar (Like, Comment, Share) */}
              <div className="mt-4 flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => toggleLike(item.slug)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs transition-colors ${
                    itemLikes.liked
                      ? "bg-[var(--accent-soft)] text-[var(--accent-bright)]"
                      : "text-[var(--fg-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--fg)]"
                  }`}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill={itemLikes.liked ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                  <span>{itemLikes.count > 0 ? itemLikes.count : "Like"}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setOpenComments((prev) => ({
                      ...prev,
                      [item.slug]: !prev[item.slug],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-raised)] hover:text-[var(--fg)]"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span>
                    {itemComments.length > 0
                      ? `${itemComments.length}`
                      : "Comment"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShare(item.slug)}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-raised)] hover:text-[var(--fg)]"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <polyline points="16 6 12 2 8 6" />
                    <line x1="12" y1="2" x2="12" y2="15" />
                  </svg>
                  <span>{copiedSlug === item.slug ? "Copied!" : "Share"}</span>
                </button>
              </div>

              {/* Comments Drawer */}
              {commentsOpen && (
                <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/50 p-4">
                  {itemComments.length > 0 ? (
                    <div className="mb-4 space-y-3">
                      {itemComments.map((c) => (
                        <div
                          key={c.id}
                          className="border-b border-[var(--border)]/60 pb-2.5 last:border-b-0 last:pb-0"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-[family-name:var(--font-headline)] font-semibold text-[var(--fg)]">
                              {c.author}
                            </span>
                            <span className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--fg-muted)]">
                              {c.createdAt}
                            </span>
                          </div>
                          <p className="mt-1 font-[family-name:var(--font-body)] text-xs leading-relaxed text-[var(--fg-muted)]">
                            {c.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mb-3 font-[family-name:var(--font-body)] text-xs italic text-[var(--fg-muted)]">
                      No comments yet. Leave the first thought.
                    </p>
                  )}

                  <form
                    onSubmit={(e) => submitComment(item.slug, e)}
                    className="flex flex-col gap-2"
                  >
                    <input
                      type="text"
                      value={draftAuthor[item.slug] || ""}
                      onChange={(e) =>
                        setDraftAuthor((prev) => ({
                          ...prev,
                          [item.slug]: e.target.value,
                        }))
                      }
                      placeholder="Your name (optional)"
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg)] placeholder-[var(--fg-muted)] outline-none focus:border-[var(--accent)]"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={draftBody[item.slug] || ""}
                        onChange={(e) =>
                          setDraftBody((prev) => ({
                            ...prev,
                            [item.slug]: e.target.value,
                          }))
                        }
                        placeholder="Write a comment..."
                        required
                        className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg)] placeholder-[var(--fg-muted)] outline-none focus:border-[var(--accent)]"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] transition-colors hover:bg-[var(--accent-bright)]"
                      >
                        Post
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Image Lightbox */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-[250] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxImg(null)}
        >
          <img
            src={lightboxImg}
            alt="Poem full view"
            className="max-h-[90dvh] max-w-full rounded-xl border border-[var(--border)] object-contain"
          />
        </div>
      )}
    </div>
  );
}
