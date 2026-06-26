import { useLocation } from "react-router";

/**
 * 진입 경로 — 나의 할 일·작업 이력 등 다른 메뉴에서 SO 상세로 들어온 경우,
 * 뒤로 가기·취소·작업 후 복귀가 진입한 곳으로 돌아가도록 라우터 state(soNavFrom)로 전달한다.
 * (브레드크럼은 진입 경로와 무관하게 항상 페이지의 실제 위치를 표시한다.)
 */
export type SoNavFrom = { path: string };

/**
 * 판매주문(SO) 상세/목록 네비게이션 경로를 현재 경로(흐름) 기준으로 분기한다.
 *  - 판매 관리 흐름  → /sales-orders
 *  - 구매 요청 현황 흐름 → /purchase-orders
 * 역할이 아니라 진입 경로로 판단해야 admin처럼 양쪽을 다 보는 경우에도
 * 올바른 목록(뒤로 가기)으로 돌아간다. (SO 상세 뷰가 두 흐름에서 공유됨)
 * soNavFrom이 전달되면 그 경로(나의 할 일 등)를 목록 대신 사용한다.
 */
export function useSoNav() {
  const location = useLocation();
  const from = (location.state as { soNavFrom?: SoNavFrom } | null)?.soNavFrom;
  const isPurchase = location.pathname.startsWith("/purchase-orders");
  // 브레드크럼은 진입 경로와 무관하게 항상 페이지의 실제 위치(흐름) 기준 — 어디서 들어와도 통일.
  const crumbPath = isPurchase ? "/purchase-orders" : "/sales-orders";
  const group = "업무";
  const listLabel = isPurchase ? "구매 요청 현황" : "판매 요청 현황";
  // 뒤로 가기·취소·작업 후 복귀는 진입 경로(soNavFrom)가 있으면 그곳으로, 없으면 흐름 목록으로.
  const listPath = from?.path ?? crumbPath;
  const detailPath = (soNumber: string) =>
    isPurchase ? `/purchase-orders/requests/${soNumber}` : `/sales-orders/${soNumber}`;
  const editPath = (soNumber: string) => `${detailPath(soNumber)}/edit`;
  return { listPath, crumbPath, detailPath, editPath, group, listLabel };
}
