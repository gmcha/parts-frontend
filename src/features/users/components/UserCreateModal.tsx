import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { UserCreateForm } from "./UserCreateForm";

/**
 * 사용자 등록 모달 — 목록 화면(/users)의 "사용자 추가" 트리거.
 * 폼 본체는 UserCreateForm 공유. 닫을 때마다 key로 폼을 remount해 초기화한다.
 */
export function UserCreateModal() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="gap-1.5">
            <Plus className="size-4" />
            사용자 추가
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>사용자 추가</DialogTitle>
        </DialogHeader>
        <UserCreateForm key={String(open)} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
