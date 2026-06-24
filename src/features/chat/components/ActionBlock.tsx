import { ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router";

import { CHAT_PREFILL_STATE_KEY, isAllowedActionPath, parseChatAction } from "../schemas/action";

// 응답의 ```action 블록 → 실행 버튼. 클릭 시 allowlist 검증 후 페이지로 이동하고 prefill을 nav state로 넘긴다.
// 쓰기는 직접 하지 않고 인증된 폼으로 보내 사용자가 확인·제출한다(write-handoff 원칙).
export function ActionBlock({ json }: { json: string }) {
  const navigate = useNavigate();
  const action = parseChatAction(json);
  if (!action || !isAllowedActionPath(action.path)) return null;

  return (
    <button
      type="button"
      onClick={() => {
        navigate(action.path, { state: { [CHAT_PREFILL_STATE_KEY]: action.prefill } });
        // 오버레이 챗 창이 이동한 페이지를 가리지 않게 닫기 요청(ChatDockLayout이 수신).
        window.dispatchEvent(new CustomEvent("erp-chat:navigated"));
      }}
      className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/5 px-3 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
    >
      <ArrowUpRight className="size-4" />
      {action.label ?? "바로 가기"}
    </button>
  );
}
