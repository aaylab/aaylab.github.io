"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { PROJECTS, ProjectItem } from "@/data/projects";
import {
  DbProject,
  dbRowToProjectItem,
  getProjectHref,
} from "@/lib/projects-client";
import WritingEditor from "@/components/writing-editor";

async function uploadProjectImage(file: File): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const ext = file.name.split(".").pop() || "png";
  const path = `projects/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(path, file, { upsert: false });
  if (error) return null;
  const { data } = supabase.storage.from("media").getPublicUrl(path);
  return data?.publicUrl || null;
}

export default function AdminProjectsTab() {
  const [dbProjects, setDbProjects] = useState<DbProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [isNew, setIsNew] = useState(true);
  const [year, setYear] = useState("2026");
  const [status, setStatus] = useState<ProjectItem["status"]>("Active");
  const [tags, setTags] = useState("");
  const [description, setDescription] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [fullStory, setFullStory] = useState("");

  const fetchProjects = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("projects")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (data) setDbProjects(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const startNew = () => {
    setIsNew(true);
    setTitle("");
    setSlug("");
    setYear("2026");
    setStatus("Active");
    setTags("");
    setDescription("");
    setCoverImage("");
    setLiveUrl("");
    setGithubUrl("https://github.com/PontentialProgrammer");
    setFullStory("");
    setMsg(null);
    setEditing(true);
  };

  const startEdit = (p: ProjectItem) => {
    setIsNew(false);
    setTitle(p.title);
    setSlug(p.slug);
    setYear(p.year);
    setStatus(p.status);
    setTags(p.tags.join(", "));
    setDescription(p.description);
    setCoverImage(p.coverImage || "");
    setLiveUrl(p.liveUrl || "");
    setGithubUrl(p.githubUrl || "");
    setFullStory(p.fullStory || "");
    setMsg(null);
    setEditing(true);
  };

  const handleSeedDefaults = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setSaving(true);
    setMsg(null);
    const rows = PROJECTS.map((p, idx) => ({
      slug: p.slug,
      title: p.title,
      description: p.description,
      full_story: p.fullStory,
      tags: p.tags,
      cover_image: p.coverImage || "",
      live_url: p.liveUrl || "",
      github_url: p.githubUrl || "",
      year: p.year,
      status: p.status,
      sort_order: idx,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from("projects")
      .upsert(rows, { onConflict: "slug", ignoreDuplicates: true });
    if (error) {
      setMsg(`Import failed: ${error.message}`);
    } else {
      await fetchProjects();
      setMsg(`Imported ${rows.length} projects into Supabase.`);
    }
    setSaving(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) return;
    if (!title.trim() || !slug.trim()) {
      setMsg("Title and slug are required.");
      return;
    }

    setSaving(true);
    setMsg(null);

    const payload = {
      slug: slug.trim(),
      title: title.trim(),
      description: description.trim(),
      full_story: fullStory,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      cover_image: coverImage.trim(),
      live_url: liveUrl.trim(),
      github_url: githubUrl.trim(),
      year: year.trim() || "2026",
      status,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("projects")
      .upsert([payload], { onConflict: "slug" });

    if (error) {
      setMsg(`Save failed: ${error.message}`);
      setSaving(false);
      return;
    }

    await fetchProjects();
    setSaving(false);
    setEditing(false);
    setMsg(`Saved "${title.trim()}" ✓`);
  };

  const handleDelete = async (targetSlug: string, targetTitle: string) => {
    if (!isSupabaseConfigured || !supabase) return;
    if (!confirm(`Delete project "${targetTitle}"?`)) return;
    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("slug", targetSlug);
    if (!error) {
      setDbProjects((prev) => prev.filter((p) => p.slug !== targetSlug));
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    const url = await uploadProjectImage(file);
    if (url) {
      setCoverImage(url);
    } else {
      setMsg("Cover upload failed — check Supabase storage 'media' bucket policies.");
    }
    setUploadingCover(false);
    e.target.value = "";
  };

  const displayProjects =
    dbProjects.length > 0
      ? dbProjects.map((r) => dbRowToProjectItem(r))
      : PROJECTS.map((p) => ({ ...p, fromDb: false }));

  if (editing) {
    return (
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            ← Back to Projects
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] hover:bg-[var(--accent-bright)] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Project"}
          </button>
        </div>

        {msg && (
          <p className="rounded-lg border border-[var(--border)] bg-[var(--bg-raised)] px-4 py-2.5 text-xs text-rose-400">
            {msg}
          </p>
        )}

        <div className="grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/40 p-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-[var(--fg-muted)]">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (isNew) {
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^\w\s-]/g, "")
                      .replace(/\s+/g, "-")
                      .replace(/^-+|-+$/g, "")
                  );
                }
              }}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--fg-muted)]">URL Slug</label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--fg-muted)]">Year</label>
            <input
              type="text"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--fg-muted)]">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectItem["status"])}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            >
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Research">Research</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[var(--fg-muted)]">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Python, PyTorch, ROS, MuJoCo"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[var(--fg-muted)]">
              Short Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--fg-muted)]">Live URL (optional)</label>
            <input
              type="url"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--fg-muted)]">GitHub URL (optional)</label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[var(--fg-muted)]">
              Cover / Thumbnail Picture
            </label>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                placeholder="Paste image URL or upload →"
                className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
              <label className="cursor-pointer rounded-lg border border-[var(--accent)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#F6F3EE]">
                {uploadingCover ? "Uploading..." : "Upload Picture"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
              </label>
            </div>
            {coverImage && (
              <img
                src={coverImage}
                alt="Cover preview"
                className="mt-3 max-h-48 rounded-lg border border-[var(--border)] object-cover"
              />
            )}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-[var(--fg-muted)]">
            Project Story &amp; Screenshots (use + Image in toolbar to add pictures inside the case study)
          </label>
          <WritingEditor
            content={fullStory}
            onChange={setFullStory}
            placeholder="Write the project story, architecture, and drop screenshots here..."
          />
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/50 p-5">
        <div>
          <h2 className="font-[family-name:var(--font-headline)] text-base font-bold text-[var(--fg)]">
            Projects ({displayProjects.length})
          </h2>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            {dbProjects.length > 0
              ? "Projects are live in Supabase — add, edit text/pictures, or delete any project."
              : "Import your default projects into Supabase once to edit or delete them."}
          </p>
          {msg && (
            <p className="mt-2 text-xs text-[var(--accent-bright)]">{msg}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {dbProjects.length === 0 && isSupabaseConfigured && (
            <button
              type="button"
              onClick={handleSeedDefaults}
              disabled={saving}
              className="rounded-lg border border-[var(--accent)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#F6F3EE]"
            >
              Import {PROJECTS.length} Projects to DB
            </button>
          )}
          <button
            type="button"
            onClick={startNew}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] hover:bg-[var(--accent-bright)]"
          >
            + Add Project
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-[var(--fg-muted)]">
          Loading projects...
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/30">
          {displayProjects.map((project) => (
            <div
              key={project.slug}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--accent-bright)]">
                    {project.status}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
                    {project.year}
                  </span>
                </div>
                <h3 className="mt-1 font-[family-name:var(--font-headline)] text-base font-bold text-[var(--fg)]">
                  {project.title}
                </h3>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href={getProjectHref(project)}
                  target="_blank"
                  className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  View live ↗
                </Link>
                <button
                  type="button"
                  onClick={() => startEdit(project)}
                  className="rounded border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--accent-bright)] hover:border-[var(--accent)]"
                >
                  Edit
                </button>
                {project.fromDb && (
                  <button
                    type="button"
                    onClick={() => handleDelete(project.slug, project.title)}
                    className="rounded border border-[var(--border)] px-2 py-1 text-xs text-rose-400 hover:border-rose-400"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
