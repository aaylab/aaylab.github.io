"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { AdminAuthProvider, useAdminAuth } from "@/lib/admin-auth";
import { isSupabaseConfigured, supabase, DbWriting } from "@/lib/supabase";
import { WRITINGS, WritingItem } from "@/data/writings";
import {
  DEFAULT_SITE_CONTENT,
  SiteContent,
  loadLocalSiteContent,
  saveSiteContent,
} from "@/lib/site-content";
import type { LocalSubscriber } from "@/components/newsletter-form";
import AdminProjectsTab from "@/components/admin-projects-tab";
import AdminBooksTab from "@/components/admin-books-tab";

type AdminTab = "writings" | "projects" | "books" | "pages" | "subscribers" | "security";

function AdminDashboard() {
  const { logout, changePassword, userEmail } = useAdminAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("writings");

  // Writings from Supabase + static repo
  const [dbWritings, setDbWritings] = useState<DbWriting[]>([]);
  const [syncingDb, setSyncingDb] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  // Page Copy state
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [pageSaved, setPageSaved] = useState(false);

  // Subscribers state
  const [subscribers, setSubscribers] = useState<LocalSubscriber[]>([]);
  const [copiedEmails, setCopiedEmails] = useState(false);

  // Security / Password state
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passMsg, setPassMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setSiteContent(loadLocalSiteContent());

    if (isSupabaseConfigured && supabase) {
      (async () => {
        try {
          const [writingsRes, subsRes, contentRes] = await Promise.all([
            supabase
              .from("writings")
              .select("*")
              .order("created_at", { ascending: false }),
            supabase
              .from("subscribers")
              .select("email, subscribed_at")
              .eq("is_active", true)
              .order("subscribed_at", { ascending: false }),
            supabase
              .from("site_content")
              .select("data")
              .eq("id", "main")
              .maybeSingle(),
          ]);

          if (writingsRes.data) setDbWritings(writingsRes.data);
          if (subsRes.data) {
            setSubscribers(
              subsRes.data.map((d) => ({
                email: d.email,
                subscribedAt: d.subscribed_at,
              }))
            );
          }
          if (contentRes.data?.data) {
            setSiteContent({ ...DEFAULT_SITE_CONTENT, ...contentRes.data.data });
          }
        } catch {
          // ignore
        }
      })();
    } else {
      try {
        const localSubs: LocalSubscriber[] = JSON.parse(
          localStorage.getItem("aylab_subscribers") || "[]"
        );
        setSubscribers(localSubs);
      } catch {
        // ignore
      }
    }
  }, []);

  // If Supabase has been populated (> 1 post, or use DB as source of truth once synced),
  // show DB rows directly so deleted posts stay deleted; otherwise merge static fallback.
  const hasSyncedDb = dbWritings.length > 1;
  const mergedCatalog: (WritingItem & { fromDb?: boolean; isPublished?: boolean })[] = (() => {
    const map = new Map<
      string,
      WritingItem & { fromDb?: boolean; isPublished?: boolean }
    >();
    for (const w of dbWritings) {
      map.set(w.slug, {
        slug: w.slug,
        title: w.title,
        type: w.type,
        date: w.published_date || "Recent",
        readTime: w.read_time,
        excerpt: w.excerpt,
        content: w.content,
        tags: w.tags,
        images: w.images,
        fromDb: true,
        isPublished: w.is_published,
      });
    }
    if (!hasSyncedDb) {
      for (const w of WRITINGS) {
        if (!map.has(w.slug)) {
          map.set(w.slug, { ...w, fromDb: false, isPublished: true });
        }
      }
    }
    return Array.from(map.values());
  })();

  const handleSyncToSupabase = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setSyncingDb(true);
    setSyncMsg(null);
    try {
      const baseTime = new Date("2026-12-14T12:00:00Z").getTime();
      const rows = WRITINGS.map((w, idx) => ({
        slug: w.slug,
        title: w.title,
        type: w.type,
        excerpt: w.excerpt || "",
        content: w.content || "",
        read_time: w.readTime || "1 min",
        tags: w.tags || [],
        images: w.images || [],
        is_published: true,
        published_date: w.date || "Dec 2026",
        created_at: new Date(baseTime - idx * 3600_000).toISOString(),
        updated_at: new Date().toISOString(),
      }));

      const { error } = await supabase
        .from("writings")
        .upsert(rows, { onConflict: "slug", ignoreDuplicates: true });

      if (error) {
        setSyncMsg(`Sync failed: ${error.message}`);
      } else {
        const { data } = await supabase
          .from("writings")
          .select("*")
          .order("created_at", { ascending: false });
        if (data) setDbWritings(data);
        setSyncMsg(`Synced! All ${rows.length} Substack posts are now editable & deletable in Supabase.`);
      }
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : "Sync failed.");
    } finally {
      setSyncingDb(false);
    }
  };

  const handleNormalizePoemTitles = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setSyncingDb(true);
    setSyncMsg(null);
    try {
      const targets = WRITINGS.filter(
        (w) =>
          w.type === "Poem" &&
          w.slug !== "note-411798908" &&
          w.excerpt === "Poetry a day till I tire"
      );
      let count = 0;
      for (const w of targets) {
        const { error } = await supabase
          .from("writings")
          .update({ title: w.title, excerpt: w.excerpt })
          .eq("slug", w.slug);
        if (!error) count++;
      }
      const { data } = await supabase
        .from("writings")
        .select("*")
        .order("created_at", { ascending: false });
      if (data) setDbWritings(data);
      setSyncMsg(`Updated titles & descriptions for ${count} past poem(s) to match your Day 29/30 format.`);
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSyncingDb(false);
    }
  };

  const handleDeleteDbPost = async (slug: string, title: string) => {
    if (!isSupabaseConfigured || !supabase) return;
    if (!confirm(`Delete "${title}" from Supabase?`)) return;
    const { error } = await supabase.from("writings").delete().eq("slug", slug);
    if (!error) {
      setDbWritings((prev) => prev.filter((w) => w.slug !== slug));
    }
  };

  const handleSavePages = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSiteContent(siteContent);
    setPageSaved(true);
    setTimeout(() => setPageSaved(false), 3000);
  };

  const handleResetPages = async () => {
    setSiteContent(DEFAULT_SITE_CONTENT);
    await saveSiteContent(DEFAULT_SITE_CONTENT);
    setPageSaved(true);
    setTimeout(() => setPageSaved(false), 3000);
  };

  const handleCopyEmails = async () => {
    const list = subscribers.map((s) => s.email).join(", ");
    if (!list) return;
    await navigator.clipboard.writeText(list);
    setCopiedEmails(true);
    setTimeout(() => setCopiedEmails(false), 2500);
  };

  const handleExportCsv = () => {
    const csv = [
      "email,subscribed_at",
      ...subscribers.map((s) => `${s.email},${s.subscribedAt}`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aylab-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (newPass !== confirmPass) {
      setPassMsg({ type: "err", text: "Passwords do not match." });
      return;
    }
    const res = await changePassword(newPass);
    if (!res.ok) {
      setPassMsg({ type: "err", text: res.error || "Could not update password." });
      return;
    }
    setPassMsg({ type: "ok", text: "Account password updated successfully." });
    setNewPass("");
    setConfirmPass("");
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-16 md:py-20">
      {/* Top bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-bright)]" />
            <span className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-wider text-[var(--accent-bright)]">
              Studio Workspace {userEmail ? `· ${userEmail}` : ""}
            </span>
          </div>
          <h1 className="mt-1 font-[family-name:var(--font-headline)] text-3xl font-extrabold text-[var(--fg)]">
            Writing Studio
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/editor"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] transition-colors hover:bg-[var(--accent-bright)]"
          >
            <span>+ Draft New Piece</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-[var(--border)] px-3 py-2 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="mb-8 flex flex-wrap gap-2">
        {(
          [
            { id: "writings", label: `Writings (${mergedCatalog.length})` },
            { id: "projects", label: "Projects" },
            { id: "books", label: "Bookshelf" },
            { id: "pages", label: "Edit Page Copy" },
            { id: "subscribers", label: `Newsletter (${subscribers.length})` },
            { id: "security", label: "Security" },
          ] as { id: AdminTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-4 py-1.5 font-[family-name:var(--font-body)] text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? "bg-[var(--accent)] text-[#F6F3EE]"
                : "border border-[var(--border)] bg-[var(--bg-raised)]/50 text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: WRITINGS */}
      {activeTab === "writings" && (
        <div>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/60 p-5">
            <div>
              <h3 className="font-[family-name:var(--font-headline)] text-sm font-bold text-[var(--fg)]">
                Backend Storage:{" "}
                {isSupabaseConfigured ? (
                  <span className="text-[var(--accent-bright)]">Supabase Connected ✓</span>
                ) : (
                  <span className="text-[var(--fg-muted)]">Not Configured</span>
                )}
              </h3>
              <p className="mt-1 font-[family-name:var(--font-body)] text-xs leading-relaxed text-[var(--fg-muted)]">
                {hasSyncedDb
                  ? "All posts are stored in Supabase — you can edit or delete any post below."
                  : "Sync your existing Substack posts into Supabase once so you can edit or delete any of them."}
              </p>
              {syncMsg && (
                <p className="mt-2 font-[family-name:var(--font-body)] text-xs text-[var(--accent-bright)]">
                  {syncMsg}
                </p>
              )}
            </div>
            {isSupabaseConfigured && (
              <div className="flex flex-wrap gap-2">
                {hasSyncedDb && (
                  <button
                    type="button"
                    onClick={handleNormalizePoemTitles}
                    disabled={syncingDb}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-body)] text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)] disabled:opacity-50"
                  >
                    Normalize Poem Titles
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSyncToSupabase}
                  disabled={syncingDb}
                  className="rounded-lg border border-[var(--accent)] bg-[var(--bg)] px-3.5 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[#F6F3EE] disabled:opacity-50"
                >
                  {syncingDb
                    ? "Syncing..."
                    : hasSyncedDb
                      ? `Re-sync Substack (${WRITINGS.length})`
                      : `Import ${WRITINGS.length} Substack Posts to DB`}
                </button>
              </div>
            )}
          </div>

          <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/30">
            {mergedCatalog.map((piece) => (
              <div
                key={piece.slug}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--accent-bright)]">
                      {piece.type}
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
                      {piece.date}
                    </span>
                    {piece.fromDb && (
                      <span className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--accent)]">
                        {piece.isPublished ? "Live DB" : "Draft"}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 font-[family-name:var(--font-headline)] text-base font-bold text-[var(--fg)]">
                    {piece.title}
                  </h3>
                </div>

                <div className="flex items-center gap-3">
                  <Link
                    href={
                      piece.fromDb
                        ? `/writing/post?slug=${piece.slug}`
                        : `/writing/${piece.slug}`
                    }
                    target="_blank"
                    className="font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  >
                    View live ↗
                  </Link>
                  <Link
                    href={`/admin/editor?slug=${piece.slug}`}
                    className="rounded border border-[var(--border)] px-2.5 py-1 font-[family-name:var(--font-body)] text-xs text-[var(--accent-bright)] hover:border-[var(--accent)]"
                  >
                    Edit
                  </Link>
                  {piece.fromDb && (
                    <button
                      type="button"
                      onClick={() => handleDeleteDbPost(piece.slug, piece.title)}
                      className="rounded border border-[var(--border)] px-2 py-1 font-[family-name:var(--font-body)] text-xs text-rose-400 hover:border-rose-400"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: PROJECTS */}
      {activeTab === "projects" && <AdminProjectsTab />}

      {/* TAB: BOOKSHELF */}
      {activeTab === "books" && <AdminBooksTab />}

      {/* TAB 2: EDIT PAGE COPY */}
      {activeTab === "pages" && (
        <form onSubmit={handleSavePages} className="space-y-8">
          <div className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/40 p-6">
            <h2 className="font-[family-name:var(--font-headline)] text-lg font-bold text-[var(--fg)]">
              Home Page
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[var(--fg-muted)]">Kicker Label</label>
                <input
                  type="text"
                  value={siteContent.heroKicker}
                  onChange={(e) =>
                    setSiteContent({ ...siteContent, heroKicker: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--fg-muted)]">Hero Name</label>
                <input
                  type="text"
                  value={siteContent.heroName}
                  onChange={(e) =>
                    setSiteContent({ ...siteContent, heroName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[var(--fg-muted)]">Subtitle</label>
              <input
                type="text"
                value={siteContent.heroSubtitle}
                onChange={(e) =>
                  setSiteContent({ ...siteContent, heroSubtitle: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--fg-muted)]">Hero Bio</label>
              <textarea
                rows={3}
                value={siteContent.heroBio}
                onChange={(e) =>
                  setSiteContent({ ...siteContent, heroBio: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs text-[var(--fg-muted)]">LinkedIn URL</label>
                <input
                  type="url"
                  value={siteContent.linkedinUrl}
                  onChange={(e) =>
                    setSiteContent({ ...siteContent, linkedinUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--fg-muted)]">GitHub URL</label>
                <input
                  type="url"
                  value={siteContent.githubUrl}
                  onChange={(e) =>
                    setSiteContent({ ...siteContent, githubUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--fg-muted)]">Substack URL</label>
                <input
                  type="url"
                  value={siteContent.substackUrl}
                  onChange={(e) =>
                    setSiteContent({ ...siteContent, substackUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/40 p-6">
            <h2 className="font-[family-name:var(--font-headline)] text-lg font-bold text-[var(--fg)]">
              About Page
            </h2>
            <div>
              <label className="block text-xs text-[var(--fg-muted)]">Page Heading</label>
              <input
                type="text"
                value={siteContent.aboutTitle}
                onChange={(e) =>
                  setSiteContent({ ...siteContent, aboutTitle: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--fg-muted)]">
                About Body (HTML supported)
              </label>
              <textarea
                rows={7}
                value={siteContent.aboutBodyHtml}
                onChange={(e) =>
                  setSiteContent({ ...siteContent, aboutBodyHtml: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/40 p-6">
            <h2 className="font-[family-name:var(--font-headline)] text-lg font-bold text-[var(--fg)]">
              Now Page
            </h2>
            <div>
              <label className="block text-xs text-[var(--fg-muted)]">Last Revised Label</label>
              <input
                type="text"
                value={siteContent.nowUpdated}
                onChange={(e) =>
                  setSiteContent({ ...siteContent, nowUpdated: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--fg-muted)]">
                Now Body (HTML supported)
              </label>
              <textarea
                rows={7}
                value={siteContent.nowBodyHtml}
                onChange={(e) =>
                  setSiteContent({ ...siteContent, nowBodyHtml: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleResetPages}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              Reset to Defaults
            </button>
            <div className="flex items-center gap-3">
              {pageSaved && (
                <span className="text-xs font-medium text-[var(--accent-bright)]">
                  Saved to Supabase! ✓
                </span>
              )}
              <button
                type="submit"
                className="rounded-lg bg-[var(--accent)] px-5 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] hover:bg-[var(--accent-bright)]"
              >
                Save Page Copy
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: NEWSLETTER SUBSCRIBERS */}
      {activeTab === "subscribers" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/50 p-5">
            <div>
              <h2 className="font-[family-name:var(--font-headline)] text-base font-bold text-[var(--fg)]">
                Newsletter Subscribers ({subscribers.length})
              </h2>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                Stored securely in Supabase. Export CSV to import into Substack/Buttondown, or send a BCC dispatch.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyEmails}
                disabled={subscribers.length === 0}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)] hover:border-[var(--accent)] disabled:opacity-40"
              >
                {copiedEmails ? "Copied! ✓" : "Copy Emails"}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={subscribers.length === 0}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)] hover:border-[var(--accent)] disabled:opacity-40"
              >
                Export CSV
              </button>
              {subscribers.length > 0 && (
                <a
                  href={`mailto:?bcc=${encodeURIComponent(
                    subscribers.map((s) => s.email).join(",")
                  )}&subject=${encodeURIComponent("New dispatch from AY.LAB")}`}
                  className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] hover:bg-[var(--accent-bright)]"
                >
                  Compose Email (BCC)
                </a>
              )}
            </div>
          </div>

          {subscribers.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] p-10 text-center text-xs text-[var(--fg-muted)]">
              No subscribers yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/30">
              {subscribers.map((sub) => (
                <div
                  key={sub.email}
                  className="flex items-center justify-between px-4 py-3 text-xs"
                >
                  <span className="font-[family-name:var(--font-mono)] text-[var(--fg)]">
                    {sub.email}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                    {new Date(sub.subscribedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SECURITY / CHANGE PASSWORD */}
      {activeTab === "security" && (
        <div className="max-w-md rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/40 p-6">
          <h2 className="font-[family-name:var(--font-headline)] text-lg font-bold text-[var(--fg)]">
            Change Account Password
          </h2>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Updates your Supabase login password for{" "}
            <span className="font-[family-name:var(--font-mono)] text-[var(--fg)]">
              {userEmail || "your admin account"}
            </span>
            .
          </p>

          <form onSubmit={handleChangePassword} className="mt-5 space-y-3">
            <div>
              <label className="block text-xs text-[var(--fg-muted)]">
                New Password (min 6 chars)
              </label>
              <input
                type="password"
                required
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--fg-muted)]">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            {passMsg && (
              <p
                className={`text-xs ${
                  passMsg.type === "ok"
                    ? "text-[var(--accent-bright)]"
                    : "text-rose-500"
                }`}
              >
                {passMsg.text}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-[var(--accent)] py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] hover:bg-[var(--accent-bright)]"
            >
              Update Password
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function PasswordGate() {
  const { login } = useAdminAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Invalid credentials.");
    }
  };

  return (
    <div className="flex min-h-[65vh] items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--bg-raised)] p-8 shadow-xl">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-bright)]">
            🔒
          </div>
          <h1 className="mt-4 font-[family-name:var(--font-headline)] text-2xl font-bold text-[var(--fg)]">
            Studio Sign In
          </h1>
          <p className="mt-2 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)]">
            Sign in with your Supabase admin account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <input
            type="email"
            autoFocus
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="Admin email"
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg)] placeholder-[var(--fg-muted)] outline-none transition-colors focus:border-[var(--accent)]"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(null);
            }}
            placeholder="Password"
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] placeholder-[var(--fg-muted)] outline-none transition-colors focus:border-[var(--accent)]"
          />
          {error && (
            <p className="font-[family-name:var(--font-body)] text-xs text-rose-500">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[var(--accent)] py-2.5 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] transition-colors hover:bg-[var(--accent-bright)] disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Unlock Studio"}
          </button>
        </form>
      </div>
    </div>
  );
}

function AdminGate() {
  const { isAuthenticated } = useAdminAuth();
  return isAuthenticated ? <AdminDashboard /> : <PasswordGate />;
}

export default function AdminPage() {
  return (
    <AdminAuthProvider>
      <AdminGate />
    </AdminAuthProvider>
  );
}
