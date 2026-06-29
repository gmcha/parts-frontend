import { Require } from "./Require";

/**
 * 매니저(지점/본사) 전용 라우트 가드. 권한 판정은 permissions.ts의 정책 테이블(can)에 위임한다.
 * "branch-activities:read" = isManager || isAdmin (RULES에 선언).
 * (백엔드 /api/activities/branch는 호출자 소속으로 스코프되므로 데이터 누수는 없고, 화면 노출만 제한.)
 */
export function RequireManager() {
  return <Require action="branch-activities:read" />;
}
