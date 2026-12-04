import { NextResponse } from "next/server";

/**
 * Booking has moved to PartyPad (www.satxritas.com/book). Set
 * `CHECKOUT_MOVED_URL` to that address and this site stops taking orders:
 * `/order` redirects there and the two booking writes answer 410, so no
 * machine can be booked here and on PartyPad at once. Admin, the PayPal
 * webhook, capture and hold release keep working for orders already taken.
 *
 * Only an absolute https URL counts; anything else leaves checkout open.
 */
export function checkoutMovedUrl(): string | null {
  const raw = process.env.CHECKOUT_MOVED_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** The 410 a booking write answers once checkout has moved, else null. */
export function checkoutMovedResponse(): NextResponse | null {
  const url = checkoutMovedUrl();
  if (!url) return null;
  return NextResponse.json(
    {
      message: `Online booking has moved. Please book at ${url}`,
      moved: url,
    },
    { status: 410 },
  );
}
