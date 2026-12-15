"use client";

import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { BookItem, DEFAULT_BOOKS } from "@/lib/books-client";

export default function AdminBooksTab() {
  const [dbBooks, setDbBooks] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // Add / Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [status, setStatus] = useState<BookItem["status"]>("reading");
  const [note, setNote] = useState("");
  const [coverUrl, setCoverUrl] = useState("");

  const fetchBooks = async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("books")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) {
      setDbBooks(
        data.map((r) => ({
          id: r.id,
          title: r.title,
          author: r.author,
          status: r.status,
          note: r.note || "",
          coverUrl: r.cover_url || "",
        }))
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setAuthor("");
    setStatus("reading");
    setNote("");
    setCoverUrl("");
  };

  const handleSeedDefaults = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setSaving(true);
    setMsg(null);
    const rows = DEFAULT_BOOKS.map((b) => ({
      title: b.title,
      author: b.author,
      status: b.status,
      note: b.note,
      cover_url: b.coverUrl || "",
    }));
    const { error } = await supabase.from("books").insert(rows);
    if (error) {
      setMsg(`Import failed: ${error.message}`);
    } else {
      await fetchBooks();
      setMsg(`Imported ${rows.length} books into Supabase.`);
    }
    setSaving(false);
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) return;
    if (!title.trim() || !author.trim()) return;

    setSaving(true);
    setMsg(null);

    const payload = {
      title: title.trim(),
      author: author.trim(),
      status,
      note: note.trim(),
      cover_url: coverUrl.trim(),
      updated_at: new Date().toISOString(),
    };

    const { error } = editingId
      ? await supabase.from("books").update(payload).eq("id", editingId)
      : await supabase.from("books").insert([payload]);

    if (error) {
      setMsg(`Save failed: ${error.message}`);
      setSaving(false);
      return;
    }

    await fetchBooks();
    resetForm();
    setSaving(false);
    setMsg("Bookshelf updated ✓");
  };

  const handleDelete = async (id?: string, bookTitle?: string) => {
    if (!id || !isSupabaseConfigured || !supabase) return;
    if (!confirm(`Remove "${bookTitle}" from bookshelf?`)) return;
    const { error } = await supabase.from("books").delete().eq("id", id);
    if (!error) {
      setDbBooks((prev) => prev.filter((b) => b.id !== id));
    }
  };

  return (
    <div className="space-y-8">
      {/* Header / Seed */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/50 p-5">
        <div>
          <h2 className="font-[family-name:var(--font-headline)] text-base font-bold text-[var(--fg)]">
            Bookshelf ({dbBooks.length > 0 ? dbBooks.length : DEFAULT_BOOKS.length})
          </h2>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            {dbBooks.length > 0
              ? "Synced with Supabase — add, edit, or delete books below."
              : "Add your first book below, or import the starter list to edit/delete it."}
          </p>
          {msg && (
            <p className="mt-2 text-xs text-[var(--accent-bright)]">{msg}</p>
          )}
        </div>
        {dbBooks.length === 0 && isSupabaseConfigured && (
          <button
            type="button"
            onClick={handleSeedDefaults}
            disabled={saving}
            className="rounded-lg border border-[var(--accent)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#F6F3EE]"
          >
            Import Starter Books ({DEFAULT_BOOKS.length})
          </button>
        )}
      </div>

      {/* Add / Edit Book Form */}
      <form
        onSubmit={handleSaveBook}
        className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/40 p-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-[family-name:var(--font-headline)] text-sm font-bold text-[var(--fg)]">
            {editingId ? "Edit Book" : "Add a Book"}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs text-[var(--fg-muted)]">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Book title"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--fg-muted)]">Author</label>
            <input
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author name"
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--fg-muted)]">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as BookItem["status"])}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            >
              <option value="reading">Currently Reading</option>
              <option value="read">Completed</option>
              <option value="recommend">Recommended</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[var(--fg-muted)]">
            Personal Note / Review (optional)
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Your thoughts on this book..."
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <label className="block text-xs text-[var(--fg-muted)]">
            Cover Image URL (optional)
          </label>
          <input
            type="url"
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[var(--accent)] px-5 py-2 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] hover:bg-[var(--accent-bright)] disabled:opacity-50"
        >
          {saving ? "Saving..." : editingId ? "Update Book" : "+ Add Book"}
        </button>
      </form>

      {/* Books List */}
      {loading ? (
        <div className="py-6 text-center text-xs text-[var(--fg-muted)]">
          Loading bookshelf...
        </div>
      ) : dbBooks.length > 0 ? (
        <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-raised)]/30">
          {dbBooks.map((book) => (
            <div
              key={book.id}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--accent-bright)]">
                  {book.status === "reading"
                    ? "Currently Reading"
                    : book.status === "read"
                      ? "Completed"
                      : "Recommended"}
                </span>
                <h4 className="mt-1 font-[family-name:var(--font-headline)] text-sm font-bold text-[var(--fg)]">
                  {book.title}{" "}
                  <span className="font-normal text-[var(--fg-muted)]">
                    — {book.author}
                  </span>
                </h4>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(book.id || null);
                    setTitle(book.title);
                    setAuthor(book.author);
                    setStatus(book.status);
                    setNote(book.note);
                    setCoverUrl(book.coverUrl || "");
                  }}
                  className="rounded border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--accent-bright)] hover:border-[var(--accent)]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(book.id, book.title)}
                  className="rounded border border-[var(--border)] px-2 py-1 text-xs text-rose-400 hover:border-rose-400"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
