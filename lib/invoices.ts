import { PAYMENT_BASE_URL } from "./config";

export const INVOICE_CONFIRMATION_PREFIX = "invoice-confirmation:";

export function invoiceConfirmationKey(localId: string) {
  return INVOICE_CONFIRMATION_PREFIX + localId;
}

export function invoicePaymentLink(reference: string | null) {
  if (!PAYMENT_BASE_URL || !reference) return null;

  try {
    const url = new URL(PAYMENT_BASE_URL);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.pathname = `${url.pathname.replace(/\/+$/, "")}/inv/payment/${encodeURIComponent(reference)}`;
    url.search = "";
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}
