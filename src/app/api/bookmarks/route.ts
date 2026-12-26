import { NextResponse } from "next/server";
import { z } from "zod";
import { getBook } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/server/supabase";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import { getBookmarks } from "@/lib/server/wallet";

const bodySchema = z.object({ bookId: z.string().min(1).max(120) });

/** GET /api/bookmarks — the reader's bookmarked book ids (newest first). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "unauthenticated", message: "로그인이 필요합니다." } },
      { status: 401 },
    );
  }
  const rows = await getBookmarks(user.id);
  return NextResponse.json({ bookmarks: rows.map((r) => r.book_id), items: rows });
}

/** POST /api/bookmarks — toggle a book bookmark. Returns the new state. */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_json", message: "요청 본문이 JSON이어야 합니다." } },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "invalid_body", message: "bookId를 보내 주세요." } }, { status: 400 });
  }

  const book = getBook(parsed.data.bookId);
  if (!book) {
    return NextResponse.json({ error: { code: "book_not_found", message: "그 책을 찾을 수 없어요." } }, { status: 404 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "unauthenticated", message: "로그인 후 찜할 수 있어요." } },
      { status: 401 },
    );
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: { code: "wallet_not_configured" } }, { status: 503 });
  }

  const { data: existing, error: readError } = await admin
    .from("book_bookmarks")
    .select("book_id")
    .eq("user_id", user.id)
    .eq("book_id", book.id)
    .maybeSingle();
  if (readError) {
    console.error("[bookmarks] read failed:", readError.message);
    return NextResponse.json({ error: { code: "bookmark_failed" } }, { status: 500 });
  }

  if (existing) {
    const { error } = await admin.from("book_bookmarks").delete().eq("user_id", user.id).eq("book_id", book.id);
    if (error) {
      console.error("[bookmarks] delete failed:", error.message);
      return NextResponse.json({ error: { code: "bookmark_failed" } }, { status: 500 });
    }
    return NextResponse.json({ bookId: book.id, bookmarked: false });
  }

  const { error } = await admin.from("book_bookmarks").insert({ user_id: user.id, book_id: book.id });
  if (error) {
    console.error("[bookmarks] insert failed:", error.message);
    return NextResponse.json({ error: { code: "bookmark_failed" } }, { status: 500 });
  }
  return NextResponse.json({ bookId: book.id, bookmarked: true });
}
