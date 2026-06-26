import { type User, USER_ROLE_LABEL, USER_STATUS_LABEL } from "./schemas/user";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => {
    switch (c) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });

const COLUMNS: { label: string; value: (u: User) => string }[] = [
  { label: "사번", value: (u) => u.employeeNumber },
  { label: "이름", value: (u) => u.name },
  { label: "이메일", value: (u) => u.email },
  { label: "직급", value: (u) => u.position ?? "-" },
  { label: "역할", value: (u) => USER_ROLE_LABEL[u.role] },
  { label: "소속", value: (u) => u.tenancyCode },
  { label: "상태", value: (u) => USER_STATUS_LABEL[u.status] },
  { label: "생성일", value: (u) => u.createdAt.slice(0, 10) },
];

/**
 * 사용자 목록을 새 창에 인쇄용 표로 렌더하고 인쇄 대화상자를 띄운다.
 * PDF 라이브러리 없이 브라우저 인쇄(→ "PDF로 저장")로 내보내기. 한글은 시스템 폰트로 렌더.
 */
export function printUsers(users: User[]): void {
  const win = window.open("", "_blank", "width=1024,height=768");
  if (!win) return; // 팝업 차단 시 무음 종료

  const now = new Date().toLocaleString("ko-KR");
  const head = COLUMNS.map((c) => `<th>${c.label}</th>`).join("");
  const body = users
    .map((u) => `<tr>${COLUMNS.map((c) => `<td>${escapeHtml(c.value(u))}</td>`).join("")}</tr>`)
    .join("");

  win.document.write(`<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<title>사용자 목록</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Pretendard Variable", "Malgun Gothic",
      "Apple SD Gothic Neo", sans-serif;
    color: #111;
    margin: 32px;
  }
  header { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16px; }
  h1 { font-size: 20px; margin: 0; }
  .meta { font-size: 12px; color: #666; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #d4d4d8; padding: 6px 8px; text-align: left; }
  th { background: #f4f4f5; font-weight: 600; }
  tr:nth-child(even) td { background: #fafafa; }
  .empty { padding: 40px; text-align: center; color: #888; }
  @page { size: A4 landscape; margin: 14mm; }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <header>
    <h1>사용자 목록</h1>
    <div class="meta">총 ${users.length}건 · 출력 ${escapeHtml(now)}</div>
  </header>
  ${
    users.length === 0
      ? `<div class="empty">조건에 맞는 사용자가 없습니다.</div>`
      : `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`
  }
</body>
</html>`);
  win.document.close();
  win.focus();
  // 렌더 완료 후 1회 인쇄. document.write 문서는 onload가 늦거나 안 오는 경우가 있어 지연 호출.
  setTimeout(() => {
    try {
      win.print();
    } catch {
      // 창이 닫힘 등 — 무시
    }
  }, 250);
}
