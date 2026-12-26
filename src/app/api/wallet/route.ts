import { NextResponse } from "next/server";
import { walletPayload } from "@/lib/server/access";
import { getCurrentUser } from "@/lib/server/supabase";
import { getUnlockedBookIds, getWallet } from "@/lib/server/wallet";

/** GET /api/wallet — the signed-in reader's coins, pass and unlocked book ids. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "unauthenticated", message: "로그인이 필요합니다." } },
      { status: 401 },
    );
  }

  const [wallet, unlocked] = await Promise.all([getWallet(user.id), getUnlockedBookIds(user.id)]);

  return NextResponse.json({
    user: { id: user.id, email: user.email ?? null },
    wallet: walletPayload(wallet ?? { paidCoins: 0, bonusCoins: 0, passExpiresAt: null }),
    unlocked,
  });
}
