import { Ban } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/apiError";

import { useCancelOrder } from "../api/orderMutations";

// 발주 취소 확인 다이얼로그(제어형). 트리거는 호출 측에서 둔다(상세 버튼·목록 메뉴 공용).
export function CancelOrderDialog({
  poNo,
  open,
  onOpenChange,
}: {
  poNo: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { mutateAsync, isPending, error, reset } = useCancelOrder();

  const handleOpenChange = (next: boolean) => {
    if (!next) reset(); // 닫을 때 이전 에러 초기화
    onOpenChange(next);
  };

  const handleCancel = async () => {
    try {
      await mutateAsync(poNo);
      handleOpenChange(false);
    } catch {
      // 실패 메시지는 아래에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>발주 취소</DialogTitle>
          <DialogDescription>
            {poNo} 발주를 취소하시겠어요?
            <br />
            취소 후에는 되돌릴 수 없습니다.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{getApiErrorMessage(error)}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            닫기
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleCancel}
            disabled={isPending}
            className="gap-1.5"
          >
            <Ban className="size-4" />
            {isPending ? "취소 중…" : "발주 취소"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
