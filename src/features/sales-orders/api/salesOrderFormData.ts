import { useSession } from "@/features/auth/api/session";

export interface MyBranch {
  code: string; // 지점 코드 (세션 tenancyCode)
  name: string; // 지점명
  region: string; // 지역
}

// ───────── 임시 지점 디렉터리 (User/조직 도메인 연동 전까지) ─────────
// 지점명·지역은 조직 도메인 소관이라, 세션의 tenancyCode를 이 표로 매핑한다.
// 실제 연동 시엔 GET /api/branches/{code} 또는 세션 응답에 지점 정보 포함으로 교체.
const MOCK_BRANCH_DIRECTORY: Record<string, { name: string; region: string }> = {
  "BR-04": { name: "강남 1지점", region: "서울 강남구" },
  "BR-01": { name: "본사 직영점", region: "서울 종로구" },
  "BR-07": { name: "부산 2지점", region: "부산 해운대구" },
  "BR-12": { name: "대구 1지점", region: "대구 수성구" },
};
// ──────────────────────────────────────────────────────────

/**
 * 로그인한 지점 직원의 소속 지점. 세션(tenancyType === "BRANCH")에서 가져온다.
 * 지점명·지역은 임시 디렉터리로 보강하며, 없으면 코드로 대체한다.
 */
export function useMyBranch(): MyBranch | null {
  const { data: user } = useSession();
  if (!user || user.tenancyType !== "BRANCH") return null;

  const code = user.tenancyCode;
  const info = MOCK_BRANCH_DIRECTORY[code];
  return {
    code,
    name: info?.name ?? code,
    region: info?.region ?? "",
  };
}
