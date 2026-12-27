import Link from "next/link";
import { LogoMark } from "@/components/icons";
import { catalogStats } from "@/lib/catalog";
import { site } from "@/lib/site";

const stats = catalogStats();

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-white/[0.06] bg-ink-900">
      <div className="mx-auto grid max-w-shell gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <LogoMark className="h-6 w-6" />
            <span className="font-display text-lg font-bold text-paper">BookFast</span>
          </div>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-paper-muted">
            {site.author}이 쓴 {stats.books}종 {stats.editions}판의 저서를 미리보기와 코인 라이선스로 제공합니다. EPUB · PDF 전자책.
          </p>
        </div>
        <div>
          <p className="label">둘러보기</p>
          <ul className="mt-3 space-y-2 text-sm text-paper-dim">
            <li>
              <Link href="/books" className="hover:text-paper">
                책장
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="hover:text-paper">
                요금제
              </Link>
            </li>
            <li>
              <Link href="/me" className="hover:text-paper">
                내 서재
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="label">안내</p>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-paper-muted">
            <li>미리보기 PDF 10쪽은 무료 · 전체 EPUB·PDF는 권당 50코인 또는 무제한 패스.</li>
            <li>결제는 Polar.sh 보안 체크아웃(USD)으로 처리됩니다.</li>
            <li>모든 책은 {site.author}의 저작물이며 개인 소장용 라이선스입니다.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/[0.05] py-4 text-center text-[11px] text-paper-muted">
        © 2026 BookFast · {site.author}
      </div>
    </footer>
  );
}
