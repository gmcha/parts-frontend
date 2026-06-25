import ReactMarkdown from "react-markdown";
import remarkCjkFriendly from "remark-cjk-friendly";
import remarkCjkFriendlyGfmStrikethrough from "remark-cjk-friendly-gfm-strikethrough";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

import { ActionBlock } from "./ActionBlock";
import { ChartMessage } from "./ChartMessage";
import { CopyableTable } from "./CopyableTable";

interface Segment {
  kind: "md" | "chart" | "action";
  value: string;
}

// 응답에서 ```chart·```action 코드블록을 떼어내 각각 차트·실행버튼으로, 나머지는 markdown으로 렌더한다.
function splitBlocks(text: string): Segment[] {
  const regex = /```(chart|action)\s*\n([\s\S]*?)```/g;
  const segments: Segment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: "md", value: text.slice(lastIndex, match.index) });
    }
    segments.push({ kind: match[1] as "chart" | "action", value: match[2] ?? "" });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ kind: "md", value: text.slice(lastIndex) });
  }
  return segments.length > 0 ? segments : [{ kind: "md", value: text }];
}

// 모델이 규칙을 어기고 가끔 내는 HTML 태그 방어 — react-markdown은 raw HTML을 렌더하지 않아(XSS 안전) <br> 등이 글자로 노출된다.
// rehype-raw(위험) 대신 여기서 중화하되, **코드는 보존**한다: 펜스(```...```)·인라인(`...`) 코드 구간은 건드리지 않아
// 챗봇이 답하는 HTML/XML 예시 원문이 훼손되지 않게 한다. split 캡처 그룹으로 코드 구간이 홀수 인덱스에 분리·보존된다.
// 코드 밖 텍스트에서만: <br>·블록 태그(p/div)는 공백으로(문장 붙음 방지), 인라인 포매팅 태그는 제거(텍스트 보존). 'a < b' 비교는 화이트리스트라 무영향.
function stripStrayHtml(md: string): string {
  return md
    .split(/(```[\s\S]*?```|`[^`\n]*`)/g)
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part
            .replace(/<br\s*\/?>/gi, " ")
            .replace(/<\/?(?:p|div)\b[^>]*>/gi, " ")
            .replace(/<\/?(?:span|font|small|sub|sup|u|b|i|em|strong|center)\b[^>]*>/gi, ""),
    )
    .join("");
}

/**
 * 어시스턴트 응답을 markdown으로 렌더한다 — Gemini가 표·**굵게**·목록·제목으로 답하는데 raw text로 두면
 * `|---|`·`**`·`#`이 그대로 노출되기 때문. remark-gfm으로 GFM(표·취소선·체크박스)을 지원한다.
 *
 * remark-cjk-friendly는 CommonMark의 flanking 규칙이 한글 인접 강조를 닫지 못하는 문제를 푼다
 * (예: `**강남 1지점(WH-BR-001)**의` — 닫는 `**`가 `)` 다음 `의` 앞이라 강조가 안 닫힘).
 * 취소선(`~~`)의 같은 문제는 strikethrough 확장이 따로 처리한다. 순서는 gfm → cjk-friendly 고정.
 *
 * react-markdown 기본값은 raw HTML을 렌더하지 않아 XSS에 안전하다(rehype-raw 미사용).
 */
export function MarkdownMessage({ text }: { text: string }) {
  return (
    <div
      className={cn(
        "relative space-y-2 break-words text-sm",
        "[&_p]:leading-relaxed",
        // 표는 좁은 말풍선에서 가로 스크롤로 흘려보낸다
        "[&_table]:my-1 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:border-collapse",
        "[&_th]:border [&_th]:border-foreground/25 [&_th]:px-1.5 [&_th]:py-1 [&_th]:text-left [&_th]:text-[0.95rem] [&_th]:font-semibold",
        "[&_td]:border [&_td]:border-foreground/25 [&_td]:px-1.5 [&_td]:py-0.5",
        "[&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_li]:my-0.5",
        // GFM 체크박스(- [ ] / - [x])는 디스크 불릿 대신 체크박스만 보이게
        "[&_li:has(input)]:list-none [&_li:has(input)]:-ml-4 [&_input[type=checkbox]]:mr-1.5",
        "[&_code]:rounded [&_code]:bg-black/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs",
        "[&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-black/10 [&_pre]:p-2",
        "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
        "[&_a]:underline [&_a]:underline-offset-2",
        // 제목 — 좁은 말풍선이라 단계별로 살짝만 키운다
        "[&_h1]:mt-1 [&_h1]:text-base [&_h1]:font-semibold",
        "[&_h2]:mt-1 [&_h2]:text-[0.95rem] [&_h2]:font-semibold",
        "[&_h3]:mt-1 [&_h3]:text-sm [&_h3]:font-semibold",
        "[&_h4]:mt-1 [&_h4]:text-sm [&_h4]:font-semibold [&_h5]:font-semibold [&_h6]:font-semibold",
        "[&_strong]:font-semibold [&_em]:italic [&_del]:line-through",
        "[&_blockquote]:border-l-2 [&_blockquote]:border-border/60 [&_blockquote]:pl-2 [&_blockquote]:text-muted-foreground",
        "[&_hr]:my-2 [&_hr]:border-border/60",
      )}
    >
      {splitBlocks(text).map((segment, index) =>
        segment.kind === "chart" ? (
          <ChartMessage key={index} json={segment.value} />
        ) : segment.kind === "action" ? (
          <ActionBlock key={index} json={segment.value} />
        ) : segment.value.trim() ? (
          <ReactMarkdown
            key={index}
            remarkPlugins={[remarkGfm, remarkCjkFriendly, remarkCjkFriendlyGfmStrikethrough]}
            components={{ table: CopyableTable }}
          >
            {stripStrayHtml(segment.value)}
          </ReactMarkdown>
        ) : null,
      )}
    </div>
  );
}
