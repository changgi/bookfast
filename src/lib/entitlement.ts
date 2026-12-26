import { isPassActive } from "@/lib/format";

export type EntitlementAccess = {
  passActive: boolean;
  unlocked: readonly string[];
};

export type AccessibleBook = { id: string; free: boolean };

/** True when the reader may download the full EPUB/PDF of this book. */
export function isBookEntitled(book: AccessibleBook, access: EntitlementAccess): boolean {
  if (book.free) return true;
  if (access.passActive) return true;
  return access.unlocked.includes(book.id);
}

export type BookLockState = "free" | "pass" | "unlocked" | "locked";

export function bookLockState(book: AccessibleBook, access: EntitlementAccess): BookLockState {
  if (book.free) return "free";
  if (access.passActive) return "pass";
  if (access.unlocked.includes(book.id)) return "unlocked";
  return "locked";
}

/** Build the access object from a wallet row. */
export function accessFromWallet(
  wallet: { passExpiresAt: string | null } | null,
  unlocked: readonly string[],
  now?: number,
): EntitlementAccess {
  return { passActive: isPassActive(wallet?.passExpiresAt ?? null, now), unlocked };
}

export const LOCK_LABEL: Record<BookLockState, string> = {
  free: "무료 공개",
  pass: "패스 이용 중",
  unlocked: "잠금 해제됨",
  locked: "잠금",
};
