import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookmarkIcon, CoinIcon, DownloadIcon } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { getBook } from "@/lib/catalog";
import { formatBytes, formatKstDate, isPassActive } from "@/lib/format";
import { EMPTY_WALLET, totalCoins } from "@/lib/server/access";
import { getBookmarks, getRecentDownloads } from "@/lib/server/wallet";
import { getViewer } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "내 서재",
  robots: { index: false, follow: false },
};

export default async function MePage({
  searchParams,
}: {
  searchParams?: Promise<{ checkout?: string; kind?: string }>;
}) {
  const viewer = await getViewer();
  if (!viewer.signedIn || !viewer.userId) redirect("/login?next=/me");

  const sp = (await searchParams) ?? {};
  const wallet = viewer.wallet ?? EMPTY_WALLET;
  const passActive = isPassActive(wallet.passExpiresAt);
  const unlockedBooks = viewer.access.unlocked
    .map((id) => getBook(id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  const [downloads, bookmarks] = await Promise.all([
    getRecentDownloads(viewer.userId),
    getBookmarks(viewer.userId).catch(() => []),
  ]);
  const bookmarkedBooks = bookmarks
    .map((b) => getBook(b.book_id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  return (
    <div className="space-y-12 py-2">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-amber">내 서재</p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
            안녕하세요, {viewer.email?.split("@")[0] ?? "독자"}님
          </h1>
          <p className="mt-2 text-sm text-paper-muted">{viewer.email}</p>
        </div>
        <LogoutButton />
      </header>

      {sp.checkout === "success" ? (
        <div className="card border-moss/40 bg-moss/[0.06] p-4 text-sm leading-relaxed text-paper-dim">
          <strong className="text-moss">결제가 완료됐어요.</strong> Polar의 주문 확인(웹훅)이 도착하면 코인·패스가 이 계정에
          반영됩니다. 보통 몇 초 안에 반영되며, 아직 안 보이면 잠시 후 새로고침해 주세요.
        </div>
      ) : null}

      {/* Wallet + pass */}
      <section aria-labelledby="wallet-heading" className="grid gap-4 sm:grid-cols-2">
        <div className="card p-6">
          <p className="label">코인 지갑</p>
          <p className="mt-2 flex items-center gap-2 font-display text-4xl font-bold text-amber">
            <CoinIcon className="h-7 w-7" />
            {totalCoins(wallet).toLocaleString("en-US")}
          </p>
          <p className="mt-2 text-sm text-paper-dim">
            유료 {wallet.paidCoins.toLocaleString("en-US")} · 보너스 {wallet.bonusCoins.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-xs text-paper-muted">잠금 해제 시 보너스 코인이 먼저 차감됩니다.</p>
        </div>
        <div className="card p-6">
          <p className="label">무제한 패스</p>
          {passActive ? (
            <>
              <p className="mt-2 font-display text-3xl font-bold text-moss">이용 중</p>
              <p className="mt-2 text-sm text-paper-dim">
                {formatKstDate(wallet.passExpiresAt)}까지 · 모든 책 EPUB·PDF 다운로드
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 font-display text-3xl font-bold text-paper-dim">없음</p>
              <p className="mt-2 text-sm text-paper-dim">30일·365일 패스로 모든 책을 제한 없이 내려받으세요.</p>
            </>
          )}
          <Link href="/pricing" className="btn-ghost btn-sm mt-4">
            요금제 보기
          </Link>
        </div>
      </section>

      {/* Unlocked books */}
      <section aria-labelledby="unlocked-heading">
        <h2 id="unlocked-heading" className="font-display text-2xl font-bold">
          잠금 해제한 책 <span className="text-base font-normal text-paper-muted">({unlockedBooks.length})</span>
        </h2>
        {unlockedBooks.length === 0 ? (
          <p className="mt-3 text-sm text-paper-dim">
            아직 잠금 해제한 책이 없어요.{" "}
            <Link href="/books" className="font-semibold text-amber underline underline-offset-2">
              책장에서 책을 골라 보세요 →
            </Link>
          </p>
        ) : (
          <ul className="card mt-4 divide-y divide-white/[0.05] p-1.5">
            {unlockedBooks.map((b) => (
              <li key={b.id} className="rounded-xl px-2 py-3 sm:px-3">
                <div className="flex flex-wrap items-center gap-3">
                  <Link href={`/books/${b.id}`} className="shrink-0" aria-label={`${b.title} 상세`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.cover}
                      alt=""
                      loading="lazy"
                      className="h-16 w-11 rounded-lg object-cover"
                      style={{ backgroundColor: b.accent }}
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/books/${b.id}`}
                      className="block truncate font-semibold text-paper hover:underline"
                    >
                      {b.title}
                    </Link>
                    <p className="truncate text-xs text-paper-muted">
                      {b.categoryLabel} · {b.editions.map((e) => e.label).join(" · ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {b.editions.flatMap((e) =>
                      (["epub", "pdf"] as const).map((f) => (
                        <a
                          key={`${e.lang}-${f}`}
                          href={`/api/download/${b.id}?lang=${e.lang}&format=${f}`}
                          className="btn-ghost btn-sm"
                          download
                        >
                          <DownloadIcon className="h-3.5 w-3.5" />
                          {e.lang === "ko" ? "국문" : "EN"} {f.toUpperCase()}
                        </a>
                      )),
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {!passActive ? (
          <p className="mt-3 text-xs text-paper-muted">
            패스로 내려받은 책은 패스가 끝나면 다시 미리보기로 돌아갑니다. 코인으로 잠금 해제한 책은 계정에 남습니다.
          </p>
        ) : null}
      </section>

      {/* Downloads */}
      <section aria-labelledby="downloads-heading">
        <h2 id="downloads-heading" className="font-display text-2xl font-bold">
          최근 다운로드
        </h2>
        {downloads.length === 0 ? (
          <p className="mt-3 text-sm text-paper-dim">아직 다운로드 기록이 없어요.</p>
        ) : (
          <ul className="card mt-4 divide-y divide-white/[0.05]">
            {downloads.map((d) => {
              const b = getBook(d.book_id);
              const ed = b?.editions.find((e) => e.lang === d.lang);
              return (
                <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="flex min-w-0 items-center gap-2 text-sm text-paper">
                    <DownloadIcon className="h-4 w-4 shrink-0 text-amber" />
                    <span className="truncate">
                      {b ? b.title : d.book_id}
                      <span className="ml-2 text-[11px] text-paper-muted">
                        {ed ? ed.label : d.lang} · {d.format.toUpperCase()}
                        {ed ? ` · ${formatBytes(d.format === "epub" ? ed.epub.bytes : ed.pdf.bytes)}` : ""}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-paper-muted">{formatKstDate(d.created_at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Bookmarks */}
      <section aria-labelledby="bookmarks-heading">
        <h2 id="bookmarks-heading" className="font-display text-2xl font-bold">
          찜한 책 <span className="text-base font-normal text-paper-muted">({bookmarkedBooks.length})</span>
        </h2>
        {bookmarkedBooks.length === 0 ? (
          <p className="mt-3 text-sm text-paper-dim">
            아직 찜한 책이 없어요. 책 상세 화면의 &lsquo;찜하기&rsquo;를 누르면 여기에 모입니다.
          </p>
        ) : (
          <ul className="card mt-4 divide-y divide-white/[0.05]">
            {bookmarkedBooks.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <Link
                  href={`/books/${b.id}`}
                  className="flex min-w-0 items-center gap-2 text-sm text-paper hover:underline"
                >
                  <BookmarkIcon filled className="h-4 w-4 shrink-0 text-amber" />
                  <span className="truncate">{b.title}</span>
                </Link>
                <Link href={`/books/${b.id}`} className="btn-ghost btn-sm shrink-0">
                  보기
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
