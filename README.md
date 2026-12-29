# BookFast — 송창기 저서 · 전자책 스토어

송창기(Changgi Song)가 쓴 저서 **16종 28판**(국문 16 · 영문 12)을 **무료 미리보기(첫 10쪽 PDF) → 코인 잠금 해제(권당 50코인) / 무제한 패스(30일·365일)** 구조로 판매하는 전자책 스토어. ShipFast 스택(Next.js 16 · Supabase · Polar.sh · Vercel)을 따릅니다.

- 라이브: **https://bookfast.archives.ai.kr**
- 기본 도메인: `https://bookfast-*.vercel.app`
- 저장소: https://github.com/changgi/bookfast

## 기능

| 구분 | 내용 |
| --- | --- |
| 콘텐츠 | 저서 **16종 28판**(국문 16 + 영문 12) — EPUB 3 + PDF(내지) · 2,751쪽 · 커버 480×768 JPEG |
| 미리보기 | 모든 판본 첫 **10쪽** 미리보기 PDF 무료(로그인 불필요) + 본문 첫 문단 발췌 |
| 잠금 해제 | 권당 **50코인** — 보너스 코인 먼저, 그다음 유료 코인 차감. 잠금 해제 시 그 책의 모든 판본(국문·영문) EPUB·PDF 다운로드(개인 소장 라이선스) |
| 무제한 패스 | 30일 $9.99 · 365일 $49.99 — 기간 내 전 책 EPUB·PDF 다운로드 |
| 코인 팩 | 100코인 $4.99 · 300+30 $12.99 · 700+140 $24.99 |
| 계정 | Supabase Auth — 매직 링크 + Google OAuth (`/login` → `/auth/callback`) |
| 내 서재 | 코인 지갑(유료/보너스), 패스 만료, 잠금 해제한 책(바로 다운로드), 최근 다운로드 기록, 찜한 책 |
| 찜하기 | 책 상세의 「찜하기」 → `book_bookmarks` (RLS 소유자 CRUD) |
| 영문 | (예정) — 현재 UI는 한국어, 영문 판본 책이 12종 포함됨 |

## 아키텍처

```
src/
  app/
    page.tsx                   홈 — 에디터 픽 히어로 · 현황 · 책장 16종 · 분야 · 무료 맛보기 · 이용 방법
    books/page.tsx             책장 — 분야 필터 · 검색
    books/[id]/page.tsx        책 상세 — 판본별 미리보기/다운로드 · 잠금 해제 · 본문 맛보기 · 주제어 · 관련 책
    pricing/page.tsx           요금제 — 패스 2종 · 코인 팩 3종 · FAQ
    me/page.tsx                내 서재 — 지갑 · 패스 · 잠금 해제한 책 · 최근 다운로드 · 찜한 책
    login/ · auth/callback/    로그인 · 콜백 (bf_next 쿠키로 next 전달)
    api/
      download/[id]            전체판 EPUB·PDF 다운로드 — 401/402 가드, book_downloads 기록
      unlock                   코인/패스 잠금 해제 (book_unlock RPC)
      checkout                 Polar 체크아웃 생성 (상품 5종)
      webhook/polar            Polar 웹훅 — 서명 검증(Standard Webhooks) · webhook-id 멱등 · 코인/패스 지급
      wallet · bookmarks       지갑 조회 · 찜 토글
      health                   {status, service, supabase, admin, polar, webhook}
  components/                  BookCard · BookBadge · BookmarkButton · UnlockButton · CheckoutButton · LoginForm …
  lib/
    catalog.ts                 src/data/catalog.json(16종 28판) 타입 접근
    plans.ts                   상품 5종 정의 · Polar 상품 ID env 매핑
    entitlement.ts             접근 판정(free/pass/unlocked/locked)
    server/                    supabase(SSR/admin) · polar(서명·체크아웃) · polar-grants(웹훅 처리) · wallet · viewer · books
private-books/                 전체본 EPUB·PDF (public 아님, /api/download/[id]로만 접근)
public/previews/               미리보기 PDF (첫 10쪽)
public/covers/                480×768 JPEG 표지
supabase/migrations/0001_book_init.sql   book_ 접두 테이블·RLS·RPC
```

### 전자책 잠금 설계

