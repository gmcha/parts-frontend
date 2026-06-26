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

import { useDeactivateWarehouse } from "../api/warehouseMutations";

// 창고 비활성화 확인 다이얼로그(제어형). 트리거는 호출 측(상세 버튼·목록 케밥)에서 둔다.
// 창고 비활성화는 사유 입력이 없고 되돌릴 수 있어 단순 확인만 받는다.
export function DeactivateWarehouseDialog({
  code,
  open,
  onOpenChange,
}: {
  code: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { mutateAsync, isPending, error, reset } = useDeactivateWarehouse();

  const handleOpenChange = (next: boolean) => {
    if (!next) reset(); // 닫을 때 이전 에러 초기화
    onOpenChange(next);
  };

  const handleDeactivate = async () => {
    try {
      await mutateAsync(code);
      handleOpenChange(false);
    } catch {
      // 실패 메시지는 아래에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>창고 비활성화</DialogTitle>
          <DialogDescription>
            {code} 창고를 비활성화하시겠어요?
            <br />
            목록에서 INACTIVE로 표시되며, 언제든 다시 활성화할 수 있어요.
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
            onClick={handleDeactivate}
            disabled={isPending}
            className="gap-1.5"
          >
            <Ban className="size-4" />
            {isPending ? "처리 중…" : "비활성화"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
