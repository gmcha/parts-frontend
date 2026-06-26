import { Menu } from "@base-ui/react/menu";
import { Ban, MoreVertical, Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";

import { useActivateVendor } from "../api/vendorMutations";
import { useVendor } from "../api/vendors";
import type { VendorListItem } from "../schemas/vendor";
import { DeactivateVendorDialog } from "./DeactivateVendorDialog";
import { EditVendorDialog } from "./EditVendorDialog";

// 목록 행 동작 메뉴. 수정·비활성화 다이얼로그는 전체 Vendor가 필요해 열릴 때만 단건 조회한다.
export function VendorRowActions({ vendor }: { vendor: VendorListItem }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const activate = useActivateVendor();

  // 다이얼로그가 열렸을 때만 전체 공급사 정보 조회 (행마다 미리 받지 않음)
  const needFull = editOpen || deactivateOpen;
  const { data: full } = useVendor(needFull ? vendor.code : "");

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          aria-label="공급사 행 동작 메뉴"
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
              {vendor.active ? (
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
                    activate.mutate(vendor.code);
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

      {/* 전체 정보 로드 후에만 다이얼로그 마운트 (열림 상태는 유지) */}
      {full && (
        <>
          <EditVendorDialog vendor={full.vendor} open={editOpen} onOpenChange={setEditOpen} />
          <DeactivateVendorDialog
            vendor={full.vendor}
            activePoCount={vendor.activePoCount}
            open={deactivateOpen}
            onOpenChange={setDeactivateOpen}
          />
        </>
      )}
    </>
  );
}
