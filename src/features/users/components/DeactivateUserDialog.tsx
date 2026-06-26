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

import { useUpdateUser } from "../api/users";
import type { User } from "../schemas/user";

// 사용자 비활성화 확인 다이얼로그(제어형). 별도 상태변경 API가 없어 useUpdateUser로 status만 SUSPENDED 전송.
// 기존 필드(이름·직급·역할·소속)는 그대로 유지한다.
export function DeactivateUserDialog({
  user,
  open,
  onOpenChange,
}: {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { mutateAsync, isPending, error, reset } = useUpdateUser();

  const handleOpenChange = (next: boolean) => {
    if (!next) reset(); // 닫을 때 이전 에러 초기화
    onOpenChange(next);
  };

  const handleDeactivate = async () => {
    try {
      await mutateAsync({
        id: user.id,
        input: {
          name: user.name,
          position: user.position ?? "",
          role: user.role,
          status: "SUSPENDED",
          tenancyCode: user.tenancyCode,
        },
      });
      handleOpenChange(false);
    } catch {
      // 실패 메시지는 아래에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>사용자 비활성화</DialogTitle>
          <DialogDescription>
            {user.name}({user.employeeNumber}) 계정을 비활성화하시겠어요?
            <br />
            비활성 상태에서는 로그인이 차단되며, 언제든 다시 활성화할 수 있어요.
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
