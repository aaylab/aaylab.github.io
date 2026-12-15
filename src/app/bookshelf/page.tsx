"use client";

import { useAllBooks } from "@/lib/books-client";

const statusLabels: Record<string, { label: string; color: string }> = {
  reading: { label: "Currently Reading", color: "text-[var(--accent-bright)]" },
  read: { label: "Completed", color: "text-[var(--fg-muted)]" },
  recommend: { label: "Recommended", color: "text-[var(--accent)]" },
};

export default function BookshelfPage() {
  const books = useAllBooks();

  const grouped = {
    reading: books.filter((b) => b.status === "reading"),
    read: books.filter((b) => b.status === "read"),
    recommend: books.filter((b) => b.status === "recommend"),
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      {/* Header */}
      <div className="mb-12">
        <div className="mb-4 h-0.5 w-10 bg-[var(--accent)]" />
        <h1 className="font-[family-name:var(--font-headline)] text-3xl font-bold tracking-tight text-[var(--fg)] md:text-5xl">
          Bookshelf
        </h1>
        <p className="mt-3 font-[family-name:var(--font-body)] text-base text-[var(--fg-muted)]">
          Volumes that have shaped how I write, code, and perceive the world.
        </p>
      </div>

      {/* Sections */}
      {(["reading", "read", "recommend"] as const).map((status) => (
        <section key={status} className="mb-12">
          <div className="mb-5 flex items-center gap-3 border-b border-[var(--border)] pb-2.5">
            <h2
              className={`font-[family-name:var(--font-headline)] text-xs font-semibold uppercase tracking-wider ${statusLabels[status].color}`}
            >
              {statusLabels[status].label}
            </h2>
          </div>

          {grouped[status].length === 0 ? (
            <p className="font-[family-name:var(--font-body)] text-xs italic text-[var(--fg-muted)]">
              Nothing listed here yet.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {grouped[status].map((book, idx) => (
                <div
                  key={book.id || `${book.title}-${idx}`}
                  className="flex gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/30 p-5 transition-colors hover:bg-[var(--bg-raised)]"
                >
                  {book.coverUrl && (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      loading="lazy"
                      className="h-24 w-16 shrink-0 rounded-md border border-[var(--border)] object-cover"
                    />
                  )}
                  <div>
                    <h3 className="font-[family-name:var(--font-headline)] text-base font-bold text-[var(--fg)]">
                      {book.title}
                    </h3>
                    <p className="mt-0.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)]">
                      {book.author}
                    </p>
                    {book.note && (
                      <p className="mt-2.5 font-[family-name:var(--font-body)] text-xs italic leading-relaxed text-[var(--fg-muted)]">
                        &ldquo;{book.note}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
