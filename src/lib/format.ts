/** ₩4,900 */
export function formatKrw(value: number): string {
  return `₩${value.toLocaleString("en-US")}`;
}

/** $4.99 */
export function formatUsd(value: number): string {
  return `$${value.toFixed(2)}`;
}

/** True when an ISO timestamp is still in the future. */
export function isPassActive(expiresAt: string | null | undefined, now: number = Date.now()): boolean {
  if (!expiresAt) return false;
  const t = Date.parse(expiresAt);
  return Number.isFinite(t) && t > now;
}

/** 2026-12-26 21:00 KST — fixed, locale-stable date label for the KST timezone. */
export function formatKstDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}.${get("month")}.${get("day")}`;
}

/** 2,307,453 → "2.3 MB" · 289,600 → "290 KB" */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

/** 94 → "94쪽" */
export function formatPages(pages: number): string {
  return `${pages.toLocaleString("en-US")}쪽`;
}
