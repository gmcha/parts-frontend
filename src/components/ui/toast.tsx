import { Toast } from "@base-ui/react/toast";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

// 토스트 목록 — Provider가 관리하는 toasts를 구독해 렌더.
function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className={cn(
        "absolute right-0 bottom-0 left-auto w-[calc(100vw-2rem)] max-w-sm rounded-lg border bg-popover p-4 text-popover-foreground shadow-lg",
        "[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-index)*-0.75rem))]",
        "[transition:transform_0.3s,opacity_0.3s] select-none",
        "data-[expanded]:[transform:translateY(calc(var(--toast-offset-y)*-1))]",
        "data-[starting-style]:[transform:translateY(150%)] data-[ending-style]:opacity-0",
        // 타입별 좌측 강조선
        "data-[type=error]:border-l-4 data-[type=error]:border-l-destructive",
        "data-[type=success]:border-l-4 data-[type=success]:border-l-emerald-500",
      )}
    >
      <Toast.Title className="text-sm font-semibold" />
      <Toast.Description className="mt-1 text-sm text-muted-foreground" />
      <Toast.Close
        aria-label="닫기"
        className="absolute top-2 right-2 rounded-md p-1 text-muted-foreground hover:bg-muted"
      >
        <X className="size-4" />
      </Toast.Close>
    </Toast.Root>
  ));
}

/** 토스트 뷰포트 — AppProviders 안(Toast.Provider 하위)에 한 번 마운트. */
export function Toaster() {
  return (
    <Toast.Portal>
      <Toast.Viewport className="fixed right-4 bottom-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col">
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  );
}
