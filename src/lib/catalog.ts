import raw from "@/data/catalog.json";

export type EditionFormat = "epub" | "pdf";

export type EditionFile = { path: string; bytes: number };

export type Edition = {
  lang: "ko" | "en";
  label: string;
  title: string;
  subtitle: string;
  pages: number;
  format: string;
  epub: EditionFile;
  pdf: EditionFile;
  preview: string;
  previewBytes: number;
  previewPages: number;
  excerpt: string;
  /** Opening of Chapter 1 for the free sample section on the book page. */
  sample: string;
  /** Top-level table of contents (chapter titles) from the EPUB 3 nav. */
  toc: string[];
};

export type Book = {
  id: string;
  no: string;
  title: string;
  subtitle: string;
  titleEn: string;
  subtitleEn: string;
  category: string;
  categoryLabel: string;
  tags: string[];
  description: string;
  publishedAt: string;
  accent: string;
  free: boolean;
  coinPrice: number;
  featured: boolean;
  cover: string;
  editions: Edition[];
};

export type Category = { slug: string; label: string; count: number };

type Catalog = {
  site: string;
  author: string;
  coinPrice: number;
  previewPages: number;
  generatedAt: string;
  books: Book[];
};

const catalog = raw as unknown as Catalog;

export const BOOKS: readonly Book[] = catalog.books;
export const COIN_PRICE: number = catalog.coinPrice;
export const PREVIEW_PAGES: number = catalog.previewPages;

const bookById = new Map<string, Book>(BOOKS.map((b) => [b.id, b]));

export function getBook(id: string): Book | undefined {
  return bookById.get(id);
}

/** Shelf order — newest first (publishedAt desc), then catalogue number. */
export function rankedBooks(): Book[] {
  return [...BOOKS].sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.no.localeCompare(b.no),
  );
}

export function featuredBook(): Book {
  return rankedBooks().find((b) => b.featured) ?? rankedBooks()[0];
}

export function booksByCategory(slug: string): Book[] {
  return rankedBooks().filter((b) => b.category === slug);
}

export function categories(): Category[] {
  const out: Category[] = [];
  for (const b of rankedBooks()) {
    const found = out.find((c) => c.slug === b.category);
    if (found) found.count += 1;
    else out.push({ slug: b.category, label: b.categoryLabel, count: 1 });
  }
  return out;
}

export function searchBooks(query: string): Book[] {
  const q = query.trim().toLowerCase();
  if (!q) return rankedBooks();
  return rankedBooks().filter((b) =>
    [b.title, b.subtitle, b.titleEn, b.subtitleEn, b.description, b.categoryLabel, ...b.tags]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );
}

/** Related titles in the same category (never the book itself). */
export function relatedBooks(book: Book, limit = 4): Book[] {
  const same = rankedBooks().filter((b) => b.id !== book.id && b.category === book.category);
  const rest = rankedBooks().filter((b) => b.id !== book.id && b.category !== book.category);
  return [...same, ...rest].slice(0, limit);
}

export function getEdition(book: Book, lang: string): Edition | undefined {
  return book.editions.find((e) => e.lang === lang);
}

export function editionId(book: Book, edition: Edition): string {
  return `${book.id}-${edition.lang}`;
}

export type CatalogStats = { books: number; editions: number; pages: number; languages: number };

export function catalogStats(): CatalogStats {
  const editions = BOOKS.flatMap((b) => b.editions);
  return {
    books: BOOKS.length,
    editions: editions.length,
    pages: editions.reduce((n, e) => n + e.pages, 0),
    languages: new Set(editions.map((e) => e.lang)).size,
  };
}

/** Download filename in the Content-Disposition header, e.g. "01 한 곡당 90크레딧 … (국문).epub". */
export function downloadFileName(book: Book, edition: Edition, format: EditionFormat): string {
  const safeTitle = edition.title.replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim();
  return `${book.no} ${safeTitle} (${edition.label}).${format}`;
}

export function editionFile(edition: Edition, format: EditionFormat): EditionFile {
  return format === "epub" ? edition.epub : edition.pdf;
}

export function isEditionFormat(value: string): value is EditionFormat {
  return value === "epub" || value === "pdf";
}
