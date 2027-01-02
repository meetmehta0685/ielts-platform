"use client";

import { useRef, type ReactNode } from "react";
import { Dialog as Root, DialogBackdrop, DialogContent, DialogDescription, DialogTitle } from "@ui-sdk/react/dialog";

/**
 * A question the learner has to answer before going on. Escape and a press outside answer "no". The last button is
 * the one that keeps their work, and has the focus, so a stray Enter never loses anything.
 */
export function Dialog({
  open,
  title,
  body,
  onClose,
  returnTo,
  children,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  onClose: () => void;
  /** Where the focus goes once it is answered, when that isn't the button that asked. */
  returnTo?: () => HTMLElement | null;
  children: ReactNode;
}) {
  const actions = useRef<HTMLDivElement>(null);
  return (
    <Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop className="backdrop fixed inset-0" />
      <DialogContent
        initialFocus={() => actions.current?.lastElementChild as HTMLElement | null}
        finalFocus={returnTo}
        className="dialog fixed inset-0 m-auto h-fit max-h-[calc(100dvh-32px)] overflow-y-auto w-[calc(100%-32px)] max-w-[460px] overscroll-contain rounded-2xl bg-page shadow-[0_24px_60px_rgb(0_0_0/0.18)] p-6 sm:p-7"
      >
        <DialogTitle className="title text-[22px]">{title}</DialogTitle>
        <DialogDescription className="mt-3 text-[16px] leading-relaxed text-soft">{body}</DialogDescription>
        <div ref={actions} className="mt-7 flex flex-wrap justify-end gap-2 max-sm:flex-col-reverse max-sm:*:w-full">
          {children}
        </div>
      </DialogContent>
    </Root>
  );
}
