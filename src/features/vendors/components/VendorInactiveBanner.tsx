import { Ban } from "lucide-react";

import { Button } from "@/components/ui/Button";

import { type Deactivation, DEACTIVATION_REASON_LABEL } from "../schemas/vendor";

export function VendorInactiveBanner({ info }: { info: Deactivation | null }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-3">
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <Ban className="size-4" />
        </span>
        <div className="text-sm">
          <p className="font-semibold text-destructive">이 공급사는 비활성 상태입니다.</p>
          <p className="text-muted-foreground">
            신규 PO 생성이 차단됩니다
            {info && (
              <>
                {` · ${DEACTIVATION_REASON_LABEL[info.reason]}`}
                {info.note ? ` · ${info.note}` : ""} ({info.at}, {info.by})
              </>
            )}
          </p>
        </div>
      </div>
      <Button variant="outline" size="sm" className="shrink-0">
        이력 보기
      </Button>
    </div>
  );
}
