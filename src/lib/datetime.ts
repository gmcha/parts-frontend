// 백엔드는 OffsetDateTime을 offset 포함 ISO로 내려준다(환경에 따라 UTC `Z`로 정규화됨).
// 원본 문자열을 slice하면 offset이 무시돼 화면이 9시간 어긋난다 → 항상 Date로 파싱 후 KST로 포맷한다.
const KST = "Asia/Seoul";

/** ISO(offset 포함) → KST "YYYY-MM-DD". 잘못된 값이면 "". */
export function formatKstDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // sv-SE 로케일이 ISO 형식("2026-05-20")이라 변환이 깔끔하다.
  return d.toLocaleDateString("sv-SE", { timeZone: KST });
}

/** ISO(offset 포함) → KST "YYYY-MM-DD HH:mm". 잘못된 값이면 "". */
export function formatKstDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("sv-SE", {
    timeZone: KST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** ISO(offset 포함) → KST "HH:mm:ss". 잘못된 값이면 "". */
export function formatKstTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", { timeZone: KST });
}

/**
 * ISO 문자열 목록을 KST 날짜(YYYY-MM-DD)로 연속 그룹화한다(날짜 정렬 입력 가정 — 피드는 최신순).
 * 창고 상세 입출고 목록과 동일한 "날짜별 구분" 표시에 쓴다.
 */
export function groupByKstDate<T>(
  items: T[],
  getIso: (it: T) => string,
): { date: string; items: T[] }[] {
  const groups: { date: string; items: T[] }[] = [];
  for (const it of items) {
    const key = formatKstDate(getIso(it));
    const last = groups[groups.length - 1];
    if (last && last.date === key) last.items.push(it);
    else groups.push({ date: key, items: [it] });
  }
  return groups;
}

/** KST 날짜키(YYYY-MM-DD)의 상대 라벨(오늘/어제), 그 외 null. */
export function relativeKstDateLabel(dateKey: string): string | null {
  const today = formatKstDate(new Date().toISOString());
  const yesterday = formatKstDate(new Date(Date.now() - 86_400_000).toISOString());
  if (dateKey === today) return "오늘";
  if (dateKey === yesterday) return "어제";
  return null;
}
