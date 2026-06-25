import { XCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";

import { useRejectOrder } from "../api/orderMutations";

// 발주 반려 다이얼로그(제어형) — 확정 불가 사유 필수. 트리거는 호출 측(상세 버튼·목록 메뉴 공용).
export function RejectOrderDialog({
  poNo,
  open,
  onOpenChange,
}: {
  poNo: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [reason, setReason] = useState("");
  const { mutateAsync, isPending, error, reset } = useRejectOrder();

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setReason(""); // 열 때 초기화 (set-state-in-effect 회피 — 이벤트 핸들러에서)
      reset();
    }
    onOpenChange(next);
  };

  const trimmed = reason.trim();
  const canSubmit = trimmed.length > 0 && trimmed.length <= 500 && !isPending;

  const handleReject = async () => {
    if (!canSubmit) return;
    try {
      await mutateAsync({ poNo, reason: trimmed });
      onOpenChange(false);
    } catch {
      // 실패 메시지는 아래에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>발주 반려</DialogTitle>
          <DialogDescription>
            {poNo} 발주를 반려합니다. 확정 불가 사유를 남겨주세요.
            <br />
            반려 후에는 되돌릴 수 없습니다.
          </DialogDescription>
        </DialogHeader>

        <Field>
          <FieldLabel htmlFor="reject-reason">반려 사유 *</FieldLabel>
          <Textarea
            id="reject-reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="예: 단가 재협상 필요 / 수량 과다"
          />
          <p className="text-right text-xs text-muted-foreground">{trimmed.length}/500</p>
        </Field>

        {error && <p className="text-sm text-destructive">{getApiErrorMessage(error)}</p>}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            닫기
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleReject}
            disabled={!canSubmit}
            className="gap-1.5"
          >
            <XCircle className="size-4" />
            {isPending ? "반려 중…" : "반려"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
