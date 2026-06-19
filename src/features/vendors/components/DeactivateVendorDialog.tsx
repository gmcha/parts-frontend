import { AlertTriangle, Ban } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { useDeactivateVendor } from "../api/vendorMutations";
import {
  DEACTIVATION_REASON_LABEL,
  type DeactivationReason,
  deactivationReasonSchema,
  type Vendor,
} from "../schemas/vendor";

const REASON_OPTIONS = deactivationReasonSchema.options;

export function DeactivateVendorDialog({ vendor }: { vendor: Vendor }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<DeactivationReason | null>(null);
  const [note, setNote] = useState("");
  const { mutateAsync, isPending } = useDeactivateVendor();

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setReason(null);
      setNote("");
    }
  };

  const handleDeactivate = async () => {
    if (!reason) return;
    await mutateAsync({ code: vendor.code, input: { reason, note: note.trim() || undefined } });
    handleOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button variant="destructive" className="gap-1.5">
            <Ban className="size-4" />
            비활성화
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>공급사 비활성화</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <div className="flex gap-3 rounded-xl bg-destructive/10 p-4">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
            <div className="text-sm">
              <p className="font-semibold text-destructive">
                {vendor.name} 을(를) 비활성화하시겠어요?
              </p>
              <p className="mt-1 text-muted-foreground">
                비활성 상태에서는{" "}
                <span className="font-medium text-foreground">신규 PO 생성이 차단</span> 됩니다.
              </p>
              <p className="text-muted-foreground">
                진행 중인 PO {vendor.activePoCount}건은 그대로 유지되며, 입고 처리는 가능합니다.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>
              비활성 사유 <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {REASON_OPTIONS.map((value) => {
                const selected = reason === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setReason(value)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                      selected
                        ? "border-primary bg-primary/5 font-medium"
                        : "border-input hover:bg-accent",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full border",
                        selected ? "border-primary" : "border-muted-foreground/40",
                      )}
                    >
                      {selected && <span className="size-2 rounded-full bg-primary" />}
                    </span>
                    {DEACTIVATION_REASON_LABEL[value]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>상세 메모</Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="비활성화 사유나 참고 사항을 입력하세요."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            취소
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDeactivate}
            disabled={isPending || !reason}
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
