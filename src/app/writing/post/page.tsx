"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { WRITINGS, WritingItem } from "@/data/writings";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { dbRowToWritingItem } from "@/lib/writings-client";
import ShareButton from "@/components/share-button";
import NewsletterForm from "@/components/newsletter-form";

const typeBadgeColors: Record<string, string> = {
  Essay: "bg-[var(--accent-soft)] text-[var(--accent)]",
  Poem: "bg-[var(--accent-soft)] text-[var(--accent-bright)]",
  Story: "bg-[var(--border)] text-[var(--fg)]",
  Technical: "bg-[var(--bg-raised)] text-[var(--fg-muted)]",
  Note: "bg-[var(--bg-raised)] text-[var(--fg-muted)]",
};

function DynamicWritingReader() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") || "";

  const staticMatch = WRITINGS.find((w) => w.slug === slug) || null;
  const [piece, setPiece] = useState<WritingItem | null>(staticMatch);
  const [loading, setLoading] = useState(!staticMatch);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const { data } = await supabase
          .from("writings")
          .select("*")
          .eq("slug", slug)
          .maybeSingle();

        if (data) {
          setPiece(dbRowToWritingItem(data));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
      </div>
    );
  }

  if (!piece) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="font-[family-name:var(--font-headline)] text-2xl font-bold text-[var(--fg)]">
          Piece not found
        </h1>
        <p className="mt-2 font-[family-name:var(--font-body)] text-sm text-[var(--fg-muted)]">
          This writing may have been moved or is still a draft.
        </p>
        <Link
          href="/writing"
          className="mt-6 inline-block rounded-lg bg-[var(--accent)] px-4 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE]"
        >
          Back to Writing
        </Link>
      </div>
    );
  }

  const isPoem = piece.type === "Poem";

  return (
    <article className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      <div className="mb-10 flex items-center justify-between">
        <Link
          href="/writing"
          className="group inline-flex items-center gap-1.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
        >
          <span className="transition-transform group-hover:-translate-x-1">←</span>
          <span>All writing</span>
        </Link>
        <ShareButton title={piece.title} />
      </div>

      <header className={`mb-12 ${isPoem ? "text-center" : ""}`}>
        <div
          className={`mb-3 flex items-center gap-2.5 ${
            isPoem ? "justify-center" : ""
          }`}
        >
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

        <h1
          className={`font-[family-name:var(--font-headline)] text-3xl font-extrabold tracking-tight text-[var(--fg)] md:text-5xl ${
            isPoem ? "mx-auto max-w-lg leading-tight" : "leading-tight"
          }`}
        >
          {piece.title}
        </h1>

        {!isPoem && piece.tags && piece.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {piece.tags.map((tag) => (
              <span
                key={tag}
                className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </header>

      {isPoem && !/<[a-z][\s\S]*>/i.test(piece.content) ? (
        <div className="mx-auto max-w-md py-6 text-center">
          <div className="whitespace-pre-line font-[family-name:var(--font-body)] text-base leading-loose text-[var(--fg)]">
            {piece.content.trim()}
          </div>
          <div className="mx-auto mt-12 h-0.5 w-10 bg-[var(--accent)]/60" />
        </div>
      ) : (
        <div
          className={`prose mx-auto ${isPoem ? "text-center" : ""}`}
          dangerouslySetInnerHTML={{ __html: piece.content }}
        />
      )}

      <div className="mt-20 border-t border-[var(--border)] pt-12">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-raised)]/60 p-8">
          <span className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Dispatch Notes
          </span>
          <h2 className="mt-1.5 font-[family-name:var(--font-headline)] text-xl font-bold text-[var(--fg)]">
            Subscribe for new writings
          </h2>
          <p className="mt-1 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)]">
            Occasional essays on machine learning, distributed systems, and literature.
          </p>
          <NewsletterForm />
        </div>
      </div>
    </article>
  );
}

export default function DynamicPostPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[55vh] items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
        </div>
      }
    >
      <DynamicWritingReader />
    </Suspense>
  );
}
