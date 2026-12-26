import { CheckIcon, LockIcon } from "@/components/icons";
import type { Book } from "@/lib/catalog";
import type { EntitlementAccess } from "@/lib/entitlement";

/** Compact state badge: 무료 · 해제됨 · 패스 · 50코인 */
export function BookBadge({ book, access }: { book: Book; access: EntitlementAccess }) {
  if (book.free) {
    return (
      <span className="chip border-moss/30 bg-moss/10 text-moss">
        <CheckIcon className="h-3 w-3" /> 무료 공개
      </span>
    );
  }
  if (access.unlocked.includes(book.id)) {
    return (
      <span className="chip border-moss/30 bg-moss/10 text-moss">
        <CheckIcon className="h-3 w-3" /> 해제됨
      </span>
    );
  }
  if (access.passActive) {
    return (
      <span className="chip border-moss/30 bg-moss/10 text-moss">
        <CheckIcon className="h-3 w-3" /> 패스
      </span>
    );
  }
  return (
    <span className="chip border-amber/25 bg-amber/[0.08] text-amber">
      <LockIcon className="h-3 w-3" /> {book.coinPrice}코인
    </span>
  );
}
