import { X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";

import { useRejectSalesOrder } from "../api/salesOrderMutations";
import { REJECT_CAUSE_LABEL, type RejectCause, rejectCauseSchema } from "../schemas/salesOrder";

const NOTE_MAX = 300;

interface Props {
  soNumber: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRejected: () => void;
}

// 거절 사유 모달 — 사유(필수) + 메모. '기타'는 메모 필수.
export function RejectReasonDialog({ soNumber, open, onOpenChange, onRejected }: Props) {
  const [cause, setCause] = useState<RejectCause | "">("");
  const [note, setNote] = useState("");
  const reject = useRejectSalesOrder();

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      reject.reset();
      setCause("");
      setNote("");
    }
    onOpenChange(next);
  };

  const noteRequired = cause === "OTHER";
  const canConfirm = Boolean(cause) && (!noteRequired || note.trim().length > 0);

  const handleConfirm = async () => {
    if (!cause) return;
    try {
      await reject.mutateAsync({
        soNumber,
        rejectCause: cause,
        rejectNote: note.trim() || undefined,
      });
      handleOpenChange(false);
      onRejected();
    } catch {
      // 실패 메시지는 아래에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <X className="size-4 text-destructive" />
            거절 사유
            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-normal">
              {soNumber}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">
              사유 <span className="text-destructive">*</span>
            </label>
            <Select value={cause} onValueChange={(v) => setCause(v as RejectCause)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="사유 선택" />
              </SelectTrigger>
              <SelectContent>
                {rejectCauseSchema.options.map((c) => (
                  <SelectItem key={c} value={c}>
                    {REJECT_CAUSE_LABEL[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="reject-note" className="text-sm font-medium">
                메모{noteRequired && <span className="ml-1 text-destructive">*</span>}
              </label>
              <span className="text-xs text-muted-foreground">
                {note.length} / {NOTE_MAX}
              </span>
            </div>
            <Textarea
              id="reject-note"
              rows={3}
              maxLength={NOTE_MAX}
              placeholder="요청자에게 전달할 상세 사유를 입력하세요"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {reject.error && (
            <p className="text-sm text-destructive">{getApiErrorMessage(reject.error)}</p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
            취소
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="gap-1.5"
            disabled={!canConfirm || reject.isPending}
            onClick={handleConfirm}
          >
            <X className="size-4" />
            {reject.isPending ? "거절 중…" : "거절 확정"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
