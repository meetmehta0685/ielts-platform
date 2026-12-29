import { useEffect, useRef, type ReactNode } from "react";

/** A modal question. Escape and any `type="submit"` button close it, which calls `onClose`. */
export function Dialog({
  title,
  body,
  onClose,
  children,
}: {
  title: string;
  body: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="dialog-title"
      className="m-auto w-[calc(100%-2rem)] max-w-[440px] animate-settle rounded-2xl bg-sheet p-6 text-ink backdrop:bg-ink/35"
    >
      <h2 id="dialog-title" className="text-[17px] font-semibold">
        {title}
      </h2>
      <p className="mt-2 text-[15px] text-soft">{body}</p>
      <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-2">
        {children}
      </form>
    </dialog>
  );
}
