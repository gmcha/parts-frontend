import { Menu } from "@base-ui/react/menu";
import { Ban, MoreVertical, Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";

import { useRole } from "@/features/auth/hooks/useRole";

import { useActivateItem } from "../api/itemMutations";
import type { ItemStatus } from "../schemas/item";
import { DeactivateItemDialog } from "./DeactivateItemDialog";
import { EditItemDialog } from "./EditItemDialog";

export function ItemRowActions({
  sku,
  status,
  name,
}: {
  sku: string;
  status: ItemStatus;
  name?: string;
}) {
  const { isHq } = useRole();
  const [editOpen, setEditOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const activate = useActivateItem();

  // 수정·상태변경은 ADMIN·HQ_*만 — 지점은 메뉴 미노출
  if (!isHq) return null;

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          aria-label="부품 행 동작 메뉴"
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
                  setEditOpen(true);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-muted"
              >
                <Pencil className="size-4" />
                수정
              </Menu.Item>
              {status === "ACTIVE" ? (
                <Menu.Item
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeactivateOpen(true);
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-destructive outline-none data-[highlighted]:bg-destructive/10"
                >
                  <Ban className="size-4" />
                  비활성화
                </Menu.Item>
              ) : (
                <Menu.Item
                  disabled={activate.isPending}
                  onClick={(e) => {
                    e.stopPropagation();
                    activate.mutate(sku);
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-muted"
                >
                  <RotateCcw className="size-4" />
                  활성화
                </Menu.Item>
              )}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <EditItemDialog sku={sku} open={editOpen} onOpenChange={setEditOpen} />
      <DeactivateItemDialog
        sku={sku}
        name={name}
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
      />
    </>
  );
}