- 전체본은 `public/`이 **아니라** `private-books/`에 두고, `next.config.ts`의 `outputFileTracingIncludes`로 `/api/download/[id]` 라우트 번들에만 포함한다(검증: `.next/server/app/api/download/[id]/route.js.nft.json`에 56파일).
- `/api/download/[id]?lang=ko&format=epub|pdf`는 요청마다 세션 쿠키로 자격을 판정한다: 비로그인 401 → 미잠금 402 → 통과 시 attachment(한글 파일명, RFC 5987) + `book_log_download`.
- 미리보기(`public/previews/<id>-<lang>-sample.pdf`)는 누구나 열 수 있는 첫 10쪽 PDF다.
- 각 파일은 4.5 MB(Vercel 서버리스 응답 상한) 아래로 압축돼 있다 — PDF는 이미지 72 dpi·JPEG q65 리라이트(PyMuPDF), EPUB은 이미지 JPEG q72·최대 1100px 재압축(epubcheck 0/0/0/0).

### 패스 만료 규칙

- 패스로 잠금 해제한 책(`book_unlocks.unlocked_via = 'pass'`)은 패스가 끝나면 다시 잠긴다.
- 그 상태에서 코인으로 잠금 해제하면 같은 행이 `coins`로 승격되고 코인이 차감된다(`book_unlock`).
- 코인으로 직접 잠금 해제한 책은 계정에 영구히 남는다.

## 개발

```bash
npm install
cp .env.example .env.local   # 값 채우기 (커밋 금지)
npm run dev                  # http://localhost:3000
npm test                     # vitest 57 tests
npm run typecheck && npm run lint && npm run build
```

콘텐츠 파이프라인: `../_work/prep_content.py` (원본 책 패키지 → 커버·압축 EPUB/PDF·미리보기·catalog.json).

## 🛡️ 보안 방어 계층 (Firewall Map+ v5.0.0)

[Firewall Map+](https://changgi.github.io/opnsense-firewall-map-plus/) 전 조직 보안 관제와 짝을 이루는 애플리케이션 방어선입니다. `src/proxy.ts`(Next.js 16 proxy)와 `next.config.ts` 가 `src/lib/security/defense.ts` 를 함께 씁니다.

- **보안 헤더 8종** — `Strict-Transport-Security`(max-age=63072000; includeSubDomains; preload) · `Content-Security-Policy`(frame-ancestors 'none') · `X-Frame-Options: DENY` · `X-Content-Type-Options: nosniff` · `Referrer-Policy` · `Permissions-Policy` · `Cross-Origin-Opener-Policy` · `X-DNS-Prefetch-Control`, `poweredByHeader: false`
- **스캐너·공격 차단 8규칙(FMD-01~FMD-08)** — `/.env`·`/.git`·`/wp-login.php`·`*.php`·경로 순회·SQLi/XSS 프로브·민감 백업 파일·스캐너 User-Agent → `403` JSON, 같은 출처가 60초에 30회를 넘으면 `429` + `Retry-After`
- **상태 엔드포인트** — `GET /api/security/status` (적용 헤더·규칙·차단 집계, 비밀값 없음)
- **회귀 시험** — `src/lib/security/defense.test.ts` (14검사)

## 게이트 (자기시험 · 문서 수치)

`.github/workflows/ci.yml` — push·PR `main` 마다 lint·typecheck·test·build 뒤 두 게이트 단계를 돌립니다(Node 22 · Python 3.12).

- 게이트 자기시험 — `python3 scripts/gate_selftest.py`: 코드에 결함을 넣어 `npm test`(vitest 9파일 57검사)가 실제로 0이 아닌 코드로 멈추는지 6케이스(깨끗한 상태 + Polar 체크아웃 URL 허용 목록 제거 · 권당 코인 단가 변경 · 미리보기 쪽수 변경 · 패스 자격 판정 제거 · Polar 웹훅 재전송 창 제거)
- 문서–코드 수치 동기화 — `python3 scripts/verify_doc_sync.py --gate`: README.md 의 수치를 저장소 실물과 대조 — 저서 **16**종 **28**판(국문 **16** · 영문 **12**) · **2,751**쪽 · 권당 **50**코인 · 미리보기 **10**쪽 · Vitest **57**검사 · 마이그레이션 **1**개 · 상품 **5**종 · 전체본 **56**파일
