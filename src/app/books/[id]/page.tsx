import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookBadge } from "@/components/book-badge";
import { BookCard } from "@/components/book-card";
import { BookmarkButton } from "@/components/bookmark-button";
import { CheckIcon, DownloadIcon, EyeIcon, LockIcon } from "@/components/icons";
import { UnlockButton } from "@/components/unlock-button";
import {
  BOOKS,
  downloadFileName,
  getBook,
  relatedBooks,
} from "@/lib/catalog";
import { bookLockState } from "@/lib/entitlement";
import { formatBytes, formatKstDate, formatPages } from "@/lib/format";
import { getBookmarks } from "@/lib/server/wallet";
import { getViewer } from "@/lib/server/viewer";

export function generateStaticParams() {
  return BOOKS.map((b) => ({ id: b.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const book = getBook(id);
  if (!book) return { title: "책을 찾을 수 없어요" };
  const desc = book.description.slice(0, 150);
  const ogImage = `/og/books/${book.id}.jpg`;
  return {
    title: `${book.title} — ${book.subtitle}`,
    description: desc,
    alternates: { canonical: `/books/${book.id}` },
    openGraph: {
      title: `${book.title} — 송창기`,
      description: desc,
      url: `/books/${book.id}`,
      type: "article",
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${book.title} — ${book.subtitle}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${book.title} — 송창기`,
      description: desc,
      images: [ogImage],
    },
  };
}

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = getBook(id);
  if (!book) notFound();

  const viewer = await getViewer();
  const state = bookLockState(book, viewer.access);
  const entitled = state !== "locked";
  const related = relatedBooks(book, 4);
  const bookmarks = viewer.userId ? await getBookmarks(viewer.userId) : [];
  const bookmarked = bookmarks.some((b) => b.book_id === book.id);
  const koEdition = book.editions.find((e) => e.lang === "ko") ?? book.editions[0];
  const enEdition = book.editions.find((e) => e.lang === "en");

  return (
    <div className="space-y-14 py-2">
      <nav className="text-xs text-paper-muted" aria-label="위치">
        <Link href="/books" className="hover:text-paper">
          책장
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/books?category=${encodeURIComponent(book.category)}`} className="hover:text-paper">
          {book.categoryLabel}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-paper-dim">{book.title}</span>
      </nav>

      <section className="grid gap-8 md:grid-cols-[minmax(0,320px)_1fr] md:items-start">
        <div className="relative mx-auto w-full max-w-[320px] md:mx-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={book.cover}
            alt={`${book.title} 표지`}
            className="aspect-[2/3] w-full rounded-2xl object-cover shadow-2xl shadow-black/60"
            style={{ backgroundColor: book.accent }}
          />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <BookBadge book={book} access={viewer.access} />
            <span className="chip">{book.categoryLabel}</span>
            {book.editions.map((e) => (
              <span key={e.lang} className="chip">
                {e.label} {formatPages(e.pages)}
              </span>
            ))}
            <span className="chip">{formatKstDate(book.publishedAt)}</span>
          </div>

          <h1 className="mt-3 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            {book.title}
          </h1>
          <p className="mt-2 text-base text-paper-dim">{book.subtitle}</p>
          <p className="mt-2 text-sm text-paper-muted">
            송창기 <span className="mx-1">·</span> No.{book.no} <span className="mx-1">·</span> EPUB + PDF
          </p>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-paper-dim">{book.description}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {entitled ? (
              <>
                {viewer.signedIn ? (
                  <>
                    {book.editions.map((e) => (
                      <a
                        key={`${e.lang}-epub`}
                        href={`/api/download/${book.id}?lang=${e.lang}&format=epub`}
                        className="btn-gold"
                        download={downloadFileName(book, e, "epub")}
                      >
                        <DownloadIcon className="h-4 w-4" />
                        {e.label} EPUB 다운로드
                      </a>
                    ))}
                  </>
                ) : (
                  <Link
                    href={`/login?next=${encodeURIComponent(`/books/${book.id}`)}`}
                    className="btn-gold"
                  >
                    <DownloadIcon className="h-4 w-4" />
                    로그인하고 다운로드
                  </Link>
                )}
              </>
            ) : (
              <>
                <UnlockButton bookId={book.id} coinPrice={book.coinPrice} signedIn={viewer.signedIn} />
                <Link href="/pricing" className="btn-ghost">
                  무제한 패스 보기
                </Link>
              </>
            )}
            <BookmarkButton bookId={book.id} initial={bookmarked} signedIn={viewer.signedIn} />
          </div>

          <div className="mt-4 text-xs leading-relaxed text-paper-muted">
            {entitled ? (
              <p className="flex items-start gap-1.5">
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-moss" />
                {state === "pass"
                  ? "무제한 패스 이용 중 — 이 책의 모든 판본(EPUB·PDF)을 내려받을 수 있어요."
                  : state === "free"
                    ? "무료 공개 도서입니다. 모든 판본을 내려받을 수 있어요."
                    : "잠금 해제된 책입니다. 국문·영문 판본의 전체 EPUB·PDF를 내려받을 수 있어요."}
              </p>
            ) : (
              <p className="flex items-start gap-1.5">
                <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                미리보기 PDF {koEdition.previewPages}쪽은 무료입니다. {book.coinPrice}코인으로 잠금 해제하거나{" "}
                <Link href="/pricing" className="font-semibold text-amber underline underline-offset-2">
                  무제한 패스
                </Link>
                로 전체 EPUB·PDF를 내려받을 수 있어요.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Editions */}
      <section aria-labelledby="editions-heading">
        <p className="label text-amber">판본</p>
        <h2 id="editions-heading" className="mt-1 mb-4 font-display text-2xl font-bold">
          판본과 다운로드
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {book.editions.map((e) => (
            <div key={e.lang} className="card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip border-amber/30 bg-amber/[0.08] text-amber">{e.label}</span>
                <span className="chip">{e.format}</span>
                <span className="chip">{formatPages(e.pages)}</span>
              </div>
              <p className="mt-3 font-display text-xl font-bold text-paper">{e.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-paper-muted">{e.subtitle}</p>
              <p className="mt-3 text-[11px] text-paper-muted">
                EPUB {formatBytes(e.epub.bytes)} · PDF {formatBytes(e.pdf.bytes)} · 미리보기 {e.previewPages}쪽 (
                {formatBytes(e.previewBytes)})
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a
                  href={e.preview}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost btn-sm"
                >
                  <EyeIcon className="h-3.5 w-3.5" />
                  미리보기 PDF ({e.previewPages}쪽) 무료
                </a>
                {entitled && viewer.signedIn ? (
                  <>
                    <a
                      href={`/api/download/${book.id}?lang=${e.lang}&format=epub`}
                      className="btn-gold btn-sm"
                      download={downloadFileName(book, e, "epub")}
                    >
                      <DownloadIcon className="h-3.5 w-3.5" /> EPUB
                    </a>
                    <a
                      href={`/api/download/${book.id}?lang=${e.lang}&format=pdf`}
                      className="btn-gold btn-sm"
                      download={downloadFileName(book, e, "pdf")}
                    >
                      <DownloadIcon className="h-3.5 w-3.5" /> PDF
                    </a>
                  </>
                ) : entitled ? (
                  <Link
                    href={`/login?next=${encodeURIComponent(`/books/${book.id}`)}`}
                    className="btn-ghost btn-sm"
                  >
                    로그인하고 EPUB·PDF 다운로드
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-paper-muted">
                    <LockIcon className="h-3.5 w-3.5 text-amber" /> 잠금 해제 후 EPUB·PDF 다운로드
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Table of contents */}
      <section aria-labelledby="toc-heading">
        <p className="label text-amber">목차</p>
        <h2 id="toc-heading" className="mt-1 mb-4 font-display text-2xl font-bold">
          이 책의 차례
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {book.editions.map((e) => (
            <div key={e.lang} className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip border-amber/30 bg-amber/[0.08] text-amber">{e.label} 목차</span>
                <span className="text-xs text-paper-muted">
                  {e.toc.length}개 절 · {formatPages(e.pages)} · {e.format}
                </span>
              </div>
              <ol className="mt-4 space-y-2.5">
                {e.toc.map((t, i) => (
                  <li key={`${e.lang}-${i}`} className="flex gap-3 text-[13.5px] leading-relaxed text-paper-dim">
                    <span className="w-5 shrink-0 pt-0.5 text-right font-mono text-[11px] text-amber/80">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">{t}</span>
                  </li>
                ))}
              </ol>
              <a
                href={e.preview}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber hover:text-amber-soft"
              >
                <EyeIcon className="h-3.5 w-3.5" /> {e.label} 미리보기 PDF ({e.previewPages}쪽) 무료로 보기
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Excerpt + sample chapter */}
      <section aria-labelledby="excerpt-heading" className="card p-6 sm:p-8">
        <p className="label text-amber">본문 맛보기</p>
        <h2 id="excerpt-heading" className="mt-1 mb-2 font-display text-2xl font-bold">
          첫 문단
        </h2>
        <p className="text-[15px] leading-[1.9] text-paper-dim">{koEdition.excerpt}</p>
        {koEdition.sample && koEdition.sample !== koEdition.excerpt ? (
          <>
            <h3 className="mt-7 font-display text-xl font-bold text-paper">1장 도입부</h3>
            <blockquote className="mt-2 border-l-2 border-amber/50 pl-4 font-display text-[16px] leading-[1.9] text-paper-dim">
              {koEdition.sample}
            </blockquote>
          </>
        ) : null}
        <p className="mt-5 text-xs leading-relaxed text-paper-muted">
          본문에서 옮긴 발췌입니다. 이어지는 내용은{" "}
          <a
            href={koEdition.preview}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-amber underline underline-offset-2"
          >
            국문 미리보기 PDF ({koEdition.previewPages}쪽)
          </a>
          {enEdition ? (
            <>
              {" "}또는{" "}
              <a
                href={enEdition.preview}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-amber underline underline-offset-2"
              >
                English preview PDF ({enEdition.previewPages} pages)
              </a>
            </>
          ) : null}
          에서 무료로 읽을 수 있어요.
        </p>
      </section>

      {/* Tags */}
      <section aria-labelledby="tags-heading">
        <p className="label text-amber">주제어</p>
        <h2 id="tags-heading" className="mt-1 mb-3 font-display text-2xl font-bold">
          이 책이 다루는 것
        </h2>
        <div className="flex flex-wrap gap-2">
          {book.tags.map((t) => (
            <Link key={t} href={`/books?q=${encodeURIComponent(t)}`} className="chip hover:border-amber/40 hover:text-paper">
              #{t}
            </Link>
          ))}
        </div>
      </section>

      {/* Related */}
      {related.length > 0 ? (
        <section aria-labelledby="related-heading">
          <p className="label text-amber">함께 보기</p>
          <h2 id="related-heading" className="mt-1 mb-4 font-display text-2xl font-bold">
            이런 책은 어떠세요
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {related.map((b, i) => (
              <BookCard key={b.id} book={b} access={viewer.access} index={i} />
            ))}
          </div>
        </section>
      ) : null}

      <p className="text-xs text-paper-muted">
        <Link href="/books" className="text-amber hover:text-amber-soft">
          ← 책장으로 돌아가기
        </Link>
      </p>
    </div>
  );
}
