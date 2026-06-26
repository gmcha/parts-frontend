import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { markPasswordChangePending } from "@/features/auth/api/logout";
import { useSession } from "@/features/auth/api/session";
import { LOGIN_URL } from "@/lib/axios";
import { formatKstDate } from "@/lib/datetime";

// 게이트웨이 인증 진입점에 kc_action=UPDATE_PASSWORD를 실어 보낸다.
// 게이트웨이가 Keycloak 인증요청에 이 액션을 주입(PKCE는 Spring이 처리) → 비번 변경 화면 직행.
const CHANGE_PASSWORD_URL = `${LOGIN_URL}?kc_action=UPDATE_PASSWORD`;

const DASH = "—";

function fmtDate(iso: string) {
  // offset 무시 slice는 9시간 어긋나므로 KST로 변환.
  return formatKstDate(iso);
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium">{value || DASH}</p>
    </div>
  );
}

export function MyPage() {
  const { data: user, isLoading } = useSession();

  const goChangePassword = () => {
    // 변경 후 복귀하면 앱이 강제 로그아웃하도록 예약(main.tsx에서 감지).
    markPasswordChangePending();
    window.location.href = CHANGE_PASSWORD_URL;
  };

  if (isLoading || !user) {
    return (
      <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">
        불러오는 중…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">마이페이지</p>
        <h1 className="mt-1 text-2xl font-bold">마이페이지</h1>
      </div>

      {/* 본인 정보 */}
      <section className="rounded-lg border border-border p-6">
        <div className="mb-5 flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">본인 정보</p>
          <span className="text-xs text-muted-foreground">본인 정보 수정은 관리자에게 문의</span>
        </div>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
              {user.name.charAt(0)}
            </span>
            <div>
              <p className="text-lg font-bold">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.employeeNumber}</p>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
            <InfoRow label="이메일" value={user.email} />
            <InfoRow label="소속" value={`${user.tenancyType} · ${user.tenancyCode}`} />
            <InfoRow label="ROLE" value={user.role} />
            <InfoRow label="직급" value={user.position} />
            <InfoRow label="가입일" value={fmtDate(user.createdAt)} />
            <InfoRow
              label="비밀번호 변경일"
              value={user.passwordChangedAt ? fmtDate(user.passwordChangedAt) : DASH}
            />
            <InfoRow
              label="마지막 로그인"
              value={user.lastLoginAt ? fmtDate(user.lastLoginAt) : DASH}
            />
          </div>
        </div>
      </section>

      {/* 보안 */}
      <section className="flex items-center justify-between rounded-lg border border-border p-6">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">보안</span>
          <div>
            <p className="text-sm font-medium">비밀번호</p>
            <p className="text-xs text-muted-foreground">
              마지막 변경: {user.passwordChangedAt ? fmtDate(user.passwordChangedAt) : DASH}
            </p>
          </div>
        </div>
        <Button onClick={goChangePassword} className="gap-1.5">
          <Lock className="size-4" />
          비밀번호 변경
        </Button>
      </section>
    </div>
  );
}
