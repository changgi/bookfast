import type { Metadata } from "next";
import Link from "next/link";
import { BookCard } from "@/components/book-card";
import { SearchIcon } from "@/components/icons";
import { booksByCategory, catalogStats, categories, rankedBooks, searchBooks } from "@/lib/catalog";
import { getViewer } from "@/lib/server/viewer";

const stats = catalogStats();

export const metadata: Metadata = {
  title: "책장",
  description: `송창기의 저서 ${stats.books}종 ${stats.editions}판 — 분야별로 찾고, 목차와 미리보기 PDF로 먼저 읽어 보세요.`,
};

export default async function BooksPage({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string; q?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const category = typeof sp.category === "string" ? sp.category : "";
  const q = typeof sp.q === "string" ? sp.q : "";
  const viewer = await getViewer();
  const cats = categories();

  let list = category ? booksByCategory(category) : rankedBooks();
  if (q.trim()) list = searchBooks(q).filter((b) => !category || b.category === category);
  const activeCat = cats.find((c) => c.slug === category);

  return (
    <div className="space-y-10 py-2">
      <header>
        <p className="label text-amber">책장</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
          {activeCat ? activeCat.label : "송창기의 저서"}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-paper-dim">
          최신작부터 순서대로 놓았습니다. 표지를 누르면 목차·본문 맛보기·판본·다운로드를 볼 수 있어요. 모든 책의 첫 10쪽은
          미리보기 PDF로 무료입니다.
        </p>
      </header>

      <form action="/books" className="flex flex-wrap items-center gap-2">
        {category ? <input type="hidden" name="category" value={category} /> : null}
        <label htmlFor="q" className="sr-only">
          책 검색
        </label>
        <div className="relative min-w-0 flex-1 sm:max-w-md">
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-paper-muted" />
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="제목·분야·태그로 찾기 (예: Rust, 망분리, 압화)"
            className="w-full rounded-xl border border-white/15 bg-ink-900 py-2.5 pl-10 pr-4 text-sm text-paper placeholder:text-paper-muted focus:border-amber focus:outline-none"
          />
        </div>
        <button type="submit" className="btn-ghost btn-sm">
          찾기
        </button>
        {q ? (
          <Link href={category ? `/books?category=${encodeURIComponent(category)}` : "/books"} className="text-xs text-paper-muted underline underline-offset-4">
            검색 지우기
          </Link>
        ) : null}
      </form>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/books"
          className={`chip ${!category ? "border-amber/50 bg-amber/[0.12] text-amber" : ""}`}
        >
          전체 {rankedBooks().length}
        </Link>
        {cats.map((c) => (
          <Link
            key={c.slug}
            href={`/books?category=${encodeURIComponent(c.slug)}`}
            className={`chip ${category === c.slug ? "border-amber/50 bg-amber/[0.12] text-amber" : ""}`}
          >
            {c.label} {c.count}
          </Link>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="card p-8 text-center text-sm text-paper-dim">
          찾는 책이 없어요.{" "}
          <Link href="/books" className="font-semibold text-amber underline underline-offset-2">
            전체 책장 보기
          </Link>
        </div>
      ) : (
        <>
          <p className="text-xs text-paper-muted">
            {list.length}종{activeCat ? ` · ${activeCat.label}` : ""}
            {q.trim() ? ` · “${q.trim()}” 검색` : ""}
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((book, i) => (
              <BookCard key={book.id} book={book} access={viewer.access} index={i} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
