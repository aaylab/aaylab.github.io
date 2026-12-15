"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import ImageExtension from "@tiptap/extension-image";
import { useEffect, useRef, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

interface WritingEditorProps {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

async function fileToOptimizedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const maxWidth = 1400;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(mime, 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

async function uploadOrEncodeImage(file: File): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    try {
      const ext = file.name.split(".").pop() || "png";
      const filePath = `writings/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from("media")
        .upload(filePath, file, { upsert: false });
      if (!error) {
        const { data } = supabase.storage.from("media").getPublicUrl(filePath);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch {
      // fall through to optimized data URL
    }
  }
  return fileToOptimizedDataUrl(file);
}

export default function WritingEditor({
  content,
  onChange,
  placeholder = "Start drafting your piece... speak your truth.",
}: WritingEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showImageUrlInput, setShowImageUrlInput] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3, 4],
        },
      }),
      ImageExtension.configure({
        HTMLAttributes: {
          class: "rounded-xl border border-[var(--border)] max-w-full h-auto my-6 mx-auto block",
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class:
          "prose focus:outline-none min-h-[450px] max-w-none text-[var(--fg)] font-[family-name:var(--font-body)] text-base leading-relaxed",
      },
      handleDrop(view, event) {
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        const imageFile = Array.from(files).find((f) => f.type.startsWith("image/"));
        if (!imageFile) return false;
        event.preventDefault();
        setUploadingImage(true);
        uploadOrEncodeImage(imageFile)
          .then((src) => {
            const { schema } = view.state;
            const node = schema.nodes.image?.create({ src, alt: imageFile.name });
            if (node) {
              const tr = view.state.tr.replaceSelectionWith(node);
              view.dispatch(tr);
            }
          })
          .finally(() => setUploadingImage(false));
        return true;
      },
      handlePaste(view, event) {
        const items = event.clipboardData?.items;
        if (!items) return false;
        const imageItem = Array.from(items).find((i) => i.type.startsWith("image/"));
        if (!imageItem) return false;
        const file = imageItem.getAsFile();
        if (!file) return false;
        event.preventDefault();
        setUploadingImage(true);
        uploadOrEncodeImage(file)
          .then((src) => {
            const { schema } = view.state;
            const node = schema.nodes.image?.create({ src, alt: "Pasted image" });
            if (node) {
              const tr = view.state.tr.replaceSelectionWith(node);
              view.dispatch(tr);
            }
          })
          .finally(() => setUploadingImage(false));
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    immediatelyRender: false,
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!editor) {
    return null;
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const src = await uploadOrEncodeImage(file);
      editor.chain().focus().setImage({ src, alt: file.name }).run();
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleInsertUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = imageUrl.trim();
    if (!trimmed) return;
    editor.chain().focus().setImage({ src: trimmed }).run();
    setImageUrl("");
    setShowImageUrlInput(false);
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-raised)] transition-all">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Editorial Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border)] px-4 py-2.5">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-headline)] text-xs font-semibold transition-colors ${
            editor.isActive("bold")
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Bold"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-body)] text-xs italic transition-colors ${
            editor.isActive("italic")
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Italic"
        >
          I
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-body)] text-xs line-through transition-colors ${
            editor.isActive("strike")
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Strikethrough"
        >
          S
        </button>

        <div className="mx-1 h-4 w-px bg-[var(--border)]" />

        <button
          type="button"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-headline)] text-xs font-semibold transition-colors ${
            editor.isActive("heading", { level: 2 })
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Heading 2"
        >
          H2
        </button>
        <button
          type="button"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-headline)] text-xs font-semibold transition-colors ${
            editor.isActive("heading", { level: 3 })
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Heading 3"
        >
          H3
        </button>

        <div className="mx-1 h-4 w-px bg-[var(--border)]" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-body)] text-xs transition-colors ${
            editor.isActive("bulletList")
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Bullet List"
        >
          • List
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-body)] text-xs transition-colors ${
            editor.isActive("orderedList")
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Numbered List"
        >
          1. List
        </button>

        <div className="mx-1 h-4 w-px bg-[var(--border)]" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-body)] text-xs transition-colors ${
            editor.isActive("blockquote")
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Quote"
        >
          &ldquo; Quote
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs transition-colors ${
            editor.isActive("codeBlock")
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Code Block"
        >
          &lt;/&gt; Code
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className="rounded px-2.5 py-1 font-[family-name:var(--font-body)] text-xs text-[var(--fg-muted)] transition-colors hover:bg-[var(--border)] hover:text-[var(--fg)]"
          title="Divider Line"
        >
          — Rule
        </button>

        <div className="mx-1 h-4 w-px bg-[var(--border)]" />

        {/* Image Upload & URL Controls */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingImage}
          className="rounded px-2.5 py-1 font-[family-name:var(--font-body)] text-xs text-[var(--accent)] transition-colors hover:bg-[var(--border)] disabled:opacity-50"
          title="Upload image from device (or drag/paste)"
        >
          {uploadingImage ? "Uploading..." : "+ Image"}
        </button>
        <button
          type="button"
          onClick={() => setShowImageUrlInput((v) => !v)}
          className={`rounded px-2.5 py-1 font-[family-name:var(--font-body)] text-xs transition-colors ${
            showImageUrlInput
              ? "bg-[var(--accent)] text-[#F6F3EE]"
              : "text-[var(--fg-muted)] hover:bg-[var(--border)] hover:text-[var(--fg)]"
          }`}
          title="Insert image by URL"
        >
          Image URL
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="rounded px-2 py-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] disabled:opacity-30"
            title="Undo"
          >
            ↩
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="rounded px-2 py-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] disabled:opacity-30"
            title="Redo"
          >
            ↪
          </button>
        </div>
      </div>

      {/* Image URL Bar */}
      {showImageUrlInput && (
        <form
          onSubmit={handleInsertUrl}
          className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--bg)]/60 px-4 py-2"
        >
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://... or /images/substack/..."
            required
            className="flex-1 rounded border border-[var(--border)] bg-[var(--bg)] px-3 py-1 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            className="rounded bg-[var(--accent)] px-3 py-1 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE]"
          >
            Insert
          </button>
        </form>
      )}

      {/* Editor Content Area */}
      <div className="p-6 md:p-8">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
