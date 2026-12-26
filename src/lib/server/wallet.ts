import { getSupabaseAdminClient, isSupabaseAdminConfigured } from "@/lib/server/supabase-admin";
import { EMPTY_WALLET, type Wallet } from "@/lib/server/access";

export type WalletRow = {
  user_id: string;
  paid_coins: number;
  bonus_coins: number;
  pass_expires_at: string | null;
};

export function walletFromRow(row: Partial<WalletRow> | null | undefined): Wallet {
  if (!row) return { ...EMPTY_WALLET };
  return {
    paidCoins: Number(row.paid_coins ?? 0),
    bonusCoins: Number(row.bonus_coins ?? 0),
    passExpiresAt: row.pass_expires_at ?? null,
  };
}

/** Wallet for a signed-in user. Returns null when the service-role client is not configured. */
export async function getWallet(userId: string): Promise<Wallet | null> {
  if (!isSupabaseAdminConfigured()) return null;
  const admin = getSupabaseAdminClient();
  if (!admin) return null;

  const { data, error } = await admin
    .from("book_wallets")
    .select("user_id, paid_coins, bonus_coins, pass_expires_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.warn("[wallet] read failed:", error.message);
    return { ...EMPTY_WALLET };
  }
  return walletFromRow(data as Partial<WalletRow> | null);
}

/** Book ids unlocked with coins (or free/promo). Pass unlocks expire with the pass. */
export async function getUnlockedBookIds(userId: string): Promise<string[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = getSupabaseAdminClient();
  if (!admin) return [];

  const { data, error } = await admin
    .from("book_unlocks")
    .select("book_id")
    .eq("user_id", userId)
    .in("unlocked_via", ["coins", "free", "promo"]);

  if (error) {
    console.warn("[wallet] unlock read failed:", error.message);
    return [];
  }
  return (data ?? []).map((row: { book_id: string }) => row.book_id);
}

export type DownloadRow = {
  id: number;
  book_id: string;
  lang: string;
  format: string;
  created_at: string;
};

/** Recent downloads for the /me page (latest 15). */
export async function getRecentDownloads(userId: string): Promise<DownloadRow[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = getSupabaseAdminClient();
  if (!admin) return [];

  const { data, error } = await admin
    .from("book_downloads")
    .select("id, book_id, lang, format, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(15);

  if (error) {
    console.warn("[wallet] downloads read failed:", error.message);
    return [];
  }
  return (data ?? []) as DownloadRow[];
}

export type BookmarkRow = { book_id: string; created_at: string };

/** The reader's bookmarked (찜한) books, newest first. */
export async function getBookmarks(userId: string): Promise<BookmarkRow[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = getSupabaseAdminClient();
  if (!admin) return [];

  const { data, error } = await admin
    .from("book_bookmarks")
    .select("book_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("[wallet] bookmarks read failed:", error.message);
    return [];
  }
  return (data ?? []) as BookmarkRow[];
}
