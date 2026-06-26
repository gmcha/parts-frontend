import { Calendar, ChevronLeft, MapPin, Phone, Power, User } from "lucide-react";
import { Link, useParams } from "react-router";

import { Button } from "@/components/ui/button";
import { useBackFrom } from "@/hooks/useBackFrom";
import { getApiErrorMessage } from "@/lib/apiError";

import { useActivateVendor } from "../api/vendorMutations";
import { useVendor, useVendorRecentPo, useVendorSupplyItems } from "../api/vendors";
import { DeactivateVendorDialog } from "../components/DeactivateVendorDialog";
import { EditVendorDialog } from "../components/EditVendorDialog";
import { RecentPoList } from "../components/RecentPoList";
import { VendorInactiveBanner } from "../components/VendorInactiveBanner";
import { VendorItemsTable } from "../components/VendorItemsTable";
import { VendorStatusBadge } from "../components/VendorStatusBadge";

function formatRevenueK(amount: number): string {
  return `₩${Math.round(amount / 1000).toLocaleString("ko-KR")}K`;
}

export function VendorDetailPage() {
  const { vendorCode = "" } = useParams();
  const { data, isLoading } = useVendor(vendorCode);
  const { data: supplyItems } = useVendorSupplyItems(vendorCode);
  const {
    data: recentPo,
    isLoading: recentPoLoading,
    isError: recentPoError,
  } = useVendorRecentPo(vendorCode);
  const { mutate: activate, isPending: isActivating, error: activateError } = useActivateVendor();
  // 작업 이력 등에서 진입했으면 뒤로 가기를 그곳으로(브레드크럼은 공급사 목록 그대로).
  const backPath = useBackFrom("/vendors");

  if (isLoading) {
    return <div className="p-10 text-center text-sm text-muted-foreground">불러오는 중…</div>;
  }

  if (!data) {
    return (
      <div className="p-10 text-center text-sm text-muted-foreground">
        공급사 정보를 불러오지 못했습니다.
      </div>
    );
  }

  const { vendor, stats } = data;
  const items = supplyItems?.items ?? [];
  const itemCount = supplyItems?.total ?? 0;

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            <Link to="/vendors" className="hover:underline">
              공급사
            </Link>{" "}
            › {vendor.name}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <Link
              to={backPath}
              aria-label="목록으로"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="size-5" />
            </Link>
            <h1 className="text-2xl font-bold">{vendor.name}</h1>
            <VendorStatusBadge status={vendor.status} />
            <span className="text-sm text-muted-foreground">{vendor.code}</span>
          </div>
        </div>
        <div className="flex gap-2">
          <EditVendorDialog vendor={vendor} />
          {vendor.status === "ACTIVE" ? (
            <DeactivateVendorDialog vendor={vendor} activePoCount={stats.activePo} />
          ) : (
            <Button
              variant="outline"
              className="gap-1.5"
              disabled={isActivating}
              onClick={() => activate(vendor.code)}
            >
              <Power className="size-4" />
              활성화
            </Button>
          )}
        </div>
      </div>

      {activateError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {getApiErrorMessage(activateError)}
        </div>
      )}

      {vendor.status === "INACTIVE" && <VendorInactiveBanner info={vendor.deactivation} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* 좌측 본문 */}
        <div className="flex flex-col gap-6">
          {/* 요약 카드 */}
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg border border-border p-5">
              <p className="text-sm text-muted-foreground">진행중 PO</p>
              <p className="mt-2 text-3xl font-bold">{stats.activePo}</p>
            </div>
            <div className="rounded-lg border border-border p-5">
              <p className="text-sm text-muted-foreground">최근 30일 거래액</p>
              <p className="mt-2 text-3xl font-bold">{formatRevenueK(stats.tradeAmount30d)}</p>
            </div>
            <div className="rounded-lg border border-border p-5">
              <p className="text-sm text-muted-foreground">평균 리드 타임</p>
              <p className="mt-2 text-3xl font-bold">
                {stats.avgLeadTimeDays === null ? (
                  "—"
                ) : (
                  <>
                    {stats.avgLeadTimeDays.toLocaleString("ko-KR")}
                    <span className="ml-1 text-base font-medium text-muted-foreground">일</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* 기본 정보 */}
          <div className="rounded-lg border border-border p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-medium">기본 정보</p>
              <p className="text-xs text-muted-foreground">
                등록 {vendor.createdAt} · 최종 수정 {vendor.updatedAt}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <User className="size-3.5" /> 대표자
                </p>
                <p className="mt-1 text-sm">{vendor.ceo}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Phone className="size-3.5" /> 연락처
                </p>
                <p className="mt-1 text-sm">{vendor.phone}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" /> 주소
                </p>
                <p className="mt-1 text-sm">{vendor.address}</p>
              </div>
            </div>
            <div className="mt-5 border-t pt-5">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="size-3.5" /> 생성일
              </p>
              <p className="mt-1 text-sm">
                {vendor.createdAt ? vendor.createdAt.slice(0, 10) : "—"}
              </p>
            </div>
          </div>

          {/* 공급 품목 */}
          <div className="rounded-lg border border-border">
            <div className="flex items-center gap-2 px-5 py-4">
              <p className="text-sm font-medium">공급 품목</p>
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                {itemCount}종
              </span>
            </div>
            <VendorItemsTable data={items} />
          </div>
        </div>

        {/* 우측 사이드 */}
        <RecentPoList data={recentPo ?? []} isLoading={recentPoLoading} isError={recentPoError} />
      </div>
    </div>
  );
}
