import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { markPasswordChangePending } from "@/features/auth/api/logout";
import { useSession } from "@/features/auth/api/session";
import { LOGIN_URL } from "@/lib/axios";

import { ACTION_LABEL, CATEGORY_BADGE, useMyActivities } from "../api/activities";

// 게이트웨이 인증 진입점에 kc_action=UPDATE_PASSWORD를 실어 보낸다.
// 게이트웨이가 Keycloak 인증요청에 이 액션을 주입(PKCE는 Spring이 처리) → 비번 변경 화면 직행.
const CHANGE_PASSWORD_URL = `${LOGIN_URL}?kc_action=UPDATE_PASSWORD`;

const DASH = "—";

function fmtDate(iso: string) {
  return iso.slice(0, 10);
}
function fmtDateTime(iso: string) {
  return iso.slice(0, 16).replace("T", " ");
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
  const { data: activities, isLoading: actLoading } = useMyActivities(5);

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
      <section className="rounded-lg border border-border/40 p-6">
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
            <InfoRow label="마지막 로그인" value={DASH} />
          </div>
        </div>
      </section>

      {/* 보안 */}
      <section className="flex items-center justify-between rounded-lg border border-border/40 p-6">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">보안</span>
          <p className="text-sm font-medium">비밀번호</p>
        </div>
        <Button onClick={goChangePassword} className="gap-1.5">
          <Lock className="size-4" />
          비밀번호 변경
        </Button>
      </section>

      {/* 작업 이력 */}
      <section className="rounded-lg border border-border/40">
        <div className="flex items-center justify-between px-6 py-4">
          <p className="text-sm font-medium text-muted-foreground">작업 이력</p>
          <span className="text-xs text-muted-foreground">최근 5건</span>
        </div>
        <div className="divide-y">
          {actLoading ? (
            <div className="px-6 py-10 text-center text-sm text-muted-foreground">불러오는 중…</div>
          ) : activities && activities.content.length > 0 ? (
            activities.content.map((a) => (
              <div
                key={`${a.targetCode ?? a.items[0]?.activityId}-${a.action}-${a.createdAt}`}
                className="flex items-center gap-4 px-6 py-3"
              >
                <span className="w-36 shrink-0 text-sm text-muted-foreground">
                  {fmtDateTime(a.createdAt)}
                </span>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${CATEGORY_BADGE[a.category] ?? "bg-muted text-muted-foreground"}`}
                >
                  {ACTION_LABEL[a.action] ?? a.action}
                </span>
                <span className="truncate text-sm">
                  {a.targetCode ?? a.items[0]?.itemName ?? DASH}
                  {a.items.length > 1 && (
                    <span className="text-muted-foreground"> 외 {a.items.length - 1}건</span>
                  )}
                  {a.totalQuantity != null && (
                    <span className="text-muted-foreground"> · {a.totalQuantity}</span>
                  )}
                </span>
              </div>
            ))
          ) : (
            <div className="px-6 py-10 text-center text-sm text-muted-foreground">
              작업 이력이 없습니다.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
