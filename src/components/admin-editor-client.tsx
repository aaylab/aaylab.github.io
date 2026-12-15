"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AdminAuthProvider, useAdminAuth } from "@/lib/admin-auth";
import WritingEditor from "@/components/writing-editor";
import { WRITINGS, WritingItem } from "@/data/writings";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { extractImagesFromHtml } from "@/lib/writings-client";

function EditorWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const slugParam = searchParams.get("slug");

  const existingStatic = slugParam
    ? WRITINGS.find((w) => w.slug === slugParam)
    : null;

  const [title, setTitle] = useState(existingStatic?.title || "");
  const [slug, setSlug] = useState(existingStatic?.slug || "");
  const [type, setType] = useState<WritingItem["type"]>(
    existingStatic?.type || "Essay"
  );
  const [excerpt, setExcerpt] = useState(existingStatic?.excerpt || "");
  const [content, setContent] = useState(existingStatic?.content || "");
  const [tags, setTags] = useState(existingStatic?.tags?.join(", ") || "");
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPreview, setIsPreview] = useState(false);

  // Load latest version from Supabase if editing an existing slug
  useEffect(() => {
    if (!slugParam || !isSupabaseConfigured || !supabase) return;
    (async () => {
      const { data } = await supabase
        .from("writings")
        .select("*")
        .eq("slug", slugParam)
        .maybeSingle();
      if (data) {
        setTitle(data.title || "");
        setSlug(data.slug || slugParam);
        setType(data.type || "Essay");
        setExcerpt(data.excerpt || "");
        setContent(data.content || "");
        setTags(Array.isArray(data.tags) ? data.tags.join(", ") : "");
      }
    })();
  }, [slugParam]);

  // Auto-generate slug from title
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugParam) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .replace(/\s+/g, "-")
          .replace(/^-+|-+$/g, "")
      );
    }
  };

  // Word count & read time estimator
  const plainText = content.replace(/<[^>]*>/g, " ");
  const wordCount = plainText.trim() === "" ? 0 : plainText.trim().split(/\s+/).length;
  const estimatedReadTime = `${Math.max(1, Math.ceil(wordCount / 200))} min`;

  const handleSave = async (publish: boolean) => {
    setErrorMsg(null);
    if (!title.trim() || !slug.trim()) {
      setErrorMsg("Please enter a title and URL slug.");
      return;
    }

    setStatus("saving");

    const extractedImages = extractImagesFromHtml(content);
    const parsedTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      slug: slug.trim(),
      type,
      excerpt:
        excerpt.trim() ||
        plainText.trim().slice(0, 160) ||
        title.trim(),
      content,
      read_time: estimatedReadTime,
      tags: parsedTags,
      images: extractedImages,
      is_published: publish,
      published_date: new Date().toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from("writings")
        .upsert([payload], { onConflict: "slug" });
      if (error) {
        setStatus("idle");
        setErrorMsg(`Save failed: ${error.message}`);
        return;
      }
    } else {
      setStatus("idle");
      setErrorMsg("Supabase is not configured.");
      return;
    }

    setStatus("saved");
    setTimeout(() => setStatus("idle"), 2500);

    if (publish) {
      router.push(`/writing/post?slug=${encodeURIComponent(slug.trim())}`);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-12 md:py-16">
      {/* Top action header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          ← Return to Studio
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
            {wordCount} words · {estimatedReadTime} read
          </span>

          <button
            type="button"
            onClick={() => setIsPreview(!isPreview)}
            className="rounded-lg border border-[var(--border)] px-3 py-1.5 font-[family-name:var(--font-headline)] text-xs font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--bg-raised)]"
          >
            {isPreview ? "Edit Mode" : "Preview"}
          </button>

          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={status === "saving"}
            className="rounded-lg border border-[var(--border)] px-3.5 py-1.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] disabled:opacity-50"
          >
            {status === "saving" ? "Saving..." : status === "saved" ? "Draft Saved ✓" : "Save Draft"}
          </button>

          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={status === "saving"}
            className="rounded-lg bg-[var(--accent)] px-4 py-1.5 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] transition-colors hover:bg-[var(--accent-bright)] disabled:opacity-50"
          >
            Publish Live
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-400">
          {errorMsg}
        </div>
      )}

      {isPreview ? (
        <article className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-8 md:p-12">
          <div className="mb-3 flex items-center gap-2">
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-[family-name:var(--font-body)] text-xs font-medium text-[var(--accent-bright)]">
              {type}
            </span>
            <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
              {estimatedReadTime} read
            </span>
          </div>
          <h1 className="font-[family-name:var(--font-headline)] text-3xl font-extrabold tracking-tight text-[var(--fg)] md:text-5xl">
            {title || "Untitled Piece"}
          </h1>
          {excerpt && (
            <p className="mt-3 font-[family-name:var(--font-body)] text-base italic text-[var(--fg-muted)]">
              {excerpt}
            </p>
          )}
          <div
            className={`prose mt-8 ${type === "Poem" ? "text-center" : ""}`}
            dangerouslySetInnerHTML={{ __html: content }}
          />
        </article>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/60 p-5 sm:grid-cols-3">
            <div>
              <label className="block font-[family-name:var(--font-body)] text-xs font-medium text-[var(--fg-muted)]">
                Genre
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as WritingItem["type"])}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-body)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              >
                <option value="Essay">Essay</option>
                <option value="Poem">Poetry & Verse</option>
                <option value="Story">Short Story</option>
                <option value="Technical">Technical Breakdown</option>
                <option value="Note">Quick Note</option>
              </select>
            </div>

            <div>
              <label className="block font-[family-name:var(--font-body)] text-xs font-medium text-[var(--fg-muted)]">
                URL Slug
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="my-new-piece"
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block font-[family-name:var(--font-body)] text-xs font-medium text-[var(--fg-muted)]">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="Poetry, Craft, Lagos"
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-body)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Title of your piece..."
            className="w-full bg-transparent font-[family-name:var(--font-headline)] text-3xl font-extrabold tracking-tight text-[var(--fg)] placeholder-[var(--fg-muted)]/40 outline-none md:text-5xl"
          />

          <textarea
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            rows={2}
            placeholder="Short teaser / excerpt for preview cards..."
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-raised)] p-3 font-[family-name:var(--font-body)] text-xs text-[var(--fg)] placeholder-[var(--fg-muted)]/50 outline-none focus:border-[var(--accent)]"
          />

          <WritingEditor
            content={content}
            onChange={setContent}
            placeholder={
              type === "Poem"
                ? "Write your lines or drop/upload a poem picture..."
                : "Begin crafting your thoughts here..."
            }
          />
        </div>
      )}
    </div>
  );
}

function EditorGate() {
  const { isAuthenticated } = useAdminAuth();

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)]">
          Sign in required to enter publishing studio.
        </p>
        <Link
          href="/admin"
          className="rounded-lg bg-[var(--accent)] px-4 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE]"
        >
          Sign in via Studio
        </Link>
      </div>
    );
  }

  return <EditorWorkspace />;
}

export default function AdminEditorClient() {
  return (
    <AdminAuthProvider>
      <EditorGate />
    </AdminAuthProvider>
  );
}
