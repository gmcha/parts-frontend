import { format } from "date-fns";
import { Check } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/apiError";

import { useReceiveOrder } from "../api/orderMutations";
import type { OrderDetail } from "../schemas/order";

const TODAY = format(new Date(), "yyyy-MM-dd");

export function ReceiveOrderDialog({
  order,
  disabled,
}: {
  order: OrderDetail;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [receivedAt, setReceivedAt] = useState(TODAY);
  const [quantities, setQuantities] = useState<number[]>([]);
  const { mutateAsync, isPending, error, reset } = useReceiveOrder();

  // 라인별 잔여(=발주-기입고) 수량
  const remainings = useMemo(
    () => order.lines.map((l) => l.orderedQty - l.receivedQty),
    [order.lines],
  );

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setReceivedAt(TODAY);
      setQuantities(remainings); // 기본값: 잔여 전량
    } else {
      reset(); // 이전 에러 초기화
    }
  };

  const setQty = (index: number, raw: string) => {
    const max = remainings[index];
    const value = Math.max(0, Math.min(max, Number(raw) || 0));
    setQuantities((prev) => prev.map((q, i) => (i === index ? value : q)));
  };

  const totalThis = quantities.reduce((s, q) => s + q, 0);
  const totalRemaining = remainings.reduce((s, q) => s + q, 0);

  const handleReceive = async () => {
    try {
      await mutateAsync({
        id: order.id,
        receivedAt,
        lines: order.lines.map((l, i) => ({ partCode: l.partCode, qty: quantities[i] ?? 0 })),
      });
      setOpen(false);
    } catch {
      // 실패 메시지는 아래 배너에서 표시
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button className="gap-1.5" disabled={disabled}>
            <Check className="size-4" />
            입고 처리
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            입고 처리
            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
              {order.poNo}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <Label>입고 일자</Label>
            <Input
              type="date"
              value={receivedAt}
              onChange={(e) => setReceivedAt(e.target.value)}
              className="w-56"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">라인별 입고 수량</p>
            <div className="rounded-xl border">
              <div className="overflow-x-auto">
                <div className="grid grid-cols-[minmax(10rem,1fr)_80px_120px_80px] gap-3 border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
                  <span>부품</span>
                  <span className="text-right">발주</span>
                  <span className="text-right">이번 입고</span>
                  <span className="text-right">잔여</span>
                </div>
                {order.lines.map((l, i) => {
                  const remainAfter = remainings[i] - (quantities[i] ?? 0);
                  return (
                    <div
                      key={l.partCode}
                      className="grid grid-cols-[minmax(10rem,1fr)_80px_120px_80px] items-center gap-3 border-b px-4 py-3 last:border-b-0"
                    >
                      <div>
                        <div className="text-sm font-medium">{l.partName}</div>
                        <div className="text-xs text-muted-foreground">{l.partCode}</div>
                      </div>
                      <span className="text-right text-sm">
                        {l.orderedQty.toLocaleString("ko-KR")}
                      </span>
                      <Input
                        type="number"
                        min={0}
                        max={remainings[i]}
                        value={quantities[i] ?? 0}
                        onChange={(e) => setQty(i, e.target.value)}
                        className="text-right"
                      />
                      <span
                        className={`text-right text-sm ${
                          remainAfter === 0 ? "text-muted-foreground" : "font-medium text-amber-600"
                        }`}
                      >
                        {remainAfter.toLocaleString("ko-KR")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-primary/5 px-4 py-3">
            <span className="text-sm text-muted-foreground">이번 입고 수량 합계</span>
            <span className="text-sm">
              <span className="text-lg font-bold text-primary">
                {totalThis.toLocaleString("ko-KR")}
              </span>{" "}
              <span className="text-muted-foreground">
                / {totalRemaining.toLocaleString("ko-KR")}
              </span>
            </span>
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{getApiErrorMessage(error)}</p>}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            취소
          </Button>
          <Button
            type="button"
            className="gap-1.5"
            onClick={handleReceive}
            disabled={isPending || totalThis === 0}
          >
            <Check className="size-4" />
            {isPending ? "처리 중…" : "입고 완료"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
