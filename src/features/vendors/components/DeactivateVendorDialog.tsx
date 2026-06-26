import { AlertTriangle, Ban } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";
import { cn } from "@/lib/utils";

import { useDeactivateVendor } from "../api/vendorMutations";
import {
  DEACTIVATION_REASON_LABEL,
  type DeactivationReason,
  deactivationReasonSchema,
  type Vendor,
} from "../schemas/vendor";

const REASON_OPTIONS = deactivationReasonSchema.options;

// open/onOpenChange를 주면 제어형(트리거 숨김, 목록 케밥에서 사용), 안 주면 자체 트리거 버튼(상세 페이지).
export function DeactivateVendorDialog({
  vendor,
  activePoCount,
  open: openProp,
  onOpenChange,
}: {
  vendor: Vendor;
  activePoCount: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const controlled = openProp !== undefined;
  const [openState, setOpenState] = useState(false);
  const open = controlled ? openProp : openState;
  const setOpen = (next: boolean) => (controlled ? onOpenChange?.(next) : setOpenState(next));
  const [reason, setReason] = useState<DeactivationReason | null>(null);
  const [note, setNote] = useState("");
  const { mutateAsync, isPending, error, reset } = useDeactivateVendor();

  // 진행 중 PO(DRAFT+CONFIRMED)가 있으면 백엔드가 비활성화를 막는다(VendorHasActivePoException).
  // 미리 안내하고 버튼을 차단해 실패 요청 자체를 막는다. (진행중 PO 수는 상세 통계에서 전달받음)
  const blockedByActivePo = activePoCount > 0;

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setReason(null);
      setNote("");
      reset(); // 이전 에러 초기화
    }
  };

  const handleDeactivate = async () => {
    if (!reason) return;
    try {
      await mutateAsync({ code: vendor.code, input: { reason, note: note.trim() || undefined } });
      handleOpenChange(false);
    } catch {
      // 실패 메시지는 아래 배너에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!controlled && (
        <DialogTrigger
          render={
            <Button variant="destructive" className="gap-1.5">
              <Ban className="size-4" />
              비활성화
            </Button>
          }
        />
      )}
      <DialogContent className="sm:max-w-lg" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>공급사 비활성화</DialogTitle>
        </DialogHeader>

        {blockedByActivePo ? (
          // 진행 중 PO가 있어 비활성화 불가 — 사유 입력 없이 안내만
          <div className="flex gap-3 rounded-xl bg-destructive/10 p-4">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
            <div className="text-sm">
              <p className="font-semibold text-destructive">
                진행 중인 PO {activePoCount}건이 있어 비활성화할 수 없습니다.
              </p>
              <p className="mt-1 text-muted-foreground">
                해당 PO가 모두 <span className="font-medium text-foreground">입고 완료</span> 또는{" "}
                <span className="font-medium text-foreground">취소</span>된 후 다시 시도해 주세요.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex gap-3 rounded-xl bg-destructive/10 p-4">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div className="text-sm">
                <p className="font-semibold text-destructive">
                  {vendor.name} 을(를) 비활성화하시겠어요?
                </p>
                <p className="mt-1 text-muted-foreground">
                  비활성 상태에서는{" "}
                  <span className="font-medium text-foreground">신규 PO 생성이 차단</span> 됩니다.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>
                비활성 사유 <span className="text-destructive">*</span>
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {REASON_OPTIONS.map((value) => {
                  const selected = reason === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setReason(value)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                        selected
                          ? "border-primary bg-primary/5 font-medium"
                          : "border-input hover:bg-accent",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-full border",
                          selected ? "border-primary" : "border-muted-foreground/40",
                        )}
                      >
                        {selected && <span className="size-2 rounded-full bg-primary" />}
                      </span>
                      {DEACTIVATION_REASON_LABEL[value]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>상세 메모</Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="비활성화 사유나 참고 사항을 입력하세요."
                rows={3}
              />
            </div>
          </div>
        )}

        {error && <p className="mt-1 text-sm text-destructive">{getApiErrorMessage(error)}</p>}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            {blockedByActivePo ? "닫기" : "취소"}
          </Button>
          {!blockedByActivePo && (
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeactivate}
              disabled={isPending || !reason}
              className="gap-1.5"
            >
              <Ban className="size-4" />
              {isPending ? "처리 중…" : "비활성화"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
