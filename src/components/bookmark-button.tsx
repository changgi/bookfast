"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BookmarkIcon } from "@/components/icons";

export function BookmarkButton({
  bookId,
  initial,
  signedIn,
}: {
  bookId: string;
  initial: boolean;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(`/books/${bookId}`)}`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId }),
      });
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as { bookmarked?: boolean } | null;
        if (typeof data?.bookmarked === "boolean") setOn(data.bookmarked);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={on}
      className={`btn-ghost btn-sm ${on ? "border-amber/40 text-amber" : ""}`}
    >
      <BookmarkIcon filled={on} className="h-4 w-4" />
      {busy ? "…" : on ? "찜함" : "찜하기"}
    </button>
  );
}
