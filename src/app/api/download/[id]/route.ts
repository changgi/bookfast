import { promises as fs } from "node:fs";
import { NextResponse, type NextRequest } from "next/server";
import { downloadFileName, getBook, getEdition, isEditionFormat } from "@/lib/catalog";
import { accessFromWallet, isBookEntitled } from "@/lib/entitlement";
import { attachmentDisposition, contentTypeFor, privateBookPath } from "@/lib/server/books";
import { getCurrentUser } from "@/lib/server/supabase";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";
import { getUnlockedBookIds, getWallet } from "@/lib/server/wallet";

export const dynamic = "force-dynamic";

/**
 * GET /api/download/[id]?lang=ko&format=epub|pdf — full edition download.
 *
 *   not signed in              → 401
 *   signed in but not entitled → 402 locked
 *   pass / unlocked            → attachment (EPUB or PDF) + a row in book_downloads
 *
 * The files live in private-books/ (outside public/) and are traced only into
 * this route's server bundle by next.config.ts outputFileTracingIncludes.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const book = getBook(id);
  if (!book) {
    return NextResponse.json({ error: { code: "book_not_found", message: "그 책을 찾을 수 없어요." } }, { status: 404 });
  }

  const params = request.nextUrl.searchParams;
  const lang = params.get("lang") ?? "ko";
  const format = params.get("format") ?? "epub";
  const edition = getEdition(book, lang);
  if (!edition) {
    return NextResponse.json(
      { error: { code: "edition_not_found", message: "그 판본이 없어요." } },
      { status: 404 },
    );
  }
  if (!isEditionFormat(format)) {
    return NextResponse.json(
      { error: { code: "invalid_format", message: "format은 epub 또는 pdf여야 합니다." } },
      { status: 400 },
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "unauthenticated", message: "로그인 후 다운로드할 수 있어요." } },
      { status: 401 },
    );
  }

  const [wallet, unlocked] = await Promise.all([getWallet(user.id), getUnlockedBookIds(user.id)]);
  const entitled = isBookEntitled(book, accessFromWallet(wallet, unlocked));
  if (!entitled) {
    return NextResponse.json(
      {
        error: {
          code: "locked",
          message: `잠금 해제(${book.coinPrice}코인) 또는 패스가 있어야 다운로드할 수 있어요.`,
        },
      },
      { status: 402 },
    );
  }

  let data: Buffer;
  try {
    data = await fs.readFile(privateBookPath(book.id, edition.lang, format));
  } catch {
    console.error("[download] book file missing:", book.id, edition.lang, format);
    return NextResponse.json({ error: { code: "file_unavailable" } }, { status: 404 });
  }

  // License use record — best effort, never blocks the download.
  const admin = getSupabaseAdminClient();
  if (admin) {
    admin
      .rpc("book_log_download", {
        p_user_id: user.id,
        p_book_id: book.id,
        p_lang: edition.lang,
        p_format: format,
      })
      .then(
        ({ error }) => {
          if (error) console.warn("[download] log failed:", error.message);
        },
        () => undefined,
      );
  }

  const utf8Name = downloadFileName(book, edition, format);
  const headers = new Headers({
    "Content-Type": contentTypeFor(format),
    "Content-Length": String(data.length),
    "Content-Disposition": attachmentDisposition(`${book.no}_bookfast_${edition.lang}.${format}`, utf8Name),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });

  return new Response(new Uint8Array(data), { status: 200, headers });
}
