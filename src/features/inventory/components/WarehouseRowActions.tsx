import { Menu } from "@base-ui/react/menu";
import { Ban, MoreVertical, Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";

import { useActivateWarehouse } from "../api/warehouseMutations";
import type { Warehouse } from "../schemas/warehouse";
import { DeactivateWarehouseDialog } from "./DeactivateWarehouseDialog";
import { EditWarehouseDialog } from "./EditWarehouseDialog";

export function WarehouseRowActions({ warehouse }: { warehouse: Warehouse }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const activate = useActivateWarehouse();

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          aria-label="창고 작업 메뉴"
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
              {warehouse.active ? (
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
                    activate.mutate(warehouse.code);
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

      <EditWarehouseDialog warehouse={warehouse} open={editOpen} onOpenChange={setEditOpen} />
      <DeactivateWarehouseDialog
        code={warehouse.code}
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
      />
    </>
  );
}
