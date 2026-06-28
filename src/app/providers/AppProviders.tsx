import { Toast } from "@base-ui/react/toast";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

import { Toaster } from "@/components/ui/toast";
import { queryClient } from "@/lib/query-client";
import { toastManager } from "@/lib/toast";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Toast.Provider toastManager={toastManager} timeout={2000}>
        {children}
        <Toaster />
        <ReactQueryDevtools initialIsOpen={false} />
      </Toast.Provider>
    </QueryClientProvider>
  );
}
