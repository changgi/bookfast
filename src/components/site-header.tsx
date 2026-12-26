import Link from "next/link";
import { CoinIcon, LogoMark } from "@/components/icons";
import { isPassActive } from "@/lib/format";
import { totalCoins } from "@/lib/server/access";
import { getViewer } from "@/lib/server/viewer";

const NAV = [
  { href: "/", label: "서점" },
  { href: "/books", label: "책장" },
  { href: "/pricing", label: "요금제" },
];

export async function SiteHeader() {
  const viewer = await getViewer();
  const coins = viewer.wallet ? totalCoins(viewer.wallet) : 0;
  const pass = isPassActive(viewer.wallet?.passExpiresAt ?? null);

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-900/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-shell items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="BookFast 홈">
          <LogoMark className="h-7 w-7" />
          <span className="font-display text-xl font-bold tracking-tight text-paper">BookFast</span>
          <span className="hidden text-[11px] font-medium uppercase tracking-[0.18em] text-paper-muted sm:inline">
            by 송창기
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="주요 메뉴">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-paper-dim transition-colors hover:text-paper"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {viewer.signedIn ? (
            <>
              <Link
                href="/me"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber/30 bg-amber/[0.08] px-3 py-1.5 text-xs font-semibold text-amber hover:bg-amber/[0.14]"
                aria-label={`보유 코인 ${coins}개, 내 서재`}
              >
                <CoinIcon className="h-3.5 w-3.5" />
                {coins.toLocaleString("en-US")}
                {pass ? <span className="ml-1 text-moss">· 패스</span> : null}
              </Link>
              <Link href="/me" className="btn-ghost btn-sm">
                내 서재
              </Link>
            </>
          ) : (
            <Link href="/login" className="btn-ghost btn-sm">
              로그인
            </Link>
          )}
        </div>
      </div>

      <nav
        className="no-scrollbar flex gap-5 overflow-x-auto border-t border-white/[0.05] px-4 py-2 md:hidden"
        aria-label="주요 메뉴 (모바일)"
      >
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="shrink-0 text-xs font-medium text-paper-dim hover:text-paper"
          >
            {item.label}
          </Link>
        ))}
        {viewer.signedIn ? (
          <Link href="/me" className="shrink-0 text-xs font-medium text-amber">
            내 서재
          </Link>
        ) : null}
      </nav>
    </header>
  );
}
