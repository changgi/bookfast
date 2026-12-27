import { catalogStats } from "@/lib/catalog";

const stats = catalogStats();

export const site = {
  name: "BookFast",
  tagline: "송창기 저서 · 전자책 스토어",
  description: `BookFast — 송창기가 쓴 ${stats.books}종 ${stats.editions}판(${stats.pages.toLocaleString("en-US")}쪽)의 저서를 한곳에서. 미리보기 10쪽은 무료, 50코인으로 잠금 해제하면 전체 EPUB·PDF 다운로드. 30일·365일 무제한 패스.`,
  locale: "ko_KR",
  author: "송창기",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
} as const;
