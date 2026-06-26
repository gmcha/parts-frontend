import { Menu } from "@base-ui/react/menu";
import { Ban, MoreVertical, Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";

import { useRole } from "@/features/auth/hooks/useRole";

import { useUpdateUser } from "../api/users";
import type { User } from "../schemas/user";
import { DeactivateUserDialog } from "./DeactivateUserDialog";

export function UserRowActions({ user, onEdit }: { user: User; onEdit: (user: User) => void }) {
  const { isAdmin } = useRole();
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const activate = useUpdateUser();

  // 수정·상태변경은 ADMIN만 — 그 외 메뉴 미노출
  if (!isAdmin) return null;

  const suspended = user.status === "SUSPENDED";

  const handleActivate = () =>
    activate.mutate({
      id: user.id,
      input: {
        name: user.name,
        position: user.position ?? "",
        role: user.role,
        status: "ACTIVE",
        tenancyCode: user.tenancyCode,
      },
    });

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          aria-label="사용자 행 동작 메뉴"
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
                  onEdit(user);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-muted"
              >
                <Pencil className="size-4" />
                수정
              </Menu.Item>
              {suspended ? (
                <Menu.Item
                  disabled={activate.isPending}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleActivate();
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-muted"
                >
                  <RotateCcw className="size-4" />
                  활성화
                </Menu.Item>
              ) : (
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
              )}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <DeactivateUserDialog user={user} open={deactivateOpen} onOpenChange={setDeactivateOpen} />
    </>
  );
}
