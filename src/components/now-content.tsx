"use client";

import { useSiteContent } from "@/lib/site-content";

export default function NowContent() {
  const content = useSiteContent();

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      {/* Header */}
      <div className="mb-10">
        <div className="mb-4 h-0.5 w-10 bg-[var(--accent)]" />
        <h1 className="font-[family-name:var(--font-headline)] text-3xl font-bold tracking-tight text-[var(--fg)] md:text-5xl">
          Now
        </h1>
        <p className="mt-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
          {content.nowUpdated}
        </p>
      </div>

      {/* Editable Content */}
      <div
        className="prose"
        dangerouslySetInnerHTML={{ __html: content.nowBodyHtml }}
      />
    </div>
  );
}
