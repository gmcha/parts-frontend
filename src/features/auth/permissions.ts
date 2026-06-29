import type { RoleFlags } from "./hooks/useRole";

/**
 * 권한 정책의 단일 진실 소스(SSOT).
 *
 * 기존엔 isAdmin/isManager 같은 boolean을 컴포넌트마다 직접 조합(`isManager || isAdmin`)해
 * 권한 규칙이 화면 곳곳에 흩어졌다(명령형). 여기서 "액션 → 규칙"을 한 테이블(RULES)에 모아
 * 메뉴·가드·버튼·데이터 스코프가 전부 can() 하나만 호출하게 한다(선언형).
 *
 * useRole()의 정규화된 플래그를 그대로 입력으로 받아, 역할 명명 혼재(HQ_MANAGER vs
 * tenancyType+MANAGER) 처리를 중복하지 않는다(drift 방지).
 */
export type Action =
  | "users:read"
  | "users:create"
  | "users:suspend"
  | "branch-activities:read"
  | "stocks:read:all" // 전사 재고 (관리자/본사)
  | "stocks:read:own"; // 자기 창고만 (지점)

// 정책 = 데이터. 역할이 늘면 규칙 추가만 하면 되고, 화면 컴포넌트는 건드리지 않는다.
const RULES: Record<Action, (f: RoleFlags) => boolean> = {
  "users:read": (f) => f.isAdmin,
  "users:create": (f) => f.isAdmin,
  "users:suspend": (f) => f.isAdmin,
  "branch-activities:read": (f) => f.isManager || f.isAdmin,
  "stocks:read:all": (f) => f.isAdmin || f.isHq,
  "stocks:read:own": (f) => f.isBranch,
};

/** 이 플래그(=현재 유저)가 해당 액션을 할 수 있는가. 정의 안 된 액션은 안전하게 false. */
export function can(flags: RoleFlags, action: Action): boolean {
  return RULES[action]?.(flags) ?? false;
}
