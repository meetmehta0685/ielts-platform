"use client";

import { IconX } from "@tabler/icons-react";
import { Toast, ToastAction, ToastClose, ToastRegion, ToastTitle } from "@ui-sdk/react/toast";

export { toast } from "@ui-sdk/react/toast";

export function Toasts() {
  return (
    <ToastRegion side="bottom" align="end">
      {() => (
        <Toast className="flex items-center gap-3 rounded-cell bg-ink py-3 pr-2 pl-4 text-[15px] leading-snug text-white shadow-[0_8px_24px_rgb(0_0_0/0.2)]">
          <ToastTitle className="flex-1" />
          <ToastAction className="h-9 shrink-0 rounded-full px-3 font-semibold underline underline-offset-4 hover:bg-white/15 focus-visible:outline-white" />
          <ToastClose
            aria-label="Dismiss"
            className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-white/15 focus-visible:outline-white"
          >
            <IconX aria-hidden className="size-4" />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}
