"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useSyncStatus } from "@/lib/sync";
import { INVOICE_CONFIRMATION_PREFIX, invoicePaymentLink } from "@/lib/invoices";
import { usePos } from "../pos-context";
import { Button, Modal } from "../ui";
import { InvoicePaymentLink } from "./invoice-payment-link";

export function InvoiceCreationFeedback() {
  const { db } = usePos();
  const sync = useSyncStatus();
  const results = useLiveQuery(async () => {
    const entries = await db.meta.where("key").startsWith(INVOICE_CONFIRMATION_PREFIX).toArray();
    const invoices = await db.invoices.bulkGet(entries.map(({ key }) => key.slice(INVOICE_CONFIRMATION_PREFIX.length)));
    return entries.map((entry, index) => ({ entry, invoice: invoices[index] }));
  }, [db], []);

  const result = results.find(({ invoice }) => invoice?.serverId)
    ?? results.find(({ entry, invoice }) => entry.value === "show" && invoice);
  if (!result?.invoice) return null;

  const { entry, invoice } = result;
  const created = Boolean(invoice.serverId);
  const failed = !created && invoice.syncState === "failed";
  const saving = !created && !failed && sync.online && navigator.onLine && sync.syncing;
  const paymentLink = created ? invoicePaymentLink(invoice.reference) : null;

  function dismiss() {
    if (created) void db.meta.delete(entry.key);
    else void db.meta.update(entry.key, { value: "dismissed" });
  }

  return (
    <Modal
      open
      title={created ? "Invoice created" : failed ? "Invoice couldn’t sync" : saving ? "Saving invoice…" : "Invoice queued"}
      description={created
        ? (paymentLink ? "Share the payment link with your customer." : "CoSpread has confirmed this invoice.")
        : failed
          ? "Open Invoices to review the error and try syncing again."
          : saving
            ? "Waiting for CoSpread to confirm the invoice."
            : "Saved on this device. The payment link will be ready once the invoice syncs."}
      onClose={dismiss}
      footer={
        <>
          {failed && <Link href="/invoices" onClick={dismiss} className="inline-flex h-10 items-center rounded-lg border bg-surface px-4 text-xs font-medium hover:bg-background">Open invoices</Link>}
          <Button onClick={dismiss}>{created ? "Done" : "Close"}</Button>
        </>
      }
    >
      {paymentLink ? (
        <InvoicePaymentLink key={invoice.localId} url={paymentLink} />
      ) : created ? (
        <p className="text-xs text-muted-foreground">Payment links aren’t configured for this POS.</p>
      ) : failed && invoice.syncError ? (
        <p className="text-xs text-destructive wrap-anywhere">{invoice.syncError}</p>
      ) : null}
    </Modal>
  );
}
