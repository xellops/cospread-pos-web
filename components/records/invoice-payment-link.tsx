"use client";

import { Copy } from "lucide-react";
import { useId, useRef } from "react";
import { toast } from "sonner";
import { Button, Field, Input } from "../ui";

export function InvoicePaymentLink({ url }: { url: string }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Payment link copied");
    } catch {
      input.current?.focus();
      input.current?.select();
      toast.info("Copy the selected payment link.");
    }
  }

  return (
    <Field label="Payment link" htmlFor={id}>
      <div className="flex items-center gap-2">
        <Input ref={input} id={id} value={url} readOnly className="min-w-0 flex-1" />
        <Button variant="outline" onClick={copyLink} aria-label="Copy payment link">
          <Copy aria-hidden="true" /> Copy
        </Button>
      </div>
    </Field>
  );
}
