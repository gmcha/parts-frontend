import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { OrderLine } from "../schemas/order";
import { LineStatusBadge } from "./LineStatusBadge";

export function OrderDetailLines({ lines }: { lines: OrderLine[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>부품</TableHead>
          <TableHead>단위</TableHead>
          <TableHead className="text-right">발주 수량</TableHead>
          <TableHead className="text-right">입고 수량</TableHead>
          <TableHead className="text-right">발주 단가</TableHead>
          <TableHead className="text-right">금액</TableHead>
          <TableHead>상태</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((l, index) => (
          <TableRow key={`${l.partCode}-${index}`}>
            <TableCell>
              <div className="font-medium">{l.partName}</div>
              <div className="text-xs text-muted-foreground">{l.partCode}</div>
            </TableCell>
            <TableCell className="text-muted-foreground">{l.unit}</TableCell>
            <TableCell className="text-right">{l.orderedQty.toLocaleString("ko-KR")}</TableCell>
            <TableCell className="text-right">
              <span
                className={
                  l.receivedQty >= l.orderedQty
                    ? "font-medium text-emerald-700 underline underline-offset-4"
                    : "text-muted-foreground"
                }
              >
                {l.receivedQty.toLocaleString("ko-KR")} / {l.orderedQty.toLocaleString("ko-KR")}
              </span>
            </TableCell>
            <TableCell className="text-right text-muted-foreground">
              {l.unitPrice.toLocaleString("ko-KR")}
            </TableCell>
            <TableCell className="text-right font-medium">
              ₩ {l.amount.toLocaleString("ko-KR")}
            </TableCell>
            <TableCell>
              <LineStatusBadge status={l.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
