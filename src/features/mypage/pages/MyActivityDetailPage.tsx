import { ChevronLeft } from "lucide-react";
import { Link, useLocation } from "react-router";

import { ACTION_LABEL, type Activity, CATEGORY_BADGE, fmtKst } from "../api/activities";

const DASH = "—";

export function MyActivityDetailPage() {
  const location = useLocation();
  const a = (location.state as { activity?: Activity } | null)?.activity;

  if (!a) {
    return (
      <div className="flex flex-col gap-4">
        <Link to="/mypage/activities" className="text-sm text-muted-foreground hover:underline">
          ‹ 내 작업 이력
        </Link>
        <div className="rounded-lg border border-border/40 p-10 text-center text-sm text-muted-foreground">
          작업 정보가 없습니다.{" "}
          <Link to="/mypage/activities" className="text-primary hover:underline">
            목록
          </Link>
          에서 항목을 선택해 주세요.
        </div>
      </div>
    );
  }

  const items = a.items.filter((it) => it.itemName || it.itemSku);
  const label = ACTION_LABEL[a.action] ?? a.action;

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 */}
      <div>
        <p className="text-sm text-muted-foreground">
          <Link to="/mypage" className="hover:underline">
            마이페이지
          </Link>{" "}
          ›{" "}
          <Link to="/mypage/activities" className="hover:underline">
            내 작업 이력
          </Link>{" "}
          › 상세
        </p>
        <div className="mt-1 flex items-center gap-3">
          <Link
            to="/mypage/activities"
            aria-label="목록으로"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <h1 className="text-2xl font-bold">{a.targetCode ?? label}</h1>
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-medium ${CATEGORY_BADGE[a.category] ?? "bg-muted text-muted-foreground"}`}
          >
            {label}
          </span>
        </div>
      </div>

      {/* 메타 */}
      <section className="grid grid-cols-2 gap-x-8 gap-y-4 rounded-lg border border-border/40 p-6 sm:grid-cols-4">
        <Meta label="작업/주문번호" value={a.targetCode ?? DASH} />
        <Meta label="일시 (KST)" value={fmtKst(a.createdAt)} />
        <Meta label="작업자" value={`${a.actorName} (${a.actorEmployeeNumber})`} />
        <Meta
          label="총 수량"
          value={a.totalQuantity != null ? a.totalQuantity.toLocaleString("ko-KR") : DASH}
        />
      </section>

      {/* 품목 */}
      <section className="overflow-hidden rounded-lg border border-border/40">
        <div className="grid grid-cols-[1fr_12rem_6rem] gap-4 border-b bg-muted/40 px-6 py-2.5 text-xs font-medium text-muted-foreground">
          <span>품목명</span>
          <span>SKU</span>
          <span className="text-right">수량</span>
        </div>
        {items.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            품목 내역이 없습니다 (문서 생성 등 품목 없는 작업).
          </div>
        ) : (
          <div className="divide-y">
            {items.map((it) => (
              <div
                key={it.activityId}
                className="grid grid-cols-[1fr_12rem_6rem] items-center gap-4 px-6 py-3"
              >
                <span className="truncate text-sm font-medium">{it.itemName ?? DASH}</span>
                <span className="truncate text-sm text-muted-foreground">{it.itemSku ?? DASH}</span>
                <span className="text-right text-sm tabular-nums">
                  {it.quantity != null ? it.quantity.toLocaleString("ko-KR") : DASH}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium">{value}</p>
    </div>
  );
}
