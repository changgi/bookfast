import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BOOKS,
  COIN_PRICE,
  PREVIEW_PAGES,
  booksByCategory,
  catalogStats,
  categories,
  downloadFileName,
  editionFile,
  featuredBook,
  getBook,
  getEdition,
  isEditionFormat,
  rankedBooks,
  relatedBooks,
  searchBooks,
} from "@/lib/catalog";

const ROOT = process.cwd();

describe("catalog", () => {
  it("has 16 works / 28 editions with unique ids", () => {
    expect(BOOKS.length).toBe(16);
    expect(new Set(BOOKS.map((b) => b.id)).size).toBe(16);
    expect(BOOKS.flatMap((b) => b.editions).length).toBe(28);
    expect(catalogStats()).toMatchObject({ books: 16, editions: 28, languages: 2 });
    expect(catalogStats().pages).toBeGreaterThan(2000);
  });

  it("every work has a Korean edition; 12 works also have English", () => {
    for (const b of BOOKS) expect(b.editions.some((e) => e.lang === "ko")).toBe(true);
    expect(BOOKS.filter((b) => b.editions.some((e) => e.lang === "en")).length).toBe(12);
  });

  it("ids and numbers are unique; shelf is newest first (13–16, then 01–12)", () => {
    const ranked = rankedBooks();
    expect(ranked.map((b) => b.no)).toEqual([
      "13",
      "14",
      "15",
      "16",
      ...Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")),
    ]);
    expect(new Set(ranked.map((b) => b.id)).size).toBe(16);
    expect(featuredBook().id).toBe("13-shipfast-4-platforms");
  });

  it("every book costs COIN_PRICE (50) and is locked by default", () => {
    expect(COIN_PRICE).toBe(50);
    expect(BOOKS.every((b) => b.coinPrice === COIN_PRICE && b.free === false)).toBe(true);
  });

  it("each edition keeps EPUB/PDF sizes under the 4.5 MB serverless response limit", () => {
    for (const b of BOOKS) {
      expect(b.id).toMatch(/^\d{2}-[a-z0-9-]+$/);
      expect(b.title.length).toBeGreaterThan(0);
      expect(b.description.length).toBeGreaterThan(30);
      expect(b.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(b.cover).toBe(`/covers/${b.id}.jpg`);
      for (const e of b.editions) {
        expect(e.pages).toBeGreaterThan(30);
        expect(e.previewPages).toBeLessThanOrEqual(PREVIEW_PAGES);
        expect(e.preview).toBe(`/previews/${b.id}-${e.lang}-sample.pdf`);
        expect(e.epub.path).toBe(`${b.id}-${e.lang}.epub`);
        expect(e.pdf.path).toBe(`${b.id}-${e.lang}.pdf`);
        expect(e.epub.bytes).toBeGreaterThan(10_000);
        expect(e.pdf.bytes).toBeGreaterThan(10_000);
        expect(e.epub.bytes).toBeLessThan(4_500_000);
        expect(e.pdf.bytes).toBeLessThan(4_500_000);
        expect(e.excerpt.length).toBeGreaterThan(80);
        expect(e.sample.length).toBeGreaterThan(80);
        expect(e.toc.length).toBeGreaterThan(3);
        expect(e.toc.every((t) => t.trim().length > 0)).toBe(true);
      }
    }
  });

  it("cover, private edition and preview files exist on disk with the catalogued byte size", () => {
    for (const b of BOOKS) {
      expect(fs.existsSync(path.join(ROOT, "public", b.cover.replace(/^\//, "")))).toBe(true);
      for (const e of b.editions) {
        const epub = path.join(ROOT, "private-books", e.epub.path);
        const pdf = path.join(ROOT, "private-books", e.pdf.path);
        const preview = path.join(ROOT, "public", e.preview.replace(/^\//, ""));
        expect(fs.statSync(epub).size).toBe(e.epub.bytes);
        expect(fs.statSync(pdf).size).toBe(e.pdf.bytes);
        expect(fs.statSync(preview).size).toBe(e.previewBytes);
      }
    }
  });

  it("private-books is not publicly served (not under public/)", () => {
    expect(fs.existsSync(path.join(ROOT, "public", "private-books"))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, "private-books"))).toBe(true);
  });

  it("every book has a 1200×630 OG image and the site default og.jpg exists", () => {
    expect(fs.existsSync(path.join(ROOT, "public", "og.jpg"))).toBe(true);
    for (const b of BOOKS) {
      expect(fs.statSync(path.join(ROOT, "public", "og", "books", `${b.id}.jpg`)).size).toBeGreaterThan(20_000);
    }
  });

  it("categories cover all books with 6 groups", () => {
    const cats = categories();
    expect(cats.length).toBe(6);
    expect(cats.reduce((n, c) => n + c.count, 0)).toBe(16);
    expect(booksByCategory("benchmark").length).toBe(3);
    expect(booksByCategory("literature").length).toBe(2);
    expect(booksByCategory("ai-cloud").length).toBe(4);
    expect(booksByCategory("dev").length).toBe(4);
  });

  it("lookup helpers", () => {
    expect(getBook("01-aim-mv-production")?.title).toContain("뮤직비디오");
    expect(getBook("nope")).toBeUndefined();
    expect(getEdition(getBook("01-aim-mv-production")!, "en")?.pages).toBe(99);
    expect(getEdition(getBook("06-vibe-coding")!, "en")).toBeUndefined();
    expect(relatedBooks(getBook("02-shipfast-3way")!).length).toBe(4);
    expect(relatedBooks(getBook("02-shipfast-3way")!)[0].category).toBe("benchmark");
    expect(searchBooks("Rust").length).toBeGreaterThan(0);
    expect(searchBooks("압화").length).toBeGreaterThan(0);
    expect(getBook("15-ai-media-studio-602")?.title).toContain("602곡");
    expect(searchBooks("에이전트").length).toBeGreaterThan(0);
    expect(searchBooks("").length).toBe(16);
    expect(searchBooks("zzzz-no-match")).toEqual([]);
  });

  it("edition files and download names", () => {
    const book = getBook("01-aim-mv-production")!;
    const ko = getEdition(book, "ko")!;
    expect(editionFile(ko, "epub")).toBe(ko.epub);
    expect(editionFile(ko, "pdf")).toBe(ko.pdf);
    expect(isEditionFormat("epub")).toBe(true);
    expect(isEditionFormat("pdf")).toBe(true);
    expect(isEditionFormat("mobi")).toBe(false);
    expect(downloadFileName(book, ko, "epub")).toBe("01 한 곡당 90크레딧, 뮤직비디오 25편 (국문).epub");
    const en = getEdition(book, "en")!;
    expect(downloadFileName(book, en, "pdf")).toBe("01 90 Credits a Song 25 Signature Music Videos (English).pdf");
  });
});
