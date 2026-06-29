import { Require } from "./Require";

/**
 * 관리자 전용 라우트 가드. 권한 판정은 permissions.ts의 정책 테이블(can)에 위임한다.
 * 사이드바 숨김(adminOnly)만으론 URL 직접 접근을 못 막으므로 라우트 레벨에서도 검증한다.
 * (백엔드도 /api/users/** ADMIN 전용이라 방어가 이중으로 걸린다.)
 */
export function RequireAdmin() {
  return <Require action="users:read" />;
}
