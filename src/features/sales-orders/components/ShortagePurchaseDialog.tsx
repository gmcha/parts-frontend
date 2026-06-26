import { useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CHAT_PREFILL_STATE_KEY } from "@/features/chat/schemas/action";

// 승인 화면 부족 라인 1건 (발주 후보)
export interface ShortageLine {
  sku: string;
  name: string;
  unit: string;
  requestedQty: number; // 지점 요청 수량 (발주 수량 기본값)
  shortageQty: number; // 요청 − 가용
  availableStock: number;
}

interface Props {
  onClose: () => void;
  soNumber: string;
  warehouseCode: string; // 입고될 본사 창고 코드
  warehouseName: string;
  shortageLines: ShortageLine[];
}

// "발주 요청서를 만들까요?" 확인 모달.
// 예 → 구매 요청 접수(본사 발주 생성) 화면으로 부족 품목을 담은 채 이동(prefill).
// 공급사 선택·수량 조정·실제 발주 생성은 그 화면에서 한다.
export function ShortagePurchaseDialog({
  onClose,
  soNumber,
  warehouseCode,
  warehouseName,
  shortageLines,
}: Props) {
  const navigate = useNavigate();

  const goToIntake = () => {
    navigate("/purchase-orders/new", {
      state: {
        // OrderCreatePage가 읽는 prefill 규약 — sku만 주면 부품 마스터(단가·ID)는 자동 보강
        [CHAT_PREFILL_STATE_KEY]: {
          warehouseId: warehouseCode,
          memo: `${soNumber} 부족분 발주`,
          items: shortageLines.map((l) => ({ sku: l.sku, qty: l.requestedQty })),
        },
      },
    });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>발주 요청서를 만들까요?</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{warehouseName}</span>의 부족 품목{" "}
            <span className="font-medium text-foreground">{shortageLines.length}건</span>을 담아
            구매 요청 접수 화면으로 이동합니다. 공급사 선택과 수량 조정은 그 화면에서 하면 됩니다.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            아니오
          </Button>
          <Button type="button" onClick={goToIntake}>
            예, 발주 만들기
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
