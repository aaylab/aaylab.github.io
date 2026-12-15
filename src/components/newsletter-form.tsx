"use client";

import { useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export interface LocalSubscriber {
  email: string;
  subscribedAt: string;
}

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@")) {
      setStatus("error");
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    setStatus("submitting");
    setErrorMsg("");

    try {
      // 1. Save locally so it works immediately & offline
      const existing: LocalSubscriber[] = JSON.parse(
        localStorage.getItem("aylab_subscribers") || "[]"
      );
      if (!existing.some((s) => s.email === cleaned)) {
        existing.unshift({
          email: cleaned,
          subscribedAt: new Date().toISOString(),
        });
        localStorage.setItem("aylab_subscribers", JSON.stringify(existing));
      }

      // 2. Save to Supabase if configured
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from("subscribers")
          .upsert({ email: cleaned, is_active: true }, { onConflict: "email" });
        if (error) {
          console.warn("Supabase subscriber error:", error.message);
        }
      }

      // 3. Optional Buttondown integration for automated static-site email delivery
      const buttondownUser = process.env.NEXT_PUBLIC_BUTTONDOWN_USERNAME;
      if (buttondownUser) {
        const body = new URLSearchParams({ email: cleaned });
        await fetch(
          `https://buttondown.com/api/emails/embed-subscribe/${buttondownUser}`,
          {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: body.toString(),
          }
        );
      }

      setStatus("success");
      setEmail("");
      setTimeout(() => setStatus("idle"), 4000);
    } catch {
      setStatus("error");
      setErrorMsg("Could not save subscription. Please try again.");
    }
  };

  return (
    <div className="mt-6">
      {status === "success" ? (
        <p className="font-[family-name:var(--font-body)] text-xs font-medium text-[var(--accent-bright)]">
          Subscribed! You&apos;re on the dispatch list. ✓
        </p>
      ) : (
        <form
          className="flex flex-col gap-2.5 sm:flex-row"
          onSubmit={handleSubmit}
        >
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status === "error") setStatus("idle");
            }}
            placeholder="your@email.com"
            required
            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg-raised)] px-4 py-2.5 font-[family-name:var(--font-body)] text-xs text-[var(--fg)] placeholder-[var(--fg-muted)] outline-none transition-colors focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={status === "submitting"}
            className="rounded-lg bg-[var(--accent)] px-5 py-2.5 font-[family-name:var(--font-headline)] text-xs font-semibold text-[#F6F3EE] transition-colors hover:bg-[var(--accent-bright)] disabled:opacity-50"
          >
            {status === "submitting" ? "Joining..." : "Subscribe"}
          </button>
        </form>
      )}
      {status === "error" && errorMsg && (
        <p className="mt-2 font-[family-name:var(--font-body)] text-xs text-rose-500">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
