import Link from "next/link";
import { BookBadge } from "@/components/book-badge";
import type { Book } from "@/lib/catalog";
import type { EntitlementAccess } from "@/lib/entitlement";
import { formatPages } from "@/lib/format";

export function BookCard({
  book,
  access,
  index = 0,
}: {
  book: Book;
  access: EntitlementAccess;
  index?: number;
}) {
  const langLabels = book.editions.map((e) => (e.lang === "ko" ? "국문" : "EN")).join(" · ");
  const koEdition = book.editions.find((e) => e.lang === "ko") ?? book.editions[0];

  return (
    <Link
      href={`/books/${book.id}`}
      className="card group flex flex-col overflow-hidden transition-colors hover:border-amber/40"
    >
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={book.cover}
          alt={`${book.title} 표지`}
          loading={index < 4 ? "eager" : "lazy"}
          className="aspect-[2/3] w-full object-cover"
          style={{ backgroundColor: book.accent }}
        />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-ink-900/85 px-2.5 py-1 text-[11px] font-medium text-paper-dim backdrop-blur">
          {book.categoryLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <p className="font-mono text-[11px] text-amber">No.{book.no}</p>
        <h3 className="mt-1 line-clamp-2 font-display text-[16px] font-bold leading-snug text-paper group-hover:underline">
          {book.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-paper-muted">{book.subtitle}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <BookBadge book={book} access={access} />
          <span className="text-[11px] text-paper-muted">
            {langLabels} · {formatPages(koEdition.pages)}
          </span>
        </div>
      </div>
    </Link>
  );
}
