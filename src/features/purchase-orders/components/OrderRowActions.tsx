import { Menu } from "@base-ui/react/menu";
import { Ban, MoreVertical, Pencil, Trash2, XCircle } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";

import type { Order } from "../schemas/order";
import { CancelOrderDialog } from "./CancelOrderDialog";
import { DeleteOrderDialog } from "./DeleteOrderDialog";
import { RejectOrderDialog } from "./RejectOrderDialog";

export function OrderRowActions({ order }: { order: Order }) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const navigate = useNavigate();
  const canEdit = order.status === "DRAFT"; // DRAFT에서만 수정 (백엔드 제약)
  const canDelete = order.status === "DRAFT"; // 물리 삭제도 DRAFT 전용 (백엔드 제약)
  const canCancel = order.status === "CONFIRMED"; // 취소(→CANCELED)는 CONFIRMED 전용 (백엔드 가드)
  const canReject = order.status === "DRAFT"; // 반려(→REJECTED)는 DRAFT 전용 (백엔드 가드)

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
              {canReject && (
                <Menu.Item
                  onClick={(e) => {
                    e.stopPropagation();
                    setRejectOpen(true);
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-amber-700 outline-none data-[highlighted]:bg-amber-50"
                >
                  <XCircle className="size-4" />
                  반려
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
                    setDeleteOpen(true);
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

      <CancelOrderDialog poNo={order.poNo} open={cancelOpen} onOpenChange={setCancelOpen} />
      <RejectOrderDialog poNo={order.poNo} open={rejectOpen} onOpenChange={setRejectOpen} />
      <DeleteOrderDialog poNo={order.poNo} open={deleteOpen} onOpenChange={setDeleteOpen} />
    </>
  );
}
