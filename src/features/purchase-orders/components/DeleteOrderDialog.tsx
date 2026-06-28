import { Trash2 } from "lucide-react";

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
import { toastSuccess } from "@/lib/toast";

import { useDeleteOrder } from "../api/orderMutations";

// 발주 물리 삭제 확인 다이얼로그(제어형). DRAFT 전용. 트리거는 호출 측에서 둔다(상세 버튼·목록 메뉴 공용).
export function DeleteOrderDialog({
  poNo,
  open,
  onOpenChange,
  onDeleted,
}: {
  poNo: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void; // 삭제 성공 후 후처리(상세→목록 이동 등). 목록 행에선 미전달(refetch로 행이 사라짐)
}) {
  const { mutateAsync, isPending, error, reset } = useDeleteOrder();

  const handleOpenChange = (next: boolean) => {
    if (!next) reset(); // 닫을 때 이전 에러 초기화
    onOpenChange(next);
  };

  const handleDelete = async () => {
    try {
      await mutateAsync(poNo);
      toastSuccess(`${poNo} 발주를 삭제했습니다.`);
      handleOpenChange(false);
      onDeleted?.();
    } catch {
      // 실패 메시지는 아래에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>발주 삭제</DialogTitle>
          <DialogDescription>
            {poNo} 발주를 삭제하시겠어요?
            <br />이 작업은 되돌릴 수 없습니다.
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
            onClick={handleDelete}
            disabled={isPending}
            className="gap-1.5"
          >
            <Trash2 className="size-4" />
            {isPending ? "삭제 중…" : "삭제"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
