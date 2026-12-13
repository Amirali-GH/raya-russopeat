import type { APIRoute } from "astro";
import { publicOrigin } from "../../../lib/http";
import { findByAuthority, updateOrder } from "../../../lib/orders";
import { verifyPayment } from "../../../lib/zarinpal";

export const prerender = false;

export const GET: APIRoute = async ({ request, url }) => {
  const origin = publicOrigin(request);
  const authority = url.searchParams.get("Authority") || "";
  const status = (url.searchParams.get("Status") || "").toUpperCase();
  const back = (orderId: string) => Response.redirect(`${origin}/pardakht/bazgasht?order=${encodeURIComponent(orderId)}`, 303);

  if (!/^[A-Za-z0-9]{10,80}$/.test(authority)) {
    return Response.redirect(`${origin}/pardakht/bazgasht?order=missing`, 303);
  }

  const order = await findByAuthority(authority);
  if (!order) return Response.redirect(`${origin}/pardakht/bazgasht?order=missing`, 303);
  if (order.status === "paid") return back(order.id);

  if (status !== "OK") {
    await updateOrder(order.id, { status: "cancelled", failureMessage: "خریدار پرداخت را در درگاه تکمیل نکرد." });
    return back(order.id);
  }

  const verified = await verifyPayment({ amountToman: order.amountToman, authority });
  if (verified.ok) {
    await updateOrder(order.id, { status: "paid", refId: verified.refId, failureMessage: undefined });
  } else {
    await updateOrder(order.id, { status: "failed", failureMessage: verified.message });
  }
  return back(order.id);
};
