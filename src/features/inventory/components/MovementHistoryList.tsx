import type { Movement } from "../schemas/movement";
import { MovementTypeBadge } from "./MovementTypeBadge";

// 로컬 기준 날짜키(YYYY-MM-DD)와 시각(HH:MM:SS)
const dateKey = (iso: string) => new Date(iso).toLocaleDateString("sv-SE");
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-GB");

function relativeLabel(key: string): string | null {
  const today = new Date().toLocaleDateString("sv-SE");
  const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString("sv-SE");
  if (key === today) return "오늘";
  if (key === yesterday) return "어제";
  return null;
}

interface DateGroup {
  date: string;
  items: Movement[];
}

function groupByDate(items: Movement[]): DateGroup[] {
  const groups: DateGroup[] = [];
  for (const m of items) {
    const key = dateKey(m.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.date === key) last.items.push(m);
    else groups.push({ date: key, items: [m] });
  }
  return groups;
}

function MovementRow({ m }: { m: Movement }) {
  const sign = m.quantityChange > 0 ? "+" : "";
  return (
    <div className="flex items-center gap-4 px-4 py-3 text-sm">
      <span className="w-20 shrink-0 text-muted-foreground">{timeOf(m.createdAt)}</span>
      <div className="min-w-0 flex-1">
        <span className="font-medium">{m.itemName}</span>
        <span className="ml-2 text-xs text-muted-foreground">{m.sku}</span>
      </div>
      <span className="w-28 shrink-0 truncate text-muted-foreground">{m.warehouseName}</span>
      <span className="w-16 shrink-0">
        <MovementTypeBadge type={m.type} />
      </span>
      <span
        className={`w-20 shrink-0 text-right font-semibold ${
          m.quantityChange < 0 ? "text-red-600" : "text-emerald-600"
        }`}
      >
        {sign}
        {m.quantityChange}
        <span className="ml-0.5 text-xs font-normal text-muted-foreground">EA</span>
      </span>
      <span className="w-40 shrink-0 truncate text-right text-xs text-muted-foreground">
        {m.referenceNo ?? m.reason ?? "—"}
      </span>
    </div>
  );
}

export function MovementHistoryList({ items }: { items: Movement[] }) {
  const groups = groupByDate(items);

  return (
    <div className="divide-y divide-border/40">
      {groups.map((g) => {
        const rel = relativeLabel(g.date);
        return (
          <div key={g.date}>
            <div className="flex items-center gap-2 border-y border-border/40 bg-muted/60 px-4 py-2.5">
              <span className="text-sm font-semibold text-foreground">{g.date}</span>
              {rel && <span className="text-xs text-muted-foreground">{rel}</span>}
              <span className="ml-1 rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">
                {g.items.length}건
              </span>
            </div>
            <div className="divide-y divide-border/20">
              {g.items.map((m) => (
                <MovementRow key={m.id} m={m} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
