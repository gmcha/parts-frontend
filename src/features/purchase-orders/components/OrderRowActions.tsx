import { Menu } from "@base-ui/react/menu";
import { Ban, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/apiError";

import { useDeleteOrder } from "../api/orderMutations";
import type { Order } from "../schemas/order";
import { CancelOrderDialog } from "./CancelOrderDialog";

export function OrderRowActions({ order }: { order: Order }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const navigate = useNavigate();
  const { mutateAsync, isPending, error: deleteError, reset } = useDeleteOrder();
  const canEdit = order.status === "DRAFT"; // DRAFT에서만 수정 가능 (백엔드 제약)
  const canDelete = order.status === "DRAFT"; // 삭제도 DRAFT 전용 (백엔드 제약)
  const canCancel = order.status === "DRAFT" || order.status === "CONFIRMED"; // 발주 취소 가능 상태

  const handleDeleteOpenChange = (next: boolean) => {
    if (!next) reset(); // 닫을 때 이전 에러 초기화
    setConfirmOpen(next);
  };

  const handleDelete = async () => {
    try {
      await mutateAsync(order.id);
      setConfirmOpen(false);
    } catch {
      // 실패 메시지는 다이얼로그에서 표시
    }
  };

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          aria-label="발주 행 동작 메뉴"
          onClick={(e) => e.stopPropagation()}
          className="rounded-md p-1 text-muted-foreground hover:bg-muted"
        >
          <MoreVertical className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner side="bottom" align="end" sideOffset={4}>
            <Menu.Popup className="z-50 min-w-32 rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none">
              {canEdit && (
                <Menu.Item
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/purchase-orders/${order.id}/edit`);
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-muted"
                >
                  <Pencil className="size-4" />
                  수정
                </Menu.Item>
              )}
              {canCancel && (
                <Menu.Item
                  onClick={(e) => {
                    e.stopPropagation();
                    setCancelOpen(true);
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-destructive outline-none data-[highlighted]:bg-destructive/10"
                >
                  <Ban className="size-4" />
                  발주 취소
                </Menu.Item>
              )}
              {canDelete && (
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
              )}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Dialog open={confirmOpen} onOpenChange={handleDeleteOpenChange}>
        <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>발주 삭제</DialogTitle>
            <DialogDescription>
              {order.poNo} 발주를 삭제하시겠어요? 이 작업은 되돌릴 수 없습니다.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <p className="text-sm text-destructive">{getApiErrorMessage(deleteError)}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleDeleteOpenChange(false)}>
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

      <CancelOrderDialog poNo={order.poNo} open={cancelOpen} onOpenChange={setCancelOpen} />
    </>
  );
}
