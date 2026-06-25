import { Menu } from "@base-ui/react/menu";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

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

import { useDeleteSalesOrder } from "../api/salesOrderMutations";
import { useSoNav } from "../hooks/useSoNav";
import type { SalesOrder } from "../schemas/salesOrder";

// DRAFT 행에서만 노출되는 ⋮ 메뉴 — 수정 / 삭제.
export function SalesOrderRowActions({ order }: { order: SalesOrder }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const navigate = useNavigate();
  const { editPath } = useSoNav();
  const { mutateAsync, isPending, error, reset } = useDeleteSalesOrder();

  const handleOpenChange = (next: boolean) => {
    if (!next) reset(); // 닫을 때 이전 에러 초기화
    setConfirmOpen(next);
  };

  const handleDelete = async () => {
    try {
      await mutateAsync(order.soNumber);
      setConfirmOpen(false);
    } catch {
      // 실패 메시지는 다이얼로그에서 표시
    }
  };

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          aria-label="주문 동작 메뉴"
          onClick={(e) => e.stopPropagation()}
          className="rounded-md p-1 text-muted-foreground hover:bg-muted"
        >
          <MoreVertical className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner side="bottom" align="end" sideOffset={4}>
            <Menu.Popup className="z-50 min-w-32 rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none">
              <Menu.Item
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(editPath(order.soNumber));
                }}
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-muted"
              >
                <Pencil className="size-4" />
                수정
              </Menu.Item>
              <Menu.Item
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmOpen(true);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-destructive outline-none data-[highlighted]:bg-destructive/10"
              >
                <Trash2 className="size-4" />
                삭제
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Dialog open={confirmOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>주문 삭제</DialogTitle>
            <DialogDescription>
              {order.soNumber} 요청을 삭제하시겠어요?
              <br />이 작업은 되돌릴 수 없습니다.
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-sm text-destructive">{getApiErrorMessage(error)}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              취소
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
    </>
  );
}
