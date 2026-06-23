import { Chart as ChartJS, type ChartData, type ChartOptions, registerables } from "chart.js";
import { Download } from "lucide-react";
import { useRef } from "react";
import { Bar, Doughnut, Line, Pie } from "react-chartjs-2";

// Chart.js v4는 사용하는 컨트롤러/스케일/엘리먼트를 등록해야 한다(전체 등록 — 4종 타입 모두 커버).
ChartJS.register(...registerables);

type SupportedType = "bar" | "line" | "pie" | "doughnut";
const SUPPORTED: SupportedType[] = ["bar", "line", "pie", "doughnut"];
// 라이트·다크 양쪽에서 무난한 팔레트.
const PALETTE = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#3b82f6",
  "#a855f7",
  "#ec4899",
  "#14b8a6",
];

interface ChartSpec {
  type: SupportedType;
  title?: string;
  labels: string[];
  datasets: { label?: string; data: number[] }[];
}

// LLM이 낸 ```chart JSON을 안전하게 파싱·검증한다. 형식이 어긋나면 null(폴백 노출).
function parseSpec(raw: string): ChartSpec | null {
  try {
    const parsed = JSON.parse(raw) as {
      type?: unknown;
      title?: unknown;
      labels?: unknown;
      datasets?: unknown;
    };
    if (typeof parsed.type !== "string" || !SUPPORTED.includes(parsed.type as SupportedType)) {
      return null;
    }
    if (!Array.isArray(parsed.labels) || !Array.isArray(parsed.datasets)) return null;
    const datasets = (parsed.datasets as { label?: unknown; data?: unknown }[])
      .filter((d) => d && Array.isArray(d.data))
      .map((d) => ({
        label: typeof d.label === "string" ? d.label : undefined,
        // 숫자로 변환 안 되는 값(NaN·Infinity)은 0으로 — 라벨과 길이를 맞춰 차트가 깨지지 않게.
        data: (d.data as unknown[]).map((v) => {
          const n = Number(v);
          return Number.isFinite(n) ? n : 0;
        }),
      }));
    if (datasets.length === 0) return null;
    return {
      type: parsed.type as SupportedType,
      title: typeof parsed.title === "string" ? parsed.title : undefined,
      labels: (parsed.labels as unknown[]).map(String),
      datasets,
    };
  } catch {
    return null;
  }
}

/**
 * 어시스턴트 응답 안의 ```chart 코드블록을 Chart.js 차트로 렌더한다.
 * JSON이 깨졌거나 형식이 어긋나면 원문을 코드블록으로 폴백 노출(깨진 화면 방지).
 */
export function ChartMessage({ json }: { json: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const spec = parseSpec(json);
  if (!spec) {
    return (
      <pre className="my-1 overflow-x-auto rounded bg-black/10 p-2 text-xs">{json.trim()}</pre>
    );
  }

  const isPie = spec.type === "pie" || spec.type === "doughnut";
  const data: ChartData<SupportedType> = {
    labels: spec.labels,
    datasets: spec.datasets.map((d, i) =>
      isPie
        ? {
            label: d.label,
            data: d.data,
            backgroundColor: spec.labels.map((_, j) => PALETTE[j % PALETTE.length]),
            borderWidth: 0,
          }
        : {
            label: d.label,
            data: d.data,
            backgroundColor: PALETTE[i % PALETTE.length],
            borderColor: PALETTE[i % PALETTE.length],
            borderWidth: spec.type === "line" ? 2 : 0,
          },
    ),
  };

  const options: ChartOptions<SupportedType> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: isPie || spec.datasets.length > 1,
        labels: { boxWidth: 12, font: { size: 11 } },
      },
      title: { display: Boolean(spec.title), text: spec.title, font: { size: 12 } },
    },
    scales: isPie
      ? undefined
      : {
          x: { ticks: { font: { size: 10 } } },
          y: { beginAtZero: true, ticks: { font: { size: 10 } } },
        },
  };

  // 차트 캔버스를 흰 배경 PNG로 저장한다(제목·범례·차트만 — 텍스트 리스트는 캔버스 밖이라 포함되지 않음).
  const downloadChart = () => {
    const source = containerRef.current?.querySelector("canvas");
    if (!source) return;
    const padY = Math.round(source.height * 0.12); // 상하 여백 추가(좌우 대비 좁아 보이는 것 보정)
    const out = document.createElement("canvas");
    out.width = source.width;
    out.height = source.height + padY * 2;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(source, 0, padY);
    const link = document.createElement("a");
    link.download = `${spec.title ?? "chart"}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  };

  const renderChart = () => {
    switch (spec.type) {
      case "bar":
        return <Bar data={data as ChartData<"bar">} options={options as ChartOptions<"bar">} />;
      case "line":
        return <Line data={data as ChartData<"line">} options={options as ChartOptions<"line">} />;
      case "pie":
        return <Pie data={data as ChartData<"pie">} options={options as ChartOptions<"pie">} />;
      case "doughnut":
        return (
          <Doughnut
            data={data as ChartData<"doughnut">}
            options={options as ChartOptions<"doughnut">}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div ref={containerRef} className="group relative my-1 h-48 w-full">
      {renderChart()}
      <button
        type="button"
        onClick={downloadChart}
        aria-label="차트 이미지 저장"
        title="차트 이미지 저장"
        className="absolute right-1 top-1 rounded-md bg-card/80 p-1 text-muted-foreground opacity-0 shadow-sm transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
      >
        <Download className="size-4" />
      </button>
    </div>
  );
}
