import Link from "next/link";
import { BookCard } from "@/components/book-card";
import { CheckIcon, CoinIcon, DownloadIcon, EyeIcon } from "@/components/icons";
import { bookLockState } from "@/lib/entitlement";
import {
  PREVIEW_PAGES,
  categories,
  catalogStats,
  featuredBook,
  rankedBooks,
} from "@/lib/catalog";
import { formatBytes, formatPages, formatKstDate } from "@/lib/format";
import { getViewer } from "@/lib/server/viewer";

export default async function HomePage() {
  const viewer = await getViewer();
  const hero = featuredBook();
  const ranked = rankedBooks();
  const stats = catalogStats();
  const cats = categories();
  const heroEdition = hero.editions[0];
  const heroState = bookLockState(hero, viewer.access);
  const heroEntitled = heroState !== "locked";
  const previews = ranked.slice(0, 3);

  return (
    <div className="space-y-16 pb-6">
      {/* Hero */}
      <section className="grid gap-8 pt-2 md:grid-cols-[minmax(0,300px)_1fr] md:items-end">
        <div className="relative mx-auto w-full max-w-[300px] md:mx-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hero.cover}
            alt={`${hero.title} 표지`}
            className="aspect-[2/3] w-full rounded-2xl object-cover shadow-2xl shadow-black/60"
            style={{ backgroundColor: hero.accent }}
          />
          <span className="chip absolute left-3 top-3 border-amber/30 bg-ink-900/85 text-amber backdrop-blur">
            이번 주 에디터 픽
          </span>
        </div>

        <div className="min-w-0">
          <p className="label text-amber">
            No.{hero.no} · {hero.categoryLabel} · {formatKstDate(hero.publishedAt)}
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold leading-[1.14] tracking-tight sm:text-5xl">
            {hero.title}
          </h1>
          <p className="mt-3 text-sm text-paper-dim">{hero.subtitle}</p>
          <p className="mt-2 text-xs text-paper-muted">
            {hero.editions.map((e) => `${e.label} ${formatPages(e.pages)}`).join(" · ")} · EPUB + PDF ·{" "}
            {formatKstDate(hero.publishedAt)}
          </p>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-paper-dim">{hero.description}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href={`/books/${hero.id}`} className="btn-gold">
              {heroEntitled ? "자세히 보기 · 다운로드" : `${hero.coinPrice}코인으로 잠금 해제 · 자세히 보기`}
            </Link>
            <a href={heroEdition.preview} target="_blank" rel="noreferrer" className="btn-ghost">
              <EyeIcon className="h-4 w-4" />
              미리보기 PDF ({heroEdition.previewPages}쪽) 무료
            </a>
          </div>
          <p className="mt-3 text-xs text-paper-muted">
            {heroEntitled
              ? "잠금 해제된 책이에요. 국문·영문 판본의 전체 EPUB·PDF를 내려받을 수 있어요."
              : `미리보기 ${heroEdition.previewPages}쪽은 로그인 없이 무료 · 잠금 해제하면 국문·영문 전체 EPUB·PDF 다운로드.`}
          </p>
        </div>
      </section>

      {/* Stats */}
      <section aria-label="BookFast 현황" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card p-4">
          <p className="label">저서</p>
          <p className="mt-1 font-display text-3xl font-bold text-amber">{stats.books}종</p>
          <p className="mt-1 text-[11px] text-paper-muted">국문·영문 판본 합산 {stats.editions}판</p>
        </div>
        <div className="card p-4">
          <p className="label">쪽수</p>
          <p className="mt-1 font-display text-3xl font-bold text-amber">{stats.pages.toLocaleString("en-US")}쪽</p>
          <p className="mt-1 text-[11px] text-paper-muted">전 판본 합산</p>
        </div>
        <div className="card p-4">
          <p className="label">형식</p>
          <p className="mt-1 font-display text-3xl font-bold text-amber">EPUB · PDF</p>
          <p className="mt-1 text-[11px] text-paper-muted">전자책 2종 형식 동시 제공</p>
        </div>
        <div className="card p-4">
          <p className="label">무료 맛보기</p>
          <p className="mt-1 font-display text-3xl font-bold text-amber">첫 {PREVIEW_PAGES}쪽</p>
          <p className="mt-1 text-[11px] text-paper-muted">로그인 없이 미리보기 PDF</p>
        </div>
      </section>

      {/* Shelf */}
      <section aria-labelledby="shelf-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="label text-amber">책장</p>
            <h2 id="shelf-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              송창기의 저서 {stats.books}종
            </h2>
            <p className="mt-2 text-sm text-paper-dim">
              최신작부터 순서대로. 표지를 누르면 목차·본문 맛보기·판본·다운로드를 볼 수 있어요.
            </p>
          </div>
          <Link href="/books" className="shrink-0 text-sm font-semibold text-amber hover:text-amber-soft">
            책장 전체 보기 →
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {ranked.map((book, i) => (
            <BookCard key={book.id} book={book} access={viewer.access} index={i} />
          ))}
        </div>
      </section>

      {/* Categories */}
      <section aria-labelledby="category-heading">
        <div>
          <p className="label text-amber">분야</p>
          <h2 id="category-heading" className="mt-1 font-display text-2xl font-bold sm:text-3xl">
            분야별로 찾기
          </h2>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {cats.map((c) => (
            <Link
              key={c.slug}
              href={`/books?category=${encodeURIComponent(c.slug)}`}
              className="card px-4 py-2.5 text-sm font-semibold text-paper-dim transition-colors hover:border-amber/40 hover:text-paper"
            >
              {c.label} <span className="ml-1 text-xs text-paper-muted">{c.count}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Free preview */}
      <section aria-labelledby="preview-heading" className="card p-6 sm:p-8">
        <p className="label text-moss">무료 맛보기</p>
        <h2 id="preview-heading" className="mt-1 font-display text-2xl font-bold">
          모든 책의 첫 {PREVIEW_PAGES}쪽은 로그인 없이 무료
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-paper-dim">
          책마다 국문·영문 판본의 첫 {PREVIEW_PAGES}쪽을 미리보기 PDF로 공개합니다. 전체 EPUB·PDF는 잠금 해제(권당{" "}
          {hero.coinPrice}코인) 또는 무제한 패스가 있어야 내려받을 수 있어요.
        </p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {previews.map((b) => {
            const ed = b.editions[0];
            return (
              <li key={b.id} className="rounded-xl border border-white/[0.07] bg-ink-900/60 p-4">
                <p className="font-mono text-[11px] text-amber">No.{b.no}</p>
                <p className="mt-1 line-clamp-2 font-display text-[15px] font-bold text-paper">{b.title}</p>
                <p className="mt-1 text-[11px] text-paper-muted">
                  {ed.label} {formatPages(ed.pages)} · 미리보기 {ed.previewPages}쪽 · {formatBytes(ed.previewBytes)}
                </p>
                <a
                  href={ed.preview}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-amber hover:text-amber-soft"
                >
                  <EyeIcon className="h-3.5 w-3.5" /> 미리보기 PDF 보기
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="card p-6 sm:p-8">
        <p className="label text-amber">이용 방법</p>
        <h2 id="how-heading" className="mt-1 font-display text-2xl font-bold">
          미리보기는 무료, 전체 다운로드는 코인 또는 패스
        </h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          <div>
            <EyeIcon className="h-5 w-5 text-amber" />
            <p className="mt-3 font-semibold text-paper">1. 미리보기 {PREVIEW_PAGES}쪽 무료</p>
            <p className="mt-1 text-sm leading-relaxed text-paper-dim">
              모든 책의 첫 {PREVIEW_PAGES}쪽을 미리보기 PDF로 로그인 없이 볼 수 있어요.
            </p>
          </div>
          <div>
            <CoinIcon className="h-5 w-5 text-amber" />
            <p className="mt-3 font-semibold text-paper">2. 권당 {hero.coinPrice}코인으로 잠금 해제</p>
            <p className="mt-1 text-sm leading-relaxed text-paper-dim">
              잠금 해제하면 그 책의 국문·영문 판본 전체 EPUB·PDF 다운로드가 계정에 남습니다.
            </p>
          </div>
          <div>
            <DownloadIcon className="h-5 w-5 text-amber" />
            <p className="mt-3 font-semibold text-paper">3. 무제한 패스 30일 · 365일</p>
            <p className="mt-1 text-sm leading-relaxed text-paper-dim">
              패스 기간 동안 {stats.books}종 {stats.editions}판 전체를 제한 없이 내려받습니다.
            </p>
          </div>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-4">
          <Link href="/pricing" className="btn-gold">
            요금제 보기
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs text-paper-muted">
            <CheckIcon className="h-3.5 w-3.5 text-moss" /> 실결제는 Polar.sh 보안 체크아웃(USD)
          </span>
        </div>
      </section>
    </div>
  );
}
