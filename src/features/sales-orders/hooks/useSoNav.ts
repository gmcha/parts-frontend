import { useLocation } from "react-router";

/**
 * 판매주문(SO) 상세/목록 네비게이션 경로를 현재 경로(흐름) 기준으로 분기한다.
 *  - 판매 관리 흐름  → /sales-orders
 *  - 구매 요청 현황 흐름 → /purchase-orders
 * 역할이 아니라 진입 경로로 판단해야 admin처럼 양쪽을 다 보는 경우에도
 * 올바른 목록(뒤로 가기)으로 돌아간다. (SO 상세 뷰가 두 흐름에서 공유됨)
 */
export function useSoNav() {
  const { pathname } = useLocation();
  const isPurchase = pathname.startsWith("/purchase-orders");
  const listPath = isPurchase ? "/purchase-orders" : "/sales-orders";
  const detailPath = (soNumber: string) =>
    isPurchase ? `/purchase-orders/requests/${soNumber}` : `/sales-orders/${soNumber}`;
  const editPath = (soNumber: string) => `${detailPath(soNumber)}/edit`;
  // breadcrumb: 업무 › {listLabel} › …  (사이드바 그룹·라벨과 일치)
  const group = "업무";
  const listLabel = isPurchase ? "구매 요청 현황" : "판매 관리";
  return { listPath, detailPath, editPath, group, listLabel };
}
