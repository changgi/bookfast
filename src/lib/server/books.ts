import path from "node:path";
import type { EditionFormat } from "@/lib/catalog";

/** Full EPUB/PDF edition (entitlement required). Never under public/. */
export function privateBookPath(bookId: string, lang: string, format: EditionFormat): string {
  return path.join(process.cwd(), "private-books", `${bookId}-${lang}.${format}`);
}

export function contentTypeFor(format: EditionFormat): string {
  return format === "epub" ? "application/epub+zip" : "application/pdf";
}

/** RFC 5987 Content-Disposition for a Korean file name + ASCII fallback. */
export function attachmentDisposition(asciiFallback: string, utf8Name: string): string {
  const safeAscii = asciiFallback.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'");
  return `attachment; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(utf8Name)}`;
}
