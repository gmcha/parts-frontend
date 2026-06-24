import { useSalesUser } from "./useSalesUser";

/**
 * 판매주문(SO) 상세/목록 네비게이션 경로를 역할별로 분기한다.
 *  - 본사(HQ): 판매 관리 흐름 → /sales-orders
 *  - 지점(BRANCH): 구매 요청 현황 흐름 → /purchase-orders (사이드바 "구매 관리" 유지)
 * SO 상세 뷰들이 HQ·지점 양쪽에서 공유돼, 하드코딩 대신 이 훅으로 base를 정한다.
 */
export function useSoNav() {
  const { isHq } = useSalesUser();
  const listPath = isHq ? "/sales-orders" : "/purchase-orders";
  const detailPath = (soNumber: string) =>
    isHq ? `/sales-orders/${soNumber}` : `/purchase-orders/requests/${soNumber}`;
  const editPath = (soNumber: string) => `${detailPath(soNumber)}/edit`;
  return { listPath, detailPath, editPath };
}
