"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./button";

/** Submits a server action's form, and is disabled while it runs. */
export function SubmitButton(props: ComponentProps<typeof Button>) {
  return <Button type="submit" disabled={useFormStatus().pending} {...props} />;
}
